import { falha, sucesso, type Anexo, type Compra, type Resultado } from '@app/core';
import { strToU8, zipSync, type Zippable } from 'fflate';
import { lerDados } from './dados';
import {
  anexosDe,
  contar,
  DADOS,
  FORMATO,
  LIMITES,
  MANIFESTO,
  tamanhoDosAnexos,
  VERSAO,
  type ArquivoNoManifesto,
  type CalcularSha256,
  type Contagem,
  type ErroBackup,
  type Manifesto,
} from './formato';

export interface BackupMontado {
  readonly zip: Uint8Array;
  readonly contagem: Contagem;
  /** Anexos que constam na compra, mas não estão mais no aparelho. */
  readonly ausentes: number;
  /** Anexos deixados de fora por `soDados`. */
  readonly deixados: number;
}

export interface EntradaMontar {
  readonly compras: readonly Compra[];
  /** `null` quando o arquivo não existe mais. Outra falha deve lançar erro e parar o backup. */
  readonly lerAnexo: (anexo: Anexo) => Promise<Uint8Array | null>;
  readonly sha256: CalcularSha256;
  readonly agora: Date;
  /** Leva compras, prazos e consertos, sem as fotos e os PDFs. Serve quando eles passam do limite. */
  readonly soDados?: boolean;
}

const semAnexos = (compra: Compra, fora: ReadonlySet<string>): Compra => ({
  ...compra,
  anexos: compra.anexos.filter(({ id }) => !fora.has(id)),
});

export async function montarBackup({
  compras,
  lerAnexo,
  sha256,
  agora,
  soDados = false,
}: EntradaMontar): Promise<Resultado<BackupMontado, ErroBackup>> {
  if (compras.length === 0) return falha('vazio');
  // Um backup que o próprio app recusaria depois é pior do que um erro agora.
  if (!lerDados({ compras }).ok) return falha('dados-invalidos');
  const todos = anexosDe(compras);
  const anexos = soDados ? [] : todos;
  if (anexos.length + 2 > LIMITES.entradas) return falha('grande-demais');
  if (!soDados && tamanhoDosAnexos(compras) > LIMITES.total) return falha('grande-demais');

  const conteudo: Zippable = {};
  const arquivos: ArquivoNoManifesto[] = [];
  const deixados = new Set(soDados ? todos.map(({ id }) => id) : []);
  const ausentes = new Set<string>();
  let total = 0;
  const registrar = async (nome: string, bytes: Uint8Array): Promise<void> => {
    total += bytes.length;
    arquivos.push({ nome, tamanhoBytes: bytes.length, sha256: await sha256(bytes) });
  };

  for (const anexo of anexos) {
    const bytes = await lerAnexo(anexo);
    if (bytes === null) {
      ausentes.add(anexo.id);
      continue;
    }
    await registrar(anexo.caminho, bytes);
    // O tamanho gravado na compra pode estar errado; vale o do arquivo.
    if (total > LIMITES.total) return falha('grande-demais');
    // Foto e PDF já são comprimidos.
    conteudo[anexo.caminho] = [bytes, { level: 0 }];
  }

  const incluidas = compras.map((compra) => semAnexos(compra, soDados ? deixados : ausentes));
  const dados = strToU8(JSON.stringify({ compras: incluidas }));
  await registrar(DADOS, dados);
  if (total > LIMITES.total) return falha('grande-demais');
  const manifesto: Manifesto = {
    formato: FORMATO,
    versao: VERSAO,
    criadoEm: agora.toISOString(),
    arquivos,
  };
  const zip = zipSync(
    { [MANIFESTO]: strToU8(JSON.stringify(manifesto)), [DADOS]: dados, ...conteudo },
    { mtime: agora },
  );
  return sucesso({
    zip,
    contagem: contar(incluidas),
    ausentes: ausentes.size,
    deixados: deixados.size,
  });
}
