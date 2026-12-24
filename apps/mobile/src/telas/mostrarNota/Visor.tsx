import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LeitorDeCodigo, type LeitorDeCodigoProps } from '../../recursos/leitor';
import { cores, tamanho } from '../../tema';

/** Sobras em volta da moldura: `min(270, largura - 96, altura livre - 32)`, da SPEC. */
const SOBRA_LATERAL = 96;
const SOBRA_VERTICAL = 32;

export function tamanhoDaMoldura(largura: number, altura: number): number {
  return Math.max(0, Math.min(tamanho.scanner, largura - SOBRA_LATERAL, altura - SOBRA_VERTICAL));
}

/** Imagem da câmera de borda a borda, com a moldura por cima. A leitura vale na imagem inteira. */
export function Visor(props: LeitorDeCodigoProps) {
  const { width } = useWindowDimensions();
  const [altura, setAltura] = useState(0);
  const lado = tamanhoDaMoldura(width, altura);
  return (
    <View
      testID="visor"
      accessible
      accessibilityLabel="Câmera ligada. Aponte para o QR code ou para o código de barras da nota."
      onLayout={({ nativeEvent }) => setAltura(nativeEvent.layout.height)}
      style={estilos.visor}
    >
      <LeitorDeCodigo {...props} />
      <View pointerEvents="none">
        <Svg width={lado} height={lado} viewBox="0 0 270 270">
          <Path
            d="M2 54V2h52M216 2h52v52M268 216v52h-52M54 268H2v-52"
            fill="none"
            stroke={cores.scannerFrame}
            strokeWidth={4}
          />
        </Svg>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  visor: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
