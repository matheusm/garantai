import { formatarDataCurta, type DataCivil } from '@app/core';
import { useState } from 'react';
import { Botao, CampoData } from '../../componentes';
import { useHoje } from '../../servicos';
import { Painel } from './Painel';

export interface PainelEntregaProps {
  dataCompra: DataCivil;
  /** `null` quando a conta começa na data da compra. */
  inicial: DataCivil | null;
  aoConfirmar: (recebidoEm: DataCivil | null) => void;
  aoFechar: () => void;
}

/** O prazo conta da entrega. Quem comprou pela internet recebe dias depois da nota. */
export function PainelEntrega({ dataCompra, inicial, aoConfirmar, aoFechar }: PainelEntregaProps) {
  const hoje = useHoje();
  const [dia, setDia] = useState(inicial);
  const [tentou, setTentou] = useState(false);
  const serve = dia !== null && dia >= dataCompra && dia <= hoje;
  const erro =
    dia === null
      ? 'Escreva o dia em que você recebeu.'
      : `Use um dia entre a compra, em ${formatarDataCurta(dataCompra)}, e hoje.`;
  const confirmar = () => {
    setTentou(true);
    if (serve) aoConfirmar(dia === dataCompra ? null : dia);
  };
  return (
    <Painel titulo="Quando você recebeu?" aoFechar={aoFechar}>
      <CampoData
        rotulo="Dia da entrega"
        ajuda="A garantia passa a contar desse dia, para todos os produtos desta compra."
        valor={dia}
        erro={tentou && !serve ? erro : null}
        aoMudar={setDia}
      />
      <Botao titulo="Usar este dia" aoTocar={confirmar} />
      {inicial !== null && (
        <Botao
          variante="texto"
          titulo="Contar da data da compra"
          aoTocar={() => aoConfirmar(null)}
        />
      )}
      <Botao variante="texto" titulo="Cancelar" aoTocar={aoFechar} />
    </Painel>
  );
}
