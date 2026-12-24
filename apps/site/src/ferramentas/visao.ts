/** O que aparece no resultado. O mesmo formato serve para o exemplo no HTML e para o navegador. */
export interface Linha {
  readonly rotulo: string;
  readonly destaque: string;
  readonly situacao: string;
  readonly detalhe: string;
}

export interface Visao {
  readonly linhas: readonly Linha[];
  readonly notas: readonly string[];
}
