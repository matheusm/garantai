import { dataCivil } from '@app/core';
import { describe, expect, it } from 'vitest';
import { montarCalculadora, type CampoCalculadora } from './calculadora';

const agora = { data: dataCivil('2026-12-24'), minutos: 12 * 60 };
const montar = (campos: Partial<Record<CampoCalculadora, string>>, publicado?: boolean) =>
  montarCalculadora(
    {
      entrega: '10/03/2026',
      bem: 'duravel',
      meses: '',
      inicioFabricante: '',
      inicioEstendida: '',
      fimEstendida: '',
      ...campos,
    },
    agora,
    publicado,
  );

function visao(campos: Partial<Record<CampoCalculadora, string>>, publicado?: boolean) {
  const r = montar(campos, publicado);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return {
    linhas: r.valor.linhas,
    datas: r.valor.linhas.map((l) => l.destaque),
    notas: r.valor.notas.join('\n'),
  };
}
function erros(campos: Partial<Record<CampoCalculadora, string>>) {
  const r = montar(campos);
  if (r.ok) throw new Error('deveria falhar');
  return r.erro;
}

describe('datas', () => {
  it('sem termo do fabricante mostra só a legal e avisa', () => {
    const v = visao({});
    expect(v.datas).toEqual(['08/06/2026']);
    expect(v.linhas[0]?.detalhe).toContain('90 dias');
    expect(v.notas).toContain('Sem o prazo do termo');
    expect(v.notas).not.toContain('Possibilidade');
    expect(v.notas).not.toContain('Avisos');
  });

  it('produto não durável usa 30 dias', () => {
    const v = visao({ bem: 'nao-duravel' });
    expect(v.datas).toEqual(['09/04/2026']);
    expect(v.linhas[0]?.detalhe).toContain('30 dias');
  });

  it.each([
    ['31/01/2026', '1', '01/03/2026', '1 mês'],
    ['29/02/2024', '12', '01/03/2025', '12 meses'],
    ['15/12/2026', '1', '15/01/2027', '1 mês'],
  ])('%s mais %s mês(es) dá %s', (entrega, meses, fim, texto) => {
    const v = visao({ entrega, meses });
    expect(v.datas[1]).toBe(fim);
    expect(v.linhas[1]?.detalhe).toContain(`${texto} a partir de ${entrega}`);
  });

  it('usa o início do termo quando informado', () => {
    expect(visao({ meses: '12', inicioFabricante: '01/03/2026' }).datas[1]).toBe('01/03/2027');
  });

  it('a soma aparece só como possibilidade, nunca como linha com data', () => {
    const v = visao({ meses: '12' });
    expect(v.notas).toMatch(/Possibilidade, não data garantida.*08\/06\/2027/);
    expect(v.datas).not.toContain('08/06/2027');
    expect(v.notas).toContain('A lei não explica essa conta, mas há decisões do STJ e do TJDFT');
  });

  it('copia a estendida e diz se ainda não começou', () => {
    const v = visao({ inicioEstendida: '11/03/2027', fimEstendida: '10/03/2028' });
    expect(v.datas).toEqual(['08/06/2026', '10/03/2028']);
    expect(v.linhas[1]?.situacao).toBe('Começa em 11/03/2027');
  });

  it('aceita entrega futura, com alerta', () => {
    expect(visao({ entrega: '02/01/2027' }).notas).toContain('ainda não chegou');
  });
});

describe('avisos do app', () => {
  it('só fala do app como pronto quando ele está em alguma loja', () => {
    expect(visao({ meses: '12' }, true).notas).toContain('Avisos no app para');
    expect(visao({ meses: '12' }, true).notas).not.toContain('construção');
    const antes = visao({ meses: '12' }, false).notas;
    expect(antes).toContain('O app ainda está em construção. Avisos previstos para');
    expect(antes).not.toContain('Avisos no app');
  });
  it('mostra os três marcos do prazo que termina por último', () => {
    expect(visao({ meses: '12' }).notas).toContain(
      'para 10/03/2027: 24/01/2027, 08/02/2027 e 28/02/2027',
    );
  });
  it('troca marco vencido por aviso imediato', () => {
    expect(visao({ entrega: '10/01/2026', meses: '12' }).notas).toContain(
      'para 10/01/2027: um assim que você guardar a compra; depois, em 31/12/2026',
    );
  });
  it('não mostra aviso de garantia vencida', () => {
    expect(visao({ entrega: '10/01/2020', meses: '12' }).notas).not.toContain('Avisos');
  });
});

describe('erros', () => {
  it('exige a entrega', () => expect(Object.keys(erros({ entrega: '' }))).toEqual(['entrega']));
  it.each(['0', '601', '1,5', 'doze'])('recusa prazo "%s"', (meses) =>
    expect(erros({ meses }).meses).toContain('de 1 a 600'),
  );
  it('recusa fim antes do início', () =>
    expect(erros({ inicioEstendida: '10/03/2027', fimEstendida: '09/03/2027' })).toEqual({
      fimEstendida: 'O fim não pode vir antes do início.',
    }));
  it('recusa par incompleto', () => {
    expect(erros({ inicioEstendida: '10/03/2027' })).toHaveProperty('fimEstendida');
    expect(erros({ fimEstendida: '10/03/2027' })).toHaveProperty('inicioEstendida');
    expect(erros({ inicioFabricante: '10/03/2027' })).toHaveProperty('meses');
  });
  it('junta os erros de vários campos', () =>
    expect(Object.keys(erros({ entrega: '31/02/2026', meses: '0' })).sort()).toEqual([
      'entrega',
      'meses',
    ]));
});
