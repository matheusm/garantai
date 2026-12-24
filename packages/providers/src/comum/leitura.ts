/** Leitura segura de JSON sem contrato garantido. Campo ausente ou de outro tipo vira `null`. */
import { limparTexto } from '@app/core';

export type Objeto = Readonly<Record<string, unknown>>;

export const objeto = (valor: unknown): Objeto | null =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor) ? (valor as Objeto) : null;

export const lista = (valor: unknown): readonly unknown[] | null =>
  Array.isArray(valor) ? valor : null;

/** Aceita número, porque há provedor que troca o tipo. Texto vazio vira `null`. */
export const texto = (valor: unknown): string | null =>
  typeof valor === 'string' || typeof valor === 'number' ? limparTexto(String(valor)) : null;

export const booleano = (valor: unknown): boolean | null =>
  typeof valor === 'boolean' ? valor : null;

/** `campo(resposta, 'invoice', 'store_name')` */
export function campo(valor: unknown, ...caminho: readonly string[]): unknown {
  return caminho.reduce<unknown>((atual, nome) => objeto(atual)?.[nome], valor);
}
