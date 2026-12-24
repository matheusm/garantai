import type { RegistroAvisos, RepositorioCompras, RepositorioRascunho } from '@app/core';
import { criarRepositorioCompras } from './compras';
import { criarBanco } from './conexao';
import { criarRepositorioRascunho } from './rascunho';
import { criarRegistroAvisos } from './registroAvisos';

export interface Repositorios {
  readonly compras: RepositorioCompras;
  readonly rascunho: RepositorioRascunho;
  readonly registroAvisos: RegistroAvisos;
}

/** Não abre o banco na hora: abre e migra na primeira chamada. */
export function criarRepositorios(): Repositorios {
  const banco = criarBanco();
  return {
    compras: criarRepositorioCompras(banco),
    rascunho: criarRepositorioRascunho(banco),
    registroAvisos: criarRegistroAvisos(banco),
  };
}
