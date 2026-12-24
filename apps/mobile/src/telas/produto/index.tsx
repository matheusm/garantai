import {
  apagarCompra,
  formatarDataCurta,
  situacaoDaGarantia,
  tirarProduto,
  type Id,
  type SituacaoGarantia,
} from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { ComProduto, type ProdutoAberto } from '../../recursos/nota';
import { useHoje, useServicos } from '../../servicos';
import { espaco } from '../../tema';
import { ApagarCompra } from './ApagarCompra';
import { DadosDoProduto } from './DadosDoProduto';
import { NotaGuardada } from './NotaGuardada';

export interface TelaProdutoProps {
  produtoId: Id;
}

export function TelaProduto({ produtoId }: TelaProdutoProps) {
  const servicos = useServicos();
  // O produto some da lista antes de a tela fechar. Sem o nome guardado aqui, piscaria
  // "Produto não encontrado".
  const [apagando, setApagando] = useState<{ nome: string; apoio: string } | null>(null);
  const [falhou, setFalhou] = useState(false);

  const executar = async (nome: string, apoio: string, acao: () => Promise<void>) => {
    setFalhou(false);
    setApagando({ nome, apoio });
    try {
      await acao();
      router.dismissTo(rotas.compras);
    } catch {
      setApagando(null);
      setFalhou(true);
    }
  };

  if (apagando !== null) {
    return (
      <Tela>
        <Cabecalho titulo={apagando.nome} apoio={apagando.apoio} />
      </Tela>
    );
  }
  return (
    <ComProduto id={produtoId}>
      {(aberto) => (
        <Produto
          {...aberto}
          falhouAoApagar={falhou}
          aoApagar={() =>
            void executar(aberto.produto.nome, 'Apagando a compra', () =>
              apagarCompra(servicos, aberto.compra.id),
            )
          }
          aoTirar={() =>
            void executar(aberto.produto.nome, 'Tirando o produto', () =>
              servicos.compras.salvar(
                tirarProduto(aberto.compra, aberto.produto.id, servicos.relogio.agora()),
              ),
            )
          }
        />
      )}
    </ComProduto>
  );
}

function textoDaGarantia(situacao: SituacaoGarantia | null): string {
  if (situacao === null) return 'Sem garantia cadastrada';
  const { estado, diasRestantes, fim } = situacao;
  if (estado === 'vencida') return `Garantia vencida em ${formatarDataCurta(fim)}`;
  if (estado === 'ultimo-dia') return 'Último dia de garantia';
  return `Na garantia por mais ${diasRestantes === 1 ? '1 dia' : `${diasRestantes} dias`}`;
}

interface ProdutoProps extends ProdutoAberto {
  falhouAoApagar: boolean;
  aoApagar: () => void;
  aoTirar: () => void;
}

function Produto(props: ProdutoProps) {
  const { compra, produto, falhouAoApagar, aoApagar, aoTirar } = props;
  const hoje = useHoje();
  const situacao = produto.garantia && situacaoDaGarantia(produto.garantia, hoje);
  const corrigir = () => router.push(rotas.editarProduto(produto.id));
  return (
    <Tela
      rodape={<Botao titulo="Deu defeito" aoTocar={() => router.push(rotas.defeito(produto.id))} />}
    >
      <Cabecalho
        titulo={produto.nome}
        apoio={textoDaGarantia(situacao)}
        corDoApoio={situacao?.estado === 'vencida' ? 'textDanger' : 'textMuted'}
        entreLinhas={espaco.lineGapWide}
      />
      <NotaGuardada compra={compra} />
      <DadosDoProduto compra={compra} produto={produto} situacao={situacao} aoCorrigir={corrigir} />
      <View style={estilos.fim}>
        <Botao titulo="Corrigir dados" variante="texto" aoTocar={corrigir} />
        <ApagarCompra
          compra={compra}
          produto={produto}
          falhou={falhouAoApagar}
          aoConfirmar={aoApagar}
          aoTirarProduto={aoTirar}
        />
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  fim: { gap: 4, paddingHorizontal: espaco.screenInline, paddingTop: espaco.rowGap },
});
