import { dataCivil, formatarDataNumerica, somarDias } from '@app/core';
import { describe, expect, it } from 'vitest';
import { montarConserto, type CampoConserto } from './conserto';

const hoje = dataCivil('2026-12-24');
const ha = (dias: number): string => formatarDataNumerica(somarDias(hoje, -dias));
const montar = (campos: Partial<Record<CampoConserto, string>>) =>
  montarConserto(
    {
      pedidoEm: ha(10),
      entregueEm: '',
      repetido: 'nao',
      voltou: 'nao',
      resolvidoEm: '',
      combinado: 'nao',
      prazoDias: '',
      ...campos,
    },
    hoje,
  );
function visao(campos: Partial<Record<CampoConserto, string>>) {
  const r = montar(campos);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return { linhas: r.valor.linhas, notas: r.valor.notas.join('\n') };
}
function erros(campos: Partial<Record<CampoConserto, string>>) {
  const r = montar(campos);
  if (r.ok) throw new Error('deveria falhar');
  return r.erro;
}

describe('contagem', () => {
  it.each([
    [0, 'se completam em'],
    [29, 'se completam em'],
    [30, 'se completam hoje'],
    [31, 'se completaram em'],
  ])('dia %d', (dias, texto) => {
    const { linhas } = visao({ pedidoEm: ha(dias) });
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({ destaque: `Dia ${dias}` });
    expect(linhas[0]?.situacao).toContain(texto);
  });

  it('só fala das alternativas depois que o prazo passa', () => {
    expect(visao({ pedidoEm: ha(30) }).notas).not.toContain('dinheiro de volta');
    expect(visao({ pedidoEm: ha(31) }).notas).toContain('dinheiro de volta');
  });

  it('mostra as duas contas e diz quando elas discordam', () => {
    const { linhas, notas } = visao({ pedidoEm: ha(33), entregueEm: ha(25) });
    expect(linhas.map((l) => l.destaque)).toEqual(['Dia 33', 'Dia 25']);
    expect(notas).toContain('respostas diferentes');
  });

  it('mesma data nos dois campos dá uma conta só', () =>
    expect(visao({ entregueEm: ha(10) }).linhas).toHaveLength(1));

  it.each(['7', '180'])('aceita prazo combinado de %s dias', (prazoDias) => {
    const v = visao({ combinado: 'sim', prazoDias });
    expect(v.linhas[0]?.situacao).toContain(`${prazoDias} dias`);
    expect(v.notas).toContain('por escrito');
  });

  it('para de contar na volta', () => {
    const dentro = visao({ pedidoEm: ha(60), voltou: 'sim', resolvidoEm: ha(40) });
    expect(dentro.linhas[0]).toMatchObject({ destaque: 'Dia 20' });
    expect(dentro.linhas[0]?.situacao).toContain('dentro dos 30 dias');
    const depois = visao({ pedidoEm: ha(60), voltou: 'sim', resolvidoEm: ha(5) });
    expect(depois.notas).toContain('Consertado depois do prazo');
    expect(depois.notas).not.toContain('dinheiro de volta');
  });

  it('explica defeito repetido e defeito diferente', () => {
    expect(visao({ repetido: 'mesmo' }).notas).toContain('O mesmo defeito voltou');
    expect(visao({ repetido: 'outro' }).notas).toContain('outro defeito');
  });

  it('ignora campo escondido', () => {
    expect(visao({ resolvidoEm: 'lixo', prazoDias: '999' }).linhas).toHaveLength(1);
  });

  it('nunca afirma direito', () => {
    for (const dias of [0, 30, 31, 90]) {
      for (const extra of [{}, { entregueEm: ha(0) }, { voltou: 'sim', resolvidoEm: ha(0) }]) {
        const v = visao({ pedidoEm: ha(dias), ...extra });
        expect(JSON.stringify(v)).not.toMatch(/direito a|obrigad|causa ganha/i);
      }
    }
  });
});

describe('erros', () => {
  it('exige a reclamação', () =>
    expect(Object.keys(erros({ pedidoEm: '', entregueEm: ha(5) }))).toEqual(['pedidoEm']));
  it('recusa futuro', () => expect(erros({ pedidoEm: ha(-1) })).toHaveProperty('pedidoEm'));
  it('recusa ordem impossível', () => {
    expect(erros({ entregueEm: ha(11) })).toHaveProperty('entregueEm');
    expect(erros({ voltou: 'sim', resolvidoEm: ha(11) })).toHaveProperty('resolvidoEm');
    expect(erros({ entregueEm: ha(5), voltou: 'sim', resolvidoEm: ha(8) })).toHaveProperty(
      'resolvidoEm',
    );
  });
  it('exige a data da volta quando já voltou', () =>
    expect(erros({ voltou: 'sim' })).toHaveProperty('resolvidoEm'));
  it.each(['6', '181', '', '7,5'])('recusa prazo combinado "%s"', (prazoDias) =>
    expect(erros({ combinado: 'sim', prazoDias }).prazoDias).toContain('7 a 180'),
  );
});
