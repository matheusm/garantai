import { diasEntre, somarDias, somarMeses, type DataCivil } from '../datas/dataCivil';

export type Id = string;

/** Garantia estendida: meses a mais no fim, ou a data final escrita na apólice. */
export type GarantiaEstendida =
  | { readonly tipo: 'meses'; readonly meses: number }
  | { readonly tipo: 'ate'; readonly fim: DataCivil };

export interface PrazoGarantia {
  /** Prazo que a pessoa leu no certificado ou no manual. O app não confirma esse número. */
  readonly meses: number;
  readonly estendida: GarantiaEstendida | null;
}

export interface Garantia extends PrazoGarantia {
  readonly id: Id;
  /** Primeiro dia da contagem: a entrega ou, sem ela, a compra. */
  readonly inicio: DataCivil;
}

export type EstadoGarantia = 'ativa' | 'ultimo-dia' | 'vencida';

export interface SituacaoGarantia {
  readonly fim: DataCivil;
  /** Zero no último dia; negativo depois de vencer. */
  readonly diasRestantes: number;
  readonly estado: EstadoGarantia;
}

export const MESES_MAXIMO = 600;

export const mesesValidos = (meses: number): boolean =>
  Number.isInteger(meses) && meses >= 1 && meses <= MESES_MAXIMO;

/** Último dia coberto. Os meses da estendida somam aos do fabricante antes de contar. */
export function fimDaGarantia(garantia: Omit<Garantia, 'id'>): DataCivil {
  const { inicio, meses, estendida } = garantia;
  if (estendida?.tipo === 'meses') return somarMeses(inicio, meses + estendida.meses);
  const fim = somarMeses(inicio, meses);
  return estendida?.tipo === 'ate' && estendida.fim > fim ? estendida.fim : fim;
}

export function situacaoDoPrazo(fim: DataCivil, hoje: DataCivil): SituacaoGarantia {
  const diasRestantes = diasEntre(hoje, fim);
  const estado = diasRestantes > 0 ? 'ativa' : diasRestantes === 0 ? 'ultimo-dia' : 'vencida';
  return { fim, diasRestantes, estado };
}

export const situacaoDaGarantia = (
  garantia: Omit<Garantia, 'id'>,
  hoje: DataCivil,
): SituacaoGarantia => situacaoDoPrazo(fimDaGarantia(garantia), hoje);

/** "234 dias", "1 dia", "Último dia" ou "Vencida". */
export function textoDiasRestantes({ estado, diasRestantes }: SituacaoGarantia): string {
  if (estado === 'vencida') return 'Vencida';
  if (estado === 'ultimo-dia') return 'Último dia';
  return diasRestantes === 1 ? '1 dia' : `${diasRestantes} dias`;
}

export type TipoDeBem = 'duravel' | 'nao-duravel';

/**
 * Garantia legal para defeito aparente: 90 dias (bem durável) ou 30 dias (não durável), contados da
 * entrega. Código de Defesa do Consumidor, art. 26. Defeito oculto conta de outro jeito.
 */
export const fimDaGarantiaLegal = (entrega: DataCivil, bem: TipoDeBem): DataCivil =>
  somarDias(entrega, bem === 'duravel' ? 90 : 30);

export interface EntradaCalculadora {
  readonly entrega: DataCivil;
  readonly bem: TipoDeBem;
  readonly fabricante: { readonly inicio: DataCivil; readonly meses: number } | null;
  readonly estendida: { readonly inicio: DataCivil; readonly fim: DataCivil } | null;
  readonly hoje: DataCivil;
}

export interface ResultadoCalculadora {
  readonly legal: SituacaoGarantia;
  readonly fabricante: SituacaoGarantia | null;
  readonly estendida: SituacaoGarantia | null;
  /**
   * Fim se o prazo legal só começar depois do prazo do fabricante. A lei não detalha essa conta, mas
   * há decisões do STJ (AgInt no REsp 2.016.080) e do TJDFT nesse sentido. Mostre como possibilidade,
   * nunca como data garantida.
   */
  readonly possivelLegalDepoisDoFabricante: DataCivil | null;
}

export type ErroCalculadora = 'meses-invalidos' | 'fim-antes-do-inicio';

export function errosDaCalculadora(entrada: EntradaCalculadora): readonly ErroCalculadora[] {
  const erros: ErroCalculadora[] = [];
  if (entrada.fabricante && !mesesValidos(entrada.fabricante.meses)) erros.push('meses-invalidos');
  if (entrada.estendida && entrada.estendida.fim < entrada.estendida.inicio) {
    erros.push('fim-antes-do-inicio');
  }
  return erros;
}

/** Mesma conta no site e no app. Confira `errosDaCalculadora` antes. */
export function calcularGarantias(entrada: EntradaCalculadora): ResultadoCalculadora {
  const { entrega, bem, fabricante, estendida, hoje } = entrada;
  const fimFabricante = fabricante ? somarMeses(fabricante.inicio, fabricante.meses) : null;
  return {
    legal: situacaoDoPrazo(fimDaGarantiaLegal(entrega, bem), hoje),
    fabricante: fimFabricante ? situacaoDoPrazo(fimFabricante, hoje) : null,
    estendida: estendida ? situacaoDoPrazo(estendida.fim, hoje) : null,
    possivelLegalDepoisDoFabricante: fimFabricante ? fimDaGarantiaLegal(fimFabricante, bem) : null,
  };
}
