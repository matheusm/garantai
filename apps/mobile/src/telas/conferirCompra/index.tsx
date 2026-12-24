import { ComRascunho, useEdicaoRascunho } from '../../recursos/cadastro';
import { Conferencia } from './Conferencia';

export function TelaConferirCompra() {
  const edicao = useEdicaoRascunho();
  return (
    <ComRascunho estado={edicao.rascunho}>
      {(rascunho) => (
        // Se a nota chegar pela consulta ou entrar outro produto, a tela recomeça com a lista.
        <Conferencia
          key={`${rascunho.id}:${rascunho.origem}:${rascunho.itens.length > 1}`}
          rascunho={rascunho}
          edicao={edicao}
        />
      )}
    </ComRascunho>
  );
}
