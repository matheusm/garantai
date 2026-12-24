/** Tema do app. Todo valor vem de `@app/marca/tokens.json`: não escreva cor nem tamanho na tela. */
import tokens from '@app/marca/tokens.json';
import type { TextStyle } from 'react-native';

const FONTE_POR_PESO: Readonly<Record<number, string>> = {
  400: 'Archivo_400Regular',
  500: 'Archivo_500Medium',
  600: 'Archivo_600SemiBold',
  700: 'Archivo_700Bold',
  800: 'Archivo_800ExtraBold',
};

export type EstiloTexto = keyof typeof tokens.typography.app;
export type Cor = keyof typeof cores;

export const cores = {
  ...tokens.color.semantic,
  actionPrimaryPressed: tokens.proposto.color.actionPrimaryPressed,
  actionDisabledBackground: tokens.proposto.color.actionDisabledBackground,
  actionDisabledText: tokens.proposto.color.actionDisabledText,
  skeleton: tokens.proposto.color.skeleton,
};

function criarTipografia(): Readonly<Record<EstiloTexto, TextStyle>> {
  const entradas = Object.entries(tokens.typography.app).map(([nome, t]) => [
    nome,
    {
      // O peso já está no arquivo da fonte. Com `fontWeight`, o Android sintetiza negrito.
      fontFamily: FONTE_POR_PESO[t.fontWeight],
      fontSize: t.fontSize,
      lineHeight: t.lineHeight,
      letterSpacing: t.letterSpacingPx,
    } satisfies TextStyle,
  ]);
  return Object.fromEntries(entradas) as Record<EstiloTexto, TextStyle>;
}

export const tipografia = criarTipografia();
export const espaco = tokens.space.semantic;
export const raio = tokens.radius;
export const borda = tokens.border;
export const tamanho = { ...tokens.size, toqueMinimo: tokens.proposto.size.touchMinAndroid };

/**
 * Os números gigantes repetem uma informação que também está escrita, por isso têm teto. Os títulos já
 * são grandes: acima de 1,6 vez, "Refrigerador" não cabe na linha e quebra no meio. O resto segue o
 * tamanho do sistema sem limite.
 */
export const AMPLIACAO_MAXIMA: Partial<Record<EstiloTexto, number>> = {
  countdownFull: 1.2,
  countdownHero: 1.2,
  dateHero: 1.2,
  title: 1.6,
  titleScanner: 1.6,
};
