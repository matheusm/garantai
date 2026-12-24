import { describe, expect, it } from 'vitest';
import { formatarReais, lerNumero, paraCentavos } from './numeros';

describe('lerNumero', () => {
  it.each([
    ['46,00', 46],
    ['R$ 1.234,56', 1234.56],
    ['1,234.56', 1234.56],
    ['21.78', 21.78],
    ['8.774,0000000000', 8774],
    ['8.774', 8774],
    ['1.234.567', 1234567],
    ['0.128', 0.128],
    ['2,0000', 2],
    ['-3,5', -3.5],
    [12.5, 12.5],
  ])('%s é %d', (entrada, esperado) => expect(lerNumero(entrada)).toBe(esperado));

  it.each(['', 'NaN', 'abc', '1,2,3', '12a', '--1', null, undefined, NaN, Infinity])(
    'recusa %s',
    (entrada) => expect(lerNumero(entrada)).toBeNull(),
  );
});

it('converte para centavos sem perder arredondamento', () => {
  expect(paraCentavos('4.599,90')).toBe(459990);
  expect(paraCentavos(1.005)).toBe(101);
  expect(paraCentavos(0.1 + 0.2)).toBe(30);
  expect(paraCentavos(-1)).toBeNull();
  expect(paraCentavos('')).toBeNull();
});

it('formata reais', () => {
  expect(formatarReais(459900)).toBe('R$ 4.599,00');
  expect(formatarReais(123456789)).toBe('R$ 1.234.567,89');
  expect(formatarReais(5)).toBe('R$ 0,05');
  expect(formatarReais(-150)).toBe('-R$ 1,50');
});
