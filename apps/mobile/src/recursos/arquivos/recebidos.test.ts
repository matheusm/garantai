import { renderHook } from '@testing-library/react-native';
import {
  useIncomingShare,
  type ResolvedSharePayload,
  type UseIncomingShareResult,
} from 'expo-sharing';
import { separarRecebidos, useArquivosRecebidos } from './recebidos';

jest.mock('expo-sharing', () => ({ useIncomingShare: jest.fn() }));

const pdf: ResolvedSharePayload = {
  value: 'file:///cache/nota.pdf',
  shareType: 'file',
  mimeType: 'text/plain',
  contentUri: 'file:///cache/nota.pdf',
  contentType: 'file',
  contentMimeType: null,
  originalName: 'nota.pdf',
  contentSize: 10,
};
const texto: ResolvedSharePayload = {
  ...pdf,
  value: 'oi',
  shareType: 'text',
  contentUri: null,
  contentType: 'text',
};
const site: ResolvedSharePayload = { ...pdf, shareType: 'url', contentType: 'website' };

const simular = (mudancas: Partial<UseIncomingShareResult>) =>
  jest.mocked(useIncomingShare).mockReturnValue({
    sharedPayloads: [],
    resolvedSharedPayloads: [],
    clearSharedPayloads: jest.fn(),
    isResolving: false,
    error: null,
    refreshSharePayloads: jest.fn(),
    ...mudancas,
  });

it('separa arquivo de texto e de endereço de site', () => {
  expect(separarRecebidos([pdf, texto, site])).toEqual({
    arquivos: [{ uri: pdf.contentUri, nome: 'nota.pdf', mime: null, tamanhoBytes: 10 }],
    semArquivo: 2,
  });
});

it('não diz que está vazio antes de o Expo começar a ler', async () => {
  simular({ sharedPayloads: [pdf] });
  const { result, rerender } = await renderHook(() => useArquivosRecebidos());
  expect(result.current.estado).toBe('lendo');
  simular({ sharedPayloads: [pdf], isResolving: true });
  await rerender(undefined);
  expect(result.current.estado).toBe('lendo');
  simular({ sharedPayloads: [pdf], resolvedSharedPayloads: [pdf] });
  await rerender(undefined);
  expect(result.current.estado).toBe('pronto');
  // Leu e não veio nada: é falha, não espera sem fim.
  simular({ sharedPayloads: [pdf] });
  await rerender(undefined);
  expect(result.current.estado).toBe('erro');
});

it('separa vazio de erro', async () => {
  simular({});
  const { result, rerender } = await renderHook(() => useArquivosRecebidos());
  expect(result.current.estado).toBe('vazio');
  simular({ sharedPayloads: [pdf], error: new Error('x') });
  await rerender(undefined);
  expect(result.current.estado).toBe('erro');
});
