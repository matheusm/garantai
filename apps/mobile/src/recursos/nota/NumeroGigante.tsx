import { Platform } from 'react-native';
import { Texto } from '../../componentes';
import { AMPLIACAO_MAXIMA, tipografia } from '../../tema';

type EstiloGigante = 'countdownHero' | 'countdownFull';

/** Largura de um algarismo na Archivo 800, em partes do tamanho da letra. Todos têm a mesma. */
const LARGURA_DO_ALGARISMO = 0.626;

const medidas = (estilo: EstiloGigante) => {
  const { fontSize = 1, lineHeight = 1, letterSpacing = 0 } = tipografia[estilo];
  return { tamanho: fontSize, altura: lineHeight / fontSize, espaco: letterSpacing / fontSize };
};

export const larguraDoNumero = (
  algarismos: number,
  tamanho: number,
  estilo: EstiloGigante,
): number => {
  // O espaço negativo vale entre os algarismos. Depois do último, `folgaDoCorte` o devolve.
  const { espaco } = medidas(estilo);
  return tamanho * (algarismos * LARGURA_DO_ALGARISMO + (algarismos - 1) * espaco);
};

/**
 * O sistema também aplica o espaço negativo depois do último algarismo: a caixa fica mais estreita que
 * o desenho e corta a ponta dele. Esta folga à direita devolve o que faltou.
 */
const folgaDoCorte = (tamanho: number, espaco: number): number => Math.max(0, -tamanho * espaco);

/** Altura natural da linha da Archivo, em partes do tamanho da letra. */
const ALTURA_DA_ARCHIVO = 1.088;

/**
 * Com a linha mais baixa que a letra, o iOS apoia o texto no fundo da caixa e ele sobe. Isto o
 * devolve ao meio, como no Android e no desenho.
 */
export const descerNoIos = (tamanho: number, altura: number) => ({
  transform: [
    { translateY: Platform.OS === 'ios' ? (tamanho * ALTURA_DA_ARCHIVO - altura) / 2 : 0 },
  ],
});

export interface AjusteDoNumero {
  algarismos: number;
  larguraLivre: number;
  estilo: EstiloGigante;
  /** Ampliação de letra do sistema. */
  ampliacao: number;
  /** Tamanho em tela baixa. Sem isso, vale o desenhado. */
  desejado?: number | undefined;
}

/** Maior tamanho que cabe em uma linha, sem passar do desenhado nem do teto de ampliação. */
export function tamanhoDoNumero(ajuste: AjusteDoNumero): number {
  const { algarismos, larguraLivre, estilo, ampliacao, desejado } = ajuste;
  const teto = Math.min(ampliacao, AMPLIACAO_MAXIMA[estilo] ?? ampliacao);
  const maximo = (desejado ?? medidas(estilo).tamanho) * teto;
  return Math.floor(Math.min(maximo, larguraLivre / larguraDoNumero(algarismos, 1, estilo)));
}

export interface NumeroGiganteProps extends Omit<AjusteDoNumero, 'algarismos'> {
  valor: number;
}

export function NumeroGigante({ valor, ...ajuste }: NumeroGiganteProps) {
  const texto = String(valor);
  const tamanho = tamanhoDoNumero({ ...ajuste, algarismos: texto.length });
  const { altura, espaco } = medidas(ajuste.estilo);
  const lineHeight = Math.round(tamanho * altura);
  return (
    <Texto
      estilo={ajuste.estilo}
      numberOfLines={1}
      // A conta acima já inclui a ampliação do sistema.
      allowFontScaling={false}
      style={{
        fontSize: tamanho,
        lineHeight,
        letterSpacing: tamanho * espaco,
        paddingRight: folgaDoCorte(tamanho, espaco),
        ...descerNoIos(tamanho, lineHeight),
      }}
    >
      {texto}
    </Texto>
  );
}
