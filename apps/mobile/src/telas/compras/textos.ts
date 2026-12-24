import {
  formatarDataCurta,
  formatarDataLonga,
  textoDiasRestantes,
  type ProdutoDaLista,
  type SituacaoGarantia,
} from '@app/core';

export interface TextosDaLinha {
  readonly apoio: string;
  readonly estado: string | null;
  /** A linha inteira como uma frase, para o leitor de tela. */
  readonly rotulo: string;
}

export function textosDaLinha({ compra, produto, situacao }: ProdutoDaLista): TextosDaLinha {
  if (situacao === null) {
    const apoio = 'Sem garantia cadastrada';
    return {
      apoio,
      estado: null,
      rotulo: `${produto.nome}, comprado em ${formatarDataLonga(compra.dataCompra)}, sem garantia cadastrada`,
    };
  }
  const estado = textoDiasRestantes(situacao);
  const fim = formatarDataLonga(situacao.fim);
  const rotulos: Readonly<Record<SituacaoGarantia['estado'], string>> = {
    ativa: `${produto.nome}, ${estado} para acabar, vence em ${fim}`,
    'ultimo-dia': `${produto.nome}, último dia de garantia, vence hoje, ${fim}`,
    vencida: `${produto.nome}, garantia vencida em ${fim}`,
  };
  return {
    apoio: `até ${formatarDataCurta(situacao.fim)}`,
    estado,
    rotulo: rotulos[situacao.estado],
  };
}
