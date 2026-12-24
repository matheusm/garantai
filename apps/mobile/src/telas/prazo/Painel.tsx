import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Texto } from '../../componentes';
import { cores, espaco } from '../../tema';

/** Painel que sobe de baixo. Sem animação: nada nele depende de movimento. */
export function Painel({
  titulo,
  aoFechar,
  children,
}: {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal transparent animationType="none" onRequestClose={aoFechar}>
      <KeyboardAvoidingView behavior="padding" style={estilos.tudo}>
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={aoFechar}
          style={[StyleSheet.absoluteFill, estilos.sombra]}
        />
        <View accessibilityViewIsModal style={estilos.folha}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              estilos.conteudo,
              { paddingBottom: Math.max(espaco.footerBottomTwoActions, bottom + 8) },
            ]}
          >
            <Texto estilo="heading" accessibilityRole="header">
              {titulo}
            </Texto>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  tudo: { flex: 1, justifyContent: 'flex-end' },
  sombra: { backgroundColor: cores.backgroundInverse, opacity: 0.6 },
  folha: { maxHeight: '90%', backgroundColor: cores.background },
  conteudo: {
    gap: espaco.rowGap,
    paddingHorizontal: espaco.screenInline,
    paddingTop: espaco.screenInline,
  },
});
