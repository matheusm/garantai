import { CameraView } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { escolherArquivos, escolherNota, fotografarNota } from './index';

jest.mock('expo-camera', () => ({
  CameraView: { isDocumentScannerAvailable: true, scanDocumentAsync: jest.fn() },
}));
jest.mock('expo-document-picker');
jest.mock('expo-image-picker');

const scanner = jest.mocked(CameraView.scanDocumentAsync);

it('desistir devolve lista vazia', async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({ canceled: true, assets: null });
  expect(await escolherArquivos()).toEqual([]);
  scanner.mockResolvedValue(null);
  expect(await fotografarNota()).toEqual([]);
});

it('entrega cada página fotografada como um arquivo', async () => {
  scanner.mockResolvedValue({ pages: ['file:///a.jpg', 'file:///b.jpg'] });
  expect(await fotografarNota()).toMatchObject([
    { uri: 'file:///a.jpg', nome: 'foto-1.jpg', mime: 'image/jpeg' },
    { uri: 'file:///b.jpg', nome: 'foto-2.jpg' },
  ]);
});

it('usa a câmera comum quando não há scanner e respeita a recusa', async () => {
  jest.replaceProperty(CameraView, 'isDocumentScannerAvailable', false);
  jest
    .mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({ granted: false } as ImagePicker.CameraPermissionResponse);
  await expect(fotografarNota()).rejects.toMatchObject({ codigo: 'permissao-negada' });
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
});

it('pergunta de onde vem a nota: fotos, arquivos ou nenhum', async () => {
  const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const escolher = (texto: string) => {
    const pedido = escolherNota({ varios: false });
    const botoes = alerta.mock.calls.at(-1)?.[2];
    botoes?.find((botao) => botao.text === texto)?.onPress?.();
    return pedido;
  };
  const asset = { uri: 'file:///f.jpg', fileName: 'f.jpg', mimeType: 'image/jpeg', fileSize: 9 };
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue({ canceled: false, assets: [asset] } as never);
  expect(await escolher('Fotos')).toMatchObject([{ uri: 'file:///f.jpg' }]);
  expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
    expect.objectContaining({ allowsMultipleSelection: false }),
  );
  jest.mocked(DocumentPicker.getDocumentAsync).mockClear();
  await escolher('Arquivos');
  expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledTimes(1);
  expect(await escolher('Cancelar')).toEqual([]);
  // No Android, tocar fora fecha sem botão.
  const fechado = escolherNota();
  alerta.mock.calls.at(-1)?.[3]?.onDismiss?.();
  expect(await fechado).toEqual([]);
});
