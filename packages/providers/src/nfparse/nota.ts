/** Único lugar que conhece os nomes dos campos da NFParse, que não tem versão nem contrato. */
import {
  cnpjValido,
  lerData,
  normalizarChave,
  normalizarCnpj,
  type AlertaNota,
  type ItemNota,
  type NotaConsultada,
} from '@app/core';
import { objeto, texto, type Objeto } from '../comum/leitura';
import { lerCentavos, lerQuantidade } from './valores';

interface ItemLido {
  readonly item: ItemNota;
  readonly ilegivel: boolean;
}

/** `total_price` já é líquido. Sem ele, vale o bruto menos o desconto, que some quando não há. */
function lerTotalDoItem(bruto: Objeto): {
  readonly lido: number | null;
  readonly ilegivel: boolean;
} {
  const liquido = lerCentavos(bruto['total_price']);
  if (liquido.lido !== null) return liquido;
  const total = lerCentavos(bruto['gross_total']);
  const desconto = lerCentavos(bruto['discount']);
  const ilegivel = liquido.ilegivel || total.ilegivel || desconto.ilegivel;
  if (total.lido === null || desconto.ilegivel) return { lido: null, ilegivel };
  const resto = total.lido - (desconto.lido ?? 0);
  return resto >= 0 ? { lido: resto, ilegivel } : { lido: null, ilegivel: true };
}

/** Não confere quantidade x unitário: o exemplo da própria empresa difere em um centavo. */
function lerItem(valor: unknown): ItemLido | null {
  const bruto = objeto(valor);
  const nome = texto(bruto?.['name']);
  if (bruto === null || nome === null) return null;
  const quantidade = lerQuantidade(bruto['qty']);
  const unitario = lerCentavos(bruto['unit_price']);
  const total = lerTotalDoItem(bruto);
  return {
    item: {
      nome,
      quantidade: quantidade.lido,
      valorUnitarioCentavos: unitario.lido,
      totalCentavos: total.lido,
    },
    ilegivel: quantidade.ilegivel || unitario.ilegivel || total.ilegivel,
  };
}

/** Chave ausente, cortada ou mascarada não prova que é outra nota. */
export function ehDeOutraNota(invoice: Objeto, pedida: string): boolean {
  const recebida = normalizarChave(texto(invoice['access_key']) ?? '');
  return /^[A-Z0-9]{44}$/.test(recebida) && recebida !== pedida;
}

/** `null` quando a resposta não traz nada que sirva. */
export function montarNota(invoice: Objeto, items: readonly unknown[]): NotaConsultada | null {
  const loja = texto(invoice['store_fantasy']) ?? texto(invoice['store_name']);
  // Inválido vira `null`, e o app fica com o CNPJ que está na chave da nota.
  const cnpj = normalizarCnpj(texto(invoice['store_cnpj']) ?? '');
  // O dia é o que está escrito, no fuso informado.
  const dataEmissao = lerData(texto(invoice['issued_at']));
  const total = lerCentavos(invoice['total_amount']);
  const lidos = items.map(lerItem).filter((lido) => lido !== null);

  if (loja === null && dataEmissao === null && total.lido === null && lidos.length === 0) {
    return null;
  }

  const incompleta =
    loja === null ||
    dataEmissao === null ||
    total.lido === null ||
    lidos.length === 0 ||
    lidos.length < items.length ||
    lidos.some(({ item }) => item.totalCentavos === null);
  // A resposta não traz a situação da nota na Sefaz.
  const alertas: AlertaNota[] = ['situacao-nao-confirmada'];
  if (total.ilegivel || lidos.some(({ ilegivel }) => ilegivel)) alertas.push('conferir-valores');
  if (incompleta) alertas.push('incompleta');

  return {
    provedor: 'nfparse',
    loja,
    cnpj: cnpjValido(cnpj) ? cnpj : null,
    dataEmissao,
    totalCentavos: total.lido,
    itens: lidos.map(({ item }) => item),
    alertas,
  };
}
