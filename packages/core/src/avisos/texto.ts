import { formatarDiaMes } from '../datas/formatar';
import type { AvisoPlanejado } from './planejar';

export interface TextoAviso {
  readonly titulo: string;
  readonly corpo: string;
}

/** Texto da notificação. O nome é o que a pessoa cadastrou. */
export function textoDoAviso(aviso: AvisoPlanejado, nomeProduto: string): TextoAviso {
  const fim = formatarDiaMes(aviso.fim);
  if (aviso.tipo === 'conserto') {
    return {
      titulo: `O prazo de conserto passou: ${nomeProduto}`,
      corpo: `Os ${aviso.dias} dias terminaram em ${fim}. Veja o que você pode pedir e quais são as exceções.`,
    };
  }
  if (aviso.dias === 0) {
    return {
      titulo: `Último dia de garantia: ${nomeProduto}`,
      corpo: 'Teste tudo hoje. Se achar um defeito, faça o pedido por escrito.',
    };
  }
  const prazo = aviso.dias === 1 ? '1 dia' : `${aviso.dias} dias`;
  return {
    titulo: `A garantia acaba em ${prazo}: ${nomeProduto}`,
    corpo: `Vale até ${fim}. Teste antes que acabe.`,
  };
}
