import { dataCivil, formatarDataLonga, formatarDataNumerica } from '@app/core';

/** O dia no Brasil. Em UTC, uma data com hora poderia cair no dia vizinho. */
const diaNoBrasil = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/** Dia em que o texto foi conferido: "24 de dezembro de 2026". */
export const dataDaRevisao = (data: Date): string =>
  formatarDataLonga(dataCivil(diaNoBrasil.format(data)));

/** Dia sem hora, que o YAML entrega como meia-noite em UTC: "24/12/2026". */
export const dataDaConsulta = (data: Date): string =>
  formatarDataNumerica(dataCivil(data.toISOString().slice(0, 10)));
