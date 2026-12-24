import { StyleSheet } from 'react-native';
import { Texto } from '../../componentes';
import { espaco } from '../../tema';
import type { SituacaoGravacao } from './useEdicaoRascunho';

const TEXTOS: Readonly<Record<SituacaoGravacao, string>> = {
  salvo: 'Rascunho salvo. Pode sair e voltar depois.',
  salvando: 'Guardando o rascunho…',
  erro: 'Não deu para guardar o rascunho. Continue nesta tela e tente de novo.',
};

/** Linha abaixo do botão. `pendencia` diz o que falta para continuar. */
export function SituacaoDoRascunho({
  situacao,
  pendencia = null,
}: {
  situacao: SituacaoGravacao;
  pendencia?: string | null;
}) {
  return (
    <>
      {pendencia !== null && (
        <Texto estilo="caption" accessibilityLiveRegion="polite" style={estilos.linha}>
          {pendencia}
        </Texto>
      )}
      <Texto
        estilo="caption"
        cor={situacao === 'erro' ? 'textDanger' : 'textMuted'}
        accessibilityLiveRegion={situacao === 'erro' ? 'polite' : 'none'}
        style={estilos.linha}
      >
        {TEXTOS[situacao]}
      </Texto>
    </>
  );
}

const estilos = StyleSheet.create({
  linha: { paddingTop: espaco.buttonGap, textAlign: 'center' },
});
