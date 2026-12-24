import type { Id } from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { Botao, Cabecalho, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { useHoje, useProduto, useServicos } from '../../servicos';
import { FormularioConserto } from './FormularioConserto';
import { MENSAGEM_INICIAL, PainelDefeito } from './PainelDefeito';

export interface TelaDefeitoProps {
  produtoId: Id;
}

export function TelaDefeito({ produtoId }: TelaDefeitoProps) {
  const { lojaCompras } = useServicos();
  const achado = useProduto(produtoId);
  const hoje = useHoje();
  const [registrando, setRegistrando] = useState(false);
  // Fica aqui para não se perder quando o registro do conserto abre por cima do painel.
  const [rascunho, setRascunho] = useState(MENSAGEM_INICIAL);

  if (achado.estado === 'carregando') {
    return (
      <Tela>
        <Cabecalho titulo="Vamos acionar a garantia" />
      </Tela>
    );
  }
  if (achado.estado === 'erro') {
    return (
      <Tela
        rodape={<Botao titulo="Tentar de novo" aoTocar={() => void lojaCompras.recarregar()} />}
      >
        <Cabecalho titulo="Não deu para abrir seus dados" apoio="Tente de novo." />
      </Tela>
    );
  }
  if (achado.valor === null) {
    return (
      <Tela
        rodape={
          <Botao titulo="Ver minhas compras" aoTocar={() => router.dismissTo(rotas.compras)} />
        }
      >
        <Cabecalho
          titulo="Produto não encontrado"
          apoio="Ele não está mais guardado neste aparelho."
        />
      </Tela>
    );
  }

  const { compra, produto } = achado.valor;
  return registrando ? (
    <FormularioConserto
      alvo={{ compraId: compra.id, produtoId: produto.id }}
      nomeDoProduto={produto.nome}
      conserto={produto.conserto}
      hoje={hoje}
      dataCompra={compra.dataCompra}
      aoFechar={() => setRegistrando(false)}
    />
  ) : (
    <PainelDefeito
      compra={compra}
      produto={produto}
      hoje={hoje}
      rascunho={rascunho}
      aoMudarRascunho={setRascunho}
      aoRegistrar={() => setRegistrando(true)}
    />
  );
}
