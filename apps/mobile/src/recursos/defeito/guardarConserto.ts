import { acharProduto, falha, sucesso, trocarProduto } from '@app/core';
import type { Conserto, Id, Resultado } from '@app/core';
import type { Servicos } from '../../servicos';

export type ErroGuardarConserto = 'produto-nao-existe' | 'nao-gravou';

/** Lê a compra de novo antes de gravar, para não desfazer mudança feita em outra tela. */
export async function guardarConserto(
  servicos: Pick<Servicos, 'compras' | 'relogio'>,
  alvo: { readonly compraId: Id; readonly produtoId: Id },
  conserto: Conserto | null,
): Promise<Resultado<null, ErroGuardarConserto>> {
  try {
    const compra = await servicos.compras.buscar(alvo.compraId);
    const achado = compra && acharProduto([compra], alvo.produtoId);
    if (!achado) return falha('produto-nao-existe');
    const produto = { ...achado.produto, conserto };
    await servicos.compras.salvar(trocarProduto(achado.compra, produto, servicos.relogio.agora()));
    return sucesso(null);
  } catch {
    return falha('nao-gravou');
  }
}
