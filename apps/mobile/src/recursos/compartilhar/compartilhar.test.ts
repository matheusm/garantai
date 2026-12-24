import * as Sharing from 'expo-sharing';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { compartilharArquivo, copiaComNome } from './index';

jest.mock('expo-sharing');

it('a cópia que sai tem o nome pedido e o mesmo conteúdo', async () => {
  const original = new File(Paths.document, '0f3a-codigo.pdf');
  original.create({ overwrite: true });
  await original.write('conteudo');
  // De novo com o mesmo nome: a cópia anterior não pode impedir.
  await copiaComNome(original.uri, 'nota-2026-02-06.pdf');
  const uri = await copiaComNome(original.uri, 'nota-2026-02-06.pdf');
  expect(uri).toBe(new File(new Directory(Paths.cache, 'copias'), 'nota-2026-02-06.pdf').uri);
  expect(new File(uri).textSync()).toBe('conteudo');
  expect(original.exists).toBe(true);
});

it('sem conseguir copiar, devolve o original', async () => {
  const ausente = new File(Paths.document, 'nao-existe.pdf').uri;
  expect(await copiaComNome(ausente, 'nota.pdf')).toBe(ausente);
});

it('no iPhone, o tipo não vai junto: ele viraria uma segunda extensão no nome', async () => {
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
  await compartilharArquivo('file:///nota.jpg', 'image/jpeg');
  expect(Sharing.shareAsync).toHaveBeenLastCalledWith('file:///nota.jpg', {});
  jest.replaceProperty(Platform, 'OS', 'android');
  await compartilharArquivo('file:///nota.jpg', 'image/jpeg');
  expect(Sharing.shareAsync).toHaveBeenLastCalledWith('file:///nota.jpg', {
    mimeType: 'image/jpeg',
  });
  jest.restoreAllMocks();
});

it('avisa quando o aparelho não compartilha', async () => {
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(false);
  await expect(compartilharArquivo('file:///a.pdf', 'application/pdf')).rejects.toMatchObject({
    codigo: 'nao-suportado',
  });
});
