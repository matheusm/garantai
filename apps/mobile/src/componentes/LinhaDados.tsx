import { StyleSheet, View } from 'react-native';
import { espaco } from '../tema';
import { Texto } from './Texto';

/** Rótulo à esquerda e valor à direita. Com letra grande, o valor desce de linha. */
export function LinhaDados({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View accessible accessibilityLabel={`${rotulo}: ${valor}`} style={estilos.linha}>
      <Texto estilo="label" cor="textMuted">
        {rotulo}
      </Texto>
      <Texto estilo="value">{valor}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: espaco.rowGap,
  },
});
