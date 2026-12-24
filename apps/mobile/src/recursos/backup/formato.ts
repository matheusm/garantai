/**
 * Formato do backup: um ZIP sem senha com `manifest.json`, `dados.json` e `anexos/`.
 * O manifesto traz tamanho e SHA-256 de cada arquivo. Chaves de provedor e rascunho não entram.
 */
import type { Anexo, Compra } from '@app/core';

export const FORMATO = 'backup-de-garantias';
/** Suba quando um app antigo não conseguir mais ler o arquivo novo. */
export const VERSAO = 1;
export const MANIFESTO = 'manifest.json';
export const DADOS = 'dados.json';
export const MIME_ZIP = 'application/zip';

const MB = 1024 * 1024;
/** O ZIP inteiro passa pela memória. Acima disso o app recusa, em vez de fechar sozinho. */
export const LIMITE_TOTAL_MB = 100;
export const LIMITES = {
  total: LIMITE_TOTAL_MB * MB,
  /** Folga para nomes e cabeçalhos do próprio ZIP. */
  zip: (LIMITE_TOTAL_MB + 5) * MB,
  manifesto: 2 * MB,
  entradas: 5000,
} as const;

export interface ArquivoNoManifesto {
  readonly nome: string;
  readonly tamanhoBytes: number;
  readonly sha256: string;
}

export interface Manifesto {
  readonly formato: typeof FORMATO;
  readonly versao: number;
  readonly criadoEm: string;
  readonly arquivos: readonly ArquivoNoManifesto[];
}

export type ErroBackup =
  | 'nao-e-backup'
  | 'versao-nova'
  | 'grande-demais'
  /** Traz caminho absoluto, ".." ou arquivo que o app não reconhece. */
  | 'nome-invalido'
  /** Falta arquivo, ou tamanho e SHA-256 não batem. */
  | 'corrompido'
  | 'dados-invalidos'
  | 'vazio';

export interface Contagem {
  readonly compras: number;
  readonly produtos: number;
  readonly anexos: number;
}

/** Recebe bytes e devolve o SHA-256 em hexadecimal minúsculo. */
export type CalcularSha256 = (bytes: Uint8Array) => Promise<string>;

/** Aceita só "anexos/<nome>.<extensão>", sem subpasta: a mesma regra do armazém de anexos. */
export const nomeDeAnexoValido = (nome: string): boolean =>
  /^anexos\/[A-Za-z0-9_-]{1,100}\.[a-z]{3,4}$/.test(nome);

export const nomeAceito = (nome: string): boolean =>
  nome === MANIFESTO || nome === DADOS || nomeDeAnexoValido(nome);

export const anexosDe = (compras: readonly Compra[]): readonly Anexo[] =>
  compras.flatMap((compra) => compra.anexos);

/** Soma do que as compras declaram. O arquivo em disco é conferido na hora de montar o backup. */
export const tamanhoDosAnexos = (compras: readonly Compra[]): number =>
  anexosDe(compras).reduce((soma, { tamanhoBytes }) => soma + tamanhoBytes, 0);

export const contar = (compras: readonly Compra[]): Contagem => ({
  compras: compras.length,
  produtos: compras.reduce((soma, { produtos }) => soma + produtos.length, 0),
  anexos: anexosDe(compras).length,
});
