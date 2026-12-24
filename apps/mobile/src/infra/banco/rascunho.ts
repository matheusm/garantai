import type { Rascunho, RepositorioRascunho } from '@app/core';
import type { Banco } from './conexao';

const pareceRascunho = (dados: unknown): dados is Rascunho =>
  typeof dados === 'object' &&
  dados !== null &&
  'id' in dados &&
  typeof dados.id === 'string' &&
  'itens' in dados &&
  Array.isArray(dados.itens) &&
  'anexos' in dados &&
  Array.isArray(dados.anexos) &&
  'alertas' in dados &&
  Array.isArray(dados.alertas);

/** Rascunho que não dá para ler conta como ausente: um erro aqui impediria começar outro. */
function decodificar(texto: string): Rascunho | null {
  try {
    const dados: unknown = JSON.parse(texto);
    return pareceRascunho(dados) ? dados : null;
  } catch {
    return null;
  }
}

/** Fica em JSON: é um só, vive pouco e sempre é lido e gravado inteiro. */
export const criarRepositorioRascunho = (banco: Banco): RepositorioRascunho => ({
  ler: () =>
    banco.ler('rascunho.ler', async (db) => {
      const linha = await db.getFirstAsync<{ dados: string }>('SELECT dados FROM rascunho', []);
      return linha && decodificar(linha.dados);
    }),
  salvar: (rascunho) =>
    banco.gravar('rascunho.salvar', async (db) => {
      await db.runAsync('INSERT OR REPLACE INTO rascunho (unico, dados) VALUES (1, ?)', [
        JSON.stringify(rascunho),
      ]);
    }),
  apagar: () =>
    banco.gravar('rascunho.apagar', async (db) => {
      await db.runAsync('DELETE FROM rascunho', []);
    }),
});
