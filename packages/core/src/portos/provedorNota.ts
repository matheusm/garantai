import type { Resultado } from '../comum/resultado';
import type { DataCivil } from '../datas/dataCivil';
import type { DadosDaChave } from '../nota/chave';

export const IDS_PROVEDORES = ['infosimples', 'fiscalapi', 'nfparse'] as const;
export type IdProvedor = (typeof IDS_PROVEDORES)[number];

/** De onde a nota veio. A Sefaz não é um provedor: é grátis, não usa chave e não entra nos ajustes. */
export type IdFonte = IdProvedor | 'sefaz';

/** Chave de API da própria pessoa. */
export interface Credencial {
  readonly segredo: string;
  /** Caminho de acesso, para provedor que tem mais de um: "direta" ou "rapidapi" na NFParse. */
  readonly via: string | null;
}

export interface ConsultaNota {
  readonly nota: DadosDaChave;
  /** Endereço do QR Code. Provedor que só aceita endereço recusa a consulta se vier `null`. */
  readonly urlQr: string | null;
}

export interface ItemNota {
  readonly nome: string;
  readonly quantidade: number | null;
  readonly valorUnitarioCentavos: number | null;
  readonly totalCentavos: number | null;
}

/** Ponto que a tela precisa mostrar antes de a pessoa confirmar. */
export type AlertaNota =
  | 'cancelada'
  /** Denegada ou com situação que não é autorizada nem cancelada. */
  | 'situacao-irregular'
  /** O provedor não disse se a nota está autorizada. Nunca escreva que ela é válida. */
  | 'situacao-nao-confirmada'
  | 'ficticia'
  | 'conferir-valores'
  /** A loja ou o mês da resposta não bate com o código pedido: pode ser outra nota. */
  | 'dados-divergentes'
  | 'incompleta';

/** Resposta já traduzida. Não traz dados do consumidor, que o app não usa. */
export interface NotaConsultada {
  readonly provedor: IdFonte;
  readonly loja: string | null;
  readonly cnpj: string | null;
  readonly dataEmissao: DataCivil | null;
  readonly totalCentavos: number | null;
  readonly itens: readonly ItemNota[];
  readonly alertas: readonly AlertaNota[];
}

export type CodigoErroProvedor =
  /** O provedor não reconheceu a chave de API. */
  | 'chave-recusada'
  /** Chave válida, mas sem plano, assinatura, permissão ou termos aceitos. */
  | 'sem-acesso'
  | 'sem-saldo'
  | 'limite-atingido'
  | 'nota-nao-encontrada'
  /** O provedor recebeu o código da nota e disse que ele é inválido. Pode ter cobrado. */
  | 'codigo-recusado'
  /** O modelo da nota ou a falta do endereço do QR impede a consulta. Nada foi enviado. */
  | 'nota-nao-aceita'
  | 'estado-indisponivel'
  | 'sefaz-indisponivel'
  | 'provedor-indisponivel'
  | 'tempo-esgotado'
  | 'sem-internet'
  | 'cancelada-pela-pessoa'
  | 'resposta-inesperada'
  | 'desconhecido';

export interface ErroProvedor {
  readonly provedor: IdFonte;
  readonly codigo: CodigoErroProvedor;
  /** Código do provedor, para suporte. Nunca o texto cru da resposta. */
  readonly codigoOrigem: string | null;
  /** Número do pedido no provedor, que o suporte dele pede. */
  readonly idDoPedido: string | null;
  /** Vale oferecer "Tentar de novo". O app nunca repete sozinho: pode haver cobrança. */
  readonly podeRepetir: boolean;
  /** `null` quando o provedor não informa. */
  readonly foiCobrada: boolean | null;
  readonly esperarSegundos: number | null;
}

/** Compatível com `AbortSignal`, sem depender do navegador. */
export interface SinalCancelamento {
  readonly aborted: boolean;
  addEventListener(tipo: 'abort', ouvinte: () => void): void;
  removeEventListener(tipo: 'abort', ouvinte: () => void): void;
}

export interface OpcoesConsulta {
  readonly sinal?: SinalCancelamento;
}

export interface ProvedorNota {
  readonly id: IdProvedor;
  consultar(
    consulta: ConsultaNota,
    credencial: Credencial,
    opcoes?: OpcoesConsulta,
  ): Promise<Resultado<NotaConsultada, ErroProvedor>>;
  /** Confere a chave sem gastar consulta. Ausente quando o provedor não oferece isso. */
  testarCredencial?(
    credencial: Credencial,
    opcoes?: OpcoesConsulta,
  ): Promise<Resultado<null, ErroProvedor>>;
}

/** Consulta direta ao site da Sefaz do estado, com a nota que a própria pessoa escaneou. */
export interface ConsultaSefaz {
  /** Nome do órgão, como "Sefaz de Alagoas". `null` quando o app não sabe ler a página do estado. */
  nomePara(nota: DadosDaChave): string | null;
  consultar(
    consulta: ConsultaNota,
    opcoes?: OpcoesConsulta,
  ): Promise<Resultado<NotaConsultada, ErroProvedor>>;
}
