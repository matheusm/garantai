import type { Compra, Produto } from '@app/core';
import { Alert } from 'react-native';
import { Botao } from '../../componentes';
import { MensagemDeErro } from '../../recursos/nota';

function textoDaConfirmacao({ produtos, anexos }: Compra): string {
  const alvo =
    produtos.length > 1
      ? `Os ${produtos.length} produtos desta compra e os avisos deles serão apagados`
      : 'O produto e os avisos dele serão apagados';
  const nota = anexos.length > 0 ? ', junto com a nota guardada' : '';
  return `${alvo}${nota}. Não dá para desfazer.`;
}

export interface ApagarCompraProps {
  compra: Compra;
  produto: Produto;
  falhou: boolean;
  aoConfirmar: () => void;
  /** Tira só este produto. A compra, os outros produtos e a nota continuam. */
  aoTirarProduto: () => void;
}

export function ApagarCompra(props: ApagarCompraProps) {
  const { compra, produto, falhou, aoConfirmar, aoTirarProduto } = props;
  const outros = compra.produtos.length - 1;
  const perguntarProduto = () =>
    Alert.alert(
      'Tirar só este produto?',
      `${produto.nome} e os avisos dele serão apagados. ${
        outros === 1 ? 'O outro produto' : `Os outros ${outros} produtos`
      } e a nota continuam guardados. Não dá para desfazer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Tirar', style: 'destructive', onPress: aoTirarProduto },
      ],
    );
  const perguntar = () =>
    Alert.alert('Apagar esta compra?', textoDaConfirmacao(compra), [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: aoConfirmar },
    ]);
  return (
    <>
      {outros > 0 && (
        <Botao titulo="Tirar só este produto" variante="textoPerigo" aoTocar={perguntarProduto} />
      )}
      <Botao titulo="Apagar compra" variante="textoPerigo" aoTocar={perguntar} />
      {falhou && <MensagemDeErro texto="Não deu para apagar. Tente de novo." />}
    </>
  );
}
