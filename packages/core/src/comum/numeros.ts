/**
 * Dinheiro é sempre inteiro, em centavos.
 *
 * `lerNumero` aceita vírgula ou ponto decimal, "R$" e espaços. Um ponto seguido de exatamente três
 * números e sem vírgula é lido como milhar ("1.234" vira 1234), que é o uso brasileiro. Campo que
 * segue o padrão americano com três casas precisa de leitura própria.
 */
export function lerNumero(entrada: string | number | null | undefined): number | null {
  if (typeof entrada === 'number') return Number.isFinite(entrada) ? entrada : null;
  const texto = (entrada ?? '').replace(/R\$/i, '').replace(/\s/g, '');
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(texto)) return null;

  const virgula = texto.lastIndexOf(',');
  const ponto = texto.lastIndexOf('.');
  let normal: string;
  if (virgula >= 0 && ponto >= 0) {
    normal = virgula > ponto ? texto.replace(/\./g, '').replace(',', '.') : texto.replace(/,/g, '');
  } else if (virgula >= 0) {
    normal = texto.replace(',', '.');
  } else {
    normal = /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(texto) ? texto.replace(/\./g, '') : texto;
  }
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(normal)) return null;
  return Number(normal);
}

/** Valor em reais para centavos. Negativo e valor inválido viram `null`; ausência não vira zero. */
export function paraCentavos(entrada: string | number | null | undefined): number | null {
  const reais = lerNumero(entrada);
  if (reais === null || reais < 0) return null;
  const centavos = Math.round(Number((reais * 100).toPrecision(15)));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

/** 459900 vira "R$ 4.599,00". Não usa `Intl` para dar o mesmo texto em todos os aparelhos. */
export function formatarReais(centavos: number): string {
  const absoluto = Math.abs(Math.round(centavos));
  const reais = String(Math.floor(absoluto / 100)).replace(/\B(?=(\d{3})+$)/g, '.');
  const resto = String(absoluto % 100).padStart(2, '0');
  return `${centavos < 0 ? '-' : ''}R$ ${reais},${resto}`;
}
