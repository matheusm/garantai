import type { CodigoErroProvedor, ErroProvedor, IdFonte } from '@app/core';
import type { ErroHttp } from '../http/cliente';

/** Erros em que tentar de novo pode dar certo. */
const PODE_REPETIR: ReadonlySet<CodigoErroProvedor> = new Set([
  'limite-atingido',
  'sefaz-indisponivel',
  'provedor-indisponivel',
  'tempo-esgotado',
  'sem-internet',
  'cancelada-pela-pessoa',
  'desconhecido',
]);

type Detalhes = Partial<Omit<ErroProvedor, 'provedor' | 'codigo'>>;

/** Detalhe que o provedor não informou fica `null`: "não sei" é diferente de "não cobrou". */
export function criarErro(
  provedor: IdFonte,
  codigo: CodigoErroProvedor,
  detalhes: Detalhes = {},
): ErroProvedor {
  return {
    provedor,
    codigo,
    codigoOrigem: null,
    idDoPedido: null,
    podeRepetir: PODE_REPETIR.has(codigo),
    foiCobrada: null,
    esperarSegundos: null,
    ...detalhes,
  };
}

const DO_HTTP: Readonly<Record<ErroHttp, CodigoErroProvedor>> = {
  cancelada: 'cancelada-pela-pessoa',
  'tempo-esgotado': 'tempo-esgotado',
  'sem-conexao': 'sem-internet',
  'endereco-inseguro': 'desconhecido',
  'resposta-grande-demais': 'resposta-inesperada',
};

/**
 * `foiCobrada` fica nulo em todos, inclusive sem conexão: a queda pode ter vindo depois do envio, e o
 * `fetch` não diz em que momento foi. O provedor pode ter cobrado.
 */
export const erroDoHttp = (provedor: IdFonte, erro: ErroHttp): ErroProvedor =>
  criarErro(provedor, DO_HTTP[erro]);

/** Lê `Retry-After` em segundos. Data ou valor estranho vira `null`. */
export function lerRetryAfter(valor: string | null): number | null {
  return valor !== null && /^\d{1,6}$/.test(valor.trim()) ? Number(valor.trim()) : null;
}
