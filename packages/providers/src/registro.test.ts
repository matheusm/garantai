import { IDS_PROVEDORES } from '@app/core';
import { expect, it, vi } from 'vitest';
import { criarProvedores, DESCRICOES_PROVEDORES } from './registro';

it('registra os três provedores com o id certo, sem usar a rede ao criar', () => {
  const enviar = vi.fn();
  const provedores = criarProvedores({ http: { enviar } });
  expect(DESCRICOES_PROVEDORES.map(({ id }) => id)).toEqual(IDS_PROVEDORES);
  for (const id of IDS_PROVEDORES) expect(provedores[id].id).toBe(id);
  expect(enviar).not.toHaveBeenCalled();
});

it.each(DESCRICOES_PROVEDORES)('$nome descreve custo, privacidade e páginas seguras', (d) => {
  for (const url of [d.site, d.paginaDePrecos, d.paginaDaChave]) expect(url).toMatch(/^https:\/\//);
  expect(d.avisoDeCusto).not.toBe('');
  expect(d.avisoDePrivacidade).not.toBe('');
  expect(new Set(d.vias.map(({ id }) => id)).size).toBe(d.vias.length);
});
