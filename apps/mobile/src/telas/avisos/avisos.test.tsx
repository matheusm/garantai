import type { PermissaoAvisos } from '@app/core';
import { agendaEmMemoria, compraFicticia } from '@app/core/testes';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, Linking } from 'react-native';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaAvisos } from './index';

function preparar(inicial: PermissaoAvisos, depoisDePedir: PermissaoAvisos = inicial) {
  let atual = inicial;
  const base = agendaEmMemoria();
  const agenda = {
    ...base,
    permissao: jest.fn(async () => atual),
    pedirPermissao: jest.fn(async () => (atual = depoisDePedir)),
    agendar: jest.fn(base.agendar),
  };
  const mudar = (nova: PermissaoAvisos) => {
    atual = nova;
  };
  return { agenda, mudar, servicos: servicosFalsos({ agenda }, [compraFicticia()]) };
}

afterEach(() => jest.restoreAllMocks());

it('pede a permissão só pelo toque e agenda em seguida', async () => {
  const { agenda, servicos } = preparar('nao-pedida', 'concedida');
  await desenhar(<TelaAvisos />, servicos);
  expect(await screen.findByText('Avisos ainda não ligados')).toBeTruthy();
  expect(agenda.pedirPermissao).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Ligar avisos' }));
  expect(await screen.findByText('Avisos ligados')).toBeTruthy();
  expect((await agenda.agendados()).size).toBe(2);
  expect(screen.getByText(/45, 30 e 10 dias antes do fim, por volta das 10h/)).toBeTruthy();
});

it('negada leva aos ajustes e percebe a mudança na volta', async () => {
  const ouvintes: ((estado: 'active') => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_tipo, ouvinte) => {
    ouvintes.push(ouvinte as (estado: 'active') => void);
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
  const abrir = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const { agenda, mudar, servicos } = preparar('nao-pedida', 'negada');
  await desenhar(<TelaAvisos />, servicos);
  await fireEvent.press(await screen.findByRole('button', { name: 'Ligar avisos' }));
  expect(await screen.findByText('Avisos desligados')).toBeTruthy();
  expect(agenda.agendar).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir ajustes do sistema' }));
  expect(abrir).toHaveBeenCalled();
  mudar('concedida');
  await act(async () => ouvintes.forEach((ouvinte) => ouvinte('active')));
  expect(await screen.findByText('Avisos ligados')).toBeTruthy();
  expect(agenda.agendar).toHaveBeenCalled();
});

it('avisa quando os ajustes não abrem', async () => {
  jest.spyOn(Linking, 'openSettings').mockRejectedValue(new Error('x'));
  await desenhar(<TelaAvisos />, preparar('negada').servicos);
  await fireEvent.press(await screen.findByRole('button', { name: 'Abrir ajustes do sistema' }));
  expect(await screen.findByText(/Não deu para abrir os ajustes/)).toBeTruthy();
});

it('falha ao ler ou ao agendar oferece tentar de novo', async () => {
  const { agenda, servicos } = preparar('concedida');
  agenda.permissao.mockRejectedValueOnce(new Error('sistema'));
  await desenhar(<TelaAvisos />, servicos);
  expect(await screen.findByText('Não deu para verificar os avisos')).toBeTruthy();
  agenda.agendar.mockRejectedValueOnce(new Error('sistema'));
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByText('Não deu para agendar os avisos')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByText('Avisos ligados')).toBeTruthy();
});
