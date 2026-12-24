import { StyleSheet } from 'react-native';
import { Botao, FaixaAmarela, Texto } from '../../componentes';
import { espaco } from '../../tema';

export interface FaixaProntoProps {
  itens: string;
  /** Ausente quando o número de série já está guardado. */
  aoAdicionarSerie?: () => void;
}

export function FaixaPronto({ itens, aoAdicionarSerie }: FaixaProntoProps) {
  return (
    <FaixaAmarela style={estilos.faixa}>
      <Texto estilo="heading" accessibilityRole="header">
        Já está pronto para enviar
      </Texto>
      <Texto>{itens}</Texto>
      {aoAdicionarSerie && (
        <Botao
          titulo="Adicionar número de série"
          variante="texto"
          aoTocar={aoAdicionarSerie}
          style={estilos.acao}
        />
      )}
    </FaixaAmarela>
  );
}

const estilos = StyleSheet.create({
  // O cabeçalho comum termina 2 antes do que o quadro 7 desenha.
  faixa: { gap: espaco.lineGap, marginTop: espaco.textStackTight },
  acao: { alignItems: 'flex-start', paddingHorizontal: 0 },
});
