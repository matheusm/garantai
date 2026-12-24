import { formatarDataLonga, type ProdutoDaLista, type SituacaoGarantia } from '@app/core';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { FaixaAmarela, Texto, useLetraAmpliada } from '../../componentes';
import { larguraDoNumero, NumeroGigante } from '../../recursos/nota';
import { espaco } from '../../tema';
import { textosDaLinha } from './textos';

const ESPACO_ATE_A_UNIDADE = 12;
/** "dias para" em 18/22, com folga. Cresce com a letra do sistema. */
const LARGURA_DA_UNIDADE = 84;
/** Menor número aceito ao lado da unidade (SPEC, seção 8). Abaixo disso, a unidade desce. */
const NUMERO_MINIMO = 72;

export interface ProximaAVencerProps {
  item: ProdutoDaLista;
  situacao: SituacaoGarantia;
  aoTocar: () => void;
}

export function ProximaAVencer({ item, situacao, aoTocar }: ProximaAVencerProps) {
  const ultimoDia = situacao.estado === 'ultimo-dia';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={textosDaLinha(item).rotulo}
      onPress={aoTocar}
    >
      <FaixaAmarela style={estilos.faixa}>
        <Texto estilo="value">{item.produto.nome}</Texto>
        {ultimoDia ? (
          <Texto estilo="title" style={estilos.ultimoDia}>
            Último dia
          </Texto>
        ) : (
          <Contagem dias={situacao.diasRestantes} />
        )}
        <Texto estilo="label">
          {`${ultimoDia ? 'Vence hoje,' : 'Vence em'} ${formatarDataLonga(situacao.fim)}`}
        </Texto>
      </FaixaAmarela>
    </Pressable>
  );
}

function Contagem({ dias }: { dias: number }) {
  const { width, fontScale } = useWindowDimensions();
  const ampliada = useLetraAmpliada();
  const larguraToda = width - 2 * espaco.screenInline;
  const aoLado = larguraToda - ESPACO_ATE_A_UNIDADE - LARGURA_DA_UNIDADE * fontScale;
  const minimo = larguraDoNumero(String(dias).length, NUMERO_MINIMO, 'countdownHero');
  const empilha = ampliada || aoLado < minimo;
  return (
    <View style={empilha ? undefined : estilos.contagem}>
      <NumeroGigante
        valor={dias}
        estilo="countdownHero"
        larguraLivre={empilha ? larguraToda : aoLado}
        ampliacao={fontScale}
      />
      <Texto estilo="countdownUnit" style={!empilha && estilos.unidade}>
        {`${dias === 1 ? 'dia' : 'dias'} para${empilha ? ' ' : '\n'}acabar`}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  faixa: { paddingBottom: 22 },
  contagem: { flexDirection: 'row', alignItems: 'flex-end', gap: ESPACO_ATE_A_UNIDADE },
  unidade: { paddingBottom: 14 },
  ultimoDia: { paddingVertical: espaco.textStackGap },
});
