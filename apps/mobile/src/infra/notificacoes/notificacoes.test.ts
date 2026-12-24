import { dataCivil, type NotificacaoLocal } from '@app/core';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { criarAgendaNotificacoes } from './index';

jest.mock('expo-notifications', () => ({
  ...jest.requireActual<typeof Notifications>('expo-notifications'),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getPresentedNotificationsAsync: jest.fn(),
}));

const sistema = jest.mocked(Notifications);
const agenda = criarAgendaNotificacoes();
const { IosAuthorizationStatus: Ios } = Notifications;

const aviso: NotificacaoLocal = {
  id: 'garantia:g1:2027-02-06:45',
  tipo: 'garantia',
  produtoId: 'p1',
  quando: { data: dataCivil('2026-12-23'), minutos: 600 },
  dias: 45,
  fim: dataCivil('2027-02-06'),
  titulo: 'Título',
  corpo: 'Corpo',
};

type Estado = Notifications.NotificationPermissionsStatus;
const doIos = (status: Notifications.IosAuthorizationStatus) =>
  ({ status: 'undetermined', granted: false, canAskAgain: true, ios: { status } }) as Estado;
const doAndroid = (status: string, granted: boolean, canAskAgain: boolean) =>
  ({ status, granted, canAskAgain, android: { importance: 3 } }) as Estado;

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 12) });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const usarAndroid = () => jest.replaceProperty(Platform, 'OS', 'android');

describe('permissão', () => {
  it.each([
    ['iOS sem pedido', doIos(Ios.NOT_DETERMINED), 'nao-pedida'],
    ['iOS negada', doIos(Ios.DENIED), 'negada'],
    ['iOS autorizada', doIos(Ios.AUTHORIZED), 'concedida'],
    ['iOS provisória', doIos(Ios.PROVISIONAL), 'concedida'],
    ['Android concedida', doAndroid('granted', true, true), 'concedida'],
    ['Android 13 antes do pedido', doAndroid('denied', false, true), 'nao-pedida'],
    ['Android negada de vez', doAndroid('denied', false, false), 'negada'],
    ['Android desligada nos ajustes', doAndroid('denied', true, true), 'negada'],
  ])('%s', async (_caso, resposta, esperado) => {
    sistema.getPermissionsAsync.mockResolvedValue(resposta);
    expect(await agenda.permissao()).toBe(esperado);
    expect(sistema.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('no Android, cria o canal antes de pedir', async () => {
    usarAndroid();
    sistema.requestPermissionsAsync.mockResolvedValue(doAndroid('granted', true, true));
    expect(await agenda.pedirPermissao()).toBe('concedida');
    expect(sistema.setNotificationChannelAsync).toHaveBeenCalledWith(
      'garantias',
      expect.objectContaining({ name: expect.any(String) }),
    );
    const [canal] = sistema.setNotificationChannelAsync.mock.invocationCallOrder;
    const [pedido] = sistema.requestPermissionsAsync.mock.invocationCallOrder;
    expect(canal!).toBeLessThan(pedido!);
  });

  it('quem recusa o pedido recebe "negada", mesmo que o sistema deixe pedir outra vez', async () => {
    sistema.requestPermissionsAsync.mockResolvedValue(doAndroid('denied', false, true));
    expect(await agenda.pedirPermissao()).toBe('negada');
  });
});

describe('agendar', () => {
  it('usa o id do aviso e a hora local', async () => {
    await agenda.agendar(aviso);
    expect(sistema.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: aviso.id,
      content: {
        title: 'Título',
        body: 'Corpo',
        data: {
          tipo: 'garantia',
          produtoId: 'p1',
          instante: new Date(2026, 11, 23, 10).getTime(),
        },
      },
      trigger: { type: 'date', date: new Date(2026, 11, 23, 10), channelId: 'garantias' },
    });
  });

  it.each([
    ['agora', 'agora' as const],
    ['hora que acabou de passar', { data: dataCivil('2026-12-01'), minutos: 720 }],
  ])('%s sai na hora e tira o pendente de mesmo id', async (_caso, quando) => {
    await agenda.agendar({ ...aviso, quando });
    expect(sistema.cancelScheduledNotificationAsync).toHaveBeenCalledWith(aviso.id);
    expect(sistema.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({ identifier: aviso.id, trigger: { channelId: 'garantias' } }),
    );
  });

  it('no Android, garante o canal', async () => {
    usarAndroid();
    await agenda.agendar(aviso);
    expect(sistema.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
  });
});

it('lista os pendentes com título e instante e cancela pelo id', async () => {
  sistema.getAllScheduledNotificationsAsync.mockResolvedValue([
    { identifier: 'a', content: { title: 'Um', data: { instante: 1234 } } },
    { identifier: 'b', content: { title: null, data: null } },
  ] as unknown as Notifications.NotificationRequest[]);
  expect(await agenda.agendados()).toEqual(
    new Map([
      ['a', { titulo: 'Um', instante: 1234 }],
      ['b', { titulo: '', instante: null }],
    ]),
  );
  await agenda.cancelar('a');
  expect(sistema.cancelScheduledNotificationAsync).toHaveBeenCalledWith('a');
});

describe('mostrados', () => {
  const HORA = 3_600_000;
  const vencidos = () =>
    new Map([
      ['bandeja', Date.now() - 48 * HORA],
      ['antes', Date.now() - 24 * HORA],
      ['depois', Date.now() - HORA],
    ]);
  const naBandeja = [{ request: { identifier: 'bandeja' } }] as Notifications.Notification[];

  it('no Android, o que venceu antes de o aparelho ligar só conta se está na bandeja', async () => {
    usarAndroid();
    sistema.getPresentedNotificationsAsync.mockResolvedValue(naBandeja);
    // Ligado há duas horas. O app abriu agora: a hora do módulo não serve de prova.
    jest.spyOn(performance, 'now').mockReturnValue(2 * HORA);
    expect(await agenda.mostrados(vencidos())).toEqual(new Set(['bandeja', 'depois']));
  });

  it('no iOS, o que venceu com o aparelho desligado aparece ao ligar', async () => {
    jest.spyOn(performance, 'now').mockReturnValue(0);
    expect(await agenda.mostrados(vencidos())).toEqual(new Set(vencidos().keys()));
  });
});

it('falha do sistema vira ErroPorto, sem lançar na hora da chamada', async () => {
  sistema.getPermissionsAsync.mockImplementation(() => {
    throw new Error('sem módulo');
  });
  const chamada = agenda.permissao();
  await expect(chamada).rejects.toMatchObject({ name: 'ErroPorto', codigo: 'nao-suportado' });
  sistema.scheduleNotificationAsync.mockRejectedValue(new Error('recusado'));
  await expect(agenda.agendar(aviso)).rejects.toMatchObject({ name: 'ErroPorto' });
});
