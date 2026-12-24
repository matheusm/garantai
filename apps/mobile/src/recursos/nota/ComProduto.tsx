import type { Compra, Id, Produto } from '@app/core';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Tela, Texto } from '../../componentes';
import { useProduto, useServicos } from '../../servicos';
import { espaco } from '../../tema';
import { DepoisDeUmTempo } from './DepoisDeUmTempo';
import { fecharTela } from './fecharTela';

export interface ProdutoAberto {
  readonly compra: Compra;
  readonly produto: Produto;
}

export interface ComProdutoProps {
  id: Id;
  children: (aberto: ProdutoAberto) => ReactNode;
}

/** Espera o produto e cuida do que pode faltar: leitura lenta, erro no banco e produto apagado. */
export function ComProduto({ id, children }: ComProdutoProps) {
  const { lojaCompras } = useServicos();
  const estado = useProduto(id);

  if (estado.estado === 'carregando') {
    return (
      <Tela>
        <DepoisDeUmTempo>
          <View style={estilos.aviso}>
            <Texto cor="textMuted">Abrindo o produto</Texto>
          </View>
        </DepoisDeUmTempo>
      </Tela>
    );
  }
  if (estado.estado === 'erro') {
    return (
      <Tela
        rodape={<Botao titulo="Tentar de novo" aoTocar={() => void lojaCompras.recarregar()} />}
      >
        <Cabecalho
          titulo="Não deu para abrir este produto"
          apoio="Não conseguimos ler os dados guardados neste aparelho."
        />
      </Tela>
    );
  }
  if (estado.valor === null) {
    return (
      <Tela rodape={<Botao titulo="Voltar" aoTocar={fecharTela} />}>
        <Cabecalho
          titulo="Produto não encontrado"
          apoio="Ele pode ter sido apagado deste aparelho."
        />
      </Tela>
    );
  }
  return children(estado.valor);
}

const estilos = StyleSheet.create({
  aviso: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.titleTop },
});
