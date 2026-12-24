import { Text, type TextProps } from 'react-native';
import { AMPLIACAO_MAXIMA, cores, tipografia, type Cor, type EstiloTexto } from '../tema';

export interface TextoProps extends TextProps {
  estilo?: EstiloTexto;
  cor?: Cor;
}

/** Único componente que escreve texto. Acompanha o tamanho de letra do sistema. */
export function Texto({ estilo = 'body', cor = 'text', style, ...resto }: TextoProps) {
  return (
    <Text
      maxFontSizeMultiplier={AMPLIACAO_MAXIMA[estilo]}
      {...resto}
      style={[tipografia[estilo], { color: cores[cor] }, style]}
    />
  );
}
