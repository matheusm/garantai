/** Leitura comum à NFC-e (JSON) e à NF-e (XML), e o que cada resposta diz sobre a cobrança. */
import {
  cnpjValido,
  falha,
  normalizarCnpj,
  type CodigoErroProvedor,
  type ErroProvedor,
  type ItemNota,
  type NotaConsultada,
  type Resultado,
} from '@app/core';
import { criarErro } from '../comum/erros';
import { campo, texto } from '../comum/leitura';

type Falha = { readonly ok: false; readonly erro: ErroProvedor };
export type LeituraNota = Resultado<NotaConsultada, ErroProvedor>;

/**
 * As duas rotas usam ponto decimal. `lerNumero`, do core, leria "1.234" como milhar, e aqui isso é
 * uma quantidade fracionada (1,234 kg). Qualquer outro formato vira `null`, sem adivinhar.
 */
export function decimal(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  const lido = texto(valor);
  return lido !== null && /^-?\d+(\.\d+)?$/.test(lido) ? Number(lido) : null;
}

export function quantidade(valor: unknown): number | null {
  const lida = decimal(valor);
  return lida !== null && lida > 0 ? lida : null;
}

export function cnpj(valor: unknown): string | null {
  const lido = texto(valor);
  return lido !== null && cnpjValido(lido) ? normalizarCnpj(lido) : null;
}

/** Falta algum dado que toda nota tem. A tela avisa, e a pessoa completa. */
export const faltaDado = (
  nota: Pick<NotaConsultada, 'loja' | 'dataEmissao' | 'totalCentavos'>,
  itens: readonly ItemNota[],
  totalDeItens: number,
): boolean =>
  nota.loja === null ||
  nota.dataEmissao === null ||
  nota.totalCentavos === null ||
  itens.length === 0 ||
  itens.length < totalDeItens ||
  itens.some((item) => item.totalCentavos === null);

/** Nada aproveitável: não vale mostrar como nota encontrada. */
export const semDados = (nota: Pick<NotaConsultada, 'loja' | 'totalCentavos' | 'itens'>): boolean =>
  nota.loja === null && nota.totalCentavos === null && nota.itens.length === 0;

/**
 * `creditos_cobrados` está em uma unidade antiga, que não é real. Só serve para saber se houve
 * cobrança. `null` quando não veio.
 */
export function houveCobranca(resposta: unknown): boolean | null {
  const creditos = decimal(campo(resposta, 'creditos_cobrados'));
  return creditos === null ? null : creditos > 0;
}

export const falhar = (
  codigo: CodigoErroProvedor,
  codigoOrigem: string | null,
  foiCobrada: boolean | null,
): Falha => falha(criarErro('fiscalapi', codigo, { codigoOrigem, foiCobrada }));

/** `status` que não está na documentação. O valor recebido não segue adiante. */
export const statusDesconhecido = (foiCobrada: boolean | null): Falha =>
  falhar('desconhecido', 'status-desconhecido', foiCobrada);

/** A resposta é de outra nota. Sem o campo, não há o que comparar. */
export function outraChave(recebida: unknown, pedida: string): boolean {
  const lida = texto(recebida);
  return lida !== null && lida.replace(/[\s.\-/]/g, '').toUpperCase() !== pedida;
}
