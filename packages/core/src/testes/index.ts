/** Portos em memória e dados fictícios, só para testes. Não importe em código de produção. */
import type { Compra, Produto } from '../compras/compra';
import type { Rascunho } from '../compras/rascunho';
import { dataCivil, instanteLocal } from '../datas/dataCivil';
import type {
  AgendaNotificacoes,
  AvisoPendente,
  NotificacaoLocal,
  PermissaoAvisos,
  Relogio,
} from '../portos/dispositivo';
import type {
  AvisoRegistrado,
  RegistroAvisos,
  RepositorioCompras,
  RepositorioRascunho,
} from '../portos/repositorio';

export function produtoFicticio(mudancas: Partial<Produto> = {}): Produto {
  return {
    id: 'produto-1',
    nome: 'Produto de teste',
    quantidade: 1,
    valorCentavos: 10_000,
    numeroSerie: null,
    garantia: {
      id: 'garantia-1',
      inicio: dataCivil('2026-02-06'),
      meses: 12,
      estendida: null,
    },
    conserto: null,
    testadoEm: null,
    ...mudancas,
  };
}

export function compraFicticia(mudancas: Partial<Compra> = {}): Compra {
  return {
    id: 'compra-1',
    loja: 'Loja de teste',
    cnpjLoja: null,
    dataCompra: dataCivil('2026-02-06'),
    totalCentavos: 10_000,
    chaveNota: null,
    urlNota: null,
    origem: 'manual',
    produtos: [produtoFicticio()],
    anexos: [],
    criadaEm: '2026-02-06T12:00:00.000Z',
    atualizadaEm: '2026-02-06T12:00:00.000Z',
    ...mudancas,
  };
}

/** Passe o rascunho quando o teste guarda a compra dele: os dois mudam juntos. */
export function comprasEmMemoria(
  iniciais: readonly Compra[] = [],
  rascunho: RepositorioRascunho = rascunhoEmMemoria(),
): RepositorioCompras {
  let mapa = new Map(iniciais.map((c) => [c.id, c]));
  return {
    listar: async () => [...mapa.values()],
    buscar: async (id) => mapa.get(id) ?? null,
    buscarPorChave: async (chave) => [...mapa.values()].find((c) => c.chaveNota === chave) ?? null,
    salvar: async (compra) => void mapa.set(compra.id, compra),
    guardarDoRascunho: async (compra) => {
      mapa.set(compra.id, compra);
      await rascunho.apagar();
    },
    apagar: async (id) => void mapa.delete(id),
    substituirTudo: async (compras) => {
      mapa = new Map(compras.map((c) => [c.id, c]));
    },
  };
}

export function rascunhoEmMemoria(inicial: Rascunho | null = null): RepositorioRascunho {
  let atual = inicial;
  return {
    ler: async () => atual,
    salvar: async (rascunho) => {
      atual = rascunho;
    },
    apagar: async () => {
      atual = null;
    },
  };
}

export function registroEmMemoria(): RegistroAvisos {
  const avisos = new Map<string, AvisoRegistrado>();
  return {
    listar: async () => new Map(avisos),
    registrar: async (novos) => novos.forEach((aviso, id) => avisos.set(id, aviso)),
    remover: async (velhos) => velhos.forEach((id) => avisos.delete(id)),
  };
}

export interface AgendaEmMemoria extends AgendaNotificacoes {
  /** Tudo o que já foi pedido ao sistema, na ordem. */
  readonly historico: readonly NotificacaoLocal[];
  /** O sistema mostra o aviso e o tira da fila. */
  mostrar(id: string): void;
  /** O sistema tira o aviso da fila sem mostrar, como o Android ao religar depois da hora. */
  perder(id: string): void;
}

/** Aviso imediato não fica pendente, como no sistema de verdade. */
export function agendaEmMemoria(permissao: PermissaoAvisos = 'concedida'): AgendaEmMemoria {
  const pendentes = new Map<string, AvisoPendente>();
  const vistos = new Set<string>();
  const historico: NotificacaoLocal[] = [];
  return {
    historico,
    permissao: async () => permissao,
    pedirPermissao: async () => permissao,
    agendados: async () => new Map(pendentes),
    agendar: async (notificacao) => {
      historico.push(notificacao);
      const { id, titulo, quando } = notificacao;
      if (quando === 'agora') pendentes.delete(id);
      else pendentes.set(id, { titulo, instante: instanteLocal(quando).getTime() });
    },
    cancelar: async (id) => void pendentes.delete(id),
    mostrados: async (vencidos) => new Set([...vencidos.keys()].filter((id) => vistos.has(id))),
    mostrar: (id) => {
      vistos.add(id);
      pendentes.delete(id);
    },
    perder: (id) => void pendentes.delete(id),
  };
}

export const relogioParado = (instante: Date): Relogio => ({ agora: () => new Date(instante) });
