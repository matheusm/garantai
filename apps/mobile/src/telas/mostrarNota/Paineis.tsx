import { formatarDataCurta } from '@app/core';
import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, Linking, Platform, StyleSheet, View } from 'react-native';
import { Botao, Texto } from '../../componentes';
import { explicarRecusa, resumoDoRascunho } from '../../recursos/arquivos/captura';
import { espaco } from '../../tema';
import type { Captura, Painel } from './useCaptura';

/** Mensagem no lugar da câmera. */
function Mensagem({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto?: string;
  children?: ReactNode;
}) {
  useEffect(() => {
    // O Android já anuncia pela região viva; o iOS não tem isso.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(titulo);
  }, [titulo]);
  return (
    <View style={estilos.painel}>
      <View accessibilityLiveRegion="polite" style={estilos.textos}>
        <Texto estilo="heading" cor="textOnInverse" accessibilityRole="header">
          {titulo}
        </Texto>
        {texto !== undefined && <Texto cor="textOnInverse">{texto}</Texto>}
      </View>
      {children}
    </View>
  );
}

export function SemPermissao() {
  return (
    <Mensagem titulo="A câmera está desligada para este app">
      <Botao
        variante="primarioSobreTinta"
        titulo="Abrir ajustes"
        aoTocar={() => void Linking.openSettings()}
      />
    </Mensagem>
  );
}

export const CameraFalhou = () => (
  <Mensagem
    titulo="Não deu para ligar a câmera"
    texto="Digite a chave, escolha um arquivo ou preencha à mão."
  />
);

export function PainelDaCaptura({ painel, captura }: { painel: Painel; captura: Captura }) {
  switch (painel.tipo) {
    case 'em-aberto':
      return (
        <Mensagem
          titulo="Você tem uma compra em aberto"
          texto={`${resumoDoRascunho(painel.rascunho)}. Se começar outra, os dados e os arquivos desta serão apagados.`}
        >
          <Botao
            variante="primarioSobreTinta"
            titulo="Continuar"
            rotulo="Continuar a compra em aberto"
            aoTocar={() => captura.continuar(painel.rascunho)}
          />
          <Botao
            variante="contornoSobreTinta"
            titulo="Começar outra"
            aoTocar={() => captura.comecarOutra(painel.rascunho.id)}
          />
        </Mensagem>
      );
    case 'ja-guardada': {
      const { loja, dataCompra } = painel.compra;
      const quando = `compra de ${formatarDataCurta(dataCompra)}`;
      return (
        <Mensagem
          titulo="Esta nota já está guardada"
          texto={loja === null ? `É a ${quando}.` : `${loja}, ${quando}.`}
        >
          <Botao
            variante="primarioSobreTinta"
            titulo="Ver compra"
            aoTocar={() => captura.verCompra(painel.compra)}
          />
          <Botao
            variante="contornoSobreTinta"
            titulo="Guardar de novo"
            aoTocar={() => captura.usarCodigo(painel.codigo, true)}
          />
          <Botao
            variante="textoSobreTinta"
            titulo="Ler outro código"
            aoTocar={captura.fecharAviso}
          />
        </Mensagem>
      );
    }
    case 'parte-recusada':
      return (
        <Mensagem {...explicarRecusa(painel.nomes)}>
          <Botao
            variante="primarioSobreTinta"
            titulo="Continuar com os outros"
            rotulo="Continuar com os outros arquivos, que já foram guardados"
            aoTocar={() => captura.continuar(painel.rascunho)}
          />
        </Mensagem>
      );
    case 'erro':
      return (
        <Mensagem {...painel.mensagem}>
          <Botao variante="primarioSobreTinta" titulo={painel.acao} aoTocar={painel.repetir} />
          <Botao variante="textoSobreTinta" titulo="Voltar" aoTocar={captura.fecharAviso} />
        </Mensagem>
      );
  }
}

const estilos = StyleSheet.create({
  painel: {
    alignSelf: 'stretch',
    gap: espaco.rowGap,
    paddingHorizontal: espaco.screenInline,
    paddingVertical: espaco.rowBlock,
  },
  textos: { gap: espaco.textStackGap },
});
