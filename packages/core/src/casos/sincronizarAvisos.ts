import {
  planejarAvisoConserto,
  planejarAvisosGarantia,
  selecionarProximosAvisos,
  type AvisoPlanejado,
} from '../avisos/planejar';
import { textoDoAviso } from '../avisos/texto';
import type { Compra } from '../compras/compra';
import { instanteLocal, momentoLocal, type MomentoLocal } from '../datas/dataCivil';
import type { AgendaNotificacoes, AvisoPendente, Relogio } from '../portos/dispositivo';
import type { AvisoRegistrado, RegistroAvisos, RepositorioCompras } from '../portos/repositorio';

export interface PortosAvisos {
  readonly compras: RepositorioCompras;
  readonly agenda: AgendaNotificacoes;
  readonly registroAvisos: RegistroAvisos;
  readonly relogio: Relogio;
}

export type ResultadoSincronizacao =
  | { readonly estado: 'sem-permissao' }
  | { readonly estado: 'pronto'; readonly criados: number; readonly cancelados: number };

export type SincronizarAvisos = () => Promise<ResultadoSincronizacao>;

function planejarTudo(
  compras: readonly Compra[],
  agora: MomentoLocal,
  registrados: ReadonlySet<string>,
): readonly AvisoPlanejado[] {
  return compras.flatMap(({ produtos }) =>
    produtos.flatMap(({ id, garantia, conserto }) => [
      ...(garantia ? planejarAvisosGarantia(id, garantia, agora, registrados) : []),
      ...(conserto ? planejarAvisoConserto(id, conserto, agora, registrados) : []),
    ]),
  );
}

/** O Android pode atrasar um aviso em alguns minutos. Depois disso, ele não vai mais aparecer. */
const ATRASO_ACEITO_MS = 60 * 60_000;

/** Produto renomeado muda o título; viagem para outro fuso muda o instante das 10h locais. */
function mudou(
  { titulo, quando }: AvisoPlanejado & { readonly titulo: string },
  pendente: AvisoPendente,
  agora: number,
): boolean {
  if (pendente.titulo !== titulo) return true;
  if (pendente.instante === null) return false;
  if (quando === 'agora') return agora - pendente.instante > ATRASO_ACEITO_MS;
  return pendente.instante !== instanteLocal(quando).getTime();
}

type Registrados = ReadonlyMap<string, AvisoRegistrado>;

const comEntrega = (
  registrados: Registrados,
  de: AvisoRegistrado['entrega'],
  para: AvisoRegistrado['entrega'],
  aceita: (id: string) => boolean = () => true,
): Registrados =>
  new Map(
    [...registrados]
      .filter(([id, { entrega }]) => entrega === de && aceita(id))
      .map(([id, aviso]) => [id, { ...aviso, entrega: para }]),
  );

const registrarSeHouver = async (registro: RegistroAvisos, avisos: Registrados): Promise<void> => {
  if (avisos.size > 0) await registro.registrar(avisos);
};

/** Sair da fila não prova que apareceu. Pergunta ao sistema e guarda a resposta. */
async function confirmarEntregas(
  { agenda, registroAvisos }: PortosAvisos,
  registrados: Registrados,
  pendentes: ReadonlyMap<string, AvisoPendente>,
  agora: number,
): Promise<ReadonlySet<string>> {
  // Com a permissão de volta, o que ainda está na fila pode aparecer.
  await registrarSeHouver(
    registroAvisos,
    comEntrega(registrados, 'sem-permissao', 'prevista', (id) => pendentes.has(id)),
  );
  const vencidos = new Map(
    [...registrados].flatMap(([id, { instante, entrega }]) =>
      entrega === 'prevista' && instante !== null && instante <= agora && !pendentes.has(id)
        ? [[id, instante] as const]
        : [],
    ),
  );
  const mostrados = vencidos.size > 0 ? await agenda.mostrados(vencidos) : new Set<string>();
  const novos = comEntrega(registrados, 'prevista', 'confirmada', (id) => mostrados.has(id));
  await registrarSeHouver(registroAvisos, novos);
  const antigos = [...registrados].filter(([, { entrega }]) => entrega === 'confirmada');
  return new Set([...antigos.map(([id]) => id), ...novos.keys()]);
}

async function sincronizar(portos: PortosAvisos): Promise<ResultadoSincronizacao> {
  const { agenda, registroAvisos } = portos;
  if ((await agenda.permissao()) !== 'concedida') {
    // O sistema descarta em silêncio o que vencer assim. Sem esta marca, contaria como visto.
    const registrados = await registroAvisos.listar();
    await registrarSeHouver(registroAvisos, comEntrega(registrados, 'prevista', 'sem-permissao'));
    return { estado: 'sem-permissao' };
  }

  const [compras, registrados, pendentes] = await Promise.all([
    portos.compras.listar(),
    registroAvisos.listar(),
    agenda.agendados(),
  ]);
  const instanteAtual = portos.relogio.agora().getTime();
  const agora = momentoLocal(new Date(instanteAtual));
  const confirmados = await confirmarEntregas(portos, registrados, pendentes, instanteAtual);
  // O sistema pode atrasar: aviso com a hora vencida que ainda está pendente não apareceu.
  const entregues = new Set([...confirmados].filter((id) => !pendentes.has(id)));
  const nomes = new Map(compras.flatMap((c) => c.produtos.map((p) => [p.id, p.nome] as const)));
  const desejados = selecionarProximosAvisos(planejarTudo(compras, agora, entregues)).map(
    (aviso) => ({ ...aviso, ...textoDoAviso(aviso, nomes.get(aviso.produtoId) ?? '') }),
  );
  const idsDesejados = new Set(desejados.map(({ id }) => id));

  const cancelar = [...pendentes.keys()].filter((id) => !idsDesejados.has(id));
  for (const id of cancelar) await agenda.cancelar(id);
  // Aviso cancelado antes de aparecer não conta como entregue.
  if (cancelar.length > 0) await registroAvisos.remover(cancelar);

  const criar = desejados.filter((aviso) => {
    const pendente = pendentes.get(aviso.id);
    return pendente === undefined || mudou(aviso, pendente, instanteAtual);
  });
  for (const aviso of criar) {
    await agenda.agendar(aviso);
    const { quando } = aviso;
    const registro: AvisoRegistrado =
      quando === 'agora'
        ? { instante: null, entrega: 'confirmada' }
        : { instante: instanteLocal(quando).getTime(), entrega: 'prevista' };
    await registroAvisos.registrar(new Map([[aviso.id, registro]]));
  }
  return { estado: 'pronto', criados: criar.length, cancelados: cancelar.length };
}

/**
 * Deixa o sistema igual ao que o banco pede. Rode ao abrir o app, ao voltar ao primeiro plano, depois
 * de mudar uma compra, de restaurar backup e de mudar a permissão.
 *
 * Crie uma única função por app: ela enfileira as chamadas, e duas filas repetiriam avisos.
 */
export function criarSincronizadorDeAvisos(portos: PortosAvisos): SincronizarAvisos {
  let fila: Promise<unknown> = Promise.resolve();
  return () => {
    const rodada = fila.then(() => sincronizar(portos));
    fila = rodada.catch(() => undefined);
    return rodada;
  };
}
