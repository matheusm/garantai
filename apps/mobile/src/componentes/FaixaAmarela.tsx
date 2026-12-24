import { StyleSheet, View, type ViewProps } from 'react-native';
import { cores, espaco } from '../tema';

/** Faixa de borda a borda. Uma por tela: ela marca o que importa agora. */
export function FaixaAmarela({ style, ...resto }: ViewProps) {
  return <View {...resto} style={[estilos.faixa, style]} />;
}

const estilos = StyleSheet.create({
  faixa: {
    backgroundColor: cores.backgroundHighlight,
    paddingHorizontal: espaco.screenInline,
    paddingVertical: 20,
  },
});
