import { lerCodigo, type CofreChaves, type ConsultaNota } from '@app/core';
import { DESCRICOES_PROVEDORES, type DescricaoProvedor } from '@app/providers';

export type ProvedoresComChave =
  | { readonly estado: 'carregando' }
  | { readonly estado: 'erro' }
  | { readonly estado: 'pronto'; readonly provedores: readonly DescricaoProvedor[] };

/** Só diz quem tem chave. O segredo não sai daqui e é lido de novo na hora da consulta. */
export async function lerProvedoresComChave(cofre: CofreChaves): Promise<ProvedoresComChave> {
  const leituras = await Promise.allSettled(DESCRICOES_PROVEDORES.map(({ id }) => cofre.ler(id)));
  const provedores = DESCRICOES_PROVEDORES.filter((_, i) => {
    const leitura = leituras[i];
    return leitura?.status === 'fulfilled' && leitura.value !== null;
  });
  const falhou = leituras.some(({ status }) => status === 'rejected');
  return provedores.length === 0 && falhou ? { estado: 'erro' } : { estado: 'pronto', provedores };
}

function ehDoGoverno(urlQr: string): boolean {
  const lido = lerCodigo(urlQr);
  return lido.ok && lido.valor.siteOficial;
}

/** Por que este provedor não serve para esta nota, ou `null` se serve. Evita um pedido inútil. */
export function motivoParaNaoUsar(
  provedor: DescricaoProvedor,
  { nota, urlQr }: ConsultaNota,
): string | null {
  if (!provedor.modelos.includes(nota.tipo)) {
    return `A ${provedor.nome} não consulta este tipo de nota.`;
  }
  if (provedor.precisaDoQr && urlQr === null) {
    return `A ${provedor.nome} precisa do QR Code da nota, e só temos a chave de acesso.`;
  }
  if (provedor.precisaDoQr && urlQr !== null && !ehDoGoverno(urlQr)) {
    return `O endereço do QR Code desta nota não é de um site do governo, então o app não o envia para a ${provedor.nome}. Confira a nota. Você pode preencher à mão.`;
  }
  return null;
}
