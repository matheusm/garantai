import { dataCivil, type Compra } from '@app/core';
import {
  agendaEmMemoria,
  compraFicticia,
  comprasEmMemoria,
  produtoFicticio,
  rascunhoEmMemoria,
} from '@app/core/testes';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type * as React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { rascunhoDoCodigo } from '../../recursos/cadastro/testes/rascunhos';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaCompras } from './index';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof React>('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (efeito: () => void) => useEffect(efeito, [efeito]),
  };
});

const janela = (width: number, fontScale = 1) => {
  const medidas = { width, height: 844, scale: 2, fontScale };
  Dimensions.set({ window: medidas, screen: medidas });
};

function compraDe(id: string, nome: string, inicio: string | null, meses = 12): Compra {
  const garantia = inicio && { id: `g-${id}`, inicio: dataCivil(inicio), meses, estendida: null };
  return compraFicticia({
    id: `c-${id}`,
    produtos: [produtoFicticio({ id, nome, garantia: garantia || null })],
  });
}

const geladeira = compraDe('gel', 'Geladeira 375 L', '2026-02-07');
const lavadora = compraDe('lav', 'Máquina de lavar', '2026-08-14');
const ventilador = compraDe('ven', 'Ventilador', '2025-10-03');

beforeEach(() => {
  jest.clearAllMocks();
  janela(390);
});

it('destaca a próxima a vencer e lista as outras com a vencida no fim', async () => {
  await desenhar(<TelaCompras />, servicosFalsos({}, [ventilador, lavadora, geladeira]));
  const faixa = await screen.findByRole('button', {
    name: 'Geladeira 375 L, 45 dias para acabar, vence em 7 de fevereiro de 2027',
  });
  expect(screen.getByText('45')).toBeTruthy();
  expect(screen.getByText('dias para\nacabar')).toBeTruthy();
  const linhas = screen.getAllByRole('button').map((botao) => botao.props.accessibilityLabel);
  expect(linhas).toEqual([
    'Ajustes',
    'Geladeira 375 L, 45 dias para acabar, vence em 7 de fevereiro de 2027',
    'Máquina de lavar, 233 dias para acabar, vence em 14 de agosto de 2027',
    'Ventilador, garantia vencida em 3 de outubro de 2026',
    'Guardar uma nota',
  ]);
  expect(StyleSheet.flatten(screen.getByText('Vencida').props.style).color).toBe('#C8102E');
  await fireEvent.press(faixa);
  expect(router.push).toHaveBeenLastCalledWith(rotas.produto('gel'));
  await fireEvent.press(screen.getByRole('button', { name: 'Ajustes' }));
  expect(router.push).toHaveBeenLastCalledWith(rotas.ajustes);
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar uma nota' }));
  expect(router.push).toHaveBeenLastCalledWith(rotas.mostrarNota);
});

it.each([
  ['2025-12-25', '1', 'dia para\nacabar', 'Vence em 25 de dezembro de 2026'],
  ['2025-12-24', 'Último dia', null, 'Vence hoje, 24 de dezembro de 2026'],
])('garantia desde %s mostra %s', async (inicio, numero, unidade, data) => {
  await desenhar(<TelaCompras />, servicosFalsos({}, [compraDe('a', 'TV', inicio)]));
  expect(await screen.findByText(numero)).toBeTruthy();
  if (unidade !== null) expect(screen.getByText(unidade)).toBeTruthy();
  expect(screen.getByText(data)).toBeTruthy();
});

it('encolhe três algarismos em tela estreita e desce a unidade com letra grande', async () => {
  janela(320);
  const tela = await desenhar(<TelaCompras />, servicosFalsos({}, [lavadora]));
  const tamanho = () => StyleSheet.flatten(screen.getByText('233').props.style).fontSize as number;
  await screen.findByText('233');
  expect(tamanho()).toBeLessThan(120);
  expect(tamanho()).toBeGreaterThanOrEqual(72);
  await tela.unmount();
  janela(320, 2);
  await desenhar(<TelaCompras />, servicosFalsos({}, [lavadora]));
  expect(await screen.findByText('dias para acabar')).toBeTruthy();
});

it('sem nenhuma compra, convida a guardar a primeira', async () => {
  await desenhar(<TelaCompras />);
  expect(await screen.findByText('Guarde sua primeira nota')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Guardar uma nota' })).toBeTruthy();
});

it('todas vencidas: sem número grande, com a lista', async () => {
  const semGarantia = compraDe('fog', 'Fogão', null);
  await desenhar(<TelaCompras />, servicosFalsos({}, [ventilador, semGarantia]));
  expect(await screen.findByText('Nenhuma garantia ativa')).toBeTruthy();
  expect(screen.getByText('Vencida')).toBeTruthy();
  expect(screen.getByText('Sem garantia cadastrada')).toBeTruthy();
});

it('carregando: nada até 300 ms, depois a lista vazia em cinza', async () => {
  jest.useFakeTimers();
  try {
    const compras = {
      ...comprasEmMemoria(),
      listar: () => new Promise<readonly Compra[]>(() => undefined),
    };
    await desenhar(<TelaCompras />, servicosFalsos({ compras }));
    expect(screen.queryByLabelText('Abrindo suas compras')).toBeNull();
    await act(() => jest.advanceTimersByTime(299));
    expect(screen.queryByLabelText('Abrindo suas compras')).toBeNull();
    await act(() => jest.advanceTimersByTime(1));
    expect(screen.getByLabelText('Abrindo suas compras')).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

it('erro no banco oferece tentar de novo', async () => {
  const listar = jest
    .fn<Promise<readonly Compra[]>, []>()
    .mockRejectedValueOnce(new Error('disco'))
    .mockResolvedValue([geladeira]);
  await desenhar(<TelaCompras />, servicosFalsos({ compras: { ...comprasEmMemoria(), listar } }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Guardar uma nota' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByText('Geladeira 375 L')).toBeTruthy();
});

it('avisa quando os avisos estão desligados, e cala se o sistema não responder', async () => {
  const agenda = agendaEmMemoria('negada');
  const tela = await desenhar(<TelaCompras />, servicosFalsos({ agenda }, [geladeira]));
  await fireEvent.press(await screen.findByRole('button', { name: /Ligar avisos$/ }));
  expect(router.push).toHaveBeenLastCalledWith(rotas.avisos);
  await tela.unmount();

  const muda = { ...agenda, permissao: () => Promise.reject(new Error('sistema')) };
  await desenhar(<TelaCompras />, servicosFalsos({ agenda: muda }, [geladeira]));
  await screen.findByText('45');
  expect(screen.queryByText(/desligados/)).toBeNull();
});

it.each([
  ['sem nenhuma compra', []],
  ['com compras guardadas', [geladeira]],
])('compra que ficou pela metade pode ser retomada, %s', async (_caso, compras) => {
  const rascunho = rascunhoEmMemoria(rascunhoDoCodigo());
  await desenhar(<TelaCompras />, servicosFalsos({ rascunho }, compras));
  const linha = await screen.findByRole('button', { name: /^Você não terminou de guardar/ });
  await act(async () => fireEvent.press(linha));
  expect(router.push).toHaveBeenLastCalledWith(rotas.conferirCompra);
});

it('sem compra pela metade, não mostra a linha', async () => {
  await desenhar(<TelaCompras />, servicosFalsos({}, [geladeira]));
  await screen.findByText('45');
  expect(screen.queryByText(/não terminou de guardar/)).toBeNull();
});
