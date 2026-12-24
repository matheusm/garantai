/**
 * Leitura de números. A NFParse documenta número JSON, com ponto decimal; texto é aceito por
 * segurança. `lerNumero` do core leria a quantidade "1.280" como mil duzentos e oitenta.
 */
import { lerNumero, paraCentavos } from '@app/core';

/** O campo veio, mas não deu para ler: diferente de não ter vindo. */
export interface Valor {
  readonly lido: number | null;
  readonly ilegivel: boolean;
}

const valor = (bruto: unknown, lido: number | null): Valor => ({
  lido,
  ilegivel: lido === null && bruto !== undefined && bruto !== null && bruto !== '',
});

function numero(bruto: unknown): number | null {
  if (typeof bruto !== 'number' && typeof bruto !== 'string') return null;
  const lido =
    typeof bruto === 'string' && /^\d+(\.\d+)?$/.test(bruto.trim())
      ? Number(bruto)
      : lerNumero(bruto);
  return lido !== null && Number.isFinite(lido) && lido >= 0 ? lido : null;
}

/** Quantidade zero não descreve uma compra. */
export function lerQuantidade(bruto: unknown): Valor {
  const lido = numero(bruto);
  return valor(bruto, lido === 0 ? null : lido);
}

/** Texto como "1.234" pode ser milhar ou decimal. Em dinheiro, a pessoa preenche. */
export function lerCentavos(bruto: unknown): Valor {
  const ambiguo = typeof bruto === 'string' && /^[1-9]\d{0,2}(\.\d{3})+$/.test(bruto.trim());
  return valor(bruto, ambiguo ? null : paraCentavos(numero(bruto)));
}
