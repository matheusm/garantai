import type { Compra } from '../compras/compra';
import type { Rascunho } from '../compras/rascunho';
import type { Id } from '../garantia/garantia';
import type { ChaveAcesso } from '../nota/chave';

/** Falhas são `ErroPorto`. Cada gravação é atômica: ou entra tudo, ou nada muda. */
export interface RepositorioCompras {
  listar(): Promise<readonly Compra[]>;
  buscar(id: Id): Promise<Compra | null>;
  /** Para avisar que a nota já foi guardada antes de consultar de novo, o que pode custar. */
  buscarPorChave(chave: ChaveAcesso): Promise<Compra | null>;
  /** Cria ou substitui a compra inteira, com produtos e anexos. */
  salvar(compra: Compra): Promise<void>;
  /**
   * Grava a compra e apaga o rascunho juntos. Em duas gravações, fechar o app entre elas deixaria os
   * dois citando os mesmos arquivos, e desistir do rascunho apagaria a nota da compra.
   */
  guardarDoRascunho(compra: Compra): Promise<void>;
  /** Apagar o que não existe não é erro. Não apaga os arquivos dos anexos. */
  apagar(id: Id): Promise<void>;
  /** Usado na restauração de backup. */
  substituirTudo(compras: readonly Compra[]): Promise<void>;
}

/** Só existe um rascunho por vez. */
export interface RepositorioRascunho {
  ler(): Promise<Rascunho | null>;
  salvar(rascunho: Rascunho): Promise<void>;
  apagar(): Promise<void>;
}

export interface AvisoRegistrado {
  /** Milissegundos desde 1970. `null` no aviso imediato. */
  readonly instante: number | null;
  /**
   * `prevista`: passado ao sistema, sem prova de que apareceu. `confirmada`: apareceu. `sem-permissao`:
   * os avisos estavam desligados, então não conta como visto.
   */
  readonly entrega: 'prevista' | 'confirmada' | 'sem-permissao';
}

/** Avisos já passados ao sistema, por id, para não repetir o imediato nem dar por visto o perdido. */
export interface RegistroAvisos {
  listar(): Promise<ReadonlyMap<string, AvisoRegistrado>>;
  /** Cria ou substitui. */
  registrar(avisos: ReadonlyMap<string, AvisoRegistrado>): Promise<void>;
  remover(ids: readonly string[]): Promise<void>;
}
