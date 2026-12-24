/**
 * QR Code da NFC-e, versões 1, 2 e 3. Formatos da Nota Técnica 2025.001 v1.02, item 04, lida em
 * 24/12/2026: https://inventti.com.br/wp-content/uploads/2025/09/NT2025.001_v1.02-NFCe_qrCode_v3.pdf
 *
 * v1:           ?chNFe=<chave>&...&dhEmi=<data em hexadecimal>&vNF=<total>&...
 * v2 e v3:      ?p=<chave>|<versão>|<ambiente>|...
 * contingência: ?p=<chave>|<versão>|<ambiente>|<dia da emissão>|<total>|...
 *
 * Só a versão 1 e a contingência trazem o dia e o total. Nas outras, a chave dá apenas mês e ano.
 */
import { paraCentavos } from '../comum/numeros';
import { falha, sucesso, type Resultado } from '../comum/resultado';
import { criarData, lerData, type DataCivil } from '../datas/dataCivil';
import { lerChave, normalizarChave, type DadosDaChave, type ErroChave } from './chave';

export interface CodigoLido {
  readonly nota: DadosDaChave;
  /** Endereço exatamente como estava no QR. `null` quando só a chave foi lida. */
  readonly urlQr: string | null;
  /** O endereço é de um site `.gov.br`. Falso não quer dizer nota falsa, mas pede cuidado ao abrir. */
  readonly siteOficial: boolean;
  /** Emitida em ambiente de teste da Sefaz. */
  readonly homologacao: boolean;
  readonly dataEmissao: DataCivil | null;
  readonly totalCentavos: number | null;
}

export type ErroCodigo = ErroChave | 'link-sem-chave';

const URL_HTTP = /^https?:\/\/([^/?#\s]+)[^?#\s]*(?:\?([^#\s]*))?\S*$/i;

function decodificar(texto: string): string {
  try {
    return decodeURIComponent(texto.replace(/\+/g, ' '));
  } catch {
    return texto;
  }
}

function lerParametros(consulta: string): ReadonlyMap<string, string> {
  const mapa = new Map<string, string>();
  for (const par of consulta.split('&')) {
    const igual = par.indexOf('=');
    if (igual > 0) {
      mapa.set(par.slice(0, igual).toLowerCase(), decodificar(par.slice(igual + 1)));
    }
  }
  return mapa;
}

function siteDoGoverno(autoridade: string): boolean {
  // Confere o trecho inteiro, sem separar no `@`: `sefaz.gov.br@outro.site`, `outro.site\.gov.br` e
  // `outro.site\@sefaz.gov.br` apontam todos para `outro.site`.
  return /^[a-z0-9.-]+\.gov\.br(?::\d+)?$/i.test(autoridade);
}

/** "323031352d30312d3232..." é o texto "2015-01-22..." em hexadecimal. */
function lerDataHexadecimal(hexadecimal: string | undefined): DataCivil | null {
  const pares = /^(?:[0-9a-f]{2})+$/i.test(hexadecimal ?? '')
    ? (hexadecimal ?? '').match(/../g)
    : null;
  return lerData((pares ?? []).map((par) => String.fromCharCode(parseInt(par, 16))).join(''));
}

function lerExtras(parametros: ReadonlyMap<string, string>, nota: DadosDaChave, p: string[]) {
  if (p.length > 0) {
    const off = nota.contingencia && p.length >= 8;
    return {
      homologacao: p[2] === '2',
      dataEmissao: off ? criarData(nota.ano, nota.mes, Number(p[3])) : null,
      totalCentavos: off ? paraCentavos(p[4]) : null,
    };
  }
  return {
    homologacao: parametros.get('tpamb') === '2',
    dataEmissao: lerDataHexadecimal(parametros.get('dhemi')),
    totalCentavos: paraCentavos(parametros.get('vnf')),
  };
}

/**
 * O QR do cupom SAT não é um endereço: são campos separados por "|", com a chave no primeiro. O
 * leiaute dos outros campos não foi verificado, então só a chave é usada.
 */
const soAChave = (texto: string): string =>
  (texto.split('|')[0] ?? '').trim().replace(/^(?:CFe|NFe)/i, '');

/**
 * O endereço do QR leva o CPF ou CNPJ de quem comprou. Acontece na versão 1 (`cDest`) e na
 * contingência da versão 3, onde o documento é o sétimo campo. Serve para avisar antes de enviar.
 */
export function urlTrazComprador(texto: string): boolean {
  const parametros = lerParametros(URL_HTTP.exec(texto.trim())?.[2] ?? '');
  const p = parametros.get('p')?.split('|') ?? [];
  const documento = p.length > 0 ? (p[1] === '3' ? p[6] : undefined) : parametros.get('cdest');
  return (documento ?? '').trim() !== '';
}

/** Aceita o texto do QR Code, do código de barras ou digitado. */
export function lerCodigo(texto: string): Resultado<CodigoLido, ErroCodigo> {
  const bruto = texto.trim();
  const url = URL_HTTP.exec(bruto);
  if (!url) {
    const nota = lerChave(soAChave(bruto));
    if (!nota.ok) return nota;
    return sucesso({
      nota: nota.valor,
      urlQr: null,
      siteOficial: false,
      homologacao: false,
      dataEmissao: null,
      totalCentavos: null,
    });
  }

  const parametros = lerParametros(url[2] ?? '');
  const p = parametros.get('p')?.split('|') ?? [];
  const candidata = p[0] ?? parametros.get('chnfe');
  if (candidata === undefined || normalizarChave(candidata) === '') return falha('link-sem-chave');
  const nota = lerChave(candidata);
  if (!nota.ok) return nota;
  return sucesso({
    nota: nota.valor,
    urlQr: bruto,
    siteOficial: siteDoGoverno(url[1] ?? ''),
    ...lerExtras(parametros, nota.valor, p),
  });
}
