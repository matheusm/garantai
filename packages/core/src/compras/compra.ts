import type { Conserto } from '../conserto/prazo';
import type { DataCivil } from '../datas/dataCivil';
import type { Garantia, Id } from '../garantia/garantia';
import type { ChaveAcesso } from '../nota/chave';

export type OrigemCompra = 'codigo' | 'provedor' | 'foto' | 'pdf' | 'manual';
export type TipoAnexo = 'foto' | 'pdf' | 'xml';

/** Maior arquivo aceito. As telas usam o número para explicar a recusa. */
export const LIMITE_ANEXO_MB = 25;
export const LIMITE_ANEXO_BYTES = LIMITE_ANEXO_MB * 1024 * 1024;

export interface Anexo {
  readonly id: Id;
  readonly tipo: TipoAnexo;
  /** Nome original, só para mostrar. Nunca monte caminho com ele. */
  readonly nome: string;
  readonly mime: string;
  readonly tamanhoBytes: number;
  /** Relativo à pasta de documentos: "anexos/<id>.pdf". O caminho absoluto muda no iOS. */
  readonly caminho: string;
  /** Instante em ISO 8601, UTC. */
  readonly criadoEm: string;
}

export interface Produto {
  readonly id: Id;
  readonly nome: string;
  readonly quantidade: number;
  /** Total pago neste item, em centavos. */
  readonly valorCentavos: number | null;
  readonly numeroSerie: string | null;
  readonly garantia: Garantia | null;
  readonly conserto: Conserto | null;
  /** Último dia em que a pessoa marcou "Está tudo funcionando". */
  readonly testadoEm: DataCivil | null;
}

/** Raiz do agregado: produtos e anexos são gravados e apagados junto com a compra. */
export interface Compra {
  readonly id: Id;
  readonly loja: string | null;
  readonly cnpjLoja: string | null;
  readonly dataCompra: DataCivil;
  readonly totalCentavos: number | null;
  readonly chaveNota: ChaveAcesso | null;
  /** Endereço do QR Code, sem alteração. Alguns provedores precisam dele. */
  readonly urlNota: string | null;
  readonly origem: OrigemCompra;
  readonly produtos: readonly Produto[];
  readonly anexos: readonly Anexo[];
  readonly criadaEm: string;
  readonly atualizadaEm: string;
}
