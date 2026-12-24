import { expect, it } from 'vitest';
import { PAGINAS } from './paginas';
import { comRevisao, lerRevisoes } from './sitemap';

const revisoes = lerRevisoes();

it('acha a data de revisão de todos os guias', () => {
  const guias = Object.values(PAGINAS).filter(({ tipo }) => tipo === 'guia');
  expect([...revisoes.keys()].sort()).toEqual(guias.map(({ caminho }) => caminho).sort());
});

it('põe a data só nas páginas que têm revisão', () => {
  const datas = new Map([['/guia/', '2026-12-24T15:00:00.000Z']]);
  const url = 'https://exemplo.invalid/guia/';
  expect(comRevisao({ url }, datas)).toEqual({ url, lastmod: '2026-12-24T15:00:00.000Z' });
  const inicio = { url: 'https://exemplo.invalid/' };
  expect(comRevisao(inicio, datas)).toEqual(inicio);
});
