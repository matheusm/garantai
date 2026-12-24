import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { LinhaAcao, LinhaPontilhada } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { useServicos } from '../../servicos';
import { espaco } from '../../tema';

/** Aparece só quando o sistema diz que os avisos não estão liberados. Confere de novo ao voltar. */
export function AvisosDesligados() {
  const { agenda } = useServicos();
  const [desligados, setDesligados] = useState(false);
  const conferir = useCallback(() => {
    agenda.permissao().then(
      (permissao) => setDesligados(permissao !== 'concedida'),
      // Sem resposta do sistema, é melhor calar do que afirmar que estão desligados.
      () => setDesligados(false),
    );
  }, [agenda]);

  useFocusEffect(conferir);
  useEffect(() => {
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') conferir();
    });
    return () => assinatura.remove();
  }, [conferir]);

  if (!desligados) return null;
  return (
    <View style={estilos.bloco}>
      <LinhaAcao
        titulo="Os avisos estão desligados neste aparelho."
        acao="Ligar avisos"
        aoTocar={() => router.push(rotas.avisos)}
      />
      <LinhaPontilhada />
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.titleTop },
});
