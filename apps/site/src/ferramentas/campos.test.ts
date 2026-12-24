import { dataCivil, situacaoDoPrazo } from '@app/core';
import { describe, expect, it } from 'vitest';
import { lerCampoData, lerInteiro, listarDatas, mascararData, textoDaSituacao } from './campos';

const hoje = dataCivil('2026-12-24');

describe('mascararData', () => {
  it.each([
    ['24', '24'],
    ['241', '24/1'],
    ['2412', '24/12'],
    ['24/122', '24/12/2'],
    ['1/122', '1/12/2'],
    ['24122026', '24/12/2026'],
    ['1/2/2026', '1/2/2026'],
    ['2026-12-24', '2026-12-24'],
    ['abc', 'abc'],
  ])('%s vira %s', (entrada, saida) => expect(mascararData(entrada)).toBe(saida));
});

describe('lerCampoData', () => {
  it('lê data brasileira e campo vazio', () => {
    expect(lerCampoData(' 1/2/2026 ')).toEqual({ valor: '2026-02-01', erro: null });
    expect(lerCampoData('')).toEqual({ valor: null, erro: null });
    expect(lerCampoData(' ', { seVazia: 'falta' }).erro).toBe('falta');
  });

  it.each(['31/02/2026', '12/2026', '24/12/26', '01/01/2100', 'ontem'])('recusa %s', (texto) => {
    const { valor, erro } = lerCampoData(texto);
    expect(valor).toBeNull();
    expect(erro).not.toBeNull();
  });

  it('recusa futuro só quando a regra pede', () => {
    expect(lerCampoData('25/12/2026').erro).toBeNull();
    expect(lerCampoData('25/12/2026', { ate: hoje }).erro).toContain('ainda não chegou');
    expect(lerCampoData('24/12/2026', { ate: hoje }).erro).toBeNull();
  });
});

it('lê inteiro sem aceitar decimal, sinal ou texto', () => {
  expect(lerInteiro(' 12 ')).toBe(12);
  for (const texto of ['', '1,5', '1.5', '-3', '12 meses', '1e3']) {
    expect(lerInteiro(texto)).toBeNaN();
  }
});

it.each([
  ['2026-12-26', 'Faltam 2 dias'],
  ['2026-12-25', 'Falta 1 dia'],
  ['2026-12-24', 'Hoje é o último dia'],
  ['2026-12-23', 'Terminou há 1 dia'],
])('situação de quem termina em %s', (fim, texto) =>
  expect(textoDaSituacao(situacaoDoPrazo(dataCivil(fim), hoje))).toBe(texto),
);

it('lista datas em português', () => {
  const [a, b, c] = ['2026-01-01', '2026-02-02', '2026-03-03'].map(dataCivil);
  expect(listarDatas([a!])).toBe('01/01/2026');
  expect(listarDatas([a!, b!, c!])).toBe('01/01/2026, 02/02/2026 e 03/03/2026');
});
