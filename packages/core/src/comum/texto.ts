/**
 * Maior texto que o app guarda em um campo. O backup recusa o que passar disto, então campo de tela,
 * dado de provedor e backup usam este mesmo número.
 */
export const LIMITE_TEXTO = 5000;

/** Tira espaços das pontas, junta os repetidos e corta no limite. Texto vazio vira `null`. */
export function limparTexto(texto: string | null | undefined): string | null {
  const junto = (texto ?? '').replace(/\s+/g, ' ').trim();
  // O corte pode cair no meio de um emoji; a metade que sobra não é um caractere.
  const limpo = junto
    .slice(0, LIMITE_TEXTO)
    .replace(/[\ud800-\udbff]$/, '')
    .trim();
  return limpo === '' ? null : limpo;
}
