import { limparTexto, type Rascunho } from '@app/core';
import { router } from 'expo-router';
import { Botao } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import type { EdicaoRascunho } from './useEdicaoRascunho';

/** Uma nota pode ter mais de um produto. Só aparece com o primeiro já escrito, para não ficar vazio. */
export function BotaoOutroProduto({
  rascunho,
  edicao,
}: {
  rascunho: Pick<Rascunho, 'itens'> | null;
  edicao: EdicaoRascunho;
}) {
  if (limparTexto(rascunho?.itens[0]?.nome) === null) return null;
  const abrir = async () => {
    if (await edicao.concluir()) {
      router.push({ pathname: rotas.preencherAMao, params: { novo: '1' } });
    }
  };
  return (
    <Botao
      variante="contorno"
      titulo="Adicionar outro produto desta nota"
      aoTocar={() => void abrir()}
    />
  );
}
