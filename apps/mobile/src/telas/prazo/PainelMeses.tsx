import { MESES_MAXIMO, mesesValidos } from '@app/core';
import { useState } from 'react';
import { Botao, Campo } from '../../componentes';
import { Painel } from './Painel';

export interface PainelMesesProps {
  titulo: string;
  ajuda: string;
  inicial: number | null;
  aoConfirmar: (meses: number) => void;
  aoFechar: () => void;
  /** Só quando já existe um valor para tirar. */
  aoTirar?: () => void;
}

export function PainelMeses(props: PainelMesesProps) {
  const { titulo, ajuda, inicial, aoConfirmar, aoFechar, aoTirar } = props;
  const [texto, setTexto] = useState(inicial === null ? '' : String(inicial));
  const [tentou, setTentou] = useState(false);
  const meses = /^\d+$/.test(texto) ? Number(texto) : 0;
  const confirmar = () => {
    setTentou(true);
    if (mesesValidos(meses)) aoConfirmar(meses);
  };
  return (
    <Painel titulo={titulo} aoFechar={aoFechar}>
      <Campo
        rotulo="Meses"
        ajuda={ajuda}
        erro={tentou && !mesesValidos(meses) ? `Escreva um número de 1 a ${MESES_MAXIMO}.` : null}
        value={texto}
        onChangeText={(novo) => setTexto(novo.replace(/\D/g, ''))}
        onSubmitEditing={confirmar}
        keyboardType="number-pad"
        maxLength={3}
        autoFocus
      />
      <Botao titulo="Usar este prazo" aoTocar={confirmar} />
      {aoTirar !== undefined && (
        <Botao variante="texto" titulo="Tirar garantia estendida" aoTocar={aoTirar} />
      )}
      <Botao variante="texto" titulo="Cancelar" aoTocar={aoFechar} />
    </Painel>
  );
}
