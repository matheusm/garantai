import { describe, expect, it } from 'vitest';
import { ehDeOutraNota, montarNota } from './nota';
import { invoice, itemSemLiquido, items, NFCE, OUTRA_NFCE } from './respostasSimuladas';
import { lerCentavos, lerQuantidade } from './valores';

const comItem = (mudancas: object) => montarNota(invoice, [{ ...itemSemLiquido, ...mudancas }]);

describe('montarNota', () => {
  it('traduz o exemplo público sem recalcular o total', () => {
    expect(montarNota(invoice, items)).toEqual({
      provedor: 'nfparse',
      loja: 'Loja Exemplo',
      cnpj: '99999999000191',
      dataEmissao: '2026-11-05',
      totalCentavos: 21487,
      itens: [
        { nome: 'Arroz Branco', quantidade: 5, valorUnitarioCentavos: 498, totalCentavos: 2490 },
        {
          nome: 'Frango Peito',
          quantidade: 2.346,
          valorUnitarioCentavos: 1990,
          totalCentavos: 4168,
        },
      ],
      alertas: ['situacao-nao-confirmada'],
    });
  });

  it.each([
    ['desconto zero', {}, 895],
    ['com desconto', { discount: 1.05 }, 790],
    ['sem o campo de desconto', { discount: undefined }, 895],
    ['desconto nulo', { discount: null }, 895],
    ['líquido vale mais que o bruto', { total_price: 8 }, 800],
  ])('total do item: %s', (_nome, mudancas, esperado) => {
    const nota = comItem(mudancas);
    expect(nota?.itens[0]?.totalCentavos).toBe(esperado);
    expect(nota?.alertas).toEqual(['situacao-nao-confirmada']);
  });

  it.each([
    ['desconto maior que o bruto', { discount: 10 }],
    ['desconto ilegível', { discount: 'abc' }],
    ['bruto negativo', { gross_total: -1 }],
  ])('não inventa total: %s', (_nome, mudancas) => {
    const nota = comItem(mudancas);
    expect(nota?.itens[0]?.totalCentavos).toBeNull();
    expect(nota?.alertas).toEqual(['situacao-nao-confirmada', 'conferir-valores', 'incompleta']);
  });

  it('sem nenhum total, deixa vazio em vez de multiplicar', () => {
    const nota = comItem({ gross_total: null });
    expect(nota?.itens[0]).toMatchObject({ quantidade: 1.28, totalCentavos: null });
    expect(nota?.alertas).toEqual(['situacao-nao-confirmada', 'incompleta']);
  });

  it('usa a razão social quando o nome fantasia falta ou vem vazio', () => {
    for (const store_fantasy of [undefined, null, '  ']) {
      expect(montarNota({ ...invoice, store_fantasy }, items)?.loja).toBe('EXEMPLO COMERCIO LTDA');
    }
  });

  it('mantém letras do CNPJ, tira pontuação e recusa o inválido', () => {
    const cnpj = (store_cnpj: unknown) => montarNota({ ...invoice, store_cnpj }, items)?.cnpj;
    expect(cnpj('99.999.999/0001-91')).toBe('99999999000191');
    expect(cnpj('12.ABC.345/01DE-35')).toBe('12ABC34501DE35');
    for (const ruim of ['99999999000190', '***', null, undefined, {}])
      expect(cnpj(ruim)).toBeNull();
  });

  it('mantém o dia do fuso informado e recusa data inválida', () => {
    const data = (issued_at: unknown) => montarNota({ ...invoice, issued_at }, items);
    expect(data('2026-11-05T23:59:59-03:00')?.dataEmissao).toBe('2026-11-05');
    expect(data('2026-11-05T00:10:00-05:00')?.dataEmissao).toBe('2026-11-05');
    for (const ruim of ['2026-02-30T10:00:00-03:00', 'ontem', null]) {
      expect(data(ruim)).toMatchObject({
        dataEmissao: null,
        alertas: ['situacao-nao-confirmada', 'incompleta'],
      });
    }
  });

  it('descarta item sem nome ou de outro tipo e avisa que falta', () => {
    const nota = montarNota(invoice, [...items, { qty: 1 }, null, 'texto']);
    expect(nota?.itens).toHaveLength(2);
    expect(nota?.alertas).toEqual(['situacao-nao-confirmada', 'incompleta']);
  });

  it('sem itens, aproveita os dados da loja; sem nada, devolve null', () => {
    expect(montarNota(invoice, [])).toMatchObject({
      loja: 'Loja Exemplo',
      itens: [],
      alertas: ['situacao-nao-confirmada', 'incompleta'],
    });
    expect(montarNota({}, [])).toBeNull();
    expect(montarNota({ store_cnpj: '99999999000191' }, [{}])).toBeNull();
  });

  it('não troca total ausente por zero', () => {
    expect(montarNota({ ...invoice, total_amount: undefined }, items)).toMatchObject({
      totalCentavos: null,
      alertas: ['situacao-nao-confirmada', 'incompleta'],
    });
    expect(montarNota({ ...invoice, total_amount: -5 }, items)).toMatchObject({
      totalCentavos: null,
      alertas: ['situacao-nao-confirmada', 'conferir-valores', 'incompleta'],
    });
  });
});

it('só trata como outra nota uma chave inteira e diferente', () => {
  expect(ehDeOutraNota({ access_key: OUTRA_NFCE }, NFCE)).toBe(true);
  const espacada = NFCE.replace(/(.{4})/g, '$1 ');
  for (const access_key of [NFCE, espacada, undefined, null, '', '3526****', 3.5e43]) {
    expect(ehDeOutraNota({ access_key }, NFCE)).toBe(false);
  }
});

describe('números', () => {
  it('lê quantidade com ponto decimal, mesmo em texto', () => {
    expect(lerQuantidade('1.280').lido).toBe(1.28);
    expect(lerQuantidade('1,5').lido).toBe(1.5);
    expect(lerQuantidade(2).lido).toBe(2);
    for (const ruim of [0, -1, NaN, Infinity, 'NaN', '-2', true, {}, []]) {
      expect(lerQuantidade(ruim)).toEqual({ lido: null, ilegivel: true });
    }
  });

  it('lê dinheiro em centavos e recusa o que é ambíguo', () => {
    expect(lerCentavos(1.005).lido).toBe(101);
    expect(lerCentavos('24.90').lido).toBe(2490);
    expect(lerCentavos('R$ 1.234,56').lido).toBe(123456);
    expect(lerCentavos(0)).toEqual({ lido: 0, ilegivel: false });
    expect(lerCentavos('1.234')).toEqual({ lido: null, ilegivel: true });
    for (const ausente of [undefined, null, '']) {
      expect(lerCentavos(ausente)).toEqual({ lido: null, ilegivel: false });
    }
  });
});
