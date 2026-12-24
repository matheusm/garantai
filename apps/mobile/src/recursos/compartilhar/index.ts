/** Saídas do app. Nada é enviado sozinho: o sistema abre e a pessoa decide. */
import { ErroPorto } from '@app/core';
import * as Clipboard from 'expo-clipboard';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export async function copiarTexto(texto: string): Promise<void> {
  await Clipboard.setStringAsync(texto);
}

/**
 * O arquivo guardado tem um código como nome. Quem recebe vê esta cópia, com um nome que dá para
 * reconhecer. Ela fica na pasta temporária porque o outro app pode demorar a ler; a abertura do app
 * apaga as antigas. Sem espaço para copiar, sai o original.
 */
export async function copiaComNome(uri: string, nome: string): Promise<string> {
  try {
    const pasta = new Directory(Paths.cache, 'copias');
    pasta.create({ intermediates: true, idempotent: true });
    const copia = new File(pasta, nome);
    await new File(uri).copy(copia, { overwrite: true });
    return copia.uri;
  } catch {
    return uri;
  }
}

/** Um arquivo por vez. O sistema não informa se a pessoa concluiu o envio. */
export async function compartilharArquivo(uri: string, mime: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new ErroPorto('nao-suportado', 'Compartilhar não está disponível');
  }
  // O iPhone descobre o tipo pela extensão. Informado, o tipo viraria "nota.jpg.jpeg".
  await Sharing.shareAsync(uri, Platform.OS === 'android' ? { mimeType: mime } : {});
}

/** Mostra o arquivo no visualizador do sistema ou, se não houver, abre o compartilhamento. */
export async function abrirArquivo(uri: string, mime: string): Promise<void> {
  const arquivo = new File(uri);
  if (!arquivo.exists) throw new ErroPorto('arquivo-ausente', 'Arquivo não existe mais');
  if (await arquivo.canPreview()) await arquivo.preview();
  else await compartilharArquivo(uri, mime);
}
