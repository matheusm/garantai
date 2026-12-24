import { compraFicticia } from '@app/core/testes';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { rotas } from '../../navegacao/rotas';
import { ServicosProvider } from '../../servicos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { TelaEditarProduto } from './index';

const alerta = jest.spyOn(Alert, 'alert');
beforeEach(() => alerta.mockReset());

async function abrir() {
  const servicos = servicosFalsos({}, [compraFicticia()]);
  const Editar = () => (
    <SafeAreaProvider>
      <ServicosProvider servicos={servicos}>
        <TelaEditarProduto produtoId="produto-1" />
      </ServicosProvider>
    </SafeAreaProvider>
  );
  await renderRouter({ index: () => null, 'produto/[produtoId]/editar': Editar });
  await act(() => router.push(rotas.editarProduto('produto-1')));
  await act(async () => undefined);
  return servicos;
}
const escreverNome = (texto: string) =>
  fireEvent.changeText(screen.getByLabelText('Nome do produto'), texto);

it('voltar sem mudar nada não pergunta', async () => {
  await abrir();
  await act(() => router.back());
  expect(alerta).not.toHaveBeenCalled();
  expect(screen).toHavePathname('/');
});

it('voltar com alterações pergunta e só sai se a pessoa descartar', async () => {
  const servicos = await abrir();
  await escreverNome('Outro nome');
  await act(() => router.back());
  expect(alerta).toHaveBeenCalledTimes(1);
  expect(alerta.mock.lastCall?.[0]).toBe('Descartar alterações?');
  expect(screen).toHavePathname(rotas.editarProduto('produto-1'));
  expect(screen.getByLabelText('Nome do produto').props.value).toBe('Outro nome');
  const descartar = alerta.mock.lastCall?.[2]?.find(({ text }) => text === 'Descartar');
  await act(async () => descartar?.onPress?.());
  expect(screen).toHavePathname('/');
  expect((await servicos.compras.buscar('compra-1'))?.produtos[0]?.nome).not.toBe('Outro nome');
});

it('guardar fecha a tela sem perguntar', async () => {
  const servicos = await abrir();
  await escreverNome('Outro nome');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
  expect(alerta).not.toHaveBeenCalled();
  expect(screen).toHavePathname('/');
  expect((await servicos.compras.buscar('compra-1'))?.produtos[0]?.nome).toBe('Outro nome');
});
