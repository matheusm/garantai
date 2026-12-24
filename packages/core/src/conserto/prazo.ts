/**
 * Prazo de conserto do art. 18 do Código de Defesa do Consumidor. A conta informa datas; não decide
 * se a pessoa tem ou não um direito. Fontes de cada exceção em docs/seo-plan.md, seções 3.2 e 5.
 */
import { falha, sucesso, type Resultado } from '../comum/resultado';
import { diasEntre, somarDias, type DataCivil } from '../datas/dataCivil';

export const PRAZO_CONSERTO_DIAS = 30;
export const PRAZO_COMBINADO_MINIMO = 7;
export const PRAZO_COMBINADO_MAXIMO = 180;

export interface Conserto {
  /** Primeira reclamação que a pessoa consegue provar. */
  readonly pedidoEm: DataCivil;
  /** Entrada na assistência, quando for outro dia. */
  readonly entregueEm: DataCivil | null;
  /** Só quando houve acordo por escrito. */
  readonly prazoCombinadoDias: number | null;
  readonly resolvidoEm: DataCivil | null;
  readonly protocolo: string | null;
  readonly defeito: string | null;
}

export interface ContagemConserto {
  readonly marco: 'reclamacao' | 'entrega';
  readonly inicio: DataCivil;
  /** O dia inicial é o dia zero. Para de contar no dia da solução. */
  readonly dia: number;
  readonly completaEm: DataCivil;
  readonly estado: 'correndo' | 'ultimo-dia' | 'passou';
}

export interface PrazoConserto {
  readonly prazoDias: number;
  readonly combinado: boolean;
  readonly resolvido: boolean;
  /** Uma ou duas contas: a lei não detalha o dia inicial, então mostre todas. */
  readonly contagens: readonly [ContagemConserto, ...ContagemConserto[]];
}

export type ErroConserto =
  | 'data-no-futuro'
  | 'entrega-antes-do-pedido'
  | 'solucao-antes-do-pedido'
  | 'solucao-antes-da-entrega'
  | 'prazo-fora-da-faixa';

type DatasConserto = Pick<
  Conserto,
  'pedidoEm' | 'entregueEm' | 'prazoCombinadoDias' | 'resolvidoEm'
>;

function contar(
  marco: ContagemConserto['marco'],
  inicio: DataCivil,
  ate: DataCivil,
  prazo: number,
): ContagemConserto {
  const dia = Math.max(0, diasEntre(inicio, ate));
  const estado = dia > prazo ? 'passou' : dia === prazo ? 'ultimo-dia' : 'correndo';
  return { marco, inicio, dia, completaEm: somarDias(inicio, prazo), estado };
}

export function calcularPrazoConserto(
  conserto: DatasConserto,
  hoje: DataCivil,
): Resultado<PrazoConserto, ErroConserto> {
  const { pedidoEm, entregueEm, prazoCombinadoDias, resolvidoEm } = conserto;
  if ([pedidoEm, entregueEm, resolvidoEm].some((data) => data !== null && data > hoje)) {
    return falha('data-no-futuro');
  }
  if (entregueEm !== null && entregueEm < pedidoEm) return falha('entrega-antes-do-pedido');
  if (resolvidoEm !== null && resolvidoEm < pedidoEm) return falha('solucao-antes-do-pedido');
  if (resolvidoEm !== null && entregueEm !== null && resolvidoEm < entregueEm) {
    return falha('solucao-antes-da-entrega');
  }
  if (
    prazoCombinadoDias !== null &&
    (!Number.isInteger(prazoCombinadoDias) ||
      prazoCombinadoDias < PRAZO_COMBINADO_MINIMO ||
      prazoCombinadoDias > PRAZO_COMBINADO_MAXIMO)
  ) {
    return falha('prazo-fora-da-faixa');
  }

  const prazoDias = prazoCombinadoDias ?? PRAZO_CONSERTO_DIAS;
  const ate = resolvidoEm ?? hoje;
  const principal = contar('reclamacao', pedidoEm, ate, prazoDias);
  const temOutraData = entregueEm !== null && entregueEm !== pedidoEm;
  return sucesso({
    prazoDias,
    combinado: prazoCombinadoDias !== null,
    resolvido: resolvidoEm !== null,
    contagens: temOutraData
      ? [principal, contar('entrega', entregueEm, ate, prazoDias)]
      : [principal],
  });
}
