import { Pressable, StyleSheet } from 'react-native';
import { tamanho } from '../tema';
import { Texto } from './Texto';
import { useLetraAmpliada } from './useLetraAmpliada';

export interface LinhaAcaoProps {
  titulo: string;
  /** "Somar", "Adicionar", "Ligado". */
  acao?: string;
  aoTocar: () => void;
  /** Ação em 17/22 negrito, como "Somar". */
  acaoForte?: boolean;
  /** Só para linha que abre e fecha conteúdo logo abaixo. */
  expandido?: boolean;
}

/** Linha inteira tocável, sem divisória. Use `LinhaPontilhada` entre elas. */
export function LinhaAcao({ titulo, acao, aoTocar, acaoForte = false, expandido }: LinhaAcaoProps) {
  const empilhada = useLetraAmpliada();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={acao === undefined ? titulo : `${titulo}, ${acao}`}
      accessibilityState={expandido === undefined ? undefined : { expanded: expandido }}
      onPress={aoTocar}
      style={({ pressed }) => [
        estilos.linha,
        empilhada && estilos.empilhada,
        pressed && estilos.pressionada,
      ]}
    >
      <Texto estilo="rowRegular" style={!empilhada && estilos.titulo}>
        {titulo}
      </Texto>
      {acao !== undefined && <Texto estilo={acaoForte ? 'rowBold' : 'value'}>{acao}</Texto>}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    minHeight: tamanho.buttonPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
  },
  // Com letra grande, lado a lado sobraria uma coluna estreita que corta as palavras.
  empilhada: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  titulo: { flex: 1 },
  pressionada: { opacity: 0.6 },
});
