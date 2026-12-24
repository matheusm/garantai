import { StyleSheet, View } from 'react-native';
import { cores, espaco } from '../../tema';

const LINHAS = ['a', 'b', 'c'];

/** Mesmas medidas da lista pronta, sem brilho animado. */
export function ListaCarregando() {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Abrindo suas compras">
      <View style={estilos.faixa} />
      <View style={estilos.lista}>
        {LINHAS.map((linha) => (
          <View key={linha} style={estilos.linha} />
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  faixa: { height: 198, backgroundColor: cores.skeleton },
  lista: {
    gap: espaco.rowBlock,
    paddingHorizontal: espaco.screenInline,
    paddingTop: espaco.rowBlock,
  },
  linha: { height: 77 - espaco.rowBlock, backgroundColor: cores.skeleton },
});
