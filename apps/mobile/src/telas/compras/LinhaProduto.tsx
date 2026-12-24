import type { ProdutoDaLista } from '@app/core';
import { Pressable, StyleSheet, View } from 'react-native';
import { Texto, useLetraAmpliada } from '../../componentes';
import { espaco } from '../../tema';
import { textosDaLinha } from './textos';

export function LinhaProduto({ item, aoTocar }: { item: ProdutoDaLista; aoTocar: () => void }) {
  const ampliada = useLetraAmpliada();
  const { apoio, estado, rotulo } = textosDaLinha(item);
  const vencida = item.situacao?.estado === 'vencida';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      style={({ pressed }) => [
        estilos.linha,
        ampliada && estilos.empilhada,
        pressed && estilos.pressionada,
      ]}
    >
      <View style={!ampliada && estilos.nomes}>
        <Texto
          estilo="rowStrong"
          cor={vencida ? 'textMuted' : 'text'}
          {...(!ampliada && { numberOfLines: 2 })}
        >
          {item.produto.nome}
        </Texto>
        <Texto estilo="caption" cor="textMuted">
          {apoio}
        </Texto>
      </View>
      {estado !== null && (
        <Texto estilo="rowBold" cor={vencida ? 'textDanger' : 'text'}>
          {estado}
        </Texto>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaco.rowGap,
    paddingVertical: espaco.rowBlock,
  },
  empilhada: { flexDirection: 'column', alignItems: 'flex-start', gap: espaco.textStackTight },
  nomes: { flex: 1, gap: espaco.textStackTight },
  pressionada: { opacity: 0.6 },
});
