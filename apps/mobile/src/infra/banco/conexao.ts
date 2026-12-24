import { ehErroPorto, ErroPorto } from '@app/core';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { migrar } from './migracoes';

export type Conexao = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getAllAsync' | 'getFirstAsync' | 'withTransactionAsync' | 'closeAsync'
>;

export interface Banco {
  ler<T>(nome: string, tarefa: (db: Conexao) => Promise<T>): Promise<T>;
  /** Roda numa transação: ou entra tudo, ou nada muda. */
  gravar(nome: string, tarefa: (db: Conexao) => Promise<void>): Promise<void>;
}

const ARQUIVO = 'dados.db';

async function abrir(): Promise<Conexao> {
  const db = await openDatabaseAsync(ARQUIVO);
  try {
    // Fora de transação: o SQLite ignora estas duas opções no meio de uma.
    await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await migrar(db);
    return db;
  } catch (erro) {
    await db.closeAsync().catch(() => undefined);
    throw erro;
  }
}

function traduzir(nome: string, erro: unknown): ErroPorto {
  if (ehErroPorto(erro)) return erro;
  const cheio = erro instanceof Error && /disk is full|no space left/i.test(erro.message);
  return new ErroPorto(cheio ? 'sem-espaco' : 'armazenamento-falhou', `banco.${nome}`, {
    cause: erro,
  });
}

/**
 * Uma conexão e uma fila. A transação do Expo aceita consultas de fora no meio dela; com a fila,
 * nenhuma leitura vê uma gravação pela metade. Se a abertura falhar, a próxima chamada tenta de novo.
 */
export function criarBanco(): Banco {
  let conexao: Conexao | null = null;
  let fila: Promise<unknown> = Promise.resolve();

  const enfileirar = <T>(nome: string, tarefa: (db: Conexao) => Promise<T>): Promise<T> => {
    const rodada = fila.then(async () => {
      try {
        conexao ??= await abrir();
        return await tarefa(conexao);
      } catch (erro) {
        throw traduzir(nome, erro);
      }
    });
    fila = rodada.catch(() => undefined);
    return rodada;
  };

  return {
    ler: enfileirar,
    gravar: (nome, tarefa) => enfileirar(nome, (db) => db.withTransactionAsync(() => tarefa(db))),
  };
}
