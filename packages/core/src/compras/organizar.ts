import type { DataCivil } from '../datas/dataCivil';
import { situacaoDaGarantia, type Id, type SituacaoGarantia } from '../garantia/garantia';
import type { Compra, Produto } from './compra';

export interface ProdutoDaLista {
  readonly compra: Compra;
  readonly produto: Produto;
  /** `null` quando a pessoa não cadastrou garantia. */
  readonly situacao: SituacaoGarantia | null;
}

export interface ListaOrganizada {
  /** A garantia ativa que termina primeiro. Não se repete em `lista`. */
  readonly destaque: ProdutoDaLista | null;
  /** Ativas por data crescente, sem garantia cadastrada e, no fim, vencidas da mais recente. */
  readonly lista: readonly ProdutoDaLista[];
}

const comparar = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export function organizarProdutos(compras: readonly Compra[], hoje: DataCivil): ListaOrganizada {
  const todos = compras.flatMap((compra) =>
    compra.produtos.map((produto): ProdutoDaLista => ({
      compra,
      produto,
      situacao: produto.garantia && situacaoDaGarantia(produto.garantia, hoje),
    })),
  );
  const fim = ({ situacao }: ProdutoDaLista): string => situacao?.fim ?? '';
  const ativas = todos
    .filter(({ situacao }) => situacao !== null && situacao.estado !== 'vencida')
    .sort((a, b) => comparar(fim(a), fim(b)) || comparar(a.produto.id, b.produto.id));
  const semGarantia = todos
    .filter(({ situacao }) => situacao === null)
    .sort((a, b) => comparar(b.compra.dataCompra, a.compra.dataCompra));
  const vencidas = todos
    .filter(({ situacao }) => situacao?.estado === 'vencida')
    .sort((a, b) => comparar(fim(b), fim(a)) || comparar(a.produto.id, b.produto.id));
  const [destaque = null, ...restantes] = ativas;
  return { destaque, lista: [...restantes, ...semGarantia, ...vencidas] };
}

export function acharProduto(
  compras: readonly Compra[],
  produtoId: Id,
): { readonly compra: Compra; readonly produto: Produto } | null {
  for (const compra of compras) {
    const produto = compra.produtos.find(({ id }) => id === produtoId);
    if (produto) return { compra, produto };
  }
  return null;
}

/**
 * Tira um produto e mantém o resto da compra: loja, nota e valor total, que são da nota inteira. O
 * último produto não sai por aqui: sem nenhum, a compra não apareceria em tela nenhuma.
 */
export function tirarProduto(compra: Compra, produtoId: Id, agora: Date): Compra {
  const produtos = compra.produtos.filter(({ id }) => id !== produtoId);
  return produtos.length === 0
    ? compra
    : { ...compra, produtos, atualizadaEm: agora.toISOString() };
}

/** Troca um produto dentro da compra, sem alterar o objeto original. */
export function trocarProduto(compra: Compra, produto: Produto, agora: Date): Compra {
  return {
    ...compra,
    produtos: compra.produtos.map((atual) => (atual.id === produto.id ? produto : atual)),
    atualizadaEm: agora.toISOString(),
  };
}
