/**
 * Consulta direta à página pública da Sefaz, sem chave e sem custo. Detalhes e limites em
 * docs/providers/sefaz-al.md.
 *
 * Não é uma API oficial. Só abre a nota que a pessoa escaneou, uma por toque, e não tenta passar por
 * captcha: se um dia houver, a resposta vira erro e a pessoa preenche à mão.
 */
import {
  falha,
  sucesso,
  type ConsultaNota,
  type ConsultaSefaz,
  type ErroProvedor,
  type NotaConsultada,
  type Resultado,
  type SiglaUf,
  type SinalCancelamento,
} from '@app/core';
import { conferirComChave } from '../comum/conferencia';
import { criarErro, erroDoHttp } from '../comum/erros';
import type { DependenciasAdaptador } from '../contrato';
import type { PedidoHttp } from '../http/cliente';
import { alagoas } from './alagoas';
import { lerPagina } from './pagina';

/** O que muda de um estado para outro. */
export interface EstadoSefaz {
  readonly nome: string;
  /** Pedido pelo endereço do QR. `null` quando o endereço não é o da página conhecida. */
  pedidoDoQr(urlQr: string): Pick<PedidoHttp, 'metodo' | 'url'> | null;
  pedidoDaChave(chave: string): Pick<PedidoHttp, 'metodo' | 'url' | 'corpo'>;
}

const ESTADOS: Readonly<Partial<Record<SiglaUf, EstadoSefaz>>> = { AL: alagoas };

const TEMPO_LIMITE_MS = 20_000;

type Resposta = Resultado<NotaConsultada, ErroProvedor>;

const erro = (codigo: ErroProvedor['codigo'], codigoOrigem: string | null = null): Resposta =>
  falha(criarErro('sefaz', codigo, { codigoOrigem, foiCobrada: false }));

export function criarConsultaSefaz({ http }: DependenciasAdaptador): ConsultaSefaz {
  const estadoDe = ({ tipo, uf }: ConsultaNota['nota']): EstadoSefaz | null =>
    tipo === 'nfce' ? (ESTADOS[uf] ?? null) : null;

  async function pedir(
    pedido: Pick<PedidoHttp, 'metodo' | 'url' | 'corpo'>,
    chavePedida: string,
    sinal: SinalCancelamento | undefined,
  ): Promise<Resposta> {
    const resposta = await http.enviar({
      ...pedido,
      cabecalhos: { Accept: 'text/html' },
      tempoLimiteMs: TEMPO_LIMITE_MS,
      ...(sinal && { sinal }),
    });
    if (!resposta.ok) return falha({ ...erroDoHttp('sefaz', resposta.erro), foiCobrada: false });
    const { status, texto } = resposta.valor;
    if (status >= 500) return erro('sefaz-indisponivel', `HTTP_${status}`);
    if (status !== 200) return erro('resposta-inesperada', `HTTP_${status}`);

    const lida = lerPagina(texto);
    if (lida.tipo === 'nao-encontrada') return erro('nota-nao-encontrada', 'NAO_ENCONTRADA');
    if (lida.tipo === 'recusada') return erro('codigo-recusado', 'CODIGO_RECUSADO');
    // Nota de outra pessoa não entra no rascunho, nem com aviso: aqui não há consulta paga a salvar.
    if (lida.tipo === 'ilegivel' || (lida.chave !== null && lida.chave !== chavePedida)) {
      return erro('resposta-inesperada', lida.tipo === 'ilegivel' ? 'PAGINA_MUDOU' : 'OUTRA_NOTA');
    }
    return sucesso(conferirComChave(lida.nota, chavePedida));
  }

  return {
    nomePara: (nota) => estadoDe(nota)?.nome ?? null,
    async consultar({ nota, urlQr }, { sinal } = {}) {
      const estado = estadoDe(nota);
      if (estado === null) return erro('nota-nao-aceita');
      const doQr = urlQr === null ? null : estado.pedidoDoQr(urlQr);
      if (doQr !== null) {
        const pelaPagina = await pedir(doQr, nota.chave, sinal);
        // Endereço do QR impresso errado é comum; a chave ainda pode abrir a nota. Não há cobrança.
        if (pelaPagina.ok || pelaPagina.erro.codigo !== 'codigo-recusado') return pelaPagina;
      }
      return pedir(estado.pedidoDaChave(nota.chave), nota.chave, sinal);
    },
  };
}
