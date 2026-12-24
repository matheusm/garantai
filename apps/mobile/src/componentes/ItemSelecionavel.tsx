import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { borda, cores, espaco, tamanho } from '../tema';
import { Texto } from './Texto';
import { useLetraAmpliada } from './useLetraAmpliada';

export interface ItemSelecionavelProps {
  titulo: string;
  /** Preço ou estado, à direita. Não encolhe. */
  detalhe?: string;
  selecionado: boolean;
  aoTocar: () => void;
  /** "checkbox" quando dá para escolher vários; "radio" quando é um só. */
  papel?: 'checkbox' | 'radio';
}

export function ItemSelecionavel({
  titulo,
  detalhe,
  selecionado,
  aoTocar,
  papel = 'checkbox',
}: ItemSelecionavelProps) {
  const ampliada = useLetraAmpliada();
  return (
    <Pressable
      accessibilityRole={papel}
      accessibilityState={{ checked: selecionado }}
      accessibilityLabel={detalhe === undefined ? titulo : `${titulo}, ${detalhe}`}
      onPress={aoTocar}
      style={[estilos.item, selecionado && estilos.selecionado]}
    >
      <Marca selecionado={selecionado} />
      <View style={[estilos.textos, ampliada && estilos.empilhados]}>
        <Texto estilo={selecionado ? 'rowStrong' : 'rowMedium'} style={!ampliada && estilos.titulo}>
          {titulo}
        </Texto>
        {detalhe !== undefined && (
          <Texto estilo="label" cor={selecionado ? 'text' : 'textMuted'} style={estilos.detalhe}>
            {detalhe}
          </Texto>
        )}
      </View>
    </Pressable>
  );
}

function Marca({ selecionado }: { selecionado: boolean }) {
  return (
    <Svg width={tamanho.radio} height={tamanho.radio} viewBox="0 0 24 24">
      {selecionado ? (
        <>
          <Circle cx={12} cy={12} r={11} fill={cores.controlSelected} />
          <Path
            d="M7 12.5l3.3 3.3L17 9"
            fill="none"
            stroke={cores.backgroundHighlight}
            strokeWidth={2.2}
          />
        </>
      ) : (
        <Circle
          cx={12}
          cy={12}
          r={10.5}
          fill="none"
          stroke={cores.controlBorder}
          strokeWidth={borda.control.width}
        />
      )}
    </Svg>
  );
}

const estilos = StyleSheet.create({
  item: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.itemGap,
    paddingHorizontal: espaco.screenInline,
    paddingVertical: espaco.itemBlock,
  },
  selecionado: { backgroundColor: cores.backgroundHighlight },
  textos: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espaco.itemGap },
  // Com letra grande, o preço ao lado espremeria o nome.
  empilhados: { flexDirection: 'column', alignItems: 'flex-start', gap: espaco.lineGap },
  titulo: { flex: 1 },
  detalhe: { flexShrink: 0 },
});
