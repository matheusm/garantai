/** Traduz as falhas. O campo `error` da resposta não é lido: formato e valores não têm documento. */
import type { CodigoErroProvedor, ErroProvedor } from '@app/core';
import { criarErro, lerRetryAfter } from '../comum/erros';
import type { RespostaHttp } from '../http/cliente';
import type { IdVia } from './acesso';

const POR_STATUS: Readonly<Record<number, CodigoErroProvedor>> = {
  401: 'chave-recusada',
  403: 'chave-recusada',
  408: 'tempo-esgotado',
  // Endereço aceito, mas nenhum item extraído.
  422: 'nota-nao-encontrada',
  429: 'limite-atingido',
  504: 'tempo-esgotado',
};

/** Recusa feita no aparelho: nada saiu para a rede. */
export const erroAntesDaRede = (codigo: CodigoErroProvedor): ErroProvedor =>
  criarErro('nfparse', codigo, { podeRepetir: false, foiCobrada: false });

/**
 * Falha numa resposta 2xx. A tela mostra `codigoOrigem` como informado pela empresa, então ele só é
 * preenchido com o que veio dela.
 */
export const erroDoCorpo = (
  codigo: CodigoErroProvedor,
  codigoOrigem: string | null = null,
): ErroProvedor => criarErro('nfparse', codigo, { codigoOrigem });

/** Segundos até a cota voltar. Chega a um mês, mais do que `Retry-After` costuma trazer. */
function lerSegundosDaCota(valor: string | null): number | null {
  return valor !== null && /^\d{1,7}$/.test(valor.trim()) ? Number(valor.trim()) : null;
}

function erroDeLimite(resposta: RespostaHttp, via: IdVia): Partial<ErroProvedor> {
  return {
    // Na via direta, 429 é o limite do mês: tentar de novo agora não adianta.
    ...(via === 'direta' && { podeRepetir: false }),
    esperarSegundos:
      lerRetryAfter(resposta.cabecalho('Retry-After')) ??
      lerSegundosDaCota(resposta.cabecalho('x-ratelimit-requests-reset')),
  };
}

/** Só para status fora de 2xx. */
export function erroDoStatus(resposta: RespostaHttp, via: IdVia): ErroProvedor {
  const { status } = resposta;
  // O RapidAPI usa 403 também para quem não assinou a API, mesmo no plano grátis.
  const semAssinatura = via === 'rapidapi' && status === 403;
  const codigo = semAssinatura
    ? 'sem-acesso'
    : (POR_STATUS[status] ?? (status >= 500 ? 'provedor-indisponivel' : ('desconhecido' as const)));
  return criarErro('nfparse', codigo, {
    codigoOrigem: `HTTP_${status}`,
    // 400, 404 e parecidos: o mesmo pedido daria o mesmo erro.
    ...(codigo === 'desconhecido' && { podeRepetir: false }),
    ...(codigo === 'limite-atingido' && erroDeLimite(resposta, via)),
  });
}
