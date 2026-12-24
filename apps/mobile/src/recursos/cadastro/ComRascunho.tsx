import type { Rascunho } from '@app/core';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Botao, Cabecalho, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { useServicos, type EstadoLoja } from '../../servicos';

/** Só desenha a tela quando há rascunho. Cobre leitura, falha e rascunho que não existe mais. */
export function ComRascunho({
  estado,
  children,
}: {
  estado: EstadoLoja<Rascunho | null>;
  children: (rascunho: Rascunho) => ReactNode;
}) {
  const { lojaRascunho } = useServicos();
  if (estado.estado === 'carregando') return <Tela>{null}</Tela>;
  if (estado.estado === 'erro') {
    return (
      <Tela
        rodape={<Botao titulo="Tentar de novo" aoTocar={() => void lojaRascunho.recarregar()} />}
      >
        <Cabecalho
          titulo="Não deu para abrir o rascunho"
          apoio="Nada foi apagado. Tente de novo ou feche e abra o app."
        />
      </Tela>
    );
  }
  if (estado.valor === null) {
    return (
      <Tela
        rodape={
          <>
            <Botao titulo="Guardar uma nota" aoTocar={() => router.dismissTo(rotas.mostrarNota)} />
            <Botao
              variante="texto"
              titulo="Ver minhas compras"
              aoTocar={() => router.dismissTo(rotas.compras)}
            />
          </>
        }
      >
        <Cabecalho
          titulo="Nenhuma compra em andamento"
          apoio="Comece pela nota: leia o código, tire uma foto ou escolha o PDF."
        />
      </Tela>
    );
  }
  return children(estado.valor);
}
