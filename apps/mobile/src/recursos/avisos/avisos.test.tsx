import { act, screen } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { ServicosProvider } from '../../servicos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { destinoDoAviso } from './destino';
import { useAvisosDoApp } from './index';

jest.mock('expo-notifications', () => ({
  ...jest.requireActual<typeof Notifications>('expo-notifications'),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
}));

const avisos = jest.mocked(Notifications);
const remover = jest.fn();
let tocar: (resposta: Notifications.NotificationResponse) => void;

const resposta = (data: unknown, date = 1): Notifications.NotificationResponse =>
  ({
    actionIdentifier: 'padrao',
    notification: { date, request: { identifier: 'aviso-1', content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

beforeEach(() => {
  jest.clearAllMocks();
  avisos.getLastNotificationResponse.mockReturnValue(null);
  avisos.addNotificationResponseReceivedListener.mockImplementation((ouvinte) => {
    tocar = ouvinte;
    return { remove: remover };
  });
});

describe('destino do aviso', () => {
  it('garantia abre o lembrete e conserto abre a tela de defeito', () => {
    expect(destinoDoAviso(resposta({ tipo: 'garantia', produtoId: 'p1' }))).toBe('/lembrete/p1');
    expect(destinoDoAviso(resposta({ tipo: 'conserto', produtoId: 'p1' }))).toBe(
      '/produto/p1/defeito',
    );
  });

  it('o id nunca vira outro caminho', () => {
    const destino = destinoDoAviso(resposta({ tipo: 'garantia', produtoId: '../ajustes?x=1' }));
    expect(destino).toBe('/lembrete/..%2Fajustes%3Fx%3D1');
  });

  it.each([
    [undefined],
    [null],
    [{}],
    [{ tipo: 'garantia' }],
    [{ tipo: 'garantia', produtoId: 7 }],
    [{ tipo: 'garantia', produtoId: ' ' }],
    [{ tipo: 'garantia', produtoId: 'x'.repeat(101) }],
    [{ tipo: 'outro', produtoId: 'p1', url: '/ajustes' }],
  ])('recusa %j', (data) => {
    expect(destinoDoAviso(resposta(data))).toBeNull();
  });
});

describe('toque no aviso', () => {
  it('com o app fechado, abre a tela e deixa a lista embaixo', async () => {
    avisos.getLastNotificationResponse.mockReturnValue(
      resposta({ tipo: 'garantia', produtoId: 'p1' }),
    );
    await renderRouter('./src/app', { initialUrl: rotas.compras });
    expect(screen).toHavePathname('/lembrete/p1');
    expect(avisos.clearLastNotificationResponse).toHaveBeenCalled();
    await act(() => router.back());
    expect(screen).toHavePathname(rotas.compras);
  });

  it('o mesmo toque entregue duas vezes navega uma vez só', async () => {
    const toque = resposta({ tipo: 'garantia', produtoId: 'p1' });
    avisos.getLastNotificationResponse.mockReturnValue(toque);
    await renderRouter('./src/app', { initialUrl: rotas.compras });
    await act(() => router.back());
    await act(() => tocar(toque));
    expect(screen).toHavePathname(rotas.compras);
  });

  it('com o app aberto, abre a tela de defeito', async () => {
    await renderRouter('./src/app', { initialUrl: rotas.ajustes });
    await act(() => tocar(resposta({ tipo: 'conserto', produtoId: 'p2' })));
    expect(screen).toHavePathname('/produto/p2/defeito');
  });

  it('dado estranho não tira a pessoa de onde ela está', async () => {
    await renderRouter('./src/app', { initialUrl: rotas.ajustes });
    await act(() => tocar(resposta({ url: '/ajustes/dados' })));
    expect(screen).toHavePathname(rotas.ajustes);
  });

  it('falha do módulo de avisos não derruba o app', async () => {
    const falhar = () => {
      throw new Error('sem módulo');
    };
    avisos.addNotificationResponseReceivedListener.mockImplementation(falhar);
    avisos.getLastNotificationResponse.mockImplementation(falhar);
    await renderRouter('./src/app', { initialUrl: rotas.ajustes });
    expect(screen).toHavePathname(rotas.ajustes);
  });
});

it('refaz os avisos ao abrir e ao voltar à frente, mesmo que uma rodada falhe', async () => {
  const mudar = jest.spyOn(AppState, 'addEventListener');
  const sincronizarAvisos = jest.fn().mockRejectedValue(new Error('banco'));
  const servicos = { ...servicosFalsos(), sincronizarAvisos };
  function SoAvisos() {
    useAvisosDoApp();
    return null;
  }
  const Layout = () => (
    <ServicosProvider servicos={servicos}>
      <SoAvisos />
    </ServicosProvider>
  );
  const tela = await renderRouter({ _layout: Layout, index: () => null });
  expect(sincronizarAvisos).toHaveBeenCalledTimes(1);
  const aoMudar = (estado: AppStateStatus) =>
    mudar.mock.calls.forEach(([evento, ouvinte]) => evento === 'change' && ouvinte(estado));
  await act(async () => aoMudar('background'));
  expect(sincronizarAvisos).toHaveBeenCalledTimes(1);
  await act(async () => aoMudar('active'));
  expect(sincronizarAvisos).toHaveBeenCalledTimes(2);
  await tela.unmount();
  expect(remover).toHaveBeenCalledTimes(1);
});
