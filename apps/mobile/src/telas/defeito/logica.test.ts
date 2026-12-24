import {
  calcularPrazoConserto,
  dataCivil,
  EXCECOES_CONSERTO,
  type Anexo,
  type Conserto,
} from '@app/core';
import { compraFicticia, produtoFicticio } from '@app/core/testes';
import { formularioDe, lerRegistro, TEXTO_DO_ERRO, type FormularioRegistro } from './registro';
import {
  itensProntos,
  ordenarAnexos,
  prazoPassou,
  TEXTO_ALTERNATIVAS,
  textoDaContagem,
  textoDaMensagem,
} from './textos';

const HOJE = dataCivil('2026-12-24');
const conserto = (mudancas: Partial<Conserto> = {}): Conserto => ({
  pedidoEm: dataCivil('2026-12-10'),
  entregueEm: null,
  prazoCombinadoDias: null,
  resolvidoEm: null,
  protocolo: null,
  defeito: null,
  ...mudancas,
});
const preenchido = (mudancas: Partial<FormularioRegistro> = {}): FormularioRegistro => ({
  ...formularioDe(conserto()),
  ...mudancas,
});
const prazo = (mudancas: Partial<Conserto>) => {
  const conta = calcularPrazoConserto(conserto(mudancas), HOJE);
  if (!conta.ok) throw new Error(conta.erro);
  return conta.valor;
};

const COMPRA = dataCivil('2026-11-01');

describe('lerRegistro', () => {
  it('ida e volta preserva o registro', () => {
    const completo = conserto({
      entregueEm: dataCivil('2026-12-12'),
      prazoCombinadoDias: 60,
      resolvidoEm: dataCivil('2026-12-20'),
      protocolo: 'TESTE-1',
      defeito: 'Não gela',
    });
    expect(lerRegistro(formularioDe(completo), HOJE, COMPRA)).toEqual({
      ok: true,
      valor: completo,
    });
  });

  it.each([
    [{ pedidoEm: '' }, 'pedidoEm', 'Escreva a data do pedido.'],
    [
      { pedidoEm: '31/10/2026' },
      'pedidoEm',
      'O pedido não pode ser antes da compra, em 01/11/2026.',
    ],
    [{ pedidoEm: '10/12/202' }, 'pedidoEm', 'Escreva uma data que existe: dia, mês e ano.'],
    [{ entregueEm: '31/02/2026' }, 'entregueEm', 'Escreva uma data que existe: dia, mês e ano.'],
    [{ pedidoEm: '25/12/2026' }, 'pedidoEm', TEXTO_DO_ERRO['data-no-futuro']],
    [{ resolvidoEm: '25/12/2026' }, 'resolvidoEm', TEXTO_DO_ERRO['data-no-futuro']],
    [{ entregueEm: '09/12/2026' }, 'entregueEm', TEXTO_DO_ERRO['entrega-antes-do-pedido']],
    [{ resolvidoEm: '09/12/2026' }, 'resolvidoEm', TEXTO_DO_ERRO['solucao-antes-do-pedido']],
    [{ prazoCombinadoDias: '6' }, 'prazoCombinadoDias', TEXTO_DO_ERRO['prazo-fora-da-faixa']],
    [{ prazoCombinadoDias: '181' }, 'prazoCombinadoDias', TEXTO_DO_ERRO['prazo-fora-da-faixa']],
    [{ prazoCombinadoDias: '3x' }, 'prazoCombinadoDias', TEXTO_DO_ERRO['prazo-fora-da-faixa']],
    [
      { entregueEm: '15/12/2026', resolvidoEm: '14/12/2026' },
      'resolvidoEm',
      'A solução não pode ser antes da entrega na assistência.',
    ],
  ])('%j marca o campo certo', (mudancas, campo, texto) => {
    expect(lerRegistro(preenchido(mudancas), HOJE, COMPRA)).toEqual({
      ok: false,
      erro: { [campo]: texto },
    });
  });

  it.each(['7', '180'])('aceita o limite de %s dias', (prazoCombinadoDias) => {
    expect(lerRegistro(preenchido({ prazoCombinadoDias }), HOJE, COMPRA).ok).toBe(true);
  });
});

describe('textos do prazo', () => {
  it.each([
    ['2026-12-24', 'Hoje é o dia 0 de 30. A conta se completa em 23 de janeiro de 2027.', false],
    ['2026-11-25', 'Hoje é o dia 29 de 30. A conta se completa em 25 de dezembro de 2026.', false],
    ['2026-11-24', 'Hoje é o dia 30 de 30. A conta se completa hoje.', false],
    ['2026-11-23', 'Hoje é o dia 31. Os 30 dias se completaram em 23 de dezembro de 2026.', true],
  ])('pedido em %s', (pedidoEm, texto, passou) => {
    const conta = prazo({ pedidoEm: dataCivil(pedidoEm) });
    expect(textoDaContagem(conta.contagens[0], conta)).toBe(texto);
    expect(prazoPassou(conta)).toBe(passou);
  });

  it('a mensagem de atraso cita o prazo combinado, não os 30 dias', () => {
    const combinado = conserto({ prazoCombinadoDias: 7 });
    expect(prazoPassou(prazo({ prazoCombinadoDias: 7 }))).toBe(true);
    const texto = textoDaMensagem(
      { modelo: 'conserto-atrasado', pedido: null },
      {
        compra: compraFicticia(),
        produto: produtoFicticio({ conserto: combinado }),
        temArquivo: true,
        semPrazo: false,
      },
    );
    expect(texto).toContain('o prazo de 7 dias');
    expect(texto).not.toContain('30 dias');
  });

  it('conserto resolvido não aparece como atrasado', () => {
    const conta = prazo({
      pedidoEm: dataCivil('2026-10-01'),
      resolvidoEm: dataCivil('2026-11-10'),
    });
    expect(prazoPassou(conta)).toBe(false);
    expect(textoDaContagem(conta.contagens[0], conta)).toBe(
      'Resolvido no dia 40 da conta. Os 30 dias se completaram antes, em 31 de outubro de 2026.',
    );
  });
});

describe('mensagem e arquivos', () => {
  const dados = {
    compra: compraFicticia(),
    produto: produtoFicticio({ numeroSerie: 'SERIE-TESTE' }),
    temArquivo: true,
    semPrazo: false,
  };
  const pedir = { modelo: 'pedir-conserto', pedido: null } as const;

  it('usa os dados guardados', () => {
    expect(textoDaMensagem(pedir, dados)).toBe(
      'Olá. Comprei Produto de teste, número de série SERIE-TESTE, em 06/02/2026. O produto apresentou defeito. Peço o conserto pela garantia. Tenho este comprovante: nota fiscal. Por favor, informem o número de protocolo, o local de atendimento e o prazo. Peço resposta por escrito.',
    );
  });

  it('não diz que tem nota quando não tem', () => {
    expect(textoDaMensagem(pedir, { ...dados, temArquivo: false })).not.toMatch(/comprovante/);
  });

  it('com o prazo acabado, não pede pela garantia', () => {
    const texto = textoDaMensagem(pedir, { ...dados, semPrazo: true });
    expect(texto).toContain('Peço uma análise do defeito e as opções de conserto.');
    expect(texto).not.toMatch(/garantia/);
  });

  it('não confunde a entrega na assistência com a entrega da compra', () => {
    const produto = produtoFicticio({
      conserto: conserto({ entregueEm: dataCivil('2026-12-12') }),
    });
    expect(textoDaMensagem(pedir, { ...dados, produto })).not.toContain('12/12/2026');
  });

  it('lista só o que existe', () => {
    expect(itensProntos({ arquivo: true, codigo: true, serie: true })).toBe(
      'Nota, data da compra e número de série',
    );
    expect(itensProntos({ arquivo: true, codigo: false, serie: false })).toBe(
      'Nota e data da compra',
    );
    expect(itensProntos({ arquivo: false, codigo: true, serie: false })).toBe(
      'Código da nota e data da compra',
    );
    expect(itensProntos({ arquivo: false, codigo: false, serie: false })).toBe('Data da compra');
  });

  it('manda o PDF antes da foto e do XML', () => {
    const anexo = (id: string, tipo: Anexo['tipo']): Anexo => ({
      id,
      tipo,
      nome: id,
      mime: 'application/octet-stream',
      tamanhoBytes: 1,
      caminho: `anexos/${id}`,
      criadoEm: '2026-02-06T12:00:00.000Z',
    });
    const anexos = [anexo('x', 'xml'), anexo('f', 'foto'), anexo('p', 'pdf')];
    expect(ordenarAnexos(anexos).map(({ id }) => id)).toEqual(['p', 'f', 'x']);
  });

  it('nenhum texto promete direito', () => {
    const textos = [
      TEXTO_ALTERNATIVAS,
      ...Object.values(TEXTO_DO_ERRO),
      ...EXCECOES_CONSERTO.map(({ texto }) => texto),
    ].join(' ');
    expect(textos).not.toMatch(/tem direito|obrigad|causa ganha/i);
  });
});
