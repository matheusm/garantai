import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { criarCofreChaves } from './index';

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const loja = jest.mocked(SecureStore);
const guardados = new Map<string, string>();
const marca = () => new File(Paths.document, 'instalacao');
const credencial = { segredo: 'segredo-ficticio', via: 'rapidapi' };

beforeEach(() => {
  jest.resetAllMocks();
  guardados.clear();
  if (marca().exists) marca().delete();
  loja.getItemAsync.mockImplementation(async (chave) => guardados.get(chave) ?? null);
  loja.setItemAsync.mockImplementation(async (chave, valor) => void guardados.set(chave, valor));
  loja.deleteItemAsync.mockImplementation(async (chave) => void guardados.delete(chave));
});

it('guarda, lê e apaga por provedor, só neste aparelho', async () => {
  const cofre = criarCofreChaves();
  expect(await cofre.ler('nfparse')).toBeNull();
  await cofre.guardar('nfparse', credencial);
  expect(await cofre.ler('nfparse')).toEqual(credencial);
  expect(await cofre.ler('fiscalapi')).toBeNull();
  expect(loja.setItemAsync).toHaveBeenCalledWith('provedor.nfparse', expect.any(String), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  await cofre.apagar('nfparse');
  expect(await cofre.ler('nfparse')).toBeNull();
});

it('instalação nova apaga a chave que sobrou da anterior, já na abertura', async () => {
  guardados.set('provedor.infosimples', JSON.stringify(credencial));
  const cofre = criarCofreChaves();
  expect(await cofre.ler('infosimples')).toBeNull();
  expect(guardados.size).toBe(0);
  expect(marca().exists).toBe(true);
});

it('nas aberturas seguintes a chave continua', async () => {
  await criarCofreChaves().guardar('fiscalapi', credencial);
  loja.deleteItemAsync.mockClear();
  expect(await criarCofreChaves().ler('fiscalapi')).toEqual(credencial);
  expect(loja.deleteItemAsync).not.toHaveBeenCalled();
});

it('se a limpeza falhar, não entrega a chave antiga e tenta de novo depois', async () => {
  guardados.set('provedor.infosimples', JSON.stringify(credencial));
  loja.deleteItemAsync.mockRejectedValueOnce(new Error('bloqueado'));
  const cofre = criarCofreChaves();
  await expect(cofre.ler('infosimples')).rejects.toMatchObject({ codigo: 'armazenamento-falhou' });
  expect(await cofre.ler('infosimples')).toBeNull();
});

it('valor estragado conta como chave ausente', async () => {
  const cofre = criarCofreChaves();
  await cofre.ler('nfparse');
  for (const valor of ['{', 'null', '{"via":"direta"}']) {
    guardados.set('provedor.nfparse', valor);
    expect(await cofre.ler('nfparse')).toBeNull();
  }
});

it('o erro não carrega a chave', async () => {
  const cofre = criarCofreChaves();
  loja.setItemAsync.mockRejectedValue(new Error(`falhou com ${credencial.segredo}`));
  const erro: unknown = await cofre.guardar('nfparse', credencial).catch((e: unknown) => e);
  expect(erro).toMatchObject({ name: 'ErroPorto', codigo: 'armazenamento-falhou' });
  expect((erro as Error).cause).toBeUndefined();
  expect((erro as Error).message).not.toContain(credencial.segredo);
});
