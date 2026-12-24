import { describe, expect, it } from 'vitest';
import { criarErro, erroDoHttp, lerRetryAfter } from './erros';
import { booleano, campo, lista, objeto, texto } from './leitura';

describe('erros', () => {
  it('decide se vale repetir e não inventa cobrança', () => {
    expect(criarErro('nfparse', 'chave-recusada')).toMatchObject({
      podeRepetir: false,
      foiCobrada: null,
    });
    expect(erroDoHttp('nfparse', 'tempo-esgotado')).toMatchObject({
      codigo: 'tempo-esgotado',
      podeRepetir: true,
      foiCobrada: null,
    });
    expect(criarErro('nfparse', 'desconhecido', { foiCobrada: true })).toMatchObject({
      foiCobrada: true,
    });
  });

  it('lê Retry-After só em segundos', () => {
    expect(lerRetryAfter(' 30 ')).toBe(30);
    for (const valor of [null, '', '-1', '1.5', 'Wed, 21 Oct 2026 07:28:00 GMT']) {
      expect(lerRetryAfter(valor)).toBeNull();
    }
  });
});

it('lê JSON sem confiar no formato', () => {
  const dados: unknown = { a: { b: [{ c: ' x ' }] }, n: 5, v: '', s: true };
  expect(campo(dados, 'a', 'b')).toEqual([{ c: ' x ' }]);
  expect(campo(dados, 'a', 'x', 'y')).toBeUndefined();
  expect(campo(null, 'a')).toBeUndefined();
  expect(texto(campo(dados, 'n'))).toBe('5');
  expect(texto(campo(dados, 'v'))).toBeNull();
  expect(texto({})).toBeNull();
  expect(lista({})).toBeNull();
  expect(objeto([])).toBeNull();
  expect(booleano('true')).toBeNull();
  expect(booleano(campo(dados, 's'))).toBe(true);
});
