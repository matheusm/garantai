import type { AvisoRegistrado, RegistroAvisos } from '@app/core';
import type { Banco } from './conexao';

interface Linha {
  readonly id: string;
  readonly instante: number | null;
  readonly entrega: string;
}

/** Valor que esta versão não conhece conta como não visto: repetir um aviso é melhor do que perder. */
const lerEntrega = (texto: string): AvisoRegistrado['entrega'] =>
  texto === 'prevista' || texto === 'confirmada' ? texto : 'sem-permissao';

export const criarRegistroAvisos = (banco: Banco): RegistroAvisos => ({
  listar: () =>
    banco.ler('registroAvisos.listar', async (db) => {
      const linhas = await db.getAllAsync<Linha>(
        'SELECT id, instante, entrega FROM avisos_registrados',
        [],
      );
      return new Map(
        linhas.map(({ id, instante, entrega }) => [id, { instante, entrega: lerEntrega(entrega) }]),
      );
    }),
  registrar: (avisos) =>
    banco.gravar('registroAvisos.registrar', async (db) => {
      for (const [id, { instante, entrega }] of avisos) {
        await db.runAsync(
          'INSERT OR REPLACE INTO avisos_registrados (id, instante, entrega) VALUES (?, ?, ?)',
          [id, instante, entrega],
        );
      }
    }),
  remover: (ids) =>
    banco.gravar('registroAvisos.remover', async (db) => {
      for (const id of ids) {
        await db.runAsync('DELETE FROM avisos_registrados WHERE id = ?', [id]);
      }
    }),
});
