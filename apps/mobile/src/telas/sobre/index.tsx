import { marca, urlDoSite } from '@app/marca';
import Constants from 'expo-constants';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { Cabecalho, LinhaAcao, LinhaPontilhada, Tela, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { BIBLIOTECAS_MIT, LICENCA_ARCHIVO, LICENCA_MIT } from './licencas';
import { AVISO_JURIDICO, PRIVACIDADE } from './privacidade';
import { Recolhido } from './Recolhido';

const abrir = (url: string) =>
  Linking.openURL(url).catch(() => Alert.alert('Não deu para abrir o link', url));

function LinhaSite({ titulo, url }: { titulo: string; url: string }) {
  return (
    <>
      <LinhaAcao titulo={titulo} acao="Abrir site" aoTocar={() => void abrir(url)} />
      <LinhaPontilhada />
    </>
  );
}

function Secao({ titulo }: { titulo: string }) {
  return (
    <Texto estilo="heading" accessibilityRole="header">
      {titulo}
    </Texto>
  );
}

export function TelaSobre() {
  const versao = Constants.expoConfig?.version;
  const { repositorio, provisorio } = marca;
  return (
    <Tela>
      <Cabecalho
        titulo="Sobre o app"
        apoio={versao === undefined ? marca.nome : `${marca.nome}, versão ${versao}`}
      />
      <View style={estilos.conteudo}>
        <Secao titulo="Privacidade" />
        {PRIVACIDADE.map(({ titulo, texto }) => (
          <View key={titulo} style={estilos.topico}>
            <Texto estilo="rowBold">{titulo}</Texto>
            <Texto cor="textMuted">{texto}</Texto>
          </View>
        ))}
        {/* Com a marca provisória, o endereço do site ainda não existe. */}
        {!provisorio && (
          <View>
            <LinhaSite titulo="Privacidade no site" url={`${urlDoSite}/privacidade/`} />
          </View>
        )}
        <Secao titulo="Sobre as datas" />
        <Texto cor="textMuted">{AVISO_JURIDICO}</Texto>
        {repositorio !== null && (
          <>
            <Secao titulo="Código aberto" />
            <Texto cor="textMuted">
              Qualquer pessoa pode ler, copiar e melhorar o código, sob a licença MIT.
            </Texto>
            <View>
              <LinhaSite titulo="Ver o código" url={repositorio} />
            </View>
          </>
        )}
        <Secao titulo="Licenças" />
        <View>
          <Recolhido titulo="Fonte Archivo (OFL 1.1)">
            <Texto estilo="caption">{LICENCA_ARCHIVO}</Texto>
          </Recolhido>
          <Recolhido titulo="Bibliotecas do app (MIT)">
            {BIBLIOTECAS_MIT.map(({ nome, aviso }) => (
              <Texto key={nome} estilo="caption">{`${nome}\n${aviso}`}</Texto>
            ))}
            <Texto estilo="caption">{LICENCA_MIT}</Texto>
          </Recolhido>
        </View>
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  conteudo: { gap: espaco.rowGap, paddingHorizontal: espaco.screenInline },
  topico: { gap: espaco.textStackTight },
});
