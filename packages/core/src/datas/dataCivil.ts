/**
 * Data civil: um dia do calendário, sem hora e sem fuso, no formato "AAAA-MM-DD".
 * Comparar com `<` e `>` funciona, porque a ordem do texto é a ordem do calendário.
 */
declare const marcaData: unique symbol;
export type DataCivil = string & { readonly [marcaData]: true };

export interface PartesData {
  readonly ano: number;
  readonly mes: number;
  readonly dia: number;
}

/** Relógio de parede do aparelho: o dia local e os minutos desde a meia-noite. */
export interface MomentoLocal {
  readonly data: DataCivil;
  readonly minutos: number;
}

const MS_POR_DIA = 86_400_000;

export const anoBissexto = (ano: number): boolean =>
  (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;

export function diasNoMes(ano: number, mes: number): number {
  if (mes === 2) return anoBissexto(ano) ? 29 : 28;
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

/** Devolve `null` se o dia não existe no calendário (31/02, por exemplo). */
export function criarData(ano: number, mes: number, dia: number): DataCivil | null {
  if (![ano, mes, dia].every(Number.isInteger)) return null;
  if (ano < 1900 || ano > 9999 || mes < 1 || mes > 12) return null;
  if (dia < 1 || dia > diasNoMes(ano, mes)) return null;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}` as DataCivil;
}

/**
 * Lê "AAAA-MM-DD" ou "DD/MM/AAAA", com ou sem hora e fuso depois.
 * O dia é o que está escrito: nunca converte para UTC, para não deslocar a data da compra.
 */
export function lerData(texto: string | null | undefined): DataCivil | null {
  const t = (texto ?? '').trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(t);
  if (iso) return criarData(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:$|\s)/.exec(t);
  if (br) return criarData(Number(br[3]), Number(br[2]), Number(br[1]));
  return null;
}

/** Para constantes e testes. Lança erro se a data for inválida. */
export function dataCivil(texto: string): DataCivil {
  const data = lerData(texto);
  if (data === null) throw new RangeError(`Data inválida: ${texto}`);
  return data;
}

export function partesDaData(data: DataCivil): PartesData {
  return {
    ano: Number(data.slice(0, 4)),
    mes: Number(data.slice(5, 7)),
    dia: Number(data.slice(8, 10)),
  };
}

/** Número de dias desde 1970-01-01. Usa UTC só como contador, então horário de verão não interfere. */
function numeroDoDia(data: DataCivil): number {
  const { ano, mes, dia } = partesDaData(data);
  return Date.UTC(ano, mes - 1, dia) / MS_POR_DIA;
}

export function somarDias(data: DataCivil, dias: number): DataCivil {
  if (!Number.isInteger(dias)) throw new RangeError('Quantidade de dias precisa ser inteira');
  const d = new Date((numeroDoDia(data) + dias) * MS_POR_DIA);
  const resultado = criarData(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  if (resultado === null) throw new RangeError('Data fora do intervalo aceito');
  return resultado;
}

/** Dias de `inicio` até `fim`. Negativo se `fim` vier antes. O dia inicial não conta. */
export const diasEntre = (inicio: DataCivil, fim: DataCivil): number =>
  numeroDoDia(fim) - numeroDoDia(inicio);

/**
 * Soma meses pela regra do Código Civil, art. 132, § 3º: o prazo termina no dia de igual número ou,
 * se ele não existir no mês, no dia seguinte. 31 de janeiro mais 1 mês é 1º de março.
 *
 * Some todos os meses de uma vez: somar em etapas a partir de um resultado ajustado muda a data.
 */
export function somarMeses(data: DataCivil, meses: number): DataCivil {
  if (!Number.isInteger(meses)) throw new RangeError('Quantidade de meses precisa ser inteira');
  const { ano, mes, dia } = partesDaData(data);
  const indice = ano * 12 + (mes - 1) + meses;
  const anoFinal = Math.floor(indice / 12);
  const mesFinal = indice - anoFinal * 12 + 1;
  const exata = criarData(anoFinal, mesFinal, dia);
  if (exata !== null) return exata;
  const ultimo = criarData(anoFinal, mesFinal, diasNoMes(anoFinal, mesFinal));
  if (ultimo === null) throw new RangeError('Data fora do intervalo aceito');
  return somarDias(ultimo, 1);
}

/** Converte o relógio do aparelho para dia e hora locais. É o único ponto que olha o fuso. */
export function momentoLocal(instante: Date): MomentoLocal {
  const data = criarData(instante.getFullYear(), instante.getMonth() + 1, instante.getDate());
  if (data === null) throw new RangeError('Relógio do aparelho fora do intervalo aceito');
  return { data, minutos: instante.getHours() * 60 + instante.getMinutes() };
}

/** Caminho de volta: o instante em que o aparelho mostra esse dia e essa hora. */
export function instanteLocal(momento: MomentoLocal): Date {
  const { ano, mes, dia } = partesDaData(momento.data);
  return new Date(ano, mes - 1, dia, Math.floor(momento.minutos / 60), momento.minutos % 60);
}
