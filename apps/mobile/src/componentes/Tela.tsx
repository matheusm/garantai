import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, espaco } from '../tema';
import { useTecladoAberto } from './useTecladoAberto';

const FUNDOS = {
  branco: cores.background,
  amarelo: cores.backgroundHighlight,
  tinta: cores.backgroundInverse,
};

/** Com letra grande em tela baixa, um rodapé maior que isso rola com o conteúdo. */
const PARTE_MAXIMA_DO_RODAPE = 0.4;

const LADOS = ['left', 'right'] as const;
const COM_TOPO = ['top', ...LADOS] as const;

export interface TelaProps {
  children: ReactNode;
  fundo?: keyof typeof FUNDOS;
  /** Ações presas embaixo. O espaço até a borda já está incluído. */
  rodape?: ReactNode;
  /** Falso quando a tela tem câmera ou lista com rolagem própria. */
  rolar?: boolean;
}

/** Estrutura de toda tela: área segura, conteúdo que rola, teclado e rodapé fixo. */
export function Tela({ children, fundo = 'branco', rodape, rolar = true }: TelaProps) {
  const { bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [alturaDoRodape, setAlturaDoRodape] = useState(0);
  const [topo, setTopo] = useState(0);
  // A barra de navegação já cobre a área segura de cima; sem ela, a tela cuida disso.
  const temBarra = (use(HeaderHeightContext) ?? 0) > 0;
  const raiz = useRef<ComponentRef<typeof View>>(null);

  // O teclado já cobre a área segura de baixo.
  const base = useTecladoAberto()
    ? espaco.rowGap
    : Math.max(espaco.footerBottomTwoActions, bottom + 8);
  const acoes = rodape !== undefined && (
    <View
      testID="rodape"
      onLayout={({ nativeEvent }) => setAlturaDoRodape(nativeEvent.layout.height)}
      style={[estilos.rodape, { paddingBottom: base }]}
    >
      {rodape}
    </View>
  );
  const rodapeRola = rolar && alturaDoRodape > height * PARTE_MAXIMA_DO_RODAPE;
  return (
    <View
      ref={raiz}
      // A barra de navegação empurra a tela para baixo, e a conta do teclado precisa saber quanto.
      onLayout={() => raiz.current?.measureInWindow((_x, y) => setTopo(y))}
      style={[estilos.tudo, { backgroundColor: FUNDOS[fundo] }]}
    >
      <SafeAreaView edges={temBarra ? LADOS : COM_TOPO} style={estilos.tudo}>
        {/* Vale nas duas plataformas: se o Android já tiver encolhido a janela, a sobra é zero. */}
        <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={topo} style={estilos.tudo}>
          {rolar ? (
            <ScrollView
              style={estilos.tudo}
              contentContainerStyle={[estilos.conteudo, !rodape && { paddingBottom: base }]}
              keyboardShouldPersistTaps="handled"
            >
              {children}
              {rodapeRola && acoes}
            </ScrollView>
          ) : (
            <View style={estilos.tudo}>{children}</View>
          )}
          {!rodapeRola && acoes}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const estilos = StyleSheet.create({
  tudo: { flex: 1 },
  conteudo: { flexGrow: 1 },
  rodape: { marginTop: 'auto', gap: 4, paddingHorizontal: espaco.screenInline, paddingTop: 16 },
});
