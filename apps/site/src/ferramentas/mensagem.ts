import {
  calcularPrazoConserto,
  falha,
  formatarDataNumerica,
  limparTexto,
  montarMensagem,
  PRAZO_COMBINADO_MAXIMO,
  PRAZO_COMBINADO_MINIMO,
  PRAZO_CONSERTO_DIAS,
  sucesso,
  type DataCivil,
  type ModeloMensagem,
  type PedidoConsumidor,
  type Resultado,
} from '@app/core';
import { criarColetor, ERRO_PRAZO_COMBINADO, lerInteiro, type Erros, type Valores } from './campos';

export const CAMPOS_MENSAGEM = [
  'modelo',
  'destinatario',
  'produto',
  'modeloProduto',
  'numeroSerie',
  'dataCompra',
  'dataEntrega',
  'dataDefeito',
  'defeito',
  'dataReclamacao',
  'combinado',
  'prazoDias',
  'dataRecusa',
  'protocolo',
  'pedido',
  'comprovante',
  'provaDaCompra',
] as const;
export type CampoMensagem = (typeof CAMPOS_MENSAGEM)[number];

export const MODELOS_MENSAGEM: readonly { valor: ModeloMensagem; rotulo: string }[] = [
  { valor: 'pedir-conserto', rotulo: 'Pedir o conserto' },
  { valor: 'conserto-atrasado', rotulo: 'Cobrar conserto atrasado' },
  { valor: 'garantia-negada', rotulo: 'Contestar garantia negada' },
  { valor: 'segunda-via', rotulo: 'Pedir segunda via da nota' },
];

/** Campos que cada modelo usa, além de `modelo`, `destinatario` e `produto`. */
const CAMPOS_DO_MODELO: Readonly<Record<ModeloMensagem, readonly CampoMensagem[]>> = {
  'pedir-conserto': [
    'modeloProduto',
    'numeroSerie',
    'dataCompra',
    'dataEntrega',
    'dataDefeito',
    'defeito',
    'comprovante',
  ],
  'conserto-atrasado': ['dataReclamacao', 'combinado', 'prazoDias', 'protocolo', 'pedido'],
  'garantia-negada': ['dataRecusa', 'protocolo'],
  // Campo próprio: a nota citada no pedido de conserto não pode provar a compra de quem a perdeu.
  'segunda-via': ['dataCompra', 'provaDaCompra'],
};

/** Condição de exibição do campo, no formato lido por `formulario.ts`. */
export const quandoMostrar = (campo: CampoMensagem): string =>
  `modelo=${MODELOS_MENSAGEM.filter(({ valor }) => CAMPOS_DO_MODELO[valor].includes(campo))
    .map(({ valor }) => valor)
    .join('|')}`;

const lerModelo = (valor: string): ModeloMensagem =>
  MODELOS_MENSAGEM.find((modelo) => modelo.valor === valor)?.valor ?? 'pedir-conserto';

const lerPedido = (valor: string): PedidoConsumidor | null =>
  valor === 'troca' || valor === 'dinheiro' || valor === 'abatimento' ? valor : null;

/** O modelo cita o prazo de conserto. Quem ainda está dentro dele precisa saber antes de enviar. */
function avisoDoPrazo(
  reclamacao: DataCivil,
  prazoCombinadoDias: number | null,
  hoje: DataCivil,
): string {
  const conta = calcularPrazoConserto(
    { pedidoEm: reclamacao, entregueEm: null, prazoCombinadoDias, resolvidoEm: null },
    hoje,
  );
  if (!conta.ok) return '';
  const [{ dia, completaEm, estado }] = conta.valor.contagens;
  const fim = formatarDataNumerica(completaEm);
  const prazo = prazoCombinadoDias ?? PRAZO_CONSERTO_DIAS;
  return estado === 'passou'
    ? `Contando da reclamação, hoje é o dia ${dia}. Os ${prazo} dias se completaram em ${fim}. Confira as exceções antes de enviar.`
    : `Atenção: contando da reclamação, hoje é o dia ${dia}. Os ${prazo} dias só se completam em ${fim}. Esta mensagem é para depois desse prazo; confira também as exceções.`;
}

export interface MensagemPronta {
  readonly texto: string;
  readonly aviso: string | null;
}

export function montarMensagemPronta(
  valores: Valores<CampoMensagem>,
  hoje: DataCivil,
): Resultado<MensagemPronta, Erros<CampoMensagem>> {
  const modelo = lerModelo(valores.modelo);
  const usa = (campo: CampoMensagem): boolean => CAMPOS_DO_MODELO[modelo].includes(campo);
  const texto = (campo: CampoMensagem): string | null => (usa(campo) ? valores[campo] : null);
  const c = criarColetor(valores);
  const data = (campo: CampoMensagem): DataCivil | null =>
    usa(campo) ? c.data(campo, { ate: hoje }) : null;

  const dataReclamacao = data('dataReclamacao');
  const dataCompra = data('dataCompra');
  const dataEntrega = data('dataEntrega');
  if (dataCompra !== null && dataEntrega !== null && dataEntrega < dataCompra) {
    c.anotar('dataEntrega', 'A entrega não pode ser antes da compra.');
  }
  const dataDefeito = data('dataDefeito');
  const inicio = dataCompra ?? dataEntrega;
  if (dataDefeito !== null && inicio !== null && dataDefeito < inicio) {
    const marco = dataCompra === null ? 'entrega' : 'compra';
    c.anotar('dataDefeito', `O defeito não pode começar antes da ${marco}. Confira as datas.`);
  }
  const combinou = usa('combinado') && valores.combinado === 'sim';
  const prazoCombinadoDias = combinou ? lerInteiro(valores.prazoDias) : null;
  const dados = {
    destinatario: valores.destinatario,
    produto: valores.produto,
    modelo: texto('modeloProduto'),
    numeroSerie: texto('numeroSerie'),
    dataCompra,
    dataEntrega,
    dataDefeito,
    defeito: texto('defeito'),
    dataReclamacao,
    prazoCombinadoDias,
    dataRecusa: data('dataRecusa'),
    protocolo: texto('protocolo'),
    pedido: usa('pedido') ? lerPedido(valores.pedido) : null,
    comprovante: texto('comprovante') ?? texto('provaDaCompra'),
  };
  if (limparTexto(dados.produto) === null) {
    c.anotar(
      'produto',
      'Informe o produto, com o artigo, como "uma geladeira" ou "minha geladeira".',
    );
  }
  if (modelo === 'conserto-atrasado' && dataReclamacao === null) {
    c.anotar('dataReclamacao', 'Informe a data da primeira reclamação para montar esta mensagem.');
  }
  if (
    prazoCombinadoDias !== null &&
    !(prazoCombinadoDias >= PRAZO_COMBINADO_MINIMO && prazoCombinadoDias <= PRAZO_COMBINADO_MAXIMO)
  ) {
    c.anotar('prazoDias', ERRO_PRAZO_COMBINADO);
  }
  const mensagem = montarMensagem(modelo, dados);
  if (c.temErro() || !mensagem.ok) return falha(c.erros);
  return sucesso({
    texto: mensagem.valor,
    aviso:
      modelo === 'conserto-atrasado' && dataReclamacao !== null
        ? avisoDoPrazo(dataReclamacao, prazoCombinadoDias, hoje)
        : null,
  });
}
