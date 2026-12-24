import type { Rascunho } from '@app/core';
import { StyleSheet, View } from 'react-native';
import { Campo, CampoData } from '../../componentes';
import { useHoje } from '../../servicos';
import { espaco } from '../../tema';
import { textoDosErros } from './textos';

export interface CamposDaCompraProps {
  rascunho: Pick<Rascunho, 'loja' | 'dataCompra'>;
  mudar: (transformar: (atual: Rascunho) => Rascunho) => void;
  /** Depois que a pessoa tentou continuar, o que falta aparece no campo. */
  cobrarData?: boolean;
}

/** Loja e data, os dois dados que valem para a compra inteira. */
export function CamposDaCompra({ rascunho, mudar, cobrarData = false }: CamposDaCompraProps) {
  const hoje = useHoje();
  const { dataCompra } = rascunho;
  const noFuturo = dataCompra !== null && dataCompra > hoje;
  const semData = cobrarData && dataCompra === null;
  const erro = noFuturo ? 'data-no-futuro' : 'falta-data';
  return (
    <View style={estilos.campos}>
      <Campo
        rotulo="Loja"
        ajuda="Opcional"
        value={rascunho.loja ?? ''}
        onChangeText={(loja) => mudar((atual) => ({ ...atual, loja: loja === '' ? null : loja }))}
      />
      <CampoData
        rotulo="Data da compra"
        ajuda="Está na nota. A garantia é contada a partir dela."
        valor={dataCompra}
        erro={noFuturo || semData ? textoDosErros([erro]) : null}
        aoMudar={(data) => mudar((atual) => ({ ...atual, dataCompra: data }))}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  campos: { gap: espaco.itemBlock },
});
