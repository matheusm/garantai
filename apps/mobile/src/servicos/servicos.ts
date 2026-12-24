import type {
  AgendaNotificacoes,
  ArmazemAnexos,
  CofreChaves,
  Compra,
  ConsultaSefaz,
  GeradorDeId,
  Rascunho,
  RegistroAvisos,
  Relogio,
  RepositorioCompras,
  RepositorioRascunho,
  SincronizarAvisos,
} from '@app/core';
import { arrumarNaAbertura, criarSincronizadorDeAvisos } from '@app/core';
import type { RegistroProvedores } from '@app/providers';
import { criarLoja, type Loja } from './loja';

/** O que vem de fora: banco, sistema e rede. Montado em `composicao/`. */
export interface Portos {
  readonly compras: RepositorioCompras;
  readonly rascunho: RepositorioRascunho;
  readonly registroAvisos: RegistroAvisos;
  readonly anexos: ArmazemAnexos;
  readonly agenda: AgendaNotificacoes;
  readonly cofre: CofreChaves;
  readonly provedores: RegistroProvedores;
  readonly sefaz: ConsultaSefaz;
  readonly relogio: Relogio;
  readonly novoId: GeradorDeId;
}

/** O que as telas usam, por `useServicos()`. */
export interface Servicos extends Portos {
  readonly lojaCompras: Loja<readonly Compra[]>;
  readonly lojaRascunho: Loja<Rascunho | null>;
  readonly sincronizarAvisos: SincronizarAvisos;
  /** Uma vez, ao abrir o app: tira rascunho repetido, arquivo sem dono e cópia temporária antiga. */
  readonly arrumarNaAbertura: () => Promise<void>;
}

/**
 * Liga os portos às lojas: gravar pelo repositório já atualiza as telas e refaz os avisos. Nenhuma
 * tela precisa lembrar disso.
 */
export function criarServicos(portos: Portos): Servicos {
  const { compras, rascunho } = portos;
  const lojaCompras = criarLoja(() => compras.listar());
  const lojaRascunho = criarLoja(() => rascunho.ler());
  const sincronizarAvisos = criarSincronizadorDeAvisos(portos);

  const depoisDeMudar = async (): Promise<void> => {
    await lojaCompras.recarregar();
    // A compra já está gravada. Falha no aviso não pode parecer falha ao guardar; a próxima
    // abertura do app tenta de novo.
    await sincronizarAvisos().catch(() => undefined);
  };

  return {
    ...portos,
    lojaCompras,
    lojaRascunho,
    sincronizarAvisos,
    arrumarNaAbertura: async () => {
      await arrumarNaAbertura(portos);
      await lojaRascunho.recarregar();
    },
    compras: {
      listar: () => compras.listar(),
      buscar: (id) => compras.buscar(id),
      buscarPorChave: (chave) => compras.buscarPorChave(chave),
      salvar: async (compra) => {
        await compras.salvar(compra);
        await depoisDeMudar();
      },
      guardarDoRascunho: async (compra) => {
        await compras.guardarDoRascunho(compra);
        await lojaRascunho.recarregar();
        await depoisDeMudar();
      },
      apagar: async (id) => {
        await compras.apagar(id);
        await depoisDeMudar();
      },
      substituirTudo: async (todas) => {
        await compras.substituirTudo(todas);
        await depoisDeMudar();
      },
    },
    rascunho: {
      ler: () => rascunho.ler(),
      salvar: async (novo) => {
        await rascunho.salvar(novo);
        await lojaRascunho.recarregar();
      },
      apagar: async () => {
        await rascunho.apagar();
        await lojaRascunho.recarregar();
      },
    },
  };
}
