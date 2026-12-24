import { marca } from '@app/marca';
import { fireEvent, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import { desenhar } from '../../testes/servicosFalsos';
import { TelaSobre } from './index';

afterEach(() => jest.restoreAllMocks());

it('explica a cópia do sistema e nunca diz que os dados não saem do aparelho', async () => {
  await desenhar(<TelaSobre />);
  expect(
    screen.getByText(/o sistema pode copiar as compras e os prazos para a sua conta Google/),
  ).toBeTruthy();
  expect(screen.getByText(/arquivos das notas ficam fora dessa cópia/)).toBeTruthy();
  expect(screen.getByText(/vai para o provedor escolhido/)).toBeTruthy();
  expect(screen.getByText(/foto .* pode levar junto o local/)).toBeTruthy();
  expect(screen.getByText(/ML Kit.*envia ao Google dados técnicos/)).toBeTruthy();
  expect(screen.queryByText(/nunca saem/i)).toBeNull();
});

it('esconde o que ainda não existe', async () => {
  jest.replaceProperty(marca, 'repositorio', null);
  jest.replaceProperty(marca, 'provisorio', true);
  await desenhar(<TelaSobre />);
  expect(screen.queryByText('Código aberto')).toBeNull();
  expect(screen.queryByText('Privacidade no site')).toBeNull();
});

it('abre o repositório e avisa se o link falhar', async () => {
  const repositorio = 'https://example.com/codigo';
  jest.replaceProperty(marca, 'repositorio', repositorio);
  const abrir = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('x'));
  const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await desenhar(<TelaSobre />);
  await fireEvent.press(screen.getByRole('button', { name: 'Ver o código, Abrir site' }));
  expect(abrir).toHaveBeenCalledWith(repositorio);
  expect(alerta).toHaveBeenCalledWith('Não deu para abrir o link', repositorio);
});

it('mostra as licenças inteiras quando a pessoa pede', async () => {
  await desenhar(<TelaSobre />);
  expect(screen.queryByText(/SIL OPEN FONT LICENSE/)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Fonte Archivo (OFL 1.1), Ver' }));
  expect(
    screen.getByText(/The Archivo Project Authors[\s\S]*OTHER DEALINGS IN THE FONT SOFTWARE\.$/),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Bibliotecas do app (MIT), Ver' }));
  expect(
    screen.getByText(
      /Permission is hereby granted, free of charge, to any person obtaining a copy of this software/,
    ),
  ).toBeTruthy();
});
