import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Botao, Tela, Texto, useLetraAmpliada } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { usePermissaoDaCamera } from '../../recursos/leitor';
import { cores, espaco, tamanho } from '../../tema';
import { DigitarChave } from './DigitarChave';
import { CameraFalhou, PainelDaCaptura, SemPermissao } from './Paineis';
import { APOIO } from './textos';
import { useCaptura } from './useCaptura';
import { Visor } from './Visor';

/** A partir daqui, botões lado a lado ficam um embaixo do outro. */

const cancelar = () => (router.canGoBack() ? router.back() : router.replace(rotas.compras));

export function TelaMostrarNota() {
  const emFoco = useIsFocused();
  const captura = useCaptura();
  const [digitando, setDigitando] = useState(false);
  const [cameraFalhou, setCameraFalhou] = useState(false);
  const { painel, trabalho } = captura;
  const querCamera =
    emFoco && captura.pronto && !digitando && painel === null && trabalho === null && !cameraFalhou;
  const permissao = usePermissaoDaCamera(querCamera);
  const semCamera = permissao === 'negada';
  const pararDeDigitar = useCallback(() => setDigitando(false), []);

  if (digitando && emFoco && painel === null) {
    return (
      <DigitarChave
        aoVoltar={pararDeDigitar}
        aoLer={captura.usarCodigo}
        aoPreencher={() => {
          setDigitando(false);
          captura.preencherAMao();
        }}
      />
    );
  }

  const centro = () => {
    if (trabalho !== null) {
      return (
        <ActivityIndicator
          accessibilityLabel="Aguarde"
          color={cores.actionOnInverse}
          size="large"
        />
      );
    }
    if (painel !== null) return <PainelDaCaptura painel={painel} captura={captura} />;
    if (semCamera) return <SemPermissao />;
    if (cameraFalhou) return <CameraFalhou />;
    if (!querCamera || permissao !== 'concedida') return null;
    return <Visor aoLer={captura.lerDaCamera} aoFalhar={() => setCameraFalhou(true)} />;
  };

  return (
    <Tela
      fundo="tinta"
      rodape={
        <Acoes
          comCaptura={painel === null}
          semCamera={semCamera}
          dica={captura.dica}
          aoFotografar={captura.fotografar}
          aoEscolher={captura.escolherArquivo}
          aoDigitar={() => setDigitando(true)}
          aoPreencher={captura.preencherAMao}
        />
      }
    >
      {/* As outras telas são brancas: a barra clara só vale enquanto esta está à frente. */}
      {emFoco && <StatusBar style="light" />}
      <View style={estilos.topo}>
        <Botao
          variante="textoSobreTinta"
          titulo="Cancelar"
          estilo="bodyMedium"
          aoTocar={cancelar}
          style={estilos.cancelar}
        />
        <Texto estilo="titleScanner" cor="textOnInverse" accessibilityRole="header">
          Mostre a nota
        </Texto>
      </View>
      <View style={estilos.centro}>{centro()}</View>
    </Tela>
  );
}

interface AcoesProps {
  /** Falso quando há uma pergunta ou um erro na tela: só sobra preencher à mão. */
  comCaptura: boolean;
  semCamera: boolean;
  dica: string | null;
  aoFotografar: () => void;
  aoEscolher: () => void;
  aoDigitar: () => void;
  aoPreencher: () => void;
}

function Acoes(props: AcoesProps) {
  const { comCaptura, semCamera, dica, aoFotografar, aoEscolher, aoDigitar, aoPreencher } = props;
  const grande = useLetraAmpliada();
  const linha = [estilos.linha, grande && estilos.empilhada];
  const lado = grande ? undefined : estilos.lado;
  const preencher = (
    <Botao
      variante="textoSobreTinta"
      titulo="Preencher à mão"
      aoTocar={aoPreencher}
      style={comCaptura && lado}
    />
  );
  if (!comCaptura) return preencher;
  return (
    <View style={estilos.acoes}>
      <Texto cor="textOnInverse" accessibilityLiveRegion="polite">
        {dica ?? APOIO}
      </Texto>
      <View style={linha}>
        {!semCamera && (
          <Botao
            variante="primarioSobreTinta"
            titulo="Fotografar"
            aoTocar={aoFotografar}
            style={lado}
          />
        )}
        <Botao
          variante="contornoSobreTinta"
          titulo="Foto ou PDF"
          aoTocar={aoEscolher}
          style={lado}
        />
      </View>
      <View style={linha}>
        <Botao
          variante="textoSobreTinta"
          titulo="Digitar a chave"
          aoTocar={aoDigitar}
          style={lado}
        />
        {preencher}
      </View>
    </View>
  );
}

/** Altura da linha de "Cancelar": o alvo é maior que o texto e sobra embaixo, sem mover o título. */
const FOLGA_DO_CANCELAR = tamanho.toqueMinimo - 24;

const estilos = StyleSheet.create({
  topo: {
    gap: espaco.buttonGap,
    paddingHorizontal: espaco.screenInline,
    paddingTop: espaco.titleTop,
    paddingBottom: espaco.rowBlock,
  },
  cancelar: {
    alignSelf: 'flex-start',
    justifyContent: 'flex-start',
    marginBottom: -FOLGA_DO_CANCELAR,
    zIndex: 1,
  },
  // Com letra grande a tela rola, e a câmera ainda precisa de uma altura útil.
  centro: {
    flexGrow: 1,
    minHeight: tamanho.scanner / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acoes: { gap: espaco.rowGap },
  linha: { flexDirection: 'row', gap: espaco.buttonGap },
  empilhada: { flexDirection: 'column' },
  lado: { flex: 1 },
});
