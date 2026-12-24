import type { Anexo, ArquivoRecebido, Compra } from '@app/core';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import type { Servicos } from '../../servicos';
import { compartilharArquivo, copiaComNome } from '../compartilhar';
import { htmlDoResumo } from './resumo';

const ORDEM: Readonly<Record<Anexo['tipo'], number>> = { pdf: 0, foto: 1, xml: 2 };

/** O PDF é a nota mais completa; o XML poucas pessoas conseguem ler. */
export const principalPrimeiro = (anexos: readonly Anexo[]): readonly Anexo[] =>
  [...anexos].sort((a, b) => ORDEM[a.tipo] - ORDEM[b.tipo]);

/** A4 a 72 pontos por polegada. */
const A4 = { width: 595, height: 842 };

/** Para compra sem arquivo. O documento diz que é um resumo, e não a nota. */
export async function compartilharResumo(compra: Compra): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: htmlDoResumo(compra), ...A4 });
  await compartilharArquivo(uri, 'application/pdf');
}

/** "ERR_FILE_PICKING_CANCELLED" no iOS e "ERR_PICKER_CANCELLED" no Android. */
const desistiu = (erro: unknown): boolean =>
  erro instanceof Error &&
  'code' in erro &&
  typeof erro.code === 'string' &&
  erro.code.endsWith('_CANCELLED');

/** Igual para o mesmo anexo: salvar de novo troca a cópia em vez de criar outra. */
function nomeDaCopia(compra: Compra, anexo: Anexo): string {
  const extensao = /\.[a-z0-9]+$/i.exec(anexo.caminho)?.[0] ?? '';
  const id = anexo.id.replace(/[^a-z0-9]/gi, '').slice(0, 12);
  return `nota-${compra.dataCompra}-${id}${extensao.toLowerCase()}`;
}

/** Endereço de uma cópia com nome reconhecível, para abrir ou compartilhar. */
export const uriParaSair = (compra: Compra, anexo: Anexo, uri: string): Promise<string> =>
  copiaComNome(uri, nomeDaCopia(compra, anexo));

/** Copia o arquivo para a pasta que a pessoa escolher. Falso quer dizer que ela desistiu. */
export async function salvarNoAparelho(
  compra: Compra,
  anexo: Anexo,
  uri: string,
): Promise<boolean> {
  let pasta: Directory;
  try {
    pasta = await Directory.pickDirectoryAsync();
  } catch (erro) {
    if (desistiu(erro)) return false;
    throw erro;
  }
  // O arquivo guardado tem um código como nome. A cópia sai com um nome que dá para reconhecer.
  const copia = new File(Paths.cache, nomeDaCopia(compra, anexo));
  try {
    await new File(uri).copy(copia, { overwrite: true });
    await copia.copy(pasta, { overwrite: true });
  } finally {
    if (copia.exists) copia.delete();
  }
  return true;
}

/**
 * Guarda o arquivo novo no lugar de `antigo`, ou a mais se `antigo` for `null`. O antigo só é
 * apagado depois que a compra foi gravada; se a gravação falhar, quem sai é o novo.
 */
export async function trocarAnexo(
  { anexos, compras, relogio }: Pick<Servicos, 'anexos' | 'compras' | 'relogio'>,
  compra: Compra,
  antigo: Anexo | null,
  arquivo: ArquivoRecebido,
): Promise<void> {
  const novo = await anexos.guardar(arquivo);
  const lista = antigo
    ? compra.anexos.map((anexo) => (anexo.id === antigo.id ? novo : anexo))
    : [...compra.anexos, novo];
  try {
    await compras.salvar({
      ...compra,
      anexos: lista,
      atualizadaEm: relogio.agora().toISOString(),
    });
  } catch (erro) {
    await anexos.apagar(novo).catch(() => undefined);
    throw erro;
  }
  await anexos.soltar(arquivo).catch(() => undefined);
  if (antigo) await anexos.apagar(antigo).catch(() => undefined);
}

/** Tira o arquivo da compra e só então o apaga. */
export async function tirarAnexo(
  { anexos, compras, relogio }: Pick<Servicos, 'anexos' | 'compras' | 'relogio'>,
  compra: Compra,
  anexo: Anexo,
): Promise<void> {
  await compras.salvar({
    ...compra,
    anexos: compra.anexos.filter(({ id }) => id !== anexo.id),
    atualizadaEm: relogio.agora().toISOString(),
  });
  await anexos.apagar(anexo).catch(() => undefined);
}
