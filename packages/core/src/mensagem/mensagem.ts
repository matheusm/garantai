/**
 * Mensagens de modelo fixo, com lacunas. Frase sem dado some. Textos de docs/seo-plan.md, seção 3.3.
 * O app e o site só montam e copiam: quem envia é a pessoa.
 */
import { limparTexto } from '../comum/texto';
import { falha, sucesso, type Resultado } from '../comum/resultado';
import type { DataCivil } from '../datas/dataCivil';
import { formatarDataNumerica } from '../datas/formatar';

export type ModeloMensagem =
  'pedir-conserto' | 'conserto-atrasado' | 'garantia-negada' | 'segunda-via';

export type PedidoConsumidor = 'troca' | 'dinheiro' | 'abatimento';

export const TEXTO_DO_PEDIDO: Readonly<Record<PedidoConsumidor, string>> = {
  troca: 'a troca por outro produto da mesma espécie, em perfeitas condições',
  dinheiro: 'a devolução do valor pago, corrigido',
  abatimento: 'o abatimento proporcional do preço',
};

export interface DadosMensagem {
  /** Vai na saudação. Sem ele, a mensagem começa com "Olá." */
  readonly destinatario?: string | null;
  readonly produto: string;
  readonly modelo?: string | null;
  readonly numeroSerie?: string | null;
  readonly dataCompra?: DataCivil | null;
  readonly dataEntrega?: DataCivil | null;
  readonly comprovante?: string | null;
  readonly defeito?: string | null;
  readonly dataDefeito?: DataCivil | null;
  /** Primeira reclamação. Obrigatória em "conserto-atrasado". */
  readonly dataReclamacao?: DataCivil | null;
  readonly dataRecusa?: DataCivil | null;
  readonly protocolo?: string | null;
  readonly pedido?: PedidoConsumidor | null;
  /** Prazo de conserto combinado por escrito. Muda "conserto-atrasado", que sem ele cita 30 dias. */
  readonly prazoCombinadoDias?: number | null;
  /** O prazo cadastrado já acabou: "pedir-conserto" deixa de pedir pela garantia. */
  readonly garantiaVencida?: boolean;
}

export type ErroMensagem = 'falta-produto' | 'falta-data-da-reclamacao';

const data = (valor: DataCivil | null | undefined, antes: string): string =>
  valor ? `${antes}${formatarDataNumerica(valor)}` : '';

const campo = (valor: string | null | undefined, antes: string): string => {
  const limpo = limparTexto(valor);
  return limpo === null ? '' : `${antes}${limpo}`;
};

/** O texto da pessoa pode já terminar com ponto. */
const frase = (texto: string): string => (/[.!?…]$/.test(texto) ? texto : `${texto}.`);

function pedirConserto(d: DadosMensagem, produto: string): string[] {
  const defeito = limparTexto(d.defeito);
  const inicio = data(d.dataDefeito, 'Desde ');
  return [
    `Comprei ${produto}${campo(d.modelo, ', modelo ')}${campo(d.numeroSerie, ', número de série ')}${data(d.dataCompra, ', em ')}${data(d.dataEntrega, ', com entrega em ')}`,
    defeito === null
      ? inicio === ''
        ? 'O produto apresentou defeito'
        : `${inicio}, o produto apresenta defeito`
      : `${inicio === '' ? 'O produto apresenta' : `${inicio}, apresenta`} este problema: ${defeito}`,
    d.garantiaVencida
      ? 'Peço uma análise do defeito e as opções de conserto'
      : 'Peço o conserto pela garantia',
    // O prazo do defeito escondido começa quando ele aparece (CDC, art. 26, § 3º), e a causa decide.
    d.garantiaVencida
      ? 'Peço que avaliem se é um defeito de origem, que só apareceu agora, e informem a causa por escrito'
      : '',
    campo(d.comprovante, 'Tenho este comprovante: '),
    'Por favor, informem o número de protocolo, o local de atendimento e o prazo',
    'Peço resposta por escrito',
  ];
}

function consertoAtrasado(d: DadosMensagem, produto: string): string[] {
  const pedido = d.pedido
    ? `Peço ${TEXTO_DO_PEDIDO[d.pedido]}`
    : 'Peço que informem por escrito como vão resolver';
  return [
    `Reclamei do defeito em ${produto}${data(d.dataReclamacao, ' em ')}${campo(d.protocolo, ', protocolo ')}`,
    'O problema ainda não foi resolvido',
    ...(d.prazoCombinadoDias
      ? [
          `Combinamos por escrito o prazo de ${d.prazoCombinadoDias} dias`,
          'O art. 18, §§ 1º e 2º, do Código de Defesa do Consumidor permite combinar esse prazo e prevê alternativas quando o defeito não é sanado dentro dele',
        ]
      : [
          'O art. 18, § 1º, do Código de Defesa do Consumidor prevê alternativas quando o defeito não é sanado em 30 dias',
        ]),
    pedido,
    'Se entenderem que se aplica outro prazo, enviem o motivo e o documento por escrito',
  ];
}

function garantiaNegada(d: DadosMensagem, produto: string): string[] {
  return [
    `O conserto de ${produto} pela garantia foi recusado${data(d.dataRecusa, ' em ')}${campo(d.protocolo, ', protocolo ')}`,
    'Peço, por escrito, o motivo da recusa, o laudo ou relatório técnico, se houver, e as fotos usadas na análise',
    'Peço também que o caso seja reavaliado',
  ];
}

function segundaVia(d: DadosMensagem, produto: string): string[] {
  return [
    `Comprei ${produto} nessa loja${data(d.dataCompra, ' em ')} e perdi a nota fiscal`,
    'Peço a segunda via ou o código de acesso da nota',
    campo(d.comprovante, 'Posso comprovar a compra com '),
    'Por favor, confirmem o recebimento deste pedido',
  ];
}

const MODELOS: Readonly<Record<ModeloMensagem, (d: DadosMensagem, produto: string) => string[]>> = {
  'pedir-conserto': pedirConserto,
  'conserto-atrasado': consertoAtrasado,
  'garantia-negada': garantiaNegada,
  'segunda-via': segundaVia,
};

export function montarMensagem(
  modelo: ModeloMensagem,
  dados: DadosMensagem,
): Resultado<string, ErroMensagem> {
  const produto = limparTexto(dados.produto);
  if (produto === null) return falha('falta-produto');
  if (modelo === 'conserto-atrasado' && !dados.dataReclamacao) {
    return falha('falta-data-da-reclamacao');
  }
  const frases = MODELOS[modelo](dados, produto).filter((texto) => texto !== '');
  return sucesso([`Olá${campo(dados.destinatario, ', ')}`, ...frases].map(frase).join(' '));
}
