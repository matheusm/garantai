import type { ViaDeAcesso } from '@app/providers';
import { Pressable, StyleSheet, View } from 'react-native';
import { Texto, useLetraAmpliada } from '../../componentes';
import { borda, cores, espaco, raio, tamanho } from '../../tema';

export interface EscolhaDaViaProps {
  vias: readonly ViaDeAcesso[];
  escolhida: string | null;
  aoEscolher: (via: string) => void;
}

/** Onde a pessoa contratou o provedor. As chaves de uma via não servem na outra. */
export function EscolhaDaVia({ vias, escolhida, aoEscolher }: EscolhaDaViaProps) {
  const ampliada = useLetraAmpliada();
  return (
    <View accessibilityRole="radiogroup" style={[estilos.grupo, ampliada && estilos.empilhado]}>
      {vias.map(({ id, nome }) => {
        const marcada = id === escolhida;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: marcada }}
            accessibilityLabel={nome}
            onPress={() => aoEscolher(id)}
            style={[estilos.opcao, !ampliada && estilos.lado, marcada && estilos.marcada]}
          >
            <Texto
              estilo="value"
              cor={marcada ? 'controlSelectedText' : 'text'}
              style={estilos.nome}
            >
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { flexDirection: 'row', gap: espaco.optionGap },
  empilhado: { flexDirection: 'column' },
  opcao: {
    minHeight: tamanho.option,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borda.control.width,
    borderColor: borda.control.color,
    borderRadius: raio.control,
    paddingHorizontal: espaco.rowGap,
    paddingVertical: espaco.buttonGap,
  },
  lado: { flex: 1 },
  marcada: { backgroundColor: cores.controlSelected, borderColor: cores.controlSelected },
  nome: { textAlign: 'center' },
});
