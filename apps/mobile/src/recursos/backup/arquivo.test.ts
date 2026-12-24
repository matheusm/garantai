import { ErroPorto, type Anexo } from '@app/core';
import { compraFicticia, comprasEmMemoria, relogioParado } from '@app/core/testes';
import { Directory, File, Paths } from 'expo-file-system';
import { criarArquivoDeBackup, lerArquivoDeBackup, salvarBackupNaPasta } from './index';

const NOTA: Anexo = {
  id: 'a1',
  tipo: 'pdf',
  nome: 'nota.pdf',
  mime: 'application/pdf',
  tamanhoBytes: 4,
  caminho: 'anexos/a1.pdf',
  criadoEm: '2026-12-24T12:00:00.000Z',
};
const portos = (lerBytes: () => Promise<Uint8Array>) => ({
  compras: comprasEmMemoria([compraFicticia({ anexos: [NOTA] })]),
  anexos: { lerBytes },
  relogio: relogioParado(new Date(2026, 11, 24, 12)),
});
const bytes = async () => new Uint8Array([37, 80, 68, 70]);
const recebido = (uri: string) => ({ uri, nome: 'b.zip', mime: null, tamanhoBytes: null });

afterEach(() => jest.restoreAllMocks());

it('cria, relê e apaga a cópia temporária', async () => {
  const criado = await criarArquivoDeBackup(portos(bytes));
  if (!criado.ok) throw new Error(criado.erro);
  expect(criado.valor.uri).toMatch(/-backup-2026-12-24\.zip$/);
  const lido = await lerArquivoDeBackup(recebido(criado.valor.uri));
  expect(lido).toMatchObject({ ok: true, valor: { compras: [{ id: 'compra-1' }] } });
  expect(new File(criado.valor.uri).exists).toBe(false);
});

it('conta o anexo que sumiu e para em outra falha', async () => {
  const sumiu = () => Promise.reject(new ErroPorto('arquivo-ausente', 'x'));
  expect(await criarArquivoDeBackup(portos(sumiu))).toMatchObject({
    ok: true,
    valor: { ausentes: 1 },
  });
  const quebrou = () => Promise.reject(new ErroPorto('armazenamento-falhou', 'x'));
  await expect(criarArquivoDeBackup(portos(quebrou))).rejects.toMatchObject({
    codigo: 'armazenamento-falhou',
  });
});

it('salva na pasta escolhida e entende a desistência', async () => {
  const criado = await criarArquivoDeBackup(portos(bytes));
  if (!criado.ok) throw new Error(criado.erro);
  const pasta = new Directory(Paths.cache, 'escolhida');
  if (pasta.exists) pasta.delete();
  pasta.create();
  const escolher = jest.spyOn(Directory, 'pickDirectoryAsync').mockResolvedValueOnce(pasta);
  expect(await salvarBackupNaPasta(criado.valor.uri)).toBe(true);
  expect(pasta.list()).toHaveLength(1);
  const cancelou = Object.assign(new Error('x'), { code: 'ERR_PICKER_CANCELLED' });
  escolher.mockRejectedValueOnce(cancelou);
  expect(await salvarBackupNaPasta(criado.valor.uri)).toBe(false);
  escolher.mockRejectedValueOnce(new Error('sem acesso'));
  await expect(salvarBackupNaPasta(criado.valor.uri)).rejects.toThrow('sem acesso');
});
