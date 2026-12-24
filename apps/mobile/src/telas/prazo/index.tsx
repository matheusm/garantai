import { inicioDaGarantia, type Rascunho } from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { Botao, Cabecalho, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { ComRascunho, useEdicaoRascunho } from '../../recursos/cadastro';
import { Prazos } from './Prazos';

export function TelaPrazo() {
  const edicao = useEdicaoRascunho();
  // Ao guardar, o rascunho some antes de a próxima tela abrir. Esta continua como estava.
  const [guardando, setGuardando] = useState<Rascunho | null>(null);
  const estado =
    guardando === null ? edicao.rascunho : { estado: 'pronto' as const, valor: guardando };
  return (
    <ComRascunho estado={estado}>
      {(rascunho) => {
        const { dataCompra } = rascunho;
        const inicio = inicioDaGarantia(rascunho);
        const escolhidos = rascunho.itens.flatMap(({ escolhido }, i) => (escolhido ? [i] : []));
        if (dataCompra === null || inicio === null || escolhidos.length === 0)
          return <FaltaConferir />;
        return (
          <Prazos
            rascunho={rascunho}
            dataCompra={dataCompra}
            inicio={inicio}
            escolhidos={escolhidos}
            edicao={edicao}
            aoGuardar={setGuardando}
          />
        );
      }}
    </ComRascunho>
  );
}

function FaltaConferir() {
  return (
    <Tela
      rodape={
        <Botao titulo="Conferir a compra" aoTocar={() => router.dismissTo(rotas.conferirCompra)} />
      }
    >
      <Cabecalho
        titulo="Falta conferir a compra"
        apoio="Para calcular o prazo, escolha o produto e a data da compra."
      />
    </Tela>
  );
}
