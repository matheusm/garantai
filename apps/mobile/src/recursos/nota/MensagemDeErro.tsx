import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { Texto } from '../../componentes';
import type { Cor } from '../../tema';

export interface MensagemDeErroProps {
  texto: string;
  /** O vermelho não tem contraste sobre o amarelo: lá, use "text". */
  cor?: Cor;
}

/** Erro escrito na tela e lido em voz alta quando aparece. */
export function MensagemDeErro({ texto, cor = 'textDanger' }: MensagemDeErroProps) {
  useEffect(() => {
    // No Android, a região viva já anuncia. O iOS não tem esse recurso.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(texto);
  }, [texto]);
  return (
    <Texto cor={cor} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {texto}
    </Texto>
  );
}
