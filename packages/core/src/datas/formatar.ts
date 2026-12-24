import { partesDaData, type DataCivil } from './dataCivil';

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

const nomeDoMes = (mes: number): string => MESES[mes - 1] ?? '';

/** "24/12/2026" */
export function formatarDataNumerica(data: DataCivil): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
}

/** "19 dez", para a data grande da tela de prazo, que mostra o ano em outra linha. */
export function formatarDiaMesCurto(data: DataCivil): string {
  const { mes, dia } = partesDaData(data);
  return `${dia} ${nomeDoMes(mes).slice(0, 3)}`;
}

/** "14 ago 2027" */
export const formatarDataCurta = (data: DataCivil): string =>
  `${formatarDiaMesCurto(data)} ${partesDaData(data).ano}`;

/** "6 de fevereiro"; no primeiro dia, "1º de março" */
export function formatarDiaMes(data: DataCivil): string {
  const { mes, dia } = partesDaData(data);
  return `${dia === 1 ? '1º' : dia} de ${nomeDoMes(mes)}`;
}

/** "6 de fevereiro de 2027" */
export function formatarDataLonga(data: DataCivil): string {
  return `${formatarDiaMes(data)} de ${partesDaData(data).ano}`;
}
