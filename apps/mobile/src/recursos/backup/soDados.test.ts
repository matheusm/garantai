import { LIMITE_TEXTO, type Anexo } from '@app/core';
import { compraFicticia } from '@app/core/testes';
import { createHash } from 'node:crypto';
import { abrirBackup } from './abrir';
import { compraRecusada } from './dados';
import { LIMITES } from './formato';
import { montarBackup } from './montar';

const AGORA = new Date('2026-12-24T15:00:00.000Z');
const sha256 = async (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const anexo = (id: string, tamanhoBytes = 4): Anexo => ({
  id,
  tipo: 'pdf',
  nome: 'nota.pdf',
  mime: 'application/pdf',
  tamanhoBytes,
  caminho: `anexos/${id}.pdf`,
  criadoEm: AGORA.toISOString(),
});
const COMPRA = compraFicticia({ anexos: [anexo('a1', LIMITES.total), anexo('a2')] });

it('acima do limite, leva só os dados e diz quantos arquivos ficaram fora', async () => {
  const lerAnexo = jest.fn(async () => new Uint8Array(4));
  const entrada = { compras: [COMPRA], lerAnexo, sha256, agora: AGORA };
  expect(await montarBackup(entrada)).toEqual({ ok: false, erro: 'grande-demais' });
  const montado = await montarBackup({ ...entrada, soDados: true });
  if (!montado.ok) throw new Error(montado.erro);
  expect(montado.valor).toMatchObject({ deixados: 2, ausentes: 0, contagem: { anexos: 0 } });
  expect(lerAnexo).not.toHaveBeenCalled();
  expect(await abrirBackup(montado.valor.zip, sha256)).toMatchObject({
    ok: true,
    valor: { compras: [{ ...COMPRA, anexos: [] }] },
  });
});

it('aponta a compra que o backup recusa', () => {
  const longa = compraFicticia({ id: 'longa', loja: 'x'.repeat(LIMITE_TEXTO + 1) });
  expect(compraRecusada([COMPRA, longa])?.id).toBe('longa');
  expect(compraRecusada([COMPRA])).toBeNull();
});
