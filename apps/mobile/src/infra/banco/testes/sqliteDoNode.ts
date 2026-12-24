/** Conexão com o SQLite do Node, com os mesmos métodos do expo-sqlite que o app usa. */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

export function conexaoDoNode(caminho = ':memory:') {
  const db = new DatabaseSync(caminho, { enableForeignKeyConstraints: false });
  const conexao = {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, valores: SQLInputValue[]) => db.prepare(sql).run(...valores),
    getAllAsync: async (sql: string, valores: SQLInputValue[]) => db.prepare(sql).all(...valores),
    getFirstAsync: async (sql: string, valores: SQLInputValue[]) =>
      db.prepare(sql).get(...valores) ?? null,
    // Mesma sequência do expo-sqlite, que não impede consultas de fora no meio.
    withTransactionAsync: async (tarefa: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await tarefa();
        db.exec('COMMIT');
      } catch (erro) {
        db.exec('ROLLBACK');
        throw erro;
      }
    },
    closeAsync: async () => db.close(),
  };
  return { db, conexao };
}
