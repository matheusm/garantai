import { useWindowDimensions } from 'react-native';

/** A partir daqui, o que estava lado a lado passa a ficar um embaixo do outro (SPEC, seção 8). */
const AMPLIACAO_QUE_EMPILHA = 1.5;

export const useLetraAmpliada = (): boolean =>
  useWindowDimensions().fontScale >= AMPLIACAO_QUE_EMPILHA;
