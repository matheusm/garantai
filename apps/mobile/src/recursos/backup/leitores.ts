/** Leitores de JSON desconhecido. Devolvem o valor com tipo ou lançam `ValorInvalido`. */
import { lerData, LIMITE_TEXTO, partesDaData, type DataCivil } from '@app/core';

/** A mensagem não leva o valor recusado, que pode ser dado da pessoa. */
export class ValorInvalido extends Error {
  override readonly name = 'ValorInvalido';
}

export type Leitor<T> = (valor: unknown) => T;

/** Depois disso, somar os prazos máximos passaria do ano 9999, que o calendário do app não aceita. */
const ANO_MAXIMO = 9800;

export function objeto(valor: unknown): Readonly<Record<string, unknown>> {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new ValorInvalido('esperava objeto');
  }
  return valor as Readonly<Record<string, unknown>>;
}

export const texto =
  (maximo = LIMITE_TEXTO): Leitor<string> =>
  (valor) => {
    if (typeof valor !== 'string' || valor.length > maximo) {
      throw new ValorInvalido('esperava texto');
    }
    return valor;
  };

export const comFormato =
  (formato: RegExp): Leitor<string> =>
  (valor) => {
    const lido = texto()(valor);
    if (!formato.test(lido)) throw new ValorInvalido('texto fora do formato');
    return lido;
  };

export const numero =
  (minimo: number, maximo = Number.MAX_SAFE_INTEGER): Leitor<number> =>
  (valor) => {
    if (typeof valor !== 'number' || !(valor >= minimo && valor <= maximo)) {
      throw new ValorInvalido('número fora da faixa');
    }
    return valor;
  };

export const inteiro =
  (minimo: number, maximo?: number): Leitor<number> =>
  (valor) => {
    const lido = numero(minimo, maximo)(valor);
    if (!Number.isInteger(lido)) throw new ValorInvalido('esperava inteiro');
    return lido;
  };

export const ouNulo =
  <T>(leitor: Leitor<T>): Leitor<T | null> =>
  (valor) =>
    valor === null ? null : leitor(valor);

export const lista =
  <T>(leitor: Leitor<T>): Leitor<readonly T[]> =>
  (valor) => {
    if (!Array.isArray(valor)) throw new ValorInvalido('esperava lista');
    return valor.map((item: unknown) => leitor(item));
  };

export const umDe =
  <T extends string>(opcoes: readonly T[]): Leitor<T> =>
  (valor) => {
    const achado = opcoes.find((opcao) => opcao === valor);
    if (achado === undefined) throw new ValorInvalido('opção desconhecida');
    return achado;
  };

export const data: Leitor<DataCivil> = (valor) => {
  const lida = lerData(comFormato(/^\d{4}-\d{2}-\d{2}$/)(valor));
  if (lida === null || partesDaData(lida).ano > ANO_MAXIMO) {
    throw new ValorInvalido('data inválida');
  }
  return lida;
};

export const instante: Leitor<string> = (valor) => {
  const lido = comFormato(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/)(valor);
  if (Number.isNaN(Date.parse(lido))) throw new ValorInvalido('instante inválido');
  return lido;
};
