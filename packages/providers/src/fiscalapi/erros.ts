/** Traduz as respostas de erro. Nenhuma mensagem do provedor segue adiante, só o código. */
import type { CodigoErroProvedor, ErroProvedor } from '@app/core';
import type { RespostaHttp } from '../http/cliente';
import { criarErro, lerRetryAfter } from '../comum/erros';
import { campo, lista, texto } from '../comum/leitura';

interface Traducao {
  readonly codigo: CodigoErroProvedor;
  /** Só quando o padrão de `criarErro` não serve. */
  readonly podeRepetir?: boolean;
}

/** Defeito nosso no pedido, ou rota que mudou: repetir dá no mesmo. */
const NAO_ADIANTA_REPETIR: Traducao = { codigo: 'desconhecido', podeRepetir: false };

const POR_CODIGO: ReadonlyMap<string, Traducao> = new Map<string, Traducao>([
  ['API_KEY_ERROR', { codigo: 'chave-recusada' }],
  ['CHAVE_INVALIDA', { codigo: 'codigo-recusado' }],
  ['PARAMETRO_AUSENTE', NAO_ADIANTA_REPETIR],
  ['SEM_PLANO', { codigo: 'sem-acesso' }],
  ['LIMITE_ATINGIDO', { codigo: 'sem-saldo' }],
  ['TERMS_UPDATE_REQUIRED', { codigo: 'sem-acesso' }],
  ['TIMEOUT', { codigo: 'tempo-esgotado' }],
]);

const POR_STATUS: Readonly<Record<number, Traducao>> = {
  401: { codigo: 'chave-recusada' },
  402: { codigo: 'sem-saldo' },
  // 403 sem API_KEY_ERROR é bloqueio de acesso, IP ou produto: a chave pode estar certa.
  403: { codigo: 'sem-acesso' },
  408: { codigo: 'tempo-esgotado' },
  429: { codigo: 'limite-atingido' },
  504: { codigo: 'tempo-esgotado' },
};

/** Só o formato de código da empresa, para nunca levar uma mensagem junto. */
function comoCodigo(valor: unknown): string | null {
  const lido = texto(valor);
  return lido !== null && /^[A-Z][A-Z_]{2,59}$/.test(lido) ? lido : null;
}

/**
 * Há três formatos: código em `title`, código em `error`, e a lista em `detail` do 422, sem código.
 * No 500, `title` varia e o código fica no fim de `type`.
 */
function lerCodigo(json: unknown): string | null {
  // Vem junto do 402 de quem nunca assinou, e explica melhor do que "sem saldo".
  if (campo(json, 'motivo') === 'SEM_PLANO') return 'SEM_PLANO';
  const urn = /^urn:fiscalapi:error:([a-z_]+)$/.exec(texto(campo(json, 'type')) ?? '');
  return (
    comoCodigo(campo(json, 'title')) ??
    comoCodigo(campo(json, 'error')) ??
    comoCodigo(urn?.[1]?.toUpperCase())
  );
}

function traduzir(codigo: string | null, status: number): Traducao {
  const conhecida = POR_CODIGO.get(codigo ?? '') ?? POR_STATUS[status];
  if (conhecida) return conhecida;
  return status >= 500 ? { codigo: 'provedor-indisponivel' } : NAO_ADIANTA_REPETIR;
}

/** Vazio no corpo em alguns erros; aí vale o do cabeçalho. Só o formato de identificador passa. */
function lerIdDoPedido({ json, cabecalho }: RespostaHttp): string | null {
  const valores = [campo(json, 'request_id'), cabecalho('X-Request-ID')];
  return valores.map(texto).find((id) => id !== null && /^[\w-]{8,64}$/.test(id)) ?? null;
}

export function erroDaResposta(resposta: RespostaHttp): ErroProvedor {
  const { status, json } = resposta;
  const origem = lerCodigo(json);
  // A empresa diz que esses erros não são cobrados. Página de erro sem o formato dela não prova isso.
  const veioDaEmpresa =
    origem !== null || (status === 422 && lista(campo(json, 'detail')) !== null);
  const { codigo, podeRepetir } = traduzir(origem, status);
  return criarErro('fiscalapi', codigo, {
    ...(podeRepetir !== undefined && { podeRepetir }),
    codigoOrigem: origem ?? `HTTP_${status}`,
    idDoPedido: lerIdDoPedido(resposta),
    foiCobrada: veioDaEmpresa ? false : null,
    esperarSegundos: lerRetryAfter(resposta.cabecalho('Retry-After')),
  });
}
