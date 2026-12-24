import {
  formatarDataLonga,
  formatarDiaMesCurto,
  momentoLocal,
  partesDaData,
  situacaoDaGarantia,
  type DataCivil,
  type PermissaoAvisos,
  type PrazoGarantia,
} from '@app/core';
import { StyleSheet, View } from 'react-native';
import { Botao, FaixaAmarela, Texto } from '../../componentes';
import { descerNoIos } from '../../recursos/nota';
import { useHoje, useServicos } from '../../servicos';
import { espaco, tipografia } from '../../tema';
import { textoDosAvisos } from './avisos';

/** A data grande encolhe para caber em uma linha, mas não abaixo disto. */
const DATA_MINIMA = 48;
const { fontSize: TAMANHO = 1, lineHeight: ALTURA = 1 } = tipografia.dateHero;
const ESCALA_MINIMA = DATA_MINIMA / TAMANHO;

export interface ResultadoProps {
  inicio: DataCivil;
  /** Falso quando a conta começa na data da compra. */
  contaDaEntrega: boolean;
  prazo: PrazoGarantia | null;
  permissao: PermissaoAvisos | null;
  /** Verdadeiro se a permissão vai ser pedida ao guardar, então ainda não é um problema. */
  vaiPedirPermissao: boolean;
  aoLigarAvisos: () => void;
}

/** Até quando vale, recalculado a cada toque. */
export function Resultado(props: ResultadoProps) {
  const { inicio, contaDaEntrega, prazo } = props;
  const hoje = useHoje();
  if (prazo === null) {
    return (
      <FaixaAmarela style={estilos.faixa}>
        <Texto estilo="heading">Escolha o prazo para ver até quando vale</Texto>
        <Texto>
          {`A conta começa em ${formatarDataLonga(inicio)}, ${contaDaEntrega ? 'o dia da entrega' : 'a data da compra'}.`}
        </Texto>
      </FaixaAmarela>
    );
  }
  const { fim, estado } = situacaoDaGarantia({ inicio, ...prazo }, hoje);
  const vencida = estado === 'vencida';
  const chamada = vencida ? 'Valeu até' : 'Vale até';
  return (
    <FaixaAmarela style={estilos.faixa}>
      <View
        accessible
        accessibilityLabel={`${chamada} ${formatarDataLonga(fim)}`}
        accessibilityLiveRegion="polite"
        style={estilos.data}
      >
        <Texto estilo="value">{chamada}</Texto>
        <Texto
          estilo="dateHero"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={ESCALA_MINIMA}
          style={descerNoIos(TAMANHO, ALTURA)}
        >
          {formatarDiaMesCurto(fim)}
        </Texto>
        <Texto estilo="title">{partesDaData(fim).ano}</Texto>
      </View>
      <Avisos {...props} prazo={prazo} vencida={vencida} />
    </FaixaAmarela>
  );
}

function Avisos({
  inicio,
  prazo,
  permissao,
  vaiPedirPermissao,
  aoLigarAvisos,
  vencida,
}: ResultadoProps & { prazo: PrazoGarantia; vencida: boolean }) {
  const { relogio } = useServicos();
  const semPermissao = permissao === 'negada' || (permissao === 'nao-pedida' && !vaiPedirPermissao);
  if (semPermissao && !vencida) {
    return (
      <View style={estilos.avisos}>
        <Texto>Os avisos estão desligados neste aparelho.</Texto>
        <Botao variante="contorno" titulo="Ligar avisos" aoTocar={aoLigarAvisos} />
      </View>
    );
  }
  return (
    <Texto style={estilos.avisos}>
      {textoDosAvisos({ inicio, ...prazo }, momentoLocal(relogio.agora()))}
    </Texto>
  );
}

const estilos = StyleSheet.create({
  faixa: { gap: espaco.lineGap, paddingTop: 26, paddingBottom: 28 },
  data: { gap: espaco.lineGap },
  avisos: { gap: espaco.buttonGap, paddingTop: 14 },
});
