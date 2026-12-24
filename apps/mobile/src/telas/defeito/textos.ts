/** Textos da tela que dependem dos dados. Descrevem datas e a lei; nunca afirmam que há direito. */
import {
  formatarDataLonga,
  formatarDataNumerica,
  limparTexto,
  montarMensagem,
  TEXTO_DO_PEDIDO,
  type Anexo,
  type Compra,
  type Conserto,
  type ContagemConserto,
  type ModeloMensagem,
  type PedidoConsumidor,
  type PrazoConserto,
  type Produto,
  type TipoAnexo,
} from '@app/core';

const ORDEM: readonly TipoAnexo[] = ['pdf', 'foto', 'xml'];
const NOME_DO_TIPO: Readonly<Record<TipoAnexo, string>> = { pdf: 'PDF', foto: 'Foto', xml: 'XML' };

/** O primeiro é o que vai com a mensagem: PDF, depois foto, depois XML. */
export const ordenarAnexos = (anexos: readonly Anexo[]): readonly Anexo[] =>
  ORDEM.flatMap((tipo) => anexos.filter((anexo) => anexo.tipo === tipo));

export const nomeDoAnexo = (anexo: Anexo, posicao: number): string =>
  `${NOME_DO_TIPO[anexo.tipo]}, arquivo ${posicao}`;

/** "Nota, data da compra e número de série", só com o que existe. */
export function itensProntos(tem: {
  readonly arquivo: boolean;
  readonly codigo: boolean;
  readonly serie: boolean;
}): string {
  const itens = [
    tem.arquivo ? 'nota' : tem.codigo ? 'código da nota' : null,
    'data da compra',
    tem.serie ? 'número de série' : null,
  ].filter((item) => item !== null);
  const ultimo = itens.at(-1) ?? '';
  const texto = itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${ultimo}` : ultimo;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export const tituloDaContagem = ({ marco, inicio }: ContagemConserto): string =>
  `${marco === 'reclamacao' ? 'Desde o pedido' : 'Desde a entrega na assistência'}, em ${formatarDataNumerica(inicio)}`;

export function textoDaContagem(
  { dia, completaEm, estado }: ContagemConserto,
  { prazoDias, resolvido }: PrazoConserto,
): string {
  const fim = formatarDataLonga(completaEm);
  if (resolvido) {
    const comparacao = estado === 'passou' ? 'se completaram antes, em' : 'se completariam em';
    return `Resolvido no dia ${dia} da conta. Os ${prazoDias} dias ${comparacao} ${fim}.`;
  }
  if (estado === 'passou')
    return `Hoje é o dia ${dia}. Os ${prazoDias} dias se completaram em ${fim}.`;
  if (estado === 'ultimo-dia')
    return `Hoje é o dia ${dia} de ${prazoDias}. A conta se completa hoje.`;
  return `Hoje é o dia ${dia} de ${prazoDias}. A conta se completa em ${fim}.`;
}

/** Alguma conta passou do prazo sem solução. */
export const prazoPassou = (prazo: PrazoConserto): boolean =>
  !prazo.resolvido && prazo.contagens.some(({ estado }) => estado === 'passou');

export const TEXTO_ALTERNATIVAS = `Quando o prazo passa sem solução, a lei prevê três alternativas (CDC, art. 18, § 1º): ${TEXTO_DO_PEDIDO.troca}; ${TEXTO_DO_PEDIDO.dinheiro}; ou ${TEXTO_DO_PEDIDO.abatimento}. Leia antes as exceções abaixo.`;

export interface EscolhaDaMensagem {
  readonly modelo: ModeloMensagem;
  readonly pedido: PedidoConsumidor | null;
}

export function textoDaMensagem(
  { modelo, pedido }: EscolhaDaMensagem,
  dados: {
    readonly compra: Compra;
    readonly produto: Produto;
    readonly temArquivo: boolean;
    /** O prazo cadastrado acabou antes de qualquer pedido. */
    readonly semPrazo: boolean;
  },
): string {
  const { compra, produto, temArquivo, semPrazo } = dados;
  const conserto: Conserto | null = produto.conserto;
  // `entregueEm` do conserto é a entrega na assistência. A mensagem fala da entrega da compra, que o
  // app não sabe com certeza; por isso ela fica de fora.
  const mensagem = montarMensagem(modelo, {
    produto: limparTexto(produto.nome) ?? 'o produto',
    numeroSerie: produto.numeroSerie,
    dataCompra: compra.dataCompra,
    comprovante: temArquivo
      ? 'nota fiscal'
      : compra.chaveNota && `nota fiscal com código de acesso ${compra.chaveNota}`,
    defeito: conserto?.defeito,
    dataReclamacao: conserto?.pedidoEm,
    protocolo: conserto?.protocolo,
    pedido,
    prazoCombinadoDias: conserto?.prazoCombinadoDias,
    // Pedir "pela garantia" depois do prazo cadastrado contradiria o que a própria tela diz.
    garantiaVencida: semPrazo,
  });
  return mensagem.ok ? mensagem.valor : '';
}
