import { describe, expect, it } from 'vitest';
import { conciliar, lerDinheiro, lerQuantidade } from './valores';

const vazio = { opcoes: [], duvidosa: false };

describe('leitura', () => {
  it.each([
    ['37,50', 37.5, 37.5],
    ['R$ 1.234,56', 1234.56, 1234.56],
    ['21.78', '21.78', 21.78],
    ['8.774,0000000000', undefined, 8774],
    ['0,00', 0, 0],
    [undefined, '1111.1', 1111.1],
    ['NaN', 12, 12],
  ])('dinheiro: %s com normalizado %s é %d, sem dúvida', (original, normalizado, esperado) => {
    const leitura = lerDinheiro(original, normalizado);
    expect(leitura.opcoes[0]).toBe(esperado);
    expect(leitura.duvidosa).toBe(false);
  });

  it.each(['', 'NaN', null, undefined, {}, '-5'])('valor ausente não vira zero: %s', (original) =>
    expect(lerDinheiro(original, 0)).toEqual(vazio),
  );

  it('desconfia de texto ambíguo e de normalizado diferente', () => {
    expect(lerDinheiro('1.234')).toEqual({ opcoes: [1234, 1.234], duvidosa: true });
    expect(lerDinheiro('1.234', 1234).duvidosa).toBe(false);
    expect(lerDinheiro('21.78', 2178)).toEqual({ opcoes: [21.78, 2178], duvidosa: true });
    expect(lerDinheiro('319,60', 0)).toEqual({ opcoes: [319.6], duvidosa: true });
  });

  it('quantidade com três casas é fração, não milhar', () => {
    expect(lerQuantidade('1.000', 1)).toEqual({ opcoes: [1, 1000], duvidosa: false });
    expect(lerQuantidade('0,345', 0.345).opcoes).toEqual([0.345]);
    expect(lerQuantidade('0', 0).opcoes).toEqual([]);
  });
});

describe('quantidade x unitário = total', () => {
  // Exemplos publicados pela Infosimples com `normalizado_*` errado.
  it('corrige os exemplos de Roraima, Tocantins e Amazonas', () => {
    expect(
      conciliar(lerQuantidade('1.000', 1), lerDinheiro('21.78', 2178), lerDinheiro('21,78', 21.78)),
    ).toEqual({
      quantidade: 1,
      valorUnitarioCentavos: 2178,
      totalCentavos: 2178,
      conferir: false,
    });
    expect(
      conciliar(lerQuantidade('1.0', 10), lerDinheiro('5,00', 5), lerDinheiro('5,00', 5)),
    ).toMatchObject({ quantidade: 1, conferir: false });
    expect(
      conciliar(lerQuantidade('4', 4), lerDinheiro('79,9', 79.9), lerDinheiro('319,60', 0)),
    ).toMatchObject({ totalCentavos: 31960, conferir: false });
  });

  it('usa a conta para escolher entre milhar e fração', () => {
    expect(
      conciliar(lerQuantidade('1.500'), lerDinheiro('2,00'), lerDinheiro('3.000,00')),
    ).toMatchObject({ quantidade: 1500, totalCentavos: 300000, conferir: false });
    expect(
      conciliar(lerQuantidade('10'), lerDinheiro('5.899'), lerDinheiro('58,99')),
    ).toMatchObject({ valorUnitarioCentavos: 590, totalCentavos: 5899, conferir: false });
  });

  it('aceita diferença de arredondamento, mas não de centavos em compra pequena', () => {
    const conta = (q: string, u: string, t: string) =>
      conciliar(lerQuantidade(q), lerDinheiro(u), lerDinheiro(t)).conferir;
    expect(conta('40,123', '5,90', '236,69')).toBe(false);
    expect(conta('1000', '0,01', '15,00')).toBe(true);
    expect(conta('2', '23,00', '46,05')).toBe(true);
  });

  it('pede conferência quando nada fecha ou quando duas escalas fecham', () => {
    expect(conciliar(lerQuantidade('2'), lerDinheiro('10,00'), lerDinheiro('25,00'))).toEqual({
      quantidade: 2,
      valorUnitarioCentavos: 1000,
      totalCentavos: 2500,
      conferir: true,
    });
    expect(
      conciliar(lerQuantidade('1'), lerDinheiro('21.78', 2178), lerDinheiro('21.78', 2178)),
    ).toMatchObject({ totalCentavos: 2178, conferir: true });
  });

  it('sem os três valores, só pede conferência se houver dúvida', () => {
    expect(conciliar(lerQuantidade('1,1'), vazio, lerDinheiro('808,72'))).toEqual({
      quantidade: 1.1,
      valorUnitarioCentavos: null,
      totalCentavos: 80872,
      conferir: false,
    });
    expect(conciliar(vazio, vazio, lerDinheiro('1.234'))).toMatchObject({ conferir: true });
  });
});
