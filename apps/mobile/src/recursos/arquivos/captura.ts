/**
 * Transforma arquivos e códigos em rascunho. Usado por Mostrar a nota e pelo menu Compartilhar.
 * Só existe um rascunho por vez: nada aqui apaga o que está em aberto sem a pessoa ter aceitado.
 */
import {
  descartarRascunho,
  ehErroPorto,
  formatarDataCurta,
  IDS_PROVEDORES,
  lerChave,
  LIMITE_ANEXO_MB,
  novoRascunho,
  type Anexo,
  type ArquivoRecebido,
  type CodigoErroPorto,
  type Id,
  type Rascunho,
} from '@app/core';
import { rotas } from '../../navegacao/rotas';
import type { Servicos } from '../../servicos';

/** Rascunho criado e abandonado sem nenhum dado não merece pergunta. */
export function rascunhoEmAberto(rascunho: Rascunho | null): Rascunho | null {
  if (rascunho === null) return null;
  const { loja, dataCompra, totalCentavos, chaveNota, itens, anexos } = rascunho;
  const temDado = [loja, dataCompra, totalCentavos, chaveNota].some((dado) => dado !== null);
  return temDado || itens.length > 0 || anexos.length > 0 ? rascunho : null;
}

/** "Loja de teste, 19 dez 2026, 2 arquivos" */
export function resumoDoRascunho({ loja, dataCompra, chaveNota, anexos }: Rascunho): string {
  const partes = [
    loja,
    dataCompra && formatarDataCurta(dataCompra),
    chaveNota && 'código da nota lido',
    anexos.length > 0 && (anexos.length === 1 ? '1 arquivo' : `${anexos.length} arquivos`),
  ];
  const resumo = partes.filter((parte) => typeof parte === 'string').join(', ');
  return resumo === ''
    ? 'Compra sem loja e sem data'
    : resumo.replace(/^./, (l) => l.toUpperCase());
}

/**
 * Põe `novo` no lugar do rascunho atual e apaga os arquivos do antigo. Devolve `false`, sem mudar
 * nada, se houver um rascunho em aberto que não seja o que a pessoa aceitou trocar.
 */
export async function trocarRascunho(
  servicos: Servicos,
  novo: Rascunho,
  aceita: Id | null,
): Promise<boolean> {
  const aberto = rascunhoEmAberto(await servicos.rascunho.ler());
  if (aberto !== null && aberto.id !== aceita) {
    await servicos.lojaRascunho.recarregar();
    return false;
  }
  await descartarRascunho(servicos);
  await servicos.rascunho.salvar(novo);
  return true;
}

export type ArquivosGuardados =
  | { readonly situacao: 'guardados'; readonly rascunho: Rascunho; readonly recusados: string[] }
  | { readonly situacao: 'todos-recusados'; readonly recusados: string[] }
  /** Há outra compra em aberto, e a pessoa ainda não disse o que fazer com ela. */
  | { readonly situacao: 'falta-escolher' };

const apagarAnexos = (servicos: Servicos, anexos: readonly Anexo[]) =>
  Promise.allSettled(anexos.map((anexo) => servicos.anexos.apagar(anexo)));

const RECUSAS: ReadonlySet<CodigoErroPorto> = new Set([
  'arquivo-invalido',
  'arquivo-grande',
  'arquivo-ausente',
]);
const arquivoRecusado = (erro: unknown): boolean => ehErroPorto(erro) && RECUSAS.has(erro.codigo);

/** Copia os arquivos e só depois mexe no rascunho. Se algo falhar, não sobra arquivo solto. */
async function guardarCom(
  servicos: Servicos,
  arquivos: readonly ArquivoRecebido[],
  gravar: (anexos: readonly Anexo[]) => Promise<Rascunho | null>,
): Promise<ArquivosGuardados> {
  const anexos: Anexo[] = [];
  const recusados: string[] = [];
  try {
    for (const arquivo of arquivos) {
      try {
        anexos.push(await servicos.anexos.guardar(arquivo));
      } catch (erro) {
        if (!arquivoRecusado(erro)) throw erro;
        recusados.push(arquivo.nome);
      }
    }
    if (anexos.length === 0) return { situacao: 'todos-recusados', recusados };
    const rascunho = await gravar(anexos);
    if (rascunho !== null) {
      // Só agora: se faltar a escolha da pessoa, estes mesmos arquivos voltam a ser copiados.
      await Promise.allSettled(arquivos.map((arquivo) => servicos.anexos.soltar(arquivo)));
      return { situacao: 'guardados', rascunho, recusados };
    }
  } catch (erro) {
    await apagarAnexos(servicos, anexos);
    throw erro;
  }
  await apagarAnexos(servicos, anexos);
  return { situacao: 'falta-escolher' };
}

export const guardarComoRascunho = (
  servicos: Servicos,
  arquivos: readonly ArquivoRecebido[],
  aceita: Id | null,
): Promise<ArquivosGuardados> =>
  guardarCom(servicos, arquivos, async (anexos) => {
    const origem = anexos.every(({ tipo }) => tipo === 'foto') ? 'foto' : 'pdf';
    const agora = servicos.relogio.agora();
    const novo = { ...novoRascunho(servicos.novoId(), origem, agora), anexos };
    return (await trocarRascunho(servicos, novo, aceita)) ? novo : null;
  });

export const juntarAoRascunho = (
  servicos: Servicos,
  arquivos: readonly ArquivoRecebido[],
  id: Id,
): Promise<ArquivosGuardados> =>
  guardarCom(servicos, arquivos, async (anexos) => {
    const atual = await servicos.rascunho.ler();
    if (atual?.id !== id) return null;
    const maior: Rascunho = {
      ...atual,
      anexos: [...atual.anexos, ...anexos],
      atualizadoEm: servicos.relogio.agora().toISOString(),
    };
    await servicos.rascunho.salvar(maior);
    return maior;
  });

/** Falha ao abrir o cofre conta como "sem chave": a pessoa segue e preenche o que falta. */
async function temChaveDeProvedor({ cofre }: Servicos): Promise<boolean> {
  const lidas = await Promise.allSettled(IDS_PROVEDORES.map((id) => cofre.ler(id)));
  return lidas.some((lida) => lida.status === 'fulfilled' && lida.value !== null);
}

/** Para onde a pessoa vai com este rascunho, agora ou ao retomar depois. */
export async function rotaDoRascunho(servicos: Servicos, rascunho: Rascunho) {
  const { chaveNota, itens, alertas } = rascunho;
  if (itens.length > 0) return rotas.conferirCompra;
  if (chaveNota === null) return rotas.preencherAMao;
  // Nota de teste não existe na Sefaz: consultar só gastaria o saldo da pessoa.
  if (alertas.includes('ficticia')) return rotas.conferirCompra;
  const nota = lerChave(chaveNota);
  const naSefaz = nota.ok && servicos.sefaz.nomePara(nota.valor) !== null;
  const podeConsultar = naSefaz || (await temChaveDeProvedor(servicos));
  return podeConsultar ? rotas.consultarNota : rotas.conferirCompra;
}

export interface MensagemDeErro {
  readonly titulo: string;
  readonly texto: string;
}

export const TIPOS_ACEITOS = 'Aceitamos PDF, foto e o arquivo XML da nota.';

const MOTIVOS = `o tipo não é aceito, o arquivo está vazio ou passa de ${LIMITE_ANEXO_MB} MB. ${TIPOS_ACEITOS}`;

export function explicarRecusa(nomes: readonly string[]): MensagemDeErro {
  return nomes.length === 1
    ? {
        titulo: 'Não conseguimos abrir este arquivo',
        texto: `${nomes[0]}: ${MOTIVOS}`,
      }
    : {
        titulo: 'Não conseguimos abrir estes arquivos',
        texto: `${nomes.join(', ')}: ${MOTIVOS}`,
      };
}

export function explicarErro(erro: unknown): MensagemDeErro {
  if (ehErroPorto(erro) && erro.codigo === 'sem-espaco') {
    return {
      titulo: 'Falta espaço no aparelho',
      texto: 'Libere um pouco de espaço e tente de novo.',
    };
  }
  return { titulo: 'Não deu para guardar', texto: 'Nada foi salvo desta vez. Tente de novo.' };
}
