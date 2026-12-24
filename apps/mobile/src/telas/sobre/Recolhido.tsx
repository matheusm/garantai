import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinhaAcao, LinhaPontilhada } from '../../componentes';
import { espaco } from '../../tema';

/** Texto longo que só aparece quando a pessoa pede. */
export function Recolhido({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <LinhaAcao
        titulo={titulo}
        acao={aberto ? 'Fechar' : 'Ver'}
        expandido={aberto}
        aoTocar={() => setAberto((antes) => !antes)}
      />
      {aberto && <View style={estilos.conteudo}>{children}</View>}
      <LinhaPontilhada />
    </>
  );
}

const estilos = StyleSheet.create({
  conteudo: { gap: espaco.rowGap, paddingBottom: espaco.rowGap },
});
