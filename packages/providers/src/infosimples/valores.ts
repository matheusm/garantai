/**
 * Leitura de quantidade e dinheiro.
 *
 * Os campos `normalizado_*` vêm errados em exemplos da própria Infosimples: "21.78" virou 2178.0 e
 * "319,60" virou 0.0. Por isso o texto original vale primeiro, o normalizado é reserva, e a conta
 * quantidade x unitário = total escolhe entre as leituras possíveis.
 */
import { lerNumero, paraCentavos } from '@app/core';

export interface Leitura {
  /** Leituras possíveis, da mais provável para a menos provável. */
  readonly opcoes: readonly number[];
  /** O texto permite duas leituras ou não bate com o normalizado. */
  readonly duvidosa: boolean;
}

type Bruto = unknown;

const DIFERENCA_DE_ARREDONDAMENTO = 0.006;
const parecidos = (a: number, b: number): boolean => Math.abs(a - b) <= DIFERENCA_DE_ARREDONDAMENTO;

const semEnfeite = (valor: string): string => valor.replace(/R\$/i, '').replace(/\s/g, '');

/** "1.234" lido com ponto decimal, como 1,234. */
function comPontoDecimal(valor: string): number | null {
  const limpo = semEnfeite(valor);
  return /^\d+(\.\d+)?$/.test(limpo) ? Number(limpo) : null;
}

const brasileiro = (valor: Bruto): number | null =>
  typeof valor === 'string' || typeof valor === 'number' ? lerNumero(valor) : null;

const decimal = (valor: Bruto): number | null =>
  typeof valor === 'string' ? comPontoDecimal(valor) : null;

function lerNormalizado(valor: Bruto): number | null {
  const lido = decimal(valor) ?? brasileiro(valor);
  return lido !== null && lido >= 0 ? lido : null;
}

function juntar(textos: readonly (number | null)[], normalizado: Bruto): Leitura {
  const opcoes: number[] = [];
  for (const valor of textos) {
    if (valor !== null && valor >= 0 && !opcoes.includes(valor)) opcoes.push(valor);
  }
  const reserva = lerNormalizado(normalizado);
  const [preferida] = opcoes;
  const duvidosa =
    preferida !== undefined &&
    (reserva === null ? opcoes.length > 1 : !parecidos(reserva, preferida));
  // Zero só no normalizado costuma ser valor ausente ("NaN" vira 0.0), então não vira opção.
  if (reserva !== null && reserva > 0 && !opcoes.some((o) => parecidos(o, reserva))) {
    opcoes.push(reserva);
  }
  return { opcoes, duvidosa };
}

/** Dinheiro: "1.234" é, antes de tudo, mil duzentos e trinta e quatro. */
export const lerDinheiro = (original: Bruto, normalizado?: Bruto): Leitura =>
  juntar([brasileiro(original), decimal(original)], normalizado);

/** Quantidade: "1.000" é, antes de tudo, uma unidade, como nos exemplos de Roraima. */
export function lerQuantidade(original: Bruto, normalizado?: Bruto): Leitura {
  const leitura = juntar([decimal(original), brasileiro(original)], normalizado);
  return { ...leitura, opcoes: leitura.opcoes.filter((opcao) => opcao > 0) };
}

/** A folga cobre o unitário arredondado em centavos, sem passar de 1% do total. */
function contaFecha(quantidade: number, unitario: number, total: number): boolean {
  const folga = 0.01 + Math.min(0.005 * quantidade, 0.01 * total);
  return Math.abs(quantidade * unitario - total) <= folga + 1e-9;
}

export interface ValoresDoItem {
  readonly quantidade: number | null;
  readonly valorUnitarioCentavos: number | null;
  readonly totalCentavos: number | null;
  /** A pessoa precisa olhar os valores antes de guardar. */
  readonly conferir: boolean;
}

const montar = (
  quantidade: number | undefined,
  unitario: number | undefined,
  total: number | undefined,
  conferir: boolean,
): ValoresDoItem => ({
  quantidade: quantidade ?? null,
  valorUnitarioCentavos: paraCentavos(unitario),
  totalCentavos: paraCentavos(total),
  conferir,
});

export function conciliar(quantidade: Leitura, unitario: Leitura, total: Leitura): ValoresDoItem {
  const combinacoes = quantidade.opcoes.flatMap((q) =>
    unitario.opcoes.flatMap((u) =>
      total.opcoes.filter((t) => contaFecha(q, u, t)).map((t) => ({ q, u, t })),
    ),
  );
  const [melhor] = combinacoes;
  if (melhor) {
    // Unitário e total errados na mesma proporção também fecham a conta.
    const outroTotal = combinacoes.some(({ t }) => !parecidos(t, melhor.t));
    return montar(melhor.q, melhor.u, melhor.t, outroTotal && total.duvidosa);
  }
  const leituras = [quantidade, unitario, total];
  const daParaConferir = leituras.every(({ opcoes }) => opcoes.length > 0);
  return montar(
    quantidade.opcoes[0],
    unitario.opcoes[0],
    total.opcoes[0],
    daParaConferir || leituras.some(({ duvidosa }) => duvidosa),
  );
}
