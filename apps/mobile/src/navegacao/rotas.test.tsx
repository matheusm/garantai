import { act, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { rotas } from './rotas';

const todas = Object.values(rotas).map((rota) => (typeof rota === 'function' ? rota('a b') : rota));

it.each(todas)('%s abre uma tela', async (endereco) => {
  await renderRouter('./src/app', { initialUrl: endereco });
  expect(screen).toHavePathname(decodeURIComponent(endereco));
  expect(screen.queryByText(/unmatched route/i)).toBeNull();
});

it('endereço desconhecido é percebido por este teste', async () => {
  await renderRouter('./src/app', { initialUrl: '/nao-existe' });
  expect(screen.getByText(/unmatched route/i)).toBeTruthy();
});

it('quem abre o app por um link consegue voltar para a lista', async () => {
  await renderRouter('./src/app', { initialUrl: rotas.lembrete('p1') });
  expect(router.canGoBack()).toBe(true);
  await act(() => router.back());
  expect(screen).toHavePathname(rotas.compras);
});
