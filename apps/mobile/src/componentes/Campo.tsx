import { LIMITE_TEXTO } from '@app/core';
import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { borda, cores, raio, tamanho, tipografia } from '../tema';
import { Texto } from './Texto';

export interface CampoProps extends Omit<TextInputProps, 'accessibilityLabel'> {
  /** Sempre visível, acima do campo. */
  rotulo: string;
  ajuda?: string;
  erro?: string | null;
}

export function Campo({ rotulo, ajuda, erro, style, onFocus, onBlur, ...resto }: CampoProps) {
  const [focado, setFocado] = useState(false);
  const temErro = typeof erro === 'string';
  const apoio = erro ?? ajuda;
  return (
    <View style={estilos.grupo}>
      <Texto estilo="value">{rotulo}</Texto>
      <TextInput
        placeholderTextColor={cores.inputPlaceholder}
        // O backup recusa texto maior. Quem precisa de menos passa o próprio limite.
        maxLength={LIMITE_TEXTO}
        {...resto}
        accessibilityLabel={rotulo}
        accessibilityHint={apoio}
        onFocus={(evento) => {
          setFocado(true);
          onFocus?.(evento);
        }}
        onBlur={(evento) => {
          setFocado(false);
          onBlur?.(evento);
        }}
        style={[
          tipografia.rowRegular,
          estilos.entrada,
          focado && { borderColor: cores.text },
          temErro && { borderColor: cores.textDanger },
          style,
        ]}
      />
      {apoio !== undefined && (
        <Texto
          estilo="caption"
          cor={temErro ? 'textDanger' : 'textMuted'}
          accessibilityLiveRegion={temErro ? 'polite' : 'none'}
        >
          {apoio}
        </Texto>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 8 },
  entrada: {
    minHeight: tamanho.buttonPrimary,
    borderWidth: borda.control.width,
    borderColor: borda.control.color,
    borderRadius: raio.control,
    backgroundColor: cores.inputBackground,
    color: cores.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
