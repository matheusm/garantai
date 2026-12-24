/** Backup em arquivo: liga a lógica pura desta pasta ao sistema de arquivos e ao SHA-256 do aparelho. */
import {
  ehErroPorto,
  falha,
  momentoLocal,
  sucesso,
  type ArquivoRecebido,
  type ArmazemAnexos,
  type Relogio,
  type RepositorioCompras,
  type Resultado,
} from '@app/core';
import { marca } from '@app/marca';
import { CryptoDigestAlgorithm, digest } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { compartilharArquivo } from '../compartilhar';
import { abrirBackup, type BackupAberto } from './abrir';
import { LIMITES, MIME_ZIP, type CalcularSha256, type ErroBackup } from './formato';
import { montarBackup, type BackupMontado } from './montar';

export type { BackupAberto } from './abrir';
export { compraRecusada } from './dados';
export {
  contar,
  LIMITE_TOTAL_MB,
  MIME_ZIP,
  tamanhoDosAnexos,
  type Contagem,
  type ErroBackup,
} from './formato';
export { restaurarBackup } from './restaurar';

export interface BackupCriado extends Pick<BackupMontado, 'contagem' | 'ausentes' | 'deixados'> {
  readonly uri: string;
}

const sha256: CalcularSha256 = async (bytes) => {
  // A cópia garante um `ArrayBuffer` comum, que é o tipo aceito pelo módulo nativo.
  const resumo = await digest(CryptoDigestAlgorithm.SHA256, new Uint8Array(bytes));
  return [...new Uint8Array(resumo)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
};

/** Grava o ZIP na pasta temporária. Os backups anteriores dessa pasta são apagados antes. */
export async function criarArquivoDeBackup(
  portos: {
    readonly compras: Pick<RepositorioCompras, 'listar'>;
    readonly anexos: Pick<ArmazemAnexos, 'lerBytes'>;
    readonly relogio: Relogio;
  },
  { soDados = false }: { readonly soDados?: boolean } = {},
): Promise<Resultado<BackupCriado, ErroBackup>> {
  const agora = portos.relogio.agora();
  const montado = await montarBackup({
    compras: await portos.compras.listar(),
    lerAnexo: (anexo) =>
      portos.anexos.lerBytes(anexo).catch((erro: unknown) => {
        if (ehErroPorto(erro) && erro.codigo === 'arquivo-ausente') return null;
        throw erro;
      }),
    sha256,
    agora,
    soDados,
  });
  if (!montado.ok) return montado;
  const pasta = new Directory(Paths.cache, 'backup');
  if (pasta.exists) pasta.delete();
  pasta.create();
  const arquivo = new File(pasta, `${marca.slug}-backup-${momentoLocal(agora).data}.zip`);
  await arquivo.write(montado.valor.zip);
  const { contagem, ausentes, deixados } = montado.valor;
  return sucesso({ uri: arquivo.uri, contagem, ausentes, deixados });
}

export const compartilharBackup = (uri: string): Promise<void> =>
  compartilharArquivo(uri, MIME_ZIP);

/**
 * Copia o backup para uma pasta escolhida. Só no Android, onde o menu de compartilhar pode não ter
 * essa opção. Devolve `false` se a pessoa desistir.
 */
export async function salvarBackupNaPasta(uri: string): Promise<boolean> {
  const origem = new File(uri);
  let pasta: Directory;
  try {
    pasta = await Directory.pickDirectoryAsync();
  } catch (erro) {
    if (erro instanceof Error && 'code' in erro && erro.code === 'ERR_PICKER_CANCELLED') {
      return false;
    }
    throw erro;
  }
  const destino = pasta.createFile(origem.name, MIME_ZIP);
  await destino.write(await origem.bytes());
  return true;
}

/** Lê e confere o arquivo escolhido. Apaga a cópia temporária, que não tem senha. */
export async function lerArquivoDeBackup(
  escolhido: ArquivoRecebido,
): Promise<Resultado<BackupAberto, ErroBackup>> {
  const arquivo = new File(escolhido.uri);
  try {
    if (arquivo.size > LIMITES.zip) return falha('grande-demais');
    return await abrirBackup(await arquivo.bytes(), sha256);
  } finally {
    try {
      arquivo.delete();
    } catch {
      // Sobra na pasta temporária, que o sistema limpa.
    }
  }
}
