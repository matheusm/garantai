import type { CodigoErroProvedor, ErroProvedor } from '@app/core';
import { criarErro } from '../comum/erros';
import { booleano, campo, texto } from '../comum/leitura';

interface Significado {
  readonly codigo: CodigoErroProvedor;
  /** Coluna "Cobra" da tabela publicada. Só vale quando a resposta não traz `header.billable`. */
  readonly cobra: boolean;
  /** Ausente: vale a regra geral de `criarErro`. */
  readonly podeRepetir?: false;
}

/** Códigos de docs/providers/infosimples.md. O 616 não existe na documentação. */
const SIGNIFICADOS: Readonly<Record<string, Significado>> = {
  '600': { codigo: 'provedor-indisponivel', cobra: false },
  '601': { codigo: 'chave-recusada', cobra: false },
  // 602 e 606 seriam erro do app: serviço ou parâmetro errado na chamada.
  '602': { codigo: 'desconhecido', cobra: false, podeRepetir: false },
  // Token inativo, sem autorização ou no limite. Pode ser também o código de saldo esgotado, que a
  // empresa não documenta.
  '603': { codigo: 'sem-acesso', cobra: false },
  // 604, 607 e 608: a chave da nota foi recusada, depois de enviada.
  '604': { codigo: 'codigo-recusado', cobra: false },
  '605': { codigo: 'tempo-esgotado', cobra: false },
  '606': { codigo: 'desconhecido', cobra: true, podeRepetir: false },
  '607': { codigo: 'codigo-recusado', cobra: true },
  '608': { codigo: 'codigo-recusado', cobra: true },
  '609': { codigo: 'sefaz-indisponivel', cobra: false },
  '610': { codigo: 'sefaz-indisponivel', cobra: false },
  '611': { codigo: 'resposta-inesperada', cobra: true },
  '612': { codigo: 'nota-nao-encontrada', cobra: true },
  '613': { codigo: 'sefaz-indisponivel', cobra: false },
  '614': { codigo: 'sefaz-indisponivel', cobra: false },
  '615': { codigo: 'sefaz-indisponivel', cobra: false },
  '617': { codigo: 'provedor-indisponivel', cobra: false },
  '618': { codigo: 'sefaz-indisponivel', cobra: false },
  '619': { codigo: 'desconhecido', cobra: true, podeRepetir: false },
  '620': { codigo: 'desconhecido', cobra: true, podeRepetir: false },
  '621': { codigo: 'provedor-indisponivel', cobra: false },
  // A mesma consulta foi repetida vezes demais: insistir piora.
  '622': { codigo: 'limite-atingido', cobra: false, podeRepetir: false },
};

/** Só número de três posições. Texto estranho no lugar do código não segue adiante. */
export function lerCodigoResposta(json: unknown): string | null {
  const codigo = texto(campo(json, 'code'));
  return codigo !== null && /^\d{3}$/.test(codigo) ? codigo : null;
}

const cobradaSegundo = (json: unknown): boolean | null =>
  booleano(campo(json, 'header', 'billable'));

/** Resposta que não dá para usar: sem JSON, sem `code`, sem dados ou de outra nota. */
export const erroDeFormato = (json: unknown): ErroProvedor => {
  const codigo = lerCodigoResposta(json);
  return criarErro('infosimples', 'resposta-inesperada', {
    codigoOrigem: codigo,
    // O código 200 cobra, mesmo que os dados não sirvam.
    foiCobrada: cobradaSegundo(json) ?? (codigo === '200' ? true : null),
  });
};

const POR_STATUS: Readonly<Record<number, CodigoErroProvedor>> = {
  408: 'tempo-esgotado',
  429: 'limite-atingido',
  504: 'tempo-esgotado',
};

/** Só para resposta sem `code`, que costuma vir de um servidor no caminho, não da consulta. */
const erroDoStatus = (status: number): ErroProvedor =>
  criarErro(
    'infosimples',
    POR_STATUS[status] ?? (status >= 500 ? 'provedor-indisponivel' : 'resposta-inesperada'),
    { codigoOrigem: `HTTP_${status}` },
  );

/** O `code` do corpo vale primeiro: a Infosimples responde erro com HTTP 200. */
export function erroDoCodigo(json: unknown, status: number): ErroProvedor {
  const codigo = lerCodigoResposta(json);
  if (codigo === null && (status < 200 || status > 299)) return erroDoStatus(status);
  if (codigo === null || codigo === '200') return erroDeFormato(json);
  const significado = SIGNIFICADOS[codigo];
  return criarErro('infosimples', significado?.codigo ?? 'desconhecido', {
    codigoOrigem: codigo,
    foiCobrada: cobradaSegundo(json) ?? significado?.cobra ?? null,
    ...((!significado || significado.podeRepetir === false) && { podeRepetir: false }),
  });
}
