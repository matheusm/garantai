import { falha, sucesso, type Resultado, type SinalCancelamento } from '@app/core';

export type CorpoHttp =
  | { readonly tipo: 'json'; readonly valor: unknown }
  | { readonly tipo: 'formulario'; readonly campos: Readonly<Record<string, string>> };

export interface PedidoHttp {
  readonly metodo: 'GET' | 'POST';
  /** Sempre `https`. Não ponha credencial aqui: endereços aparecem em registros de acesso. */
  readonly url: string;
  readonly cabecalhos?: Readonly<Record<string, string>>;
  readonly corpo?: CorpoHttp;
  readonly tempoLimiteMs: number;
  readonly sinal?: SinalCancelamento;
}

export interface RespostaHttp {
  readonly status: number;
  /** Nome sem diferença entre maiúsculas e minúsculas. */
  cabecalho(nome: string): string | null;
  /** `undefined` quando o corpo não é JSON: página de erro, vazio ou cortado. */
  readonly json: unknown;
  /** Corpo como veio. Só para página da Sefaz: nunca mostre nem guarde, porque traz dados de quem comprou. */
  readonly texto: string;
}

export type ErroHttp =
  'cancelada' | 'tempo-esgotado' | 'sem-conexao' | 'endereco-inseguro' | 'resposta-grande-demais';

/** Resposta com status 4xx ou 5xx também é sucesso aqui: quem interpreta é o adaptador. */
export interface ClienteHttp {
  enviar(pedido: PedidoHttp): Promise<Resultado<RespostaHttp, ErroHttp>>;
}

/** Parte do `fetch` que usamos. */
export type Buscar = (
  url: string,
  opcoes: {
    readonly method: string;
    readonly headers: Record<string, string>;
    readonly body?: string;
    readonly signal: AbortSignal;
    readonly redirect: 'error';
    readonly credentials: 'omit';
  },
) => Promise<{
  readonly status: number;
  readonly headers: { get(nome: string): string | null };
  text(): Promise<string>;
}>;

export const TAMANHO_MAXIMO_RESPOSTA = 5_000_000;

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return undefined;
  }
}

function serializar(corpo: CorpoHttp): { readonly tipo: string; readonly texto: string } {
  if (corpo.tipo === 'json') {
    return { tipo: 'application/json', texto: JSON.stringify(corpo.valor) };
  }
  const texto = Object.entries(corpo.campos)
    .map(([nome, valor]) => `${encodeURIComponent(nome)}=${encodeURIComponent(valor)}`)
    .join('&');
  return { tipo: 'application/x-www-form-urlencoded', texto };
}

/**
 * Cliente comum dos provedores e da Sefaz. Não registra nada, não chama o `fetch` duas vezes (uma nova
 * tentativa pode ser cobrada; no Android, a repetição do próprio sistema é desligada em
 * `apps/mobile/plugins/redeAndroid.ts`) e recusa redirecionamento, para a credencial não seguir para outro site.
 */
export function criarClienteHttp(buscar: Buscar): ClienteHttp {
  return {
    async enviar(pedido) {
      if (!pedido.url.startsWith('https://')) return falha('endereco-inseguro');
      if (pedido.sinal?.aborted) return falha('cancelada');

      const controle = new AbortController();
      let motivo: 'cancelada' | 'tempo-esgotado' | null = null;
      const parar = (novo: 'cancelada' | 'tempo-esgotado') => {
        motivo ??= novo;
        controle.abort();
      };
      const aoCancelar = () => parar('cancelada');
      const relogio = setTimeout(() => parar('tempo-esgotado'), pedido.tempoLimiteMs);
      pedido.sinal?.addEventListener('abort', aoCancelar);

      try {
        const corpo = pedido.corpo && serializar(pedido.corpo);
        const resposta = await buscar(pedido.url, {
          method: pedido.metodo,
          headers: {
            Accept: 'application/json',
            ...(corpo && { 'Content-Type': corpo.tipo }),
            ...pedido.cabecalhos,
          },
          ...(corpo && { body: corpo.texto }),
          signal: controle.signal,
          redirect: 'error',
          // Sem cookies: o padrão do expo/fetch é enviar e guardar.
          credentials: 'omit',
        });
        const texto = await resposta.text();
        if (motivo !== null) return falha(motivo);
        if (texto.length > TAMANHO_MAXIMO_RESPOSTA) return falha('resposta-grande-demais');
        return sucesso({
          status: resposta.status,
          cabecalho: (nome) => resposta.headers.get(nome),
          json: lerJson(texto),
          texto,
        });
      } catch {
        // A mensagem original pode trazer o endereço completo, então não segue adiante.
        return falha(motivo ?? 'sem-conexao');
      } finally {
        clearTimeout(relogio);
        pedido.sinal?.removeEventListener('abort', aoCancelar);
      }
    },
  };
}
