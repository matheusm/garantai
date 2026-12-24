import { organizarProdutos, type Compra, type Id } from '@app/core';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, FaixaAmarela, LinhaPontilhada, Tela, Texto } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { DepoisDeUmTempo, MensagemDeErro } from '../../recursos/nota';
import { useCompras, useHoje, useServicos } from '../../servicos';
import { espaco } from '../../tema';
import { AvisosDesligados } from './AvisosDesligados';
import { BotaoAjustes } from './BotaoAjustes';
import { CompraEmAberto } from './CompraEmAberto';
import { LinhaProduto } from './LinhaProduto';
import { ListaCarregando } from './ListaCarregando';
import { ProximaAVencer } from './ProximaAVencer';

export function TelaCompras() {
  const compras = useCompras();
  const { lojaCompras } = useServicos();
  const rodape =
    compras.estado === 'erro' ? (
      <Botao titulo="Tentar de novo" aoTocar={() => void lojaCompras.recarregar()} />
    ) : (
      <Botao titulo="Guardar uma nota" aoTocar={() => router.push(rotas.mostrarNota)} />
    );
  return (
    <Tela rodape={rodape}>
      <Cabecalho titulo="Minhas compras" acao={<BotaoAjustes />} />
      {compras.estado === 'carregando' && (
        <DepoisDeUmTempo>
          <ListaCarregando />
        </DepoisDeUmTempo>
      )}
      {compras.estado === 'erro' && (
        <View style={estilos.lista}>
          <MensagemDeErro texto="Não deu para abrir suas compras. Nada foi apagado." />
        </View>
      )}
      {compras.estado === 'pronto' && <Lista compras={compras.valor} />}
    </Tela>
  );
}

const abrir = (id: Id) => () => router.push(rotas.produto(id));

function Lista({ compras }: { compras: readonly Compra[] }) {
  const { destaque, lista } = organizarProdutos(compras, useHoje());
  if (destaque === null && lista.length === 0) {
    return (
      <>
        <Vazia />
        <CompraEmAberto />
      </>
    );
  }
  return (
    <>
      {destaque?.situacao ? (
        <>
          <ProximaAVencer
            item={destaque}
            situacao={destaque.situacao}
            aoTocar={abrir(destaque.produto.id)}
          />
          <AvisosDesligados />
        </>
      ) : (
        <FaixaAmarela>
          <Texto estilo="heading">Nenhuma garantia ativa</Texto>
        </FaixaAmarela>
      )}
      <CompraEmAberto />
      <View style={estilos.lista}>
        {lista.map((item, indice) => (
          <Fragment key={item.produto.id}>
            {indice > 0 && <LinhaPontilhada />}
            <LinhaProduto item={item} aoTocar={abrir(item.produto.id)} />
          </Fragment>
        ))}
      </View>
    </>
  );
}

function Vazia() {
  return (
    <FaixaAmarela style={estilos.vazia}>
      <Texto estilo="title">Guarde sua primeira nota</Texto>
      <Texto>Leia o código, tire uma foto ou escolha o PDF.</Texto>
    </FaixaAmarela>
  );
}

const estilos = StyleSheet.create({
  lista: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.titleTop },
  vazia: { gap: espaco.textStackGap },
});
