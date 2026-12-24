/** Valor do caractere no módulo 11: código ASCII menos 48. "0" vale 0, "9" vale 9, "A" vale 17. */
const valorDoCaractere = (c: string): number => c.charCodeAt(0) - 48;

/** Dígito verificador módulo 11, com pesos de 2 a 9 da direita para a esquerda. */
export function digitoModulo11(texto: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = texto.length - 1; i >= 0; i--) {
    soma += valorDoCaractere(texto.charAt(i)) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const digito = 11 - (soma % 11);
  return digito >= 10 ? 0 : digito;
}
