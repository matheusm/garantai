import { router } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { Cabecalho, LinhaAcao, LinhaPontilhada, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { espaco } from '../../tema';

const LINHAS = [
  { titulo: 'Consulta de nota', rota: rotas.provedores },
  { titulo: 'Avisos', rota: rotas.avisos },
  { titulo: 'Exportar e restaurar dados', rota: rotas.dados },
  { titulo: 'Privacidade, licenças e código', rota: rotas.sobre },
] as const;

export function TelaAjustes() {
  return (
    <Tela>
      <Cabecalho titulo="Ajustes" />
      <View style={estilos.linhas}>
        {LINHAS.map(({ titulo, rota }) => (
          <Fragment key={rota}>
            <LinhaAcao titulo={titulo} aoTocar={() => router.push(rota)} />
            <LinhaPontilhada />
          </Fragment>
        ))}
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  linhas: { paddingHorizontal: espaco.screenInline },
});
