import { fireEvent, screen } from '@testing-library/react-native';
import { LIMITE_TEXTO } from '@app/core';
import { Dimensions, StyleSheet } from 'react-native';
import { AMPLIACAO_MAXIMA, tipografia } from '../tema';
import { FONTES } from '../tema/fontes';
import { desenhar } from '../testes/servicosFalsos';
import { Botao, Campo, ItemSelecionavel, LinhaAcao, LinhaDados, Tela, Texto } from './index';

it('todo estilo de texto usa uma fonte carregada e nunca peso sintético', () => {
  for (const estilo of Object.values(tipografia)) {
    expect(Object.keys(FONTES)).toContain(estilo.fontFamily);
    expect(estilo).not.toHaveProperty('fontWeight');
  }
});

it('Texto aplica o token pedido', async () => {
  await desenhar(<Texto estilo="title">Oi</Texto>);
  expect(StyleSheet.flatten(screen.getByText('Oi').props.style)).toMatchObject({
    fontFamily: 'Archivo_700Bold',
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.68,
    color: '#141414',
  });
});

it('Botão responde ao toque e bloqueia quando está ocupado ou desabilitado', async () => {
  const aoTocar = jest.fn();
  await desenhar(
    <>
      <Botao titulo="Guardar" aoTocar={aoTocar} />
      <Botao titulo="Ocupado" aoTocar={aoTocar} ocupado />
      <Botao titulo="Parado" aoTocar={aoTocar} desabilitado />
    </>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Ocupado' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Parado' }));
  expect(aoTocar).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
  expect(aoTocar).toHaveBeenCalledTimes(1);
});

it('Campo tem rótulo, mostra o erro e repassa o texto', async () => {
  const mudar = jest.fn();
  await desenhar(<Campo rotulo="Loja" ajuda="Opcional" erro="Falta a loja" onChangeText={mudar} />);
  await fireEvent.changeText(screen.getByLabelText('Loja'), 'Mercado');
  expect(mudar).toHaveBeenCalledWith('Mercado');
  expect(screen.getByText('Falta a loja')).toBeTruthy();
  expect(screen.queryByText('Opcional')).toBeNull();
  expect(screen.getByLabelText('Loja').props.maxLength).toBe(LIMITE_TEXTO);
});

it('com letra grande, o título tem teto, o corpo não, e a ação desce', async () => {
  const antes = Dimensions.get('window');
  const linha = () => {
    const estilo = screen.getByRole('button', { name: 'Loja, Mudar' }).props.style as object;
    return StyleSheet.flatten(estilo);
  };
  const ampliar = (fontScale: number) =>
    Dimensions.set({ window: { ...antes, fontScale }, screen: { ...antes, fontScale } });
  ampliar(1);
  const tela = await desenhar(<LinhaAcao titulo="Loja" acao="Mudar" aoTocar={jest.fn()} />);
  expect(linha()).toMatchObject({ flexDirection: 'row' });
  await tela.unmount();
  ampliar(3);
  try {
    await desenhar(
      <>
        <Texto estilo="title">Título</Texto>
        <Texto>Corpo</Texto>
        <LinhaAcao titulo="Loja" acao="Mudar" aoTocar={jest.fn()} />
      </>,
    );
    expect(screen.getByText('Título').props.maxFontSizeMultiplier).toBe(1.6);
    expect(AMPLIACAO_MAXIMA.titleScanner).toBe(1.6);
    expect(screen.getByText('Corpo').props.maxFontSizeMultiplier).toBeUndefined();
    expect(linha()).toMatchObject({ flexDirection: 'column' });
  } finally {
    Dimensions.set({ window: antes, screen: antes });
  }
});

it('linhas e itens são lidos como uma frase só', async () => {
  const aoTocar = jest.fn();
  await desenhar(
    <>
      <LinhaDados rotulo="Compra" valor="6 fev 2026" />
      <LinhaAcao titulo="Comprou garantia estendida?" acao="Somar" aoTocar={aoTocar} />
      <ItemSelecionavel titulo="TV" detalhe="R$ 10,00" selecionado aoTocar={aoTocar} />
    </>,
  );
  expect(screen.getByLabelText('Compra: 6 fev 2026')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Comprou garantia estendida?, Somar' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'TV, R$ 10,00', checked: true }));
  expect(aoTocar).toHaveBeenCalledTimes(2);
});

it('rodapé alto demais passa a rolar com o conteúdo', async () => {
  await desenhar(
    <Tela rodape={<Botao titulo="Guardar" aoTocar={() => undefined} />}>
      <Texto>Conteúdo</Texto>
    </Tela>,
  );
  const medir = (height: number) =>
    fireEvent(screen.getByTestId('rodape'), 'layout', { nativeEvent: { layout: { height } } });
  const dentroDaRolagem = () => {
    let pai = screen.getByTestId('rodape').parent;
    while (pai !== null && pai.type !== 'RCTScrollView') pai = pai.parent;
    return pai !== null;
  };
  await medir(100);
  expect(dentroDaRolagem()).toBe(false);
  await medir(1200);
  expect(dentroDaRolagem()).toBe(true);
  expect(screen.getAllByRole('button', { name: 'Guardar' })).toHaveLength(1);
});
