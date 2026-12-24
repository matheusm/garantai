/** O símbolo do app: uma etiqueta com furo e sinal de conferido. Desenho próprio, sem fonte. */

/** Caixa da etiqueta, antes da escala. */
const LARGURA = 260;
const ALTURA = 360;

const CORPO = 'M70 0H190L260 70V360H0V70Z';
const FURO = 'M130 44a26 26 0 1 0 0 52 26 26 0 1 0 0-52Z';
const CONFERIDO = 'm62 222 48 48 88-98';
const TRACO = 40;

interface Opcoes {
  /** Lado do quadrado do desenho, em px. */
  readonly lado: number;
  /** Altura da etiqueta em relação ao lado, de 0 a 1. */
  readonly ocupa: number;
  readonly etiqueta: string;
  /** Sem cor, o sinal vira um recorte transparente. */
  readonly sinal?: string;
  readonly fundo?: string;
}

const arredondar = (n: number): number => Math.round(n * 100) / 100;

export function desenharSimbolo({ lado, ocupa, etiqueta, sinal, fundo }: Opcoes): string {
  const escala = (lado * ocupa) / ALTURA;
  const x = arredondar((lado - LARGURA * escala) / 2);
  const y = arredondar((lado - ALTURA * escala) / 2);
  const traco = (cor: string) =>
    `<path fill="none" stroke="${cor}" stroke-width="${TRACO}" d="${CONFERIDO}"/>`;
  const recorte = `<mask id="r" maskUnits="userSpaceOnUse" x="0" y="0" width="${LARGURA}" height="${ALTURA}"><path fill="#fff" d="M0 0h${LARGURA}v${ALTURA}H0z"/>${traco('#000')}</mask>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">`,
    fundo === undefined ? '' : `<path fill="${fundo}" d="M0 0h${lado}v${lado}H0z"/>`,
    `<g transform="translate(${x} ${y}) scale(${arredondar(escala * 100) / 100})">`,
    sinal === undefined ? recorte : '',
    `<path fill="${etiqueta}" fill-rule="evenodd" d="${CORPO}${FURO}"${sinal === undefined ? ' mask="url(#r)"' : ''}/>`,
    sinal === undefined ? '' : traco(sinal),
    '</g></svg>',
  ].join('');
}
