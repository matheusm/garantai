import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { espaco, type Cor } from '../tema';
import { Texto } from './Texto';

export interface CabecalhoProps {
  titulo: string;
  apoio?: string;
  corDoApoio?: Cor;
  /** Ação à direita do título, com área de toque de pelo menos 48. */
  acao?: ReactNode;
  /** Espaço até o conteúdo, quando o quadro pede outro. */
  abaixo?: number;
  /** Espaço entre o título e o apoio. */
  entreLinhas?: number;
}

export function Cabecalho({
  titulo,
  apoio,
  corDoApoio = 'textMuted',
  acao,
  abaixo = espaco.headerBottom,
  entreLinhas = espaco.textStackGap,
}: CabecalhoProps) {
  return (
    <View style={[estilos.cabecalho, { gap: entreLinhas, paddingBottom: abaixo }]}>
      <View style={estilos.linha}>
        <Texto estilo="title" accessibilityRole="header" style={estilos.titulo}>
          {titulo}
        </Texto>
        {acao}
      </View>
      {apoio !== undefined && <Texto cor={corDoApoio}>{apoio}</Texto>}
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecalho: {
    paddingHorizontal: espaco.screenInline,
    paddingTop: espaco.titleTop,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.rowGap },
  titulo: { flex: 1 },
});
