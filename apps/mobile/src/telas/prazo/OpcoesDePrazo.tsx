import { Pressable, StyleSheet, View } from 'react-native';
import { Texto, useLetraAmpliada } from '../../componentes';
import { borda, cores, espaco, raio, tamanho } from '../../tema';

const PRONTAS = [3, 12, 24] as const;

export const mesesPorExtenso = (meses: number): string =>
  meses === 1 ? '1 mês' : `${meses} meses`;

export interface OpcoesDePrazoProps {
  /** `null` até a pessoa escolher: nenhum prazo vem marcado. */
  meses: number | null;
  aoEscolher: (meses: number) => void;
  aoPedirOutro: () => void;
}

export function OpcoesDePrazo({ meses, aoEscolher, aoPedirOutro }: OpcoesDePrazoProps) {
  const emDuas = useLetraAmpliada();
  const outro = meses !== null && !PRONTAS.some((pronta) => pronta === meses) ? meses : null;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Meses de garantia"
      style={[estilos.opcoes, emDuas && estilos.emDuas]}
    >
      {PRONTAS.map((pronta) => (
        <Opcao
          key={pronta}
          texto={String(pronta)}
          rotulo={mesesPorExtenso(pronta)}
          escolhida={meses === pronta}
          aoTocar={() => aoEscolher(pronta)}
          largura={emDuas ? estilos.metade : estilos.igual}
        />
      ))}
      <Opcao
        texto={outro === null ? 'Outro' : mesesPorExtenso(outro)}
        rotulo={outro === null ? 'Outro prazo' : `Outro prazo, ${mesesPorExtenso(outro)}`}
        escolhida={outro !== null}
        aoTocar={aoPedirOutro}
        largura={emDuas ? estilos.metade : estilos.maior}
      />
    </View>
  );
}

function Opcao({
  texto,
  rotulo,
  escolhida,
  aoTocar,
  largura,
}: {
  texto: string;
  rotulo: string;
  escolhida: boolean;
  aoTocar: () => void;
  largura: object;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={rotulo}
      accessibilityState={{ checked: escolhida, selected: escolhida }}
      onPress={aoTocar}
      style={[estilos.opcao, largura, escolhida && estilos.escolhida]}
    >
      <Texto
        estilo="rowStrong"
        cor={escolhida ? 'controlSelectedText' : 'text'}
        style={estilos.texto}
      >
        {texto}
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  opcoes: { flexDirection: 'row', gap: espaco.optionGap },
  emDuas: { flexWrap: 'wrap' },
  opcao: {
    minHeight: tamanho.option,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: borda.control.width,
    borderColor: borda.control.color,
    borderRadius: raio.control,
  },
  escolhida: { backgroundColor: cores.controlSelected, borderColor: cores.controlSelected },
  igual: { flexGrow: 1, flexBasis: 0 },
  maior: { flexGrow: 1.4, flexBasis: 0 },
  // Menos da metade, para sobrar o espaço entre as duas.
  metade: { flexGrow: 1, flexBasis: '45%' },
  texto: { textAlign: 'center' },
});
