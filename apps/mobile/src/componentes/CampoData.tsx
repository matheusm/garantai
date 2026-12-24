import { formatarDataNumerica, lerData, type DataCivil } from '@app/core';
import { useState } from 'react';
import { Campo, type CampoProps } from './Campo';

export interface CampoDataProps extends Pick<CampoProps, 'rotulo' | 'ajuda' | 'erro' | 'testID'> {
  valor: DataCivil | null;
  /** Recebe `null` enquanto a data está incompleta ou não existe no calendário. */
  aoMudar: (data: DataCivil | null) => void;
}

/** "24122026" vira "24/12/2026" enquanto a pessoa digita. */
export function aplicarMascara(texto: string): string {
  const n = texto.replace(/\D/g, '').slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter((parte) => parte !== '').join('/');
}

const paraTexto = (data: DataCivil | null): string => (data ? formatarDataNumerica(data) : '');

export function CampoData({ valor, aoMudar, erro, ...resto }: CampoDataProps) {
  const [texto, setTexto] = useState(() => paraTexto(valor));
  const [saiu, setSaiu] = useState(false);
  const digitada = texto.length === 10 ? lerData(texto) : null;
  // Mudança vinda de fora (o provedor preencheu, por exemplo) vence o texto antigo.
  const mostrado = valor !== null && valor !== digitada ? paraTexto(valor) : texto;
  // Só depois de sair do campo: durante a digitação, toda data está pela metade.
  const incompleta = saiu && mostrado !== '' && mostrado.length < 10;
  const naoExiste = mostrado.length === 10 && lerData(mostrado) === null;
  const proprio = naoExiste
    ? 'Essa data não existe'
    : incompleta
      ? 'Complete a data com dia, mês e ano'
      : null;
  return (
    <Campo
      {...resto}
      erro={proprio ?? erro ?? null}
      onFocus={() => setSaiu(false)}
      onBlur={() => setSaiu(true)}
      value={mostrado}
      placeholder="dd/mm/aaaa"
      keyboardType="number-pad"
      maxLength={10}
      onChangeText={(novo) => {
        const formatado = aplicarMascara(novo);
        setTexto(formatado);
        aoMudar(formatado.length === 10 ? lerData(formatado) : null);
      }}
    />
  );
}
