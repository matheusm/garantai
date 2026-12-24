/** O símbolo do app: a etiqueta de preço que é também o sinal de conferido. Desenho próprio, sem fonte. */

/** Caixa do desenho, antes da escala. */
const LARGURA = 480;
const ALTURA = 396;

const CORPO = 'M196 396L0 200L112 88L196 172L368 0H432L480 48V112Z';
const FURO = 'M402 42a36 36 0 1 0 0 72a36 36 0 1 0 0-72Z';

/** Para usar direto em um `<svg>`, com `fill-rule="evenodd"`. */
export const SIMBOLO = { caixa: `0 0 ${LARGURA} ${ALTURA}`, forma: `${CORPO}${FURO}` } as const;

interface Opcoes {
  /** Lado do quadrado do desenho, em px. */
  readonly lado: number;
  /** Largura do símbolo em relação ao lado, de 0 a 1. */
  readonly ocupa: number;
  readonly cor: string;
  readonly fundo?: string;
}

const arredondar = (n: number, casas: number): number => Number(n.toFixed(casas));

export function desenharSimbolo({ lado, ocupa, cor, fundo }: Opcoes): string {
  const escala = (lado * ocupa) / LARGURA;
  const x = arredondar((lado - LARGURA * escala) / 2, 2);
  const y = arredondar((lado - ALTURA * escala) / 2, 2);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">`,
    fundo === undefined ? '' : `<path fill="${fundo}" d="M0 0h${lado}v${lado}H0z"/>`,
    `<path fill="${cor}" fill-rule="evenodd" transform="translate(${x} ${y}) scale(${arredondar(escala, 4)})" d="${SIMBOLO.forma}"/>`,
    '</svg>',
  ].join('');
}
