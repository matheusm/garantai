import { lerChave } from '@app/core';
import { ComRascunho } from '../../recursos/cadastro';
import { useRascunho } from '../../servicos';
import { Consulta } from './Consulta';
import { SemCodigo } from './SemCodigo';

export function TelaConsultarNota() {
  const estado = useRascunho();
  return (
    <ComRascunho estado={estado}>
      {(rascunho) => {
        const nota = rascunho.chaveNota === null ? null : lerChave(rascunho.chaveNota);
        if (nota === null || !nota.ok) return <SemCodigo />;
        return (
          <Consulta
            key={rascunho.id}
            consulta={{ nota: nota.valor, urlQr: rascunho.urlNota }}
            alertas={rascunho.alertas}
          />
        );
      }}
    </ComRascunho>
  );
}
