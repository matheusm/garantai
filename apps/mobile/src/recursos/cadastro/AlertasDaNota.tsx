import type { AlertaNota } from '@app/core';
import { StyleSheet, View } from 'react-native';
import { Texto } from '../../componentes';
import { espaco } from '../../tema';
import { TEXTO_DO_ALERTA } from './textos';

const GRAVES: ReadonlySet<AlertaNota> = new Set([
  'cancelada',
  'situacao-irregular',
  'ficticia',
  'dados-divergentes',
]);

/** O que a pessoa precisa conferir antes de seguir. Não desenha nada sem alertas. */
export function AlertasDaNota({ alertas }: { alertas: readonly AlertaNota[] }) {
  if (alertas.length === 0) return null;
  return (
    <View style={estilos.alertas}>
      {alertas.map((alerta) => (
        <Texto
          key={alerta}
          estilo="value"
          cor={GRAVES.has(alerta) ? 'textDanger' : 'text'}
          accessibilityRole="alert"
        >
          {TEXTO_DO_ALERTA[alerta]}
        </Texto>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  alertas: {
    gap: espaco.textStackGap,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.itemBlock,
  },
});
