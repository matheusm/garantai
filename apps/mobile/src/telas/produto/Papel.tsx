import type { Anexo, Compra } from '@app/core';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { FaixaAmarela, Texto, useLetraAmpliada } from '../../componentes';
import { cores, espaco, tamanho } from '../../tema';
import { Cupom } from './Cupom';

const TOPO_DA_FAIXA = 24;
/** O que aparece do papel de 300: a faixa corta o resto. */
const PARTE_VISIVEL = tamanho.receiptArea - TOPO_DA_FAIXA;

export interface PapelProps {
  compra: Compra;
  /** `null` quando não há arquivo: o cupom aparece, mas não abre nada. */
  anexo: Anexo | null;
  uri: string | null;
  aoAbrir: () => void;
  aoFalharImagem: () => void;
}

export function Papel({ compra, anexo, uri, aoAbrir, aoFalharImagem }: PapelProps) {
  const ampliada = useLetraAmpliada();
  const largura = ampliada && estilos.papelLargo;
  if (anexo === null) {
    return (
      <FaixaAmarela style={estilos.faixa}>
        <View style={[estilos.papel, estilos.cupom, largura]}>
          <Cupom compra={compra} />
        </View>
      </FaixaAmarela>
    );
  }
  const ehFoto = anexo.tipo === 'foto' && uri !== null;
  return (
    <FaixaAmarela style={estilos.faixa}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          ehFoto ? 'Foto da nota. Abrir original' : 'Resumo da nota. Abrir original'
        }
        onPress={aoAbrir}
        style={({ pressed }) => [
          estilos.papel,
          !ehFoto && estilos.cupom,
          largura,
          pressed && estilos.pressionado,
        ]}
      >
        {ehFoto ? (
          <Image
            source={{ uri }}
            contentFit="cover"
            contentPosition="top"
            onError={aoFalharImagem}
            style={estilos.foto}
            testID="miniatura"
          />
        ) : (
          <Cupom compra={compra} />
        )}
      </Pressable>
    </FaixaAmarela>
  );
}

export function PapelAusente() {
  return (
    <FaixaAmarela style={estilos.ausente}>
      <Texto estilo="heading">Não conseguimos abrir este arquivo</Texto>
      <Texto>Os dados da compra continuam guardados.</Texto>
    </FaixaAmarela>
  );
}

const estilos = StyleSheet.create({
  faixa: {
    minHeight: tamanho.receiptArea,
    alignItems: 'center',
    paddingTop: TOPO_DA_FAIXA,
    paddingBottom: 0,
  },
  papel: {
    width: tamanho.receipt.width,
    maxWidth: '100%',
    // Cresce com o conteúdo, em vez de cortar um item ou o total.
    minHeight: PARTE_VISIVEL,
    backgroundColor: cores.receiptPaper,
  },
  papelLargo: { width: '100%' },
  cupom: { gap: 10, padding: 20 },
  foto: { width: '100%', height: PARTE_VISIVEL },
  pressionado: { opacity: 0.6 },
  ausente: { gap: espaco.textStackGap },
});
