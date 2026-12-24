import { dataCivil, type Produto } from '@app/core';
import { compraFicticia, comprasEmMemoria, produtoFicticio } from '@app/core/testes';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Dimensions, StyleSheet } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaLembrete } from './index';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() },
}));

const janela = (height: number) => {
  const medidas = { width: 390, height, scale: 2, fontScale: 1 };
  Dimensions.set({ window: medidas, screen: medidas });
};
const garantiaDesde = (inicio: string) => ({
  id: 'g',
  inicio: dataCivil(inicio),
  meses: 12,
  estendida: null,
});
const compraCom = (mudancas: Partial<Produto>) =>
  compraFicticia({ produtos: [produtoFicticio(mudancas)] });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(router.canGoBack).mockReturnValue(true);
  janela(844);
});

it('conta os dias de hoje e abre a tela de defeito', async () => {
  const compra = compraCom({ nome: 'Geladeira', garantia: garantiaDesde('2026-02-06') });
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicosFalsos({}, [compra]));
  expect(
    await screen.findByLabelText('A garantia de Geladeira acaba em 44 dias, em 6 de fevereiro'),
  ).toBeTruthy();
  expect(StyleSheet.flatten(screen.getByText('44').props.style).fontSize).toBe(220);
  expect(screen.getByText(/O freezer congela/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Encontrei um defeito' }));
  expect(router.push).toHaveBeenCalledWith(rotas.defeito('produto-1'));
});

it.each([
  ['2025-12-25', '1', 'dia, em 25 de dezembro'],
  ['2025-12-24', null, 'Último dia, 24 de dezembro'],
  ['2025-10-03', null, 'Garantia vencida'],
])('garantia desde %s', async (inicio, numero, complemento) => {
  const compra = compraCom({ garantia: garantiaDesde(inicio) });
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicosFalsos({}, [compra]));
  expect(await screen.findByText(complemento)).toBeTruthy();
  if (numero !== null) expect(screen.getByText(numero)).toBeTruthy();
  else expect(screen.queryByText(/^-?\d+$/)).toBeNull();
});

it('usa número menor em tela baixa', async () => {
  janela(640);
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicosFalsos({}, [compraCom({})]));
  const estilo = StyleSheet.flatten((await screen.findByText('44')).props.style);
  expect(estilo.fontSize).toBe(160);
});

it('"Está tudo funcionando" grava o dia do teste e fecha', async () => {
  const servicos = servicosFalsos({}, [compraCom({})]);
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicos);
  await fireEvent.press(await screen.findByRole('button', { name: 'Está tudo funcionando' }));
  const gravada = await servicos.compras.buscar('compra-1');
  expect(gravada?.produtos[0]?.testadoEm).toBe('2026-12-24');
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('garantia vencida lembra do defeito que estava escondido', async () => {
  const garantia = { id: 'g', inicio: dataCivil('2025-10-03'), meses: 12, estendida: null };
  await desenhar(
    <TelaLembrete produtoId="produto-1" />,
    servicosFalsos({}, [compraCom({ garantia })]),
  );
  expect(await screen.findByText(/defeito estava escondido .*art\. 26, § 3º/)).toBeTruthy();
});

it('"Agora não" fecha sem registrar teste', async () => {
  const servicos = servicosFalsos({}, [compraCom({})]);
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicos);
  await fireEvent.press(await screen.findByRole('button', { name: 'Agora não' }));
  expect(router.back).toHaveBeenCalledTimes(1);
  expect((await servicos.compras.buscar('compra-1'))?.produtos[0]?.testadoEm).toBeNull();
});

it('sem tela para voltar, vai para a lista', async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false);
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicosFalsos({}, [compraCom({})]));
  await fireEvent.press(await screen.findByRole('button', { name: 'Está tudo funcionando' }));
  expect(router.replace).toHaveBeenCalledWith(rotas.compras);
});

it('se não gravar, avisa e continua aberta', async () => {
  const compras = {
    ...comprasEmMemoria([compraCom({})]),
    salvar: () => Promise.reject(new Error('disco')),
  };
  await desenhar(<TelaLembrete produtoId="produto-1" />, servicosFalsos({ compras }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Está tudo funcionando' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(router.back).not.toHaveBeenCalled();
});

it('produto inexistente mostra mensagem', async () => {
  await desenhar(<TelaLembrete produtoId="outro" />);
  expect(await screen.findByText('Produto não encontrado')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
  expect(router.back).toHaveBeenCalled();
});
