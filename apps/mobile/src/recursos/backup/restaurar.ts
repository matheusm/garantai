import {
  ErroPorto,
  type Anexo,
  type ArmazemAnexos,
  type Compra,
  type GeradorDeId,
  type RepositorioCompras,
  type RepositorioRascunho,
} from '@app/core';
import type { BackupAberto } from './abrir';
import { anexosDe } from './formato';

export interface PortosRestaurar {
  readonly compras: Pick<RepositorioCompras, 'listar' | 'substituirTudo'>;
  readonly rascunho: Pick<RepositorioRascunho, 'ler'>;
  readonly anexos: Pick<ArmazemAnexos, 'gravarBytes' | 'apagar'>;
  readonly novoId: GeradorDeId;
}

const extensao = (caminho: string): string => caminho.slice(caminho.lastIndexOf('.'));

/**
 * Troca as compras do aparelho pelas do backup. Cada anexo entra com id e caminho novos, para nunca
 * escrever por cima de um arquivo atual: se algo falhar antes da troca no banco, os arquivos novos
 * são apagados e tudo continua como estava. Os antigos só saem depois da troca.
 */
export async function restaurarBackup(
  portos: PortosRestaurar,
  backup: BackupAberto,
): Promise<void> {
  const [atuais, rascunho] = await Promise.all([portos.compras.listar(), portos.rascunho.ler()]);
  const novos: Anexo[] = [];
  const apagar = (anexos: readonly Anexo[]) =>
    Promise.allSettled(anexos.map(async (anexo) => portos.anexos.apagar(anexo)));

  try {
    const compras: Compra[] = [];
    for (const compra of backup.compras) {
      const anexos: Anexo[] = [];
      for (const antigo of compra.anexos) {
        const bytes = backup.arquivos.get(antigo.caminho);
        if (bytes === undefined) throw new ErroPorto('arquivo-ausente', 'Anexo fora do backup');
        const id = portos.novoId();
        const anexo: Anexo = {
          ...antigo,
          id,
          caminho: `anexos/${id}${extensao(antigo.caminho)}`,
          tamanhoBytes: bytes.length,
        };
        // Entra na lista antes de gravar: uma gravação pela metade também precisa ser apagada.
        novos.push(anexo);
        await portos.anexos.gravarBytes(anexo, bytes);
        anexos.push(anexo);
      }
      compras.push({ ...compra, anexos });
    }
    await portos.compras.substituirTudo(compras);
  } catch (erro) {
    await apagar(novos);
    throw erro;
  }

  const doRascunho = new Set(rascunho?.anexos.map(({ caminho }) => caminho));
  await apagar(anexosDe(atuais).filter(({ caminho }) => !doRascunho.has(caminho)));
}
