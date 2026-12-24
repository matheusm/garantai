import { limparTexto, type ItemRascunho, type Rascunho } from '@app/core';

type DadosProduto = Partial<Pick<ItemRascunho, 'nome' | 'valorCentavos'>>;

const NOVO: ItemRascunho = {
  nome: '',
  quantidade: 1,
  valorCentavos: null,
  escolhido: true,
  prazo: null,
};

/** Produto digitado à mão: é o único da compra, então já fica escolhido. */
export function comPrimeiroProduto(rascunho: Rascunho, dados: DadosProduto): Rascunho {
  const [primeiro = NOVO, ...outros] = rascunho.itens;
  return { ...rascunho, itens: [{ ...primeiro, ...dados, escolhido: true }, ...outros] };
}

/** Produto que faltou na leitura da nota. */
export const comNovoProduto = (rascunho: Rascunho, dados: DadosProduto): Rascunho => ({
  ...rascunho,
  itens: [...rascunho.itens, { ...NOVO, ...dados, nome: limparTexto(dados.nome) ?? '' }],
});
