/**
 * Arquivos que chegaram pelo menu Compartilhar. A API do Expo é experimental, por isso fica atrás
 * desta interface. Copie os arquivos antes de chamar `limpar`: ele apaga os originais.
 */
import type { ArquivoRecebido } from '@app/core';
import { useIncomingShare, type ResolvedSharePayload } from 'expo-sharing';
import { useMemo, useState } from 'react';

export interface Recebidos {
  readonly arquivos: readonly ArquivoRecebido[];
  /** Quantos itens não são arquivo, como texto ou endereço de site. */
  readonly semArquivo: number;
}

export type EstadoRecebidos =
  | { readonly estado: 'lendo' }
  | { readonly estado: 'vazio' }
  | { readonly estado: 'erro' }
  | { readonly estado: 'pronto'; readonly recebidos: Recebidos };

const TIPOS_COM_ARQUIVO: readonly unknown[] = ['file', 'image', 'audio', 'video'];

export function separarRecebidos(itens: readonly ResolvedSharePayload[]): Recebidos {
  const arquivos = itens.flatMap((item): ArquivoRecebido[] => {
    const { contentUri, contentType, contentMimeType, mimeType, originalName, contentSize } = item;
    if (contentUri === null || !TIPOS_COM_ARQUIVO.includes(contentType)) return [];
    // "text/plain" é o valor padrão do Expo quando o tipo é desconhecido.
    const declarado = mimeType === 'text/plain' ? null : (mimeType ?? null);
    return [
      {
        uri: contentUri,
        nome: originalName ?? 'arquivo',
        mime: contentMimeType ?? declarado,
        tamanhoBytes: contentSize,
      },
    ];
  });
  return { arquivos, semArquivo: itens.length - arquivos.length };
}

export function useArquivosRecebidos(): EstadoRecebidos & { readonly limpar: () => void } {
  const share = useIncomingShare();
  const { sharedPayloads, resolvedSharedPayloads, isResolving, error } = share;
  // No primeiro desenho o Expo ainda não começou a ler, e isso não pode parecer "terminou vazio".
  const [comecou, setComecou] = useState(false);
  if (isResolving && !comecou) setComecou(true);
  const recebidos = useMemo(
    () => separarRecebidos(resolvedSharedPayloads),
    [resolvedSharedPayloads],
  );
  const limpar = share.clearSharedPayloads;

  if (error !== null) return { estado: 'erro', limpar };
  if (resolvedSharedPayloads.length > 0) return { estado: 'pronto', recebidos, limpar };
  // O `?.` cobre o app aberto sem o módulo de recebimento, como no Expo Go.
  const esperando = (sharedPayloads?.length ?? 0) > 0;
  if (isResolving || (esperando && !comecou)) return { estado: 'lendo', limpar };
  return { estado: esperando ? 'erro' : 'vazio', limpar };
}
