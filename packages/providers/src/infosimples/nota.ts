import {
  cnpjValido,
  lerData,
  normalizarCnpj,
  type AlertaNota,
  type DataCivil,
  type NotaConsultada,
} from '@app/core';
import { lista, texto } from '../comum/leitura';
import { conciliar, type Leitura, type ValoresDoItem } from './valores';

export interface ItemBruto extends Readonly<Record<'quantidade' | 'unitario' | 'total', Leitura>> {
  readonly nome: string | null;
}

export interface TotalLido {
  readonly centavos: number | null;
  readonly conferir: boolean;
}

export interface NotaLida {
  readonly loja: string | null;
  readonly cnpj: string | null;
  readonly dataEmissao: DataCivil | null;
  readonly total: TotalLido;
  readonly itens: readonly ItemBruto[];
  /** Alerta sobre a situação na Sefaz. `null` quando o provedor disse que está autorizada. */
  readonly situacao: AlertaNota | null;
  readonly ficticia: boolean;
  /** O provedor avisou que só achou o resumo. */
  readonly resumida: boolean;
}

/** Cada formato devolve a nota e as chaves de acesso que encontrou na resposta. */
export interface RespostaLida {
  readonly nota: NotaLida;
  readonly chaves: readonly unknown[];
}

export const primeiroTexto = (...valores: readonly unknown[]): string | null =>
  valores.map(texto).find((valor) => valor !== null) ?? null;

/** CNPJ inválido ou mascarado vira `null`, e o app fica com o que está na chave da nota. */
export function primeiroCnpj(...valores: readonly unknown[]): string | null {
  const cnpjs = valores.map((valor) => normalizarCnpj(texto(valor) ?? ''));
  return cnpjs.find(cnpjValido) ?? null;
}

export const primeiraData = (...valores: readonly unknown[]): DataCivil | null =>
  valores.map((valor) => lerData(texto(valor))).find((data) => data !== null) ?? null;

export const ehHomologacao = (ambiente: unknown): boolean =>
  /homologa/i.test(texto(ambiente) ?? '');

/** Compara só os caracteres. Chave cortada, mascarada ou ausente não prova que é outra nota. */
export const ehDeOutraNota = (chaves: readonly unknown[], pedida: string): boolean =>
  chaves.some((valor) => {
    const chave = (texto(valor) ?? '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    return chave.length === pedida.length && chave !== pedida;
  });

export const lerProdutos = (
  valor: unknown,
  lerItem: (produto: unknown) => ItemBruto,
): readonly ItemBruto[] => (lista(valor) ?? []).map(lerItem);

/** `null` quando a resposta não traz nada que sirva. */
export function montarNota(lida: NotaLida): NotaConsultada | null {
  const { loja, cnpj, dataEmissao, total } = lida;
  const itens: (ValoresDoItem & { readonly nome: string })[] = [];
  for (const { nome, quantidade, unitario, total: totalDoItem } of lida.itens) {
    if (nome !== null) itens.push({ nome, ...conciliar(quantidade, unitario, totalDoItem) });
  }

  if ([loja, dataEmissao, total.centavos].every((dado) => dado === null) && itens.length === 0) {
    return null;
  }

  const falta =
    loja === null ||
    dataEmissao === null ||
    total.centavos === null ||
    itens.length === 0 ||
    itens.length < lida.itens.length;
  const alertas: AlertaNota[] = [];
  if (lida.situacao !== null) alertas.push(lida.situacao);
  if (lida.ficticia) alertas.push('ficticia');
  if (total.conferir || itens.some(({ conferir }) => conferir)) alertas.push('conferir-valores');
  if (lida.resumida || falta) alertas.push('incompleta');

  return {
    provedor: 'infosimples',
    loja,
    cnpj,
    dataEmissao,
    totalCentavos: total.centavos,
    itens: itens.map(({ conferir: _conferir, ...item }) => item),
    alertas,
  };
}
