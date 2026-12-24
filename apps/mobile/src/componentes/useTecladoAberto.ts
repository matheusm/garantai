import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** O iOS avisa antes da animação; o Android, só depois. */
const EVENTOS =
  Platform.OS === 'ios'
    ? (['keyboardWillShow', 'keyboardWillHide'] as const)
    : (['keyboardDidShow', 'keyboardDidHide'] as const);

export function useTecladoAberto(): boolean {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    const [abriu, fechou] = EVENTOS;
    const assinaturas = [
      Keyboard.addListener(abriu, () => setAberto(true)),
      Keyboard.addListener(fechou, () => setAberto(false)),
    ];
    return () => assinaturas.forEach((assinatura) => assinatura.remove());
  }, []);
  return aberto;
}
