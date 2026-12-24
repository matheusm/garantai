import {
  formatarDataLonga,
  formatarDiaMes,
  planejarAvisosGarantia,
  type AvisoPlanejado,
  type DataCivil,
  type Garantia,
  type MomentoLocal,
} from '@app/core';

/** "45, 30 e 10" */
function juntar(numeros: readonly number[]): string {
  const ultimo = numeros[numeros.length - 1];
  const antes = numeros.slice(0, -1);
  return antes.length === 0 ? String(ultimo) : `${antes.join(', ')} e ${ultimo}`;
}

/** Com o ano só quando ele é diferente do ano em que a garantia acaba, que já está na tela. */
const formatarDia = (dia: DataCivil, fim: DataCivil): string =>
  dia.slice(0, 4) === fim.slice(0, 4) ? formatarDiaMes(dia) : formatarDataLonga(dia);

/** Descreve os mesmos avisos que o app vai agendar. Marco que já passou não aparece. */
export function textoDosAvisos(garantia: Omit<Garantia, 'id'>, agora: MomentoLocal): string {
  const avisos = planejarAvisosGarantia('', { ...garantia, id: '' }, agora, new Set());
  if (avisos.length === 0) return 'Sem avisos: essa data já passou.';

  const marcados = avisos.flatMap(({ quando, dias, fim }) =>
    quando === 'agora' ? [] : [{ dia: formatarDia(quando.data, fim), dias }],
  );
  const [primeiro] = marcados;
  const imediato = avisos.some(({ quando }: AvisoPlanejado) => quando === 'agora');
  if (primeiro === undefined) return 'Falta pouco: avisamos assim que você guardar.';

  const dias = juntar(marcados.map((marcado) => marcado.dias));
  if (imediato) {
    const proximo = marcados.length === 1 ? 'Esse aviso é' : 'O próximo é';
    return `Avisamos assim que você guardar e de novo ${dias} dias antes. ${proximo} em ${primeiro.dia}.`;
  }
  return `Avisamos ${dias} dias antes. O primeiro aviso é em ${primeiro.dia}.`;
}
