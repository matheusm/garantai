import { dataCivil, ErroPorto, type Rascunho } from '@app/core';
import {
  agendaEmMemoria,
  compraFicticia,
  comprasEmMemoria,
  rascunhoEmMemoria,
} from '@app/core/testes';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { abrirTela } from '../../recursos/cadastro/testes/navegar';
import { rascunhoDaNota } from '../../recursos/cadastro/testes/rascunhos';
import type { Portos } from '../../servicos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { TelaPrazo } from './index';

const escolher = (...posicoes: number[]): Rascunho => {
  const base = rascunhoDaNota();
  return { ...base, itens: base.itens.map((i, n) => ({ ...i, escolhido: posicoes.includes(n) })) };
};

async function abrir(rascunho: Rascunho | null, mudancas: Partial<Portos> = {}) {
  const servicos = servicosFalsos({ rascunho: rascunhoEmMemoria(rascunho), ...mudancas });
  await abrirTela(rotas.prazo, TelaPrazo, servicos);
  await screen.findByRole('header');
  return servicos;
}
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const opcao = (name: string) => screen.getByRole('radio', { name });

it('nenhum prazo vem marcado e a data muda a cada escolha', async () => {
  await abrir(escolher(0));
  expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  await fireEvent.press(opcao('12 meses'));
  expect(opcao('12 meses')).toBeChecked();
  expect(screen.getByLabelText('Vale até 19 de dezembro de 2027')).toBeTruthy();
  expect(screen.getByText('19 dez')).toBeTruthy();
  expect(screen.getByText(/O primeiro aviso é em 4 de novembro/)).toBeTruthy();
  await fireEvent.press(opcao('24 meses'));
  expect(screen.getByLabelText('Vale até 19 de dezembro de 2028')).toBeTruthy();
});

it('guarda a compra, apaga o rascunho, agenda e abre o produto', async () => {
  const servicos = await abrir(escolher(0));
  await fireEvent.press(opcao('12 meses'));
  await tocar('Guardar');
  expect(await screen.findByText('tela produto')).toBeTruthy();
  const [compra] = await servicos.compras.listar();
  expect(compra?.produtos).toMatchObject([
    { nome: 'Notebook', garantia: { inicio: '2026-12-19', meses: 12 } },
  ]);
  expect(await servicos.rascunho.ler()).toBeNull();
  expect((await servicos.agenda.agendados()).size).toBe(3);
});

it('quem recebeu depois da compra conta do dia da entrega', async () => {
  const servicos = await abrir({ ...escolher(0), dataCompra: dataCivil('2026-12-10') });
  expect(screen.getByText(/conta começa em 10 de dezembro de 2026, a data da compra/)).toBeTruthy();
  await tocar('Recebeu em outro dia?, Mudar');
  await fireEvent.changeText(screen.getByLabelText('Dia da entrega'), '09122026');
  await tocar('Usar este dia');
  expect(screen.getByText('Use um dia entre a compra, em 10 dez 2026, e hoje.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Dia da entrega'), '20122026');
  await tocar('Usar este dia');
  expect(screen.getByText(/conta começa em 20 de dezembro de 2026, o dia da entrega/)).toBeTruthy();
  await fireEvent.press(opcao('12 meses'));
  expect(screen.getByLabelText('Vale até 20 de dezembro de 2027')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Recebido em 20 dez 2026, Mudar' })).toBeTruthy();
  await tocar('Guardar');
  expect(await screen.findByText('tela produto')).toBeTruthy();
  const [compra] = await servicos.compras.listar();
  expect(compra).toMatchObject({
    dataCompra: '2026-12-10',
    produtos: [{ garantia: { inicio: '2026-12-20', meses: 12 } }],
  });
});

it('Outro aceita só meses válidos e a estendida soma', async () => {
  await abrir(escolher(0));
  await fireEvent.press(opcao('Outro prazo'));
  await fireEvent.changeText(screen.getByLabelText('Meses'), '0');
  await tocar('Usar este prazo');
  expect(screen.getByText('Escreva um número de 1 a 600.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Meses'), '18');
  await tocar('Usar este prazo');
  expect(opcao('Outro prazo, 18 meses')).toBeChecked();
  expect(screen.getByLabelText('Vale até 19 de junho de 2028')).toBeTruthy();

  await tocar('Comprou garantia estendida?, Somar');
  await fireEvent.changeText(screen.getByLabelText('Meses'), '6');
  await tocar('Usar este prazo');
  expect(screen.getByLabelText('Vale até 19 de dezembro de 2028')).toBeTruthy();
  await tocar('Garantia estendida: mais 6 meses, Mudar');
  await tocar('Tirar garantia estendida');
  expect(screen.getByLabelText('Vale até 19 de junho de 2028')).toBeTruthy();
});

it('cada produto escolhido tem o próprio prazo, inclusive nenhum', async () => {
  const servicos = await abrir(escolher(0, 2));
  expect(screen.getByText('Produto 1 de 2')).toBeTruthy();
  await fireEvent.press(opcao('24 meses'));
  await tocar('Próximo produto');
  expect(screen.getByText('Mochila')).toBeTruthy();
  expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
  await tocar('Produto anterior');
  expect(opcao('24 meses')).toBeChecked();
  await tocar('Próximo produto');
  await tocar('Guardar sem prazo');
  await waitFor(() => expect(screen).toHavePathname(rotas.compras));
  const [compra] = await servicos.compras.listar();
  expect(compra?.produtos.map(({ nome, garantia }) => [nome, garantia?.meses ?? null])).toEqual([
    ['Notebook', 24],
    ['Mochila', null],
  ]);
});

it('prazo vencido no cadastro avisa e deixa guardar', async () => {
  const pedirPermissao = jest.fn();
  await abrir(
    { ...escolher(0), dataCompra: dataCivil('2026-01-10') },
    { agenda: { ...agendaEmMemoria('nao-pedida'), pedirPermissao } },
  );
  await fireEvent.press(opcao('3 meses'));
  expect(screen.getByLabelText('Valeu até 10 de abril de 2026')).toBeTruthy();
  expect(screen.getByText('Sem avisos: essa data já passou.')).toBeTruthy();
  await tocar('Guardar');
  expect(await screen.findByText('tela produto')).toBeTruthy();
  expect(pedirPermissao).not.toHaveBeenCalled();
});

describe('permissão de avisos', () => {
  const agendaQueResponde = (resposta: 'concedida' | 'negada') => {
    let atual: 'nao-pedida' | 'concedida' | 'negada' = 'nao-pedida';
    const pedirPermissao = jest.fn(async () => (atual = resposta));
    return { ...agendaEmMemoria(), permissao: async () => atual, pedirPermissao };
  };

  it.each([
    ['concedida', 3],
    ['negada', 0],
  ] as const)('na primeira garantia explica, pede e guarda: %s', async (resposta, avisos) => {
    const agenda = agendaQueResponde(resposta);
    const servicos = await abrir(escolher(0), { agenda });
    await fireEvent.press(opcao('12 meses'));
    await tocar('Guardar');
    expect(agenda.pedirPermissao).not.toHaveBeenCalled();
    expect(await servicos.compras.listar()).toHaveLength(0);
    await tocar('Permitir avisos');
    expect(await screen.findByText('tela produto')).toBeTruthy();
    expect(await servicos.compras.listar()).toHaveLength(1);
    expect((await agenda.agendados()).size).toBe(avisos);
  });

  it('dá para guardar sem avisos, sem gastar o pedido do sistema', async () => {
    const agenda = agendaQueResponde('concedida');
    const servicos = await abrir(escolher(0), { agenda });
    await fireEvent.press(opcao('12 meses'));
    await tocar('Guardar');
    await tocar('Guardar sem avisos');
    expect(await screen.findByText('tela produto')).toBeTruthy();
    expect(agenda.pedirPermissao).not.toHaveBeenCalled();
    expect(await servicos.compras.listar()).toHaveLength(1);
  });

  it('da segunda garantia em diante não pergunta de novo ao guardar', async () => {
    const agenda = agendaQueResponde('concedida');
    const compras = comprasEmMemoria([compraFicticia()]);
    await abrir(escolher(0), { agenda, compras });
    await fireEvent.press(opcao('12 meses'));
    expect(screen.getByText('Os avisos estão desligados neste aparelho.')).toBeTruthy();
    await tocar('Guardar');
    expect(await screen.findByText('tela produto')).toBeTruthy();
    expect(agenda.pedirPermissao).not.toHaveBeenCalled();
  });

  it('negada: Ligar avisos abre os ajustes do sistema', async () => {
    const ajustes = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await abrir(escolher(0), { agenda: agendaEmMemoria('negada') });
    await fireEvent.press(opcao('12 meses'));
    await tocar('Ligar avisos');
    await waitFor(() => expect(ajustes).toHaveBeenCalled());
  });
});

it('erro ao guardar mantém tudo e tentar de novo não duplica', async () => {
  const banco = comprasEmMemoria();
  const guardarDoRascunho = jest
    .fn(banco.guardarDoRascunho)
    .mockRejectedValueOnce(new ErroPorto('sem-espaco', 'cheio'));
  const servicos = await abrir(escolher(0), { compras: { ...banco, guardarDoRascunho } });
  await fireEvent.press(opcao('12 meses'));
  await tocar('Guardar');
  expect(await screen.findByText('Não deu para guardar. Seus dados continuam aqui.')).toBeTruthy();
  expect(opcao('12 meses')).toBeChecked();
  expect(await servicos.rascunho.ler()).not.toBeNull();
  await tocar('Tentar de novo');
  expect(await screen.findByText('tela produto')).toBeTruthy();
  expect(await servicos.compras.listar()).toHaveLength(1);
});

it('dois toques seguidos guardam uma vez', async () => {
  const banco = comprasEmMemoria();
  const guardarDoRascunho = jest.fn(banco.guardarDoRascunho);
  await abrir(escolher(0), { compras: { ...banco, guardarDoRascunho } });
  await fireEvent.press(opcao('12 meses'));
  const botao = screen.getByRole('button', { name: 'Guardar' });
  await act(async () => {
    void fireEvent.press(botao);
    void fireEvent.press(botao);
  });
  expect(await screen.findByText('tela produto')).toBeTruthy();
  expect(guardarDoRascunho).toHaveBeenCalledTimes(1);
});

it('sem data ou sem rascunho, mostra o caminho em vez de calcular', async () => {
  await abrir({ ...escolher(0), dataCompra: null });
  expect(within(screen.root!).getByText('Falta conferir a compra')).toBeTruthy();
  await tocar('Conferir a compra');
  expect(screen).toHavePathname(rotas.conferirCompra);
});

it('rascunho que não existe mais leva a guardar outra nota', async () => {
  await abrir(null);
  await tocar('Guardar uma nota');
  expect(screen).toHavePathname(rotas.mostrarNota);
});
