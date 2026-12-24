import { falha, sucesso, type Compra, type Resultado } from '@app/core';
import { strFromU8, unzipSync, type UnzipFileInfo, type Unzipped } from 'fflate';
import { lerDados } from './dados';
import {
  anexosDe,
  DADOS,
  FORMATO,
  LIMITES,
  MANIFESTO,
  nomeAceito,
  VERSAO,
  type CalcularSha256,
  type ErroBackup,
  type Manifesto,
} from './formato';
import { comFormato, instante, inteiro, lista, objeto, texto, ValorInvalido } from './leitores';

/** Backup conferido por inteiro. Nada do aparelho mudou ainda. */
export interface BackupAberto {
  readonly criadoEm: string;
  readonly compras: readonly Compra[];
  /** Conteúdo de cada anexo, pelo `caminho`. */
  readonly arquivos: ReadonlyMap<string, Uint8Array>;
}

class Recusa extends Error {
  readonly codigo: ErroBackup;
  constructor(codigo: ErroBackup) {
    super(codigo);
    this.codigo = codigo;
  }
}

/** Entrada sem compressão pode mentir o tamanho original, então vale o maior dos dois. */
const tamanhoReal = ({ size, originalSize }: UnzipFileInfo): number => Math.max(size, originalSize);

function extrair(zip: Uint8Array, filtro: (info: UnzipFileInfo) => boolean): Unzipped {
  try {
    return unzipSync(zip, { filter: filtro });
  } catch (erro) {
    if (erro instanceof Recusa) throw erro;
    // "PK\x03\x04" é o começo de todo ZIP com arquivos.
    const ehZip = [0x50, 0x4b, 0x03, 0x04].every((byte, i) => zip[i] === byte);
    throw new Recusa(ehZip ? 'corrompido' : 'nao-e-backup');
  }
}

function lerJson(bytes: Uint8Array | undefined, erro: ErroBackup): unknown {
  if (bytes === undefined) throw new Recusa(erro);
  try {
    return JSON.parse(strFromU8(bytes)) as unknown;
  } catch {
    throw new Recusa(erro);
  }
}

/** Lê só o manifesto primeiro: um backup de versão futura pode ter arquivos que não conhecemos. */
function lerManifesto(zip: Uint8Array): Manifesto {
  const { [MANIFESTO]: bytes } = extrair(zip, (info) => {
    if (info.name !== MANIFESTO) return false;
    if (tamanhoReal(info) > LIMITES.manifesto) throw new Recusa('grande-demais');
    return true;
  });
  const bruto = lerJson(bytes, 'nao-e-backup');
  try {
    const o = objeto(bruto);
    if (o.formato !== FORMATO) throw new Recusa('nao-e-backup');
    const versao = inteiro(1)(o.versao);
    if (versao > VERSAO) throw new Recusa('versao-nova');
    return {
      formato: FORMATO,
      versao,
      criadoEm: instante(o.criadoEm),
      arquivos: lista((valor) => {
        const a = objeto(valor);
        return {
          nome: texto()(a.nome),
          tamanhoBytes: inteiro(0)(a.tamanhoBytes),
          sha256: comFormato(/^[0-9a-f]{64}$/)(a.sha256),
        };
      })(o.arquivos),
    };
  } catch (erro) {
    if (erro instanceof ValorInvalido) throw new Recusa('nao-e-backup');
    throw erro;
  }
}

/** Confere nomes, repetição e tamanho antes de descomprimir cada entrada. */
function extrairTudo(zip: Uint8Array): Unzipped {
  const vistos = new Set<string>();
  let total = 0;
  return extrair(zip, (info) => {
    if (!nomeAceito(info.name)) throw new Recusa('nome-invalido');
    if (vistos.has(info.name)) throw new Recusa('corrompido');
    vistos.add(info.name);
    if (info.name === MANIFESTO) return false;
    total += tamanhoReal(info);
    if (total > LIMITES.total || vistos.size > LIMITES.entradas) {
      throw new Recusa('grande-demais');
    }
    return true;
  });
}

async function conferirArquivos(
  extraidos: Unzipped,
  manifesto: Manifesto,
  sha256: CalcularSha256,
): Promise<void> {
  const listados = new Set(manifesto.arquivos.map(({ nome }) => nome));
  if (
    listados.size !== manifesto.arquivos.length ||
    listados.size !== Object.keys(extraidos).length
  ) {
    throw new Recusa('corrompido');
  }
  for (const { nome, tamanhoBytes, sha256: esperado } of manifesto.arquivos) {
    const bytes = extraidos[nome];
    if (bytes?.length !== tamanhoBytes || (await sha256(bytes)) !== esperado) {
      throw new Recusa('corrompido');
    }
  }
}

async function abrir(zip: Uint8Array, sha256: CalcularSha256): Promise<BackupAberto> {
  if (zip.length > LIMITES.zip) throw new Recusa('grande-demais');
  const manifesto = lerManifesto(zip);
  const extraidos = extrairTudo(zip);
  await conferirArquivos(extraidos, manifesto, sha256);

  const dados = lerDados(lerJson(extraidos[DADOS], 'corrompido'));
  if (!dados.ok) throw new Recusa(dados.erro);
  if (dados.valor.length === 0) throw new Recusa('vazio');
  const arquivos = new Map(Object.entries(extraidos).filter(([nome]) => nome !== DADOS));
  const anexos = anexosDe(dados.valor);
  if (anexos.length !== arquivos.size || !anexos.every((a) => arquivos.has(a.caminho))) {
    throw new Recusa('corrompido');
  }
  return { criadoEm: manifesto.criadoEm, compras: dados.valor, arquivos };
}

/** Confere tudo e não grava nada. */
export async function abrirBackup(
  zip: Uint8Array,
  sha256: CalcularSha256,
): Promise<Resultado<BackupAberto, ErroBackup>> {
  try {
    return sucesso(await abrir(zip, sha256));
  } catch (erro) {
    if (erro instanceof Recusa) return falha(erro.codigo);
    throw erro;
  }
}
