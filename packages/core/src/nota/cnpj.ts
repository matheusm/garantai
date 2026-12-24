/**
 * CNPJ numérico e alfanumérico. As 12 primeiras posições aceitam letras de A a Z e números; as duas
 * últimas são sempre números.
 *
 * Regra lida em 24/12/2026 nas "Perguntas e respostas" da Receita Federal:
 * https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/cnpj/cnpj-alfanumerico.pdf
 */
import { digitoModulo11 } from './modulo11';

/** Tira pontuação e espaços e passa para maiúsculas. Nunca apaga letras. */
export const normalizarCnpj = (texto: string): string =>
  texto.replace(/[\s./-]/g, '').toUpperCase();

export function cnpjValido(texto: string): boolean {
  const cnpj = normalizarCnpj(texto);
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj) || /^0+$/.test(cnpj)) return false;
  const primeiro = digitoModulo11(cnpj.slice(0, 12));
  const segundo = digitoModulo11(cnpj.slice(0, 12) + String(primeiro));
  return cnpj.endsWith(`${primeiro}${segundo}`);
}

/** "12ABC34501DE35" vira "12.ABC.345/01DE-35". Texto de outro tamanho volta como veio. */
export function formatarCnpj(texto: string): string {
  const c = normalizarCnpj(texto);
  if (c.length !== 14) return texto;
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}
