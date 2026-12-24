import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { rotas } from '../../navegacao/rotas';
import { desenhar } from '../../testes/servicosFalsos';
import { TelaAjustes } from './index';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

it.each([
  ['Consulta de nota', rotas.provedores],
  ['Avisos', rotas.avisos],
  ['Exportar e restaurar dados', rotas.dados],
  ['Privacidade, licenças e código', rotas.sobre],
])('%s abre %s', async (nome, rota) => {
  await desenhar(<TelaAjustes />);
  await fireEvent.press(screen.getByRole('button', { name: nome }));
  expect(router.push).toHaveBeenLastCalledWith(rota);
});
