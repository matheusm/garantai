import type { DescricaoProvedor } from '@app/providers';
import { Fragment } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { LinhaAcao, LinhaPontilhada, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { NAO_TESTADA, textoDasNotas } from './textos';

const abrir = (url: string) =>
  Linking.openURL(url).catch(() => Alert.alert('Não deu para abrir o link', url));

/** Custo, dados enviados e links oficiais, antes de a pessoa colar qualquer chave. */
export function Detalhes({ descricao }: { descricao: DescricaoProvedor }) {
  const { site, paginaDePrecos, paginaDaChave, vias, avisoDeCusto, avisoDePrivacidade } = descricao;
  const blocos = [
    { titulo: 'Custo', texto: `${avisoDeCusto} Quem cobra é o provedor.` },
    { titulo: 'O que sai do aparelho', texto: avisoDePrivacidade },
    { titulo: 'Notas', texto: textoDasNotas(descricao) },
    { titulo: 'Antes de contratar', texto: `${NAO_TESTADA} ${descricao.avisoDeUso}` },
  ];
  const links = [
    { titulo: 'Site oficial', url: site },
    { titulo: 'Preços', url: paginaDePrecos },
    { titulo: 'Como criar a chave', url: paginaDaChave },
    ...vias.flatMap(({ nome, paginaDaChave: url }) =>
      url === undefined ? [] : [{ titulo: `Como criar a chave (${nome})`, url }],
    ),
  ].filter(({ url }, i, todos) => todos.findIndex((outro) => outro.url === url) === i);
  return (
    <View style={estilos.detalhes}>
      {blocos.map(({ titulo, texto }) => (
        <View key={titulo} style={estilos.bloco}>
          <Texto estilo="rowBold" accessibilityRole="header">
            {titulo}
          </Texto>
          <Texto cor="textMuted">{texto}</Texto>
        </View>
      ))}
      <View>
        {links.map(({ titulo, url }) => (
          <Fragment key={url}>
            <LinhaPontilhada />
            <LinhaAcao titulo={titulo} acao="Abrir site" aoTocar={() => void abrir(url)} />
          </Fragment>
        ))}
        <LinhaPontilhada />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  detalhes: { gap: espaco.rowGap },
  bloco: { gap: espaco.textStackTight },
});
