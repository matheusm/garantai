import {
  ehErroPorto,
  ErroPorto,
  LIMITE_ANEXO_BYTES,
  type Anexo,
  type ArmazemAnexos,
  type ArquivoRecebido,
} from '@app/core';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { novoId, relogioDoAparelho } from '../sistema';
import { BYTES_DO_COMECO, reconhecerFormato } from './formato';
import { descartar, limparAnexosSemDono, limparTemporarios, soltarCopia } from './sobras';

const PASTA = 'anexos';
const CAMINHO_VALIDO = /^anexos\/[A-Za-z0-9_-]+\.[a-z]{3,4}$/;
const NOME_MAXIMO = 120;

/** Gravados depois de abrir o app. A limpeza da abertura não toca neles: podem ainda não ter dono. */
const gravadosAgora = new Set<string>();

const arquivoDoApp = (caminho: string): File => new File(Paths.document, caminho);

/** O caminho pode vir de um backup alterado: nunca sai da pasta de anexos. */
function arquivoDoAnexo({ caminho }: Anexo): File {
  if (!CAMINHO_VALIDO.test(caminho)) throw new ErroPorto('arquivo-invalido', 'Caminho recusado');
  return arquivoDoApp(caminho);
}

function conferirTamanho(bytes: number): void {
  if (bytes > LIMITE_ANEXO_BYTES) throw new ErroPorto('arquivo-grande', 'Arquivo grande demais');
}

function criarPasta(): void {
  new Directory(Paths.document, PASTA).create({ intermediates: true, idempotent: true });
}

async function lerComeco(arquivo: File): Promise<Uint8Array> {
  const leitura = arquivo.open(FileMode.ReadOnly);
  try {
    return await leitura.readBytes(BYTES_DO_COMECO);
  } finally {
    leitura.close();
  }
}

/** Controles e marcas invisíveis, que podem inverter ou esconder parte do nome. */
const INVISIVEIS = [
  [0x00, 0x1f],
  [0x7f, 0x9f],
  [0x200b, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x2069],
  [0xfeff, 0xfeff],
] as const;

const invisivel = (letra: string): boolean => {
  const codigo = letra.codePointAt(0) ?? 0;
  return INVISIVEIS.some(([de, ate]) => codigo >= de && codigo <= ate);
};

/** Nome só para mostrar: uma linha e tamanho limitado. */
function nomeParaMostrar(nome: string, extensao: string): string {
  const limpo = Array.from(nome, (letra) => (invisivel(letra) ? ' ' : letra)).join('');
  const letras = [...limpo.replace(/\s+/g, ' ').trim()];
  return letras.slice(0, NOME_MAXIMO).join('') || `arquivo.${extensao}`;
}

/** O erro original traz o caminho do arquivo, que pode ter dado da pessoa; por isso não segue. */
async function tentar<T>(nome: string, tamanho: number, tarefa: () => Promise<T>): Promise<T> {
  try {
    return await tarefa();
  } catch (erro) {
    if (ehErroPorto(erro)) throw erro;
    const codigo = faltaEspaco(tamanho) ? 'sem-espaco' : 'armazenamento-falhou';
    throw new ErroPorto(codigo, `anexos.${nome}`);
  }
}

function faltaEspaco(tamanho: number): boolean {
  try {
    return tamanho > 0 && Paths.availableDiskSpace < tamanho;
  } catch {
    return false;
  }
}

async function guardar(recebido: ArquivoRecebido): Promise<Anexo> {
  const origem = new File(recebido.uri);
  const id = novoId();
  // Copia com nome provisório: o definitivo só existe depois de conferido.
  const provisorio = arquivoDoApp(`${PASTA}/${id}.parcial`);
  gravadosAgora.add(`${PASTA}/${id}.parcial`);
  const informado = Math.max(recebido.tamanhoBytes ?? 0, origem.size);
  conferirTamanho(informado);
  return tentar('guardar', informado, async () => {
    try {
      criarPasta();
      await origem.copy(provisorio).catch((erro: unknown) => {
        throw origem.exists ? erro : new ErroPorto('arquivo-ausente', 'Arquivo recebido sumiu');
      });
      const tamanhoBytes = provisorio.size;
      conferirTamanho(tamanhoBytes);
      const formato = tamanhoBytes > 0 && reconhecerFormato(await lerComeco(provisorio), recebido);
      if (!formato) throw new ErroPorto('arquivo-invalido', 'Formato não aceito');
      const caminho = `${PASTA}/${id}.${formato.extensao}`;
      gravadosAgora.add(caminho);
      await provisorio.move(arquivoDoApp(caminho));
      return {
        id,
        tipo: formato.tipo,
        nome: nomeParaMostrar(recebido.nome, formato.extensao),
        mime: formato.mime,
        tamanhoBytes,
        caminho,
        criadoEm: relogioDoAparelho.agora().toISOString(),
      };
    } catch (erro) {
      descartar(arquivoDoApp(`${PASTA}/${id}.parcial`));
      throw erro;
    }
  });
}

async function gravarBytes(anexo: Anexo, bytes: Uint8Array): Promise<void> {
  const destino = arquivoDoAnexo(anexo);
  conferirTamanho(bytes.length);
  if (reconhecerFormato(bytes, anexo)?.tipo !== anexo.tipo) {
    throw new ErroPorto('arquivo-invalido', 'Conteúdo não combina com o tipo do anexo');
  }
  const provisorio = `${anexo.caminho}.parcial`;
  gravadosAgora.add(provisorio).add(anexo.caminho);
  await tentar('gravarBytes', bytes.length, async () => {
    try {
      criarPasta();
      const arquivo = arquivoDoApp(provisorio);
      await arquivo.write(bytes);
      await arquivo.move(destino, { overwrite: true });
    } catch (erro) {
      descartar(arquivoDoApp(provisorio));
      throw erro;
    }
  });
}

export const criarArmazemAnexos = (): ArmazemAnexos => ({
  guardar: (arquivo) => tentar('guardar', 0, () => guardar(arquivo)),
  // Chamada enquanto a tela desenha, então não lança: caminho recusado aponta para arquivo que não há.
  uri: ({ caminho }) =>
    arquivoDoApp(CAMINHO_VALIDO.test(caminho) ? caminho : `${PASTA}/recusado`).uri,
  existe: (anexo) =>
    tentar(
      'existe',
      0,
      async () => CAMINHO_VALIDO.test(anexo.caminho) && arquivoDoAnexo(anexo).exists,
    ),
  lerBytes: (anexo) =>
    tentar('lerBytes', 0, async () => {
      const arquivo = arquivoDoAnexo(anexo);
      if (!arquivo.exists) throw new ErroPorto('arquivo-ausente', 'Anexo não está no aparelho');
      return arquivo.bytes();
    }),
  gravarBytes: (anexo, bytes) => tentar('gravarBytes', 0, () => gravarBytes(anexo, bytes)),
  apagar: (anexo) =>
    tentar('apagar', 0, async () => {
      const arquivo = arquivoDoAnexo(anexo);
      if (arquivo.exists) arquivo.delete();
    }),
  soltar: ({ uri }) => tentar('soltar', 0, async () => soltarCopia(uri)),
  limparSobras: (citados) =>
    tentar('limparSobras', 0, async () => {
      limparAnexosSemDono(new Directory(Paths.document, PASTA), citados, gravadosAgora);
      limparTemporarios(relogioDoAparelho.agora().getTime());
    }),
});
