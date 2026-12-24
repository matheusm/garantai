import { formatarReais, type ItemRascunho } from '@app/core';
import { View } from 'react-native';
import { ItemSelecionavel } from '../../componentes';

function detalheDoItem({ quantidade, valorCentavos }: ItemRascunho): string | undefined {
  const partes = [
    ...(quantidade === 1 ? [] : [`${String(quantidade).replace('.', ',')} un.`]),
    ...(valorCentavos === null ? [] : [formatarReais(valorCentavos)]),
  ];
  return partes.length === 0 ? undefined : partes.join(' · ');
}

/** Dá para escolher vários: cada um segue para o próprio prazo. */
export function ItensDaNota({
  itens,
  aoTocar,
}: {
  itens: readonly ItemRascunho[];
  aoTocar: (indice: number) => void;
}) {
  return (
    <View>
      {itens.map((item, indice) => (
        <ItemSelecionavel
          // A nota pode repetir o mesmo produto, e a ordem não muda nesta tela.
          key={indice}
          titulo={item.nome.trim() === '' ? 'Produto sem nome' : item.nome}
          detalhe={detalheDoItem(item)}
          selecionado={item.escolhido}
          aoTocar={() => aoTocar(indice)}
        />
      ))}
    </View>
  );
}
