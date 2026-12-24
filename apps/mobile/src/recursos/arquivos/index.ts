/**
 * Escolher e fotografar arquivos. Devolve o que está em pasta temporária: passe para
 * `useServicos().anexos.guardar()` na hora. Lista vazia quer dizer que a pessoa desistiu.
 */
import { ErroPorto, type ArquivoRecebido } from '@app/core';
import { CameraView } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

const NOTAS = ['application/pdf', 'image/*', 'text/xml', 'application/xml'];

export async function escolherArquivos(
  opcoes: { readonly tipos?: readonly string[]; readonly varios?: boolean } = {},
): Promise<readonly ArquivoRecebido[]> {
  const escolha = await DocumentPicker.getDocumentAsync({
    type: [...(opcoes.tipos ?? NOTAS)],
    copyToCacheDirectory: true,
    multiple: opcoes.varios ?? true,
  });
  if (escolha.canceled) return [];
  return escolha.assets.map(({ uri, name, mimeType, size }) => ({
    uri,
    nome: name,
    mime: mimeType ?? null,
    tamanhoBytes: size ?? null,
  }));
}

const perguntarOrigem = (): Promise<'fotos' | 'arquivos' | null> =>
  new Promise((resolver) => {
    Alert.alert(
      'Onde está a nota?',
      undefined,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => resolver(null) },
        { text: 'Fotos', onPress: () => resolver('fotos') },
        { text: 'Arquivos', onPress: () => resolver('arquivos') },
      ],
      { cancelable: true, onDismiss: () => resolver(null) },
    );
  });

/** Foto ou PDF que já está no aparelho. No iPhone, a tela de arquivos não mostra as fotos. */
export async function escolherNota(
  opcoes: { readonly varios?: boolean } = {},
): Promise<readonly ArquivoRecebido[]> {
  const origem = await perguntarOrigem();
  if (origem === null) return [];
  return origem === 'fotos' ? escolherDaGaleria(opcoes) : escolherArquivos(opcoes);
}

export async function escolherDaGaleria(
  opcoes: { readonly varios?: boolean } = {},
): Promise<readonly ArquivoRecebido[]> {
  const escolha = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: opcoes.varios ?? true,
    quality: 0.8,
  });
  return doSeletorDeImagem(escolha);
}

/** Usa o scanner de documentos do sistema e, se ele não existir, a câmera comum. */
export async function fotografarNota(): Promise<readonly ArquivoRecebido[]> {
  if (CameraView.isDocumentScannerAvailable) {
    const paginas = await CameraView.scanDocumentAsync({ quality: 0.8 });
    return (paginas?.pages ?? []).map((uri, i) => foto(uri, i));
  }
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) throw new ErroPorto('permissao-negada', 'Câmera negada');
  return doSeletorDeImagem(
    await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 }),
  );
}

const foto = (uri: string, indice: number): ArquivoRecebido => ({
  uri,
  nome: `foto-${indice + 1}.jpg`,
  mime: 'image/jpeg',
  tamanhoBytes: null,
});

const doSeletorDeImagem = (escolha: ImagePicker.ImagePickerResult): readonly ArquivoRecebido[] =>
  (escolha.assets ?? []).map((imagem, i) => ({
    uri: imagem.uri,
    nome: imagem.fileName ?? foto(imagem.uri, i).nome,
    mime: imagem.mimeType ?? 'image/jpeg',
    tamanhoBytes: imagem.fileSize ?? null,
  }));
