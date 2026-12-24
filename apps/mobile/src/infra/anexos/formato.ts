import type { TipoAnexo } from '@app/core';

export interface Formato {
  readonly tipo: TipoAnexo;
  readonly mime: string;
  readonly extensao: string;
}

/** Quanto do começo do arquivo basta para reconhecer o formato. */
export const BYTES_DO_COMECO = 1024;

const PDF: Formato = { tipo: 'pdf', mime: 'application/pdf', extensao: 'pdf' };
const XML: Formato = { tipo: 'xml', mime: 'application/xml', extensao: 'xml' };
const imagem = (mime: string, extensao: string): Formato => ({ tipo: 'foto', mime, extensao });

const MARCAS_HEIC = ['heic', 'heix', 'heim', 'heis', 'mif1', 'msf1'];

const ascii = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

/**
 * Decide pelo conteúdo, porque nome e tipo informados por outro app podem estar errados. Só o XML
 * depende também do nome ou do tipo, para não aceitar página HTML nem desenho SVG.
 */
export function reconhecerFormato(
  bytes: Uint8Array,
  informado: { readonly nome: string; readonly mime: string | null },
): Formato | null {
  const comeco = ascii(bytes.subarray(0, BYTES_DO_COMECO));
  if (comeco.startsWith('\xff\xd8\xff')) return imagem('image/jpeg', 'jpg');
  if (comeco.startsWith('\x89PNG\r\n\x1a\n')) return imagem('image/png', 'png');
  if (comeco.startsWith('RIFF') && comeco.slice(8, 12) === 'WEBP') {
    return imagem('image/webp', 'webp');
  }
  if (comeco.slice(4, 8) === 'ftyp' && MARCAS_HEIC.includes(comeco.slice(8, 12))) {
    return imagem('image/heic', 'heic');
  }
  // Alguns geradores põem texto antes do cabeçalho do PDF, e os leitores aceitam.
  if (comeco.includes('%PDF-')) return PDF;

  const dizXml =
    /\.xml$/i.test(informado.nome) || /^(text|application)\/xml\b/i.test(informado.mime ?? '');
  const texto = comeco.replace(/^\xef\xbb\xbf/, '').trimStart();
  return dizXml && /^<(\?xml|[a-z_])/i.test(texto) && !/^<html/i.test(texto) ? XML : null;
}
