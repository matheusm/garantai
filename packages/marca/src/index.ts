/**
 * Único lugar com nome, domínio e identificador do projeto.
 * Para trocar a marca, edite só `marca.json`. O escopo `@app/` dos pacotes é neutro de propósito.
 */
import dados from './marca.json';
import tokens from './tokens.json';

export interface Marca {
  /** Enquanto for `true`, todas as páginas do site saem com `noindex`. */
  readonly provisorio: boolean;
  readonly nome: string;
  readonly slug: string;
  /** Esquema de link do app, sem `://`. */
  readonly esquema: string;
  /** Bundle ID no iOS e package no Android. Não muda depois da primeira publicação. */
  readonly identificador: string;
  /** Só o host, sem protocolo. `.invalid` é reservado e nunca aponta para o site de outra pessoa. */
  readonly dominio: string;
  /** Endereços que ainda não existem ficam `null`; a interface esconde o que for `null`. */
  readonly repositorio: string | null;
  readonly lojaIos: string | null;
  readonly lojaAndroid: string | null;
}

export const marca: Marca = dados;
export const urlDoSite = `https://${marca.dominio}`;
export { tokens };
export type Tokens = typeof tokens;
