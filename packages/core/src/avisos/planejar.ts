import type { Conserto } from '../conserto/prazo';
import { PRAZO_CONSERTO_DIAS } from '../conserto/prazo';
import { diasEntre, somarDias, type DataCivil, type MomentoLocal } from '../datas/dataCivil';
import { fimDaGarantia, type Garantia, type Id } from '../garantia/garantia';

/** Dias antes do fim da garantia, do primeiro ao último aviso. */
export const MARCOS_AVISO = [45, 30, 10] as const;
export type MarcoAviso = (typeof MARCOS_AVISO)[number];

/** 10h no horário do aparelho. */
export const MINUTOS_DO_AVISO = 10 * 60;

/** O iOS guarda só os 64 avisos mais próximos e descarta o resto. */
export const LIMITE_AVISOS_IOS = 64;
/** Teto usado nas duas plataformas, com folga. */
export const LIMITE_AVISOS_PADRAO = 50;

export interface AvisoPlanejado {
  /** Estável para o mesmo prazo. Se a data final mudar, o id muda e o aviso antigo é cancelado. */
  readonly id: string;
  readonly tipo: 'garantia' | 'conserto';
  readonly produtoId: Id;
  readonly quando: MomentoLocal | 'agora';
  /** Garantia: dias que faltam quando o aviso aparece. Conserto: tamanho do prazo que passou. */
  readonly dias: number;
  /** Último dia da garantia ou do prazo de conserto. */
  readonly fim: DataCivil;
}

const jaPassou = (momento: MomentoLocal, agora: MomentoLocal): boolean =>
  momento.data < agora.data || (momento.data === agora.data && momento.minutos <= agora.minutos);

/**
 * Avisos de uma garantia. Nunca agenda no passado. Se um marco já passou sem ter sido agendado (a
 * nota foi guardada com menos de 45 dias, por exemplo), cria um único aviso imediato.
 *
 * `registrados` são os ids já entregues ao sistema. Sem isso, o imediato se repetiria a cada abertura.
 */
export function planejarAvisosGarantia(
  produtoId: Id,
  garantia: Garantia,
  agora: MomentoLocal,
  registrados: ReadonlySet<string>,
): readonly AvisoPlanejado[] {
  const fim = fimDaGarantia(garantia);
  if (fim < agora.data) return [];

  const futuros: AvisoPlanejado[] = [];
  let ultimoPassado: AvisoPlanejado | null = null;
  for (const marco of MARCOS_AVISO) {
    const quando = { data: somarDias(fim, -marco), minutos: MINUTOS_DO_AVISO };
    const base = {
      id: `garantia:${garantia.id}:${fim}:${marco}`,
      tipo: 'garantia' as const,
      produtoId,
      fim,
    };
    if (jaPassou(quando, agora)) {
      ultimoPassado = { ...base, quando: 'agora', dias: diasEntre(agora.data, fim) };
    } else {
      futuros.push({ ...base, quando, dias: marco });
    }
  }
  return ultimoPassado && !registrados.has(ultimoPassado.id)
    ? [ultimoPassado, ...futuros]
    : futuros;
}

/** Um aviso no dia seguinte ao fim do prazo de conserto, contado do pedido. */
export function planejarAvisoConserto(
  produtoId: Id,
  conserto: Conserto,
  agora: MomentoLocal,
  registrados: ReadonlySet<string>,
): readonly AvisoPlanejado[] {
  if (conserto.resolvidoEm !== null) return [];
  const dias = conserto.prazoCombinadoDias ?? PRAZO_CONSERTO_DIAS;
  const fim = somarDias(conserto.pedidoEm, dias);
  const id = `conserto:${produtoId}:${conserto.pedidoEm}:${dias}`;
  const quando = { data: somarDias(fim, 1), minutos: MINUTOS_DO_AVISO };
  const base = { id, tipo: 'conserto' as const, produtoId, dias, fim };
  if (!jaPassou(quando, agora)) return [{ ...base, quando }];
  return registrados.has(id) ? [] : [{ ...base, quando: 'agora' }];
}

const ordem = ({ quando }: AvisoPlanejado): string =>
  quando === 'agora' ? '' : `${quando.data}:${String(quando.minutos).padStart(4, '0')}`;

/** Os mais próximos primeiro, dentro do limite. O limite nunca passa de 64. */
export function selecionarProximosAvisos(
  avisos: readonly AvisoPlanejado[],
  limite: number = LIMITE_AVISOS_PADRAO,
): readonly AvisoPlanejado[] {
  const teto = Math.max(0, Math.min(Math.floor(limite), LIMITE_AVISOS_IOS));
  return [...avisos]
    .sort((a, b) => {
      const [oa, ob] = [ordem(a), ordem(b)];
      if (oa !== ob) return oa < ob ? -1 : 1;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })
    .slice(0, teto);
}
