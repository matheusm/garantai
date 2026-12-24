/**
 * Lê a página pública da NFC-e no leiaute de Alagoas ("Versão XSLT: 2.05", visto em 24/12/2026).
 *
 * A página traz CPF, nome e endereço de quem comprou. Tudo a partir do bloco "Consumidor" é cortado
 * antes da leitura, e o texto da página nunca sai daqui.
 */
import {
  cnpjValido,
  lerChave,
  lerData,
  lerNumero,
  limparTexto,
  normalizarCnpj,
  paraCentavos,
  type AlertaNota,
  type DataCivil,
  type ItemNota,
  type NotaConsultada,
} from '@app/core';

export type LeituraPagina =
  | { readonly tipo: 'nota'; readonly nota: NotaConsultada; readonly chave: string | null }
  | { readonly tipo: 'nao-encontrada' }
  /** A Sefaz não aceitou o endereço do QR ou a chave. */
  | { readonly tipo: 'recusada' }
  | { readonly tipo: 'ilegivel' };

const ENTIDADES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
};
const ACENTOS: Readonly<Record<string, string>> = {
  acute: '\u0301',
  grave: '\u0300',
  circ: '\u0302',
  tilde: '\u0303',
  cedil: '\u0327',
  uml: '\u0308',
};

function decodificar(texto: string): string {
  return texto.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (inteira, nome: string) => {
    if (nome.startsWith('#')) {
      const hexadecimal = /^#x/i.test(nome);
      const codigo = parseInt(nome.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
      return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : '';
    }
    const letra = /^([a-z])(acute|grave|circ|tilde|cedil|uml)$/i.exec(nome);
    if (letra)
      return `${letra[1]}${ACENTOS[(letra[2] ?? '').toLowerCase()] ?? ''}`.normalize('NFC');
    return ENTIDADES[nome.toLowerCase()] ?? inteira;
  });
}

/** As marcas saem antes de decodificar, para um "&lt;" do nome do produto não virar marca. */
const soTexto = (html: string | undefined): string | null =>
  limparTexto(decodificar((html ?? '').replace(/<[^>]*>/g, ' ')));

/** Conteúdo do primeiro elemento com esta classe, até a marca de fechamento. */
const daClasse = (html: string, marca: string, classe: string): string | null =>
  soTexto(
    new RegExp(
      `<${marca}\\b[^>]*class="(?:[^"]*\\s)?${classe}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)</${marca}>`,
      'i',
    ).exec(html)?.[1],
  );

/** "Qtde.: 1" e "Vl. Unit.: 283,9": fica o que vem depois do rótulo. */
const semRotulo = (texto: string | null): string | null => texto?.replace(/^.*:\s*/, '') ?? null;

function lerItens(html: string): { readonly itens: readonly ItemNota[]; readonly linhas: number } {
  const tabela = /<table\b[^>]*id="tabResult"[^>]*>([\s\S]*?)<\/table>/i.exec(html)?.[1] ?? '';
  const linhas = tabela.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? [];
  const itens = linhas.flatMap((linha): ItemNota[] => {
    const nome = daClasse(linha, 'span', 'txtTit');
    if (nome === null) return [];
    return [
      {
        nome,
        quantidade: lerNumero(semRotulo(daClasse(linha, 'span', 'Rqtd'))),
        valorUnitarioCentavos: paraCentavos(semRotulo(daClasse(linha, 'span', 'RvlUnit'))),
        totalCentavos: paraCentavos(daClasse(linha, 'span', 'valor')),
      },
    ];
  });
  return { itens, linhas: linhas.length };
}

/** "Emissão: 23/12/2026 20:52:10" */
function lerEmissao(texto: string): DataCivil | null {
  const [, dia, mes, ano] = /Emissão:\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(texto) ?? [];
  return lerData(`${ano}-${mes}-${dia}`);
}

function lerAlertas(texto: string, avisos: string, incompleta: boolean): readonly AlertaNota[] {
  const alertas: AlertaNota[] = [];
  // Não vimos uma nota cancelada real: procura a palavra em qualquer ponto do que foi lido.
  if (/cancelad[ao]/i.test(`${avisos} ${texto}`)) alertas.push('cancelada');
  else if (/denegad[ao]/i.test(`${avisos} ${texto}`)) alertas.push('situacao-irregular');
  else if (!/Protocolo de Autorização:\s*\d/.test(texto)) alertas.push('situacao-nao-confirmada');
  if (/homologação/i.test(texto)) alertas.push('ficticia');
  if (incompleta) alertas.push('incompleta');
  return alertas;
}

function lerRecusa(html: string): LeituraPagina {
  const texto = soTexto(html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ')) ?? '';
  if (/Nota Fiscal não encontrada/i.test(texto)) return { tipo: 'nao-encontrada' };
  if (/URL inválida|parâmetros? inválidos?|Chave de acesso inválida/i.test(texto)) {
    return { tipo: 'recusada' };
  }
  return { tipo: 'ilegivel' };
}

export function lerPagina(html: string): LeituraPagina {
  const inicio = html.search(/<div\b[^>]*id="conteudo"/i);
  if (inicio < 0) return lerRecusa(html);
  const depois = html.slice(inicio);
  const consumidor = depois.search(/<h4\b[^>]*>\s*Consumidor\s*<\/h4>/i);
  const util = consumidor < 0 ? depois : depois.slice(0, consumidor);

  const infos = util.slice(Math.max(0, util.search(/<div\b[^>]*id="infos"/i)));
  const texto = soTexto(infos) ?? '';
  const avisos = soTexto(/<div\b[^>]*id="avisos"[^>]*>([\s\S]*?)<\/div>/i.exec(util)?.[1]) ?? '';
  const loja = daClasse(util, 'div', 'txtTopo');
  const cnpj = normalizarCnpj(/CNPJ:\s*([0-9A-Z./-]{14,18})/i.exec(soTexto(util) ?? '')?.[1] ?? '');
  const dataEmissao = lerEmissao(texto);
  const totalCentavos = paraCentavos(daClasse(util, 'span', 'txtMax'));
  const { itens, linhas } = lerItens(util);
  if (itens.length === 0 && dataEmissao === null) return { tipo: 'ilegivel' };

  const chave = lerChave(daClasse(util, 'span', 'chave') ?? '');
  const incompleta =
    loja === null ||
    dataEmissao === null ||
    totalCentavos === null ||
    itens.length === 0 ||
    itens.length < linhas ||
    itens.some((item) => item.totalCentavos === null);
  return {
    tipo: 'nota',
    chave: chave.ok ? chave.valor.chave : null,
    nota: {
      provedor: 'sefaz',
      loja,
      cnpj: cnpjValido(cnpj) ? cnpj : null,
      dataEmissao,
      totalCentavos,
      itens,
      alertas: lerAlertas(texto, avisos, incompleta),
    },
  };
}
