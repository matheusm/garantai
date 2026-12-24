import { falha, sucesso, type Resultado } from '../comum/resultado';
import { limparTexto } from '../comum/texto';
import { momentoLocal, type DataCivil } from '../datas/dataCivil';
import { mesesValidos, type Id, type PrazoGarantia } from '../garantia/garantia';
import type { ChaveAcesso } from '../nota/chave';
import { cnpjValido } from '../nota/cnpj';
import type { CodigoLido } from '../nota/qrCode';
import type { AlertaNota, NotaConsultada } from '../portos/provedorNota';
import type { Anexo, Compra, OrigemCompra } from './compra';

export interface ItemRascunho {
  readonly nome: string;
  readonly quantidade: number;
  readonly valorCentavos: number | null;
  readonly escolhido: boolean;
  /** `null` até a tela de prazo, ou quando a pessoa não quer cadastrar garantia. */
  readonly prazo: PrazoGarantia | null;
}

/** Compra em preenchimento. Tudo pode faltar; é salvo a cada passo. */
export interface Rascunho {
  readonly id: Id;
  readonly origem: OrigemCompra;
  readonly loja: string | null;
  readonly cnpjLoja: string | null;
  readonly dataCompra: DataCivil | null;
  /** Quando a pessoa recebeu os produtos, se foi depois da compra. É onde a garantia começa. */
  readonly recebidoEm: DataCivil | null;
  readonly totalCentavos: number | null;
  readonly chaveNota: ChaveAcesso | null;
  readonly urlNota: string | null;
  readonly itens: readonly ItemRascunho[];
  readonly anexos: readonly Anexo[];
  /** O que a tela de conferência precisa mostrar. Fica aqui porque a consulta é em outra tela. */
  readonly alertas: readonly AlertaNota[];
  readonly atualizadoEm: string;
}

export type ErroRascunho =
  | 'falta-data'
  | 'data-no-futuro'
  | 'entrega-invalida'
  | 'falta-produto'
  | 'produto-sem-nome'
  | 'meses-invalidos';

export function novoRascunho(id: Id, origem: OrigemCompra, agora: Date): Rascunho {
  return {
    id,
    origem,
    loja: null,
    cnpjLoja: null,
    dataCompra: null,
    recebidoEm: null,
    totalCentavos: null,
    chaveNota: null,
    urlNota: null,
    itens: [],
    anexos: [],
    alertas: [],
    atualizadoEm: agora.toISOString(),
  };
}

/** Aproveita o que o próprio código traz, sem internet e sem provedor. */
export function preencherComCodigo(rascunho: Rascunho, codigo: CodigoLido): Rascunho {
  // Emitente pessoa física traz CPF nessa posição, que não é guardado.
  const { documentoEmitente } = codigo.nota;
  return {
    ...rascunho,
    chaveNota: codigo.nota.chave,
    urlNota: codigo.urlQr ?? rascunho.urlNota,
    cnpjLoja: rascunho.cnpjLoja ?? (cnpjValido(documentoEmitente) ? documentoEmitente : null),
    dataCompra: codigo.dataEmissao ?? rascunho.dataCompra,
    totalCentavos: codigo.totalCentavos ?? rascunho.totalCentavos,
    alertas: codigo.homologacao ? ['ficticia'] : [],
  };
}

/** Coloca a resposta do provedor. Dado ausente não apaga o que já estava preenchido. */
export function preencherComNota(rascunho: Rascunho, nota: NotaConsultada): Rascunho {
  const itens = nota.itens.map((item) => ({
    nome: limparTexto(item.nome) ?? '',
    quantidade: item.quantidade ?? 1,
    valorCentavos: item.totalCentavos,
    escolhido: nota.itens.length === 1,
    prazo: null,
  }));
  return {
    ...rascunho,
    origem: 'provedor',
    loja: limparTexto(nota.loja) ?? rascunho.loja,
    cnpjLoja: nota.cnpj ?? rascunho.cnpjLoja,
    dataCompra: nota.dataEmissao ?? rascunho.dataCompra,
    totalCentavos: nota.totalCentavos ?? rascunho.totalCentavos,
    itens: itens.length > 0 ? itens : rascunho.itens,
    alertas: [...new Set([...rascunho.alertas, ...nota.alertas])],
  };
}

/** `null` sem a data da compra. Rascunho gravado antes de o campo existir vem sem `recebidoEm`. */
export const inicioDaGarantia = (
  rascunho: Pick<Rascunho, 'dataCompra' | 'recebidoEm'>,
): DataCivil | null => rascunho.dataCompra && (rascunho.recebidoEm ?? rascunho.dataCompra);

export function errosDoRascunho(rascunho: Rascunho, hoje: DataCivil): readonly ErroRascunho[] {
  const erros: ErroRascunho[] = [];
  const escolhidos = rascunho.itens.filter((item) => item.escolhido);
  if (rascunho.dataCompra === null) erros.push('falta-data');
  else if (rascunho.dataCompra > hoje) erros.push('data-no-futuro');
  const { dataCompra, recebidoEm } = rascunho;
  if (dataCompra && recebidoEm && (recebidoEm < dataCompra || recebidoEm > hoje)) {
    erros.push('entrega-invalida');
  }
  if (escolhidos.length === 0) erros.push('falta-produto');
  if (escolhidos.some((item) => limparTexto(item.nome) === null)) erros.push('produto-sem-nome');
  const mesesErrados = ({ prazo }: ItemRascunho): boolean =>
    prazo !== null &&
    (!mesesValidos(prazo.meses) ||
      (prazo.estendida?.tipo === 'meses' && !mesesValidos(prazo.estendida.meses)));
  if (escolhidos.some(mesesErrados)) erros.push('meses-invalidos');
  return erros;
}

/** Transforma o rascunho em compra. A garantia começa na entrega ou, sem ela, na data da compra. */
export function compraDoRascunho(
  rascunho: Rascunho,
  contexto: { readonly agora: Date; readonly novoId: () => Id },
): Resultado<Compra, readonly ErroRascunho[]> {
  const erros = errosDoRascunho(rascunho, momentoLocal(contexto.agora).data);
  const { dataCompra } = rascunho;
  const inicio = inicioDaGarantia(rascunho);
  if (erros.length > 0 || dataCompra === null || inicio === null) return falha(erros);
  const instante = contexto.agora.toISOString();
  return sucesso({
    id: rascunho.id,
    loja: limparTexto(rascunho.loja),
    cnpjLoja: rascunho.cnpjLoja,
    dataCompra,
    totalCentavos: rascunho.totalCentavos,
    chaveNota: rascunho.chaveNota,
    urlNota: rascunho.urlNota,
    origem: rascunho.origem,
    produtos: rascunho.itens
      .filter((item) => item.escolhido)
      .map((item) => ({
        id: contexto.novoId(),
        nome: limparTexto(item.nome) ?? '',
        quantidade: item.quantidade,
        valorCentavos: item.valorCentavos,
        numeroSerie: null,
        garantia: item.prazo && { id: contexto.novoId(), inicio, ...item.prazo },
        conserto: null,
        testadoEm: null,
      })),
    anexos: rascunho.anexos,
    criadaEm: instante,
    atualizadaEm: instante,
  });
}
