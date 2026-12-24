import {
  ErroPorto,
  instanteLocal,
  type AgendaNotificacoes,
  type NotificacaoLocal,
  type PermissaoAvisos,
} from '@app/core';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CANAL = 'garantias';
/** O iOS conta em segundos inteiros e recusa intervalo zero; o Android descarta data que passou. */
const FOLGA_MS = 2000;

async function tentar<T>(nome: string, tarefa: () => Promise<T>): Promise<T> {
  try {
    return await tarefa();
  } catch (erro) {
    throw new ErroPorto('nao-suportado', `agenda.${nome}`, { cause: erro });
  }
}

/** No Android, o pedido de permissão só aparece depois de existir um canal. */
async function criarCanal(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Garantias e consertos',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

function lerPermissao(resposta: Notifications.NotificationPermissionsStatus): PermissaoAvisos {
  if (resposta.ios) {
    const { IosAuthorizationStatus: Estado } = Notifications;
    if (resposta.ios.status === Estado.NOT_DETERMINED) return 'nao-pedida';
    return resposta.ios.status === Estado.DENIED ? 'negada' : 'concedida';
  }
  if (resposta.status === 'granted') return 'concedida';
  // O Android 13 responde "denied" mesmo antes do primeiro pedido. O que separa é poder perguntar.
  return !resposta.granted && resposta.canAskAgain ? 'nao-pedida' : 'negada';
}

const APP_ABERTO_EM = Date.now();

/**
 * Desde quando o aparelho está ligado com certeza. No Android, `performance.now()` conta desde que ele
 * ligou, sem o tempo em repouso: o valor pode sair depois da hora verdadeira, nunca antes.
 */
const ligadoDesde = (): number => Math.min(APP_ABERTO_EM, Date.now() - performance.now());

const instanteDe = ({ quando }: NotificacaoLocal): Date | null =>
  quando === 'agora' ? null : instanteLocal(quando);

function gatilho(data: Date | null): Notifications.NotificationTriggerInput {
  if (data === null || data.getTime() <= Date.now() + FOLGA_MS) return { channelId: CANAL };
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: data,
    channelId: CANAL,
  };
}

export const criarAgendaNotificacoes = (): AgendaNotificacoes => ({
  permissao: () =>
    tentar('permissao', async () => lerPermissao(await Notifications.getPermissionsAsync())),

  pedirPermissao: () =>
    tentar('pedirPermissao', async () => {
      await criarCanal();
      const resposta = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: false },
      });
      return lerPermissao(resposta) === 'concedida' ? 'concedida' : 'negada';
    }),

  agendados: () =>
    tentar('agendados', async () => {
      const pendentes = await Notifications.getAllScheduledNotificationsAsync();
      return new Map(
        pendentes.map(({ identifier, content: { title, data } }) => [
          identifier,
          { titulo: title ?? '', instante: Number(data?.['instante']) || null },
        ]),
      );
    }),

  agendar: (notificacao) =>
    tentar('agendar', async () => {
      const { id, titulo, corpo, tipo, produtoId } = notificacao;
      const instante = instanteDe(notificacao);
      await criarCanal();
      // O aviso imediato não substitui o pendente no Android, e a pessoa receberia os dois.
      await Notifications.cancelScheduledNotificationAsync(id);
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: {
          title: titulo,
          body: corpo,
          // `recursos/avisos` lê `tipo` e `produtoId` quando a pessoa toca. `instante` volta em
          // `agendados`: o iOS troca a data por um intervalo e não informa mais o horário.
          data: { tipo, produtoId, ...(instante && { instante: instante.getTime() }) },
        },
        trigger: gatilho(instante),
      });
    }),

  mostrados: (vencidos) =>
    tentar('mostrados', async () => {
      // O iOS mostra ao religar o que venceu com o aparelho desligado. O Android joga fora.
      if (Platform.OS !== 'android') return new Set(vencidos.keys());
      const naBandeja = await Notifications.getPresentedNotificationsAsync();
      const ids = new Set(naBandeja.map(({ request }) => request.identifier));
      const desde = ligadoDesde();
      return new Set(
        [...vencidos].flatMap(([id, instante]) => (ids.has(id) || instante > desde ? [id] : [])),
      );
    }),

  cancelar: (id) => tentar('cancelar', () => Notifications.cancelScheduledNotificationAsync(id)),
});
