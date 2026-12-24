/**
 * Leva a nota e a mensagem ao compartilhamento do sistema. O app não envia nada sozinho e não sabe
 * se a pessoa concluiu o envio: "aberto" quer dizer só que a janela do sistema apareceu.
 */
import { ehErroPorto } from '@app/core';
import { Platform, Share } from 'react-native';
import { compartilharArquivo, copiarTexto } from '../compartilhar';

export interface ArquivoParaEnviar {
  readonly uri: string;
  readonly mime: string;
}

export interface PedidoDeEnvio {
  readonly mensagem: string;
  /** `null` quando não há arquivo da nota: vai só o texto. */
  readonly arquivo: ArquivoParaEnviar | null;
  /**
   * No Android o sistema leva só o arquivo, sem texto. Chamado depois da cópia e antes de abrir, para
   * a pessoa saber que precisa colar. Devolva `false` para desistir.
   */
  readonly confirmarColar: (mensagemCopiada: boolean) => Promise<boolean>;
}

export type SituacaoEnvio = 'aberto' | 'desistiu' | 'nao-suportado' | 'falhou';

export interface ResultadoEnvio {
  readonly situacao: SituacaoEnvio;
  readonly mensagemCopiada: boolean;
}

export const tentarCopiar = (texto: string): Promise<boolean> =>
  copiarTexto(texto).then(
    () => true,
    () => false,
  );

const motivo = (erro: unknown): SituacaoEnvio =>
  ehErroPorto(erro) && erro.codigo === 'nao-suportado' ? 'nao-suportado' : 'falhou';

export async function abrirEnvioDoArquivo(arquivo: ArquivoParaEnviar): Promise<SituacaoEnvio> {
  try {
    await compartilharArquivo(arquivo.uri, arquivo.mime);
    return 'aberto';
  } catch (erro) {
    return motivo(erro);
  }
}

export async function abrirEnvio(pedido: PedidoDeEnvio): Promise<ResultadoEnvio> {
  const { mensagem, arquivo, confirmarColar } = pedido;
  // Mesmo no iOS, alguns aplicativos ficam só com o arquivo e descartam o texto.
  const mensagemCopiada = await tentarCopiar(mensagem);
  if (arquivo !== null && Platform.OS !== 'ios') {
    if (!(await confirmarColar(mensagemCopiada))) return { situacao: 'desistiu', mensagemCopiada };
    return { situacao: await abrirEnvioDoArquivo(arquivo), mensagemCopiada };
  }
  try {
    await Share.share(
      arquivo === null ? { message: mensagem } : { message: mensagem, url: arquivo.uri },
    );
    return { situacao: 'aberto', mensagemCopiada };
  } catch (erro) {
    return { situacao: motivo(erro), mensagemCopiada };
  }
}
