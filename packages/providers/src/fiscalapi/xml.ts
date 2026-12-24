/**
 * XML da NF-e, com o mapa de campos do leiaute nacional 4.00.
 *
 * MAPA NÃO VERIFICADO: a FiscalAPI não publica um XML completo, e a fonte oficial não abriu em
 * 24/12/2026. Os caminhos vieram de docs/providers/fiscalapi.md, escritos de memória. Confira com o
 * XML de homologação antes de publicar.
 */
import { lerData, limparTexto, paraCentavos, type DataCivil, type ItemNota } from '@app/core';
import { XMLParser } from 'fast-xml-parser';
import { campo, lista, objeto, texto, type Objeto } from '../comum/leitura';
import { cnpj, decimal, quantidade } from './leituraNota';

export const TAMANHO_MAXIMO_XML = 2_000_000;

export interface DadosDoXml {
  readonly loja: string | null;
  readonly cnpj: string | null;
  readonly dataEmissao: DataCivil | null;
  readonly totalCentavos: number | null;
  readonly itens: readonly ItemNota[];
  /** Inclui os que ficaram de fora por não ter nome. */
  readonly totalDeItens: number;
  /** As 44 posições do `Id`. `null` quando falta ou está incompleto. */
  readonly chave: string | null;
  /** Emitida em ambiente de teste da Sefaz. */
  readonly homologacao: boolean;
}

const leitor = new XMLParser({
  // Nenhuma entidade é processada pela biblioteca, nem as declaradas no próprio arquivo.
  processEntities: false,
  htmlEntities: false,
  // Só o `Id` de `infNFe` interessa: ele traz a chave da nota.
  ignoreAttributes: (atributo) => atributo !== 'Id',
  ignoreDeclaration: true,
  ignorePiTags: true,
  removeNSPrefix: true,
  // Tudo como texto: CNPJ não perde zero à esquerda e valor não perde casa decimal.
  parseTagValue: false,
  maxNestedTags: 40,
  isArray: (nome) => nome === 'det',
});

const ENTIDADES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function trocarEntidade(original: string, nome: string): string {
  if (!nome.startsWith('#')) return ENTIDADES[nome] ?? original;
  const codigo = /^#x/i.test(nome) ? parseInt(nome.slice(2), 16) : Number(nome.slice(1));
  // Fora da faixa, controle ou metade de par: vira espaço.
  const valido = codigo >= 32 && codigo <= 0x10ffff && !(codigo >= 0xd800 && codigo <= 0xdfff);
  return valido ? String.fromCodePoint(codigo) : ' ';
}

/** Só as cinco entidades do próprio XML e as numéricas, em uma passada: "A &amp; B" vira "A & B". */
function nome(valor: unknown): string | null {
  const lido = texto(valor);
  if (lido === null) return null;
  return limparTexto(lido.replace(/&(#\d{1,7}|#x[\da-f]{1,6}|[a-z]{2,4});/gi, trocarEntidade));
}

function lerItem(det: unknown): ItemNota | null {
  const produto = campo(det, 'prod');
  const descricao = nome(campo(produto, 'xProd'));
  if (descricao === null) return null;
  return {
    nome: descricao,
    quantidade: quantidade(campo(produto, 'qCom')),
    valorUnitarioCentavos: paraCentavos(decimal(campo(produto, 'vUnCom'))),
    totalCentavos: paraCentavos(decimal(campo(produto, 'vProd'))),
  };
}

function abrir(xml: string): Objeto | null {
  // Nota fiscal não usa DOCTYPE, que é por onde entram entidades externas.
  if (xml.length > TAMANHO_MAXIMO_XML || /<!(?:DOCTYPE|ENTITY)/i.test(xml)) return null;
  try {
    // `true` confere a estrutura antes: arquivo cortado é recusado, não lido pela metade.
    const raiz: unknown = leitor.parse(xml, true);
    return objeto(campo(raiz, 'nfeProc', 'NFe', 'infNFe') ?? campo(raiz, 'NFe', 'infNFe'));
  } catch {
    // A mensagem da biblioteca pode trazer trecho da nota.
    return null;
  }
}

/** `null` quando o arquivo não é uma NF-e legível. */
export function lerXmlNfe(xml: string): DadosDoXml | null {
  const nota = abrir(xml);
  if (nota === null) return null;
  const detalhes = lista(nota['det']) ?? [];
  return {
    loja: nome(campo(nota, 'emit', 'xNome')) ?? nome(campo(nota, 'emit', 'xFant')),
    // Emitente pessoa física tem CPF, que não é guardado.
    cnpj: cnpj(campo(nota, 'emit', 'CNPJ')),
    dataEmissao: lerData(texto(campo(nota, 'ide', 'dhEmi'))),
    totalCentavos: paraCentavos(decimal(campo(nota, 'total', 'ICMSTot', 'vNF'))),
    itens: detalhes.map(lerItem).filter((item) => item !== null),
    totalDeItens: detalhes.length,
    chave: /^NFe([A-Z0-9]{44})$/i.exec(texto(nota['@_Id']) ?? '')?.[1]?.toUpperCase() ?? null,
    homologacao: texto(campo(nota, 'ide', 'tpAmb')) === '2',
  };
}
