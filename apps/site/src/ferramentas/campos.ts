/** Leitura do que a pessoa digita. Sem DOM: tudo aqui recebe e devolve texto. */
import {
  dataCivil,
  formatarDataNumerica,
  lerData,
  PRAZO_COMBINADO_MAXIMO,
  PRAZO_COMBINADO_MINIMO,
  type DataCivil,
  type SituacaoGarantia,
} from '@app/core';

export type Valores<C extends string> = Readonly<Record<C, string>>;
export type Erros<C extends string> = Readonly<Partial<Record<C, string>>>;

/** Acima disso é erro de digitação, e a soma de meses sairia do calendário aceito pelo core. */
const DATA_LIMITE = dataCivil('2100-01-01');

export const ERRO_PRAZO_COMBINADO = `Escreva um número de ${PRAZO_COMBINADO_MINIMO} a ${PRAZO_COMBINADO_MAXIMO}. É a faixa que a lei permite combinar.`;

const ERRO_FORMATO = 'Essa data não existe ou está incompleta. Escreva como 24/12/2026.';
const ERRO_FUTURO = 'Essa data ainda não chegou. Confira o dia, o mês e o ano.';

/** Põe as barras enquanto a pessoa digita: o teclado numérico do celular pode não ter a barra. */
export function mascararData(texto: string): string {
  if (/^\d{3,8}$/.test(texto)) {
    const partes = [texto.slice(0, 2), texto.slice(2, 4), texto.slice(4)];
    return partes.filter((parte) => parte !== '').join('/');
  }
  return texto.replace(/^(\d{1,2}\/\d{2})(\d{1,4})$/, '$1/$2');
}

export interface RegraData {
  /** Mensagem quando o campo está vazio. Sem ela, o campo é opcional. */
  readonly seVazia?: string;
  /** Recusa data depois deste dia. */
  readonly ate?: DataCivil;
}

export type LeituraData = { readonly valor: DataCivil | null; readonly erro: string | null };

export function lerCampoData(texto: string, { seVazia, ate }: RegraData = {}): LeituraData {
  if (texto.trim() === '') return { valor: null, erro: seVazia ?? null };
  const data = lerData(texto);
  if (data === null) return { valor: null, erro: ERRO_FORMATO };
  if (data >= DATA_LIMITE) return { valor: null, erro: 'Confira o ano dessa data.' };
  if (ate !== undefined && data > ate) return { valor: null, erro: ERRO_FUTURO };
  return { valor: data, erro: null };
}

/** Junta os erros de um formulário, um por campo. O primeiro erro do campo vale. */
export function criarColetor<C extends string>(valores: Valores<C>) {
  const erros: Partial<Record<C, string>> = {};
  const anotar = (campo: C, erro: string): void => {
    erros[campo] ??= erro;
  };
  return {
    erros: erros as Erros<C>,
    anotar,
    temErro: (): boolean => Object.keys(erros).length > 0,
    data(campo: C, regra?: RegraData): DataCivil | null {
      const { valor, erro } = lerCampoData(valores[campo], regra);
      if (erro !== null) anotar(campo, erro);
      return valor;
    },
  };
}

/** Número inteiro sem sinal. Texto que não for isso vira NaN, que o core recusa. */
export const lerInteiro = (texto: string): number =>
  /^\d{1,4}$/.test(texto.trim()) ? Number(texto.trim()) : Number.NaN;

export const contarDias = (dias: number): string => (dias === 1 ? '1 dia' : `${dias} dias`);

export function textoDaSituacao({ estado, diasRestantes }: SituacaoGarantia): string {
  if (estado === 'ultimo-dia') return 'Hoje é o último dia';
  if (estado === 'vencida') return `Terminou há ${contarDias(-diasRestantes)}`;
  return `${diasRestantes === 1 ? 'Falta' : 'Faltam'} ${contarDias(diasRestantes)}`;
}

/** "01/02/2026, 03/02/2026 e 05/02/2026" */
export function listarDatas(datas: readonly DataCivil[]): string {
  const textos = datas.map(formatarDataNumerica);
  const ultima = textos.at(-1) ?? '';
  return textos.length < 2 ? ultima : `${textos.slice(0, -1).join(', ')} e ${ultima}`;
}
