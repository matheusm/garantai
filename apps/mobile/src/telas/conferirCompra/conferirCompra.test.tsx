import { dataCivil, ErroPorto, type Rascunho } from '@app/core';
import { rascunhoEmMemoria } from '@app/core/testes';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { rotas } from '../../navegacao/rotas';
import { abrirTela } from '../../recursos/cadastro/testes/navegar';
import { rascunhoDaNota, rascunhoDoCodigo } from '../../recursos/cadastro/testes/rascunhos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { TelaConferirCompra } from './index';

async function abrir(rascunho: Rascunho, banco = rascunhoEmMemoria(rascunho)) {
  const servicos = servicosFalsos({ rascunho: banco });
  await abrirTela(rotas.conferirCompra, TelaConferirCompra, servicos);
  await screen.findByRole('header');
  return servicos;
}
const continuar = () => screen.getByRole('button', { name: 'Continuar' });
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('mostra loja, data e itens, e só continua com um produto escolhido', async () => {
  const servicos = await abrir(rascunhoDaNota());
  expect(screen.getByText('Achamos 3 itens. Confira a data antes de seguir.')).toBeTruthy();
  expect(screen.getByLabelText('Loja: Loja de teste')).toBeTruthy();
  expect(screen.getByLabelText('Data da compra: 19 dez 2026')).toBeTruthy();
  expect(continuar()).toBeDisabled();
  expect(screen.getByText('Escolha um produto para continuar.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Notebook, R$ 3.499,00' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Mochila' }));
  expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(2);
  await fireEvent.press(continuar());
  await waitFor(() => expect(screen).toHavePathname(rotas.prazo));
  const salvo = await servicos.rascunho.ler();
  expect(salvo?.itens.map(({ escolhido }) => escolhido)).toEqual([true, false, true]);
});

it('nota de um item só: um toque leva ao prazo', async () => {
  const [item] = rascunhoDaNota().itens;
  await abrir(rascunhoDaNota({ itens: [{ ...item!, escolhido: true }] }));
  expect(screen.getByText('Achamos 1 item. Confira a data antes de seguir.')).toBeTruthy();
  await fireEvent.press(continuar());
  await waitFor(() => expect(screen).toHavePathname(rotas.prazo));
});

it('"Rascunho salvo" some se a gravação falhar, e Continuar não avança', async () => {
  const banco = rascunhoEmMemoria(rascunhoDaNota());
  const salvar = jest.fn().mockRejectedValue(new ErroPorto('sem-espaco', 'cheio'));
  await abrir(rascunhoDaNota(), { ...banco, salvar });
  expect(screen.getByText('Rascunho salvo. Pode sair e voltar depois.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Mochila' }));
  expect(await screen.findByText(/Não deu para guardar o rascunho/)).toBeTruthy();
  expect(screen.queryByText(/Rascunho salvo/)).toBeNull();
  await fireEvent.press(continuar());
  expect(screen).toHavePathname(rotas.conferirCompra);
  expect(screen.getByRole('checkbox', { name: 'Mochila' })).toBeChecked();
});

it('código lido sem consulta: mantém a tela e pede nome e data', async () => {
  const servicos = await abrir(rascunhoDoCodigo());
  expect(screen.getByRole('header', { name: 'Confira a compra' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Nome do produto'), 'Geladeira');
  await fireEvent.changeText(screen.getByLabelText('Data da compra'), '20122026');
  expect(screen.getByLabelText('Nome do produto').props.value).toBe('Geladeira');
  await fireEvent.press(continuar());
  await waitFor(() => expect(screen).toHavePathname(rotas.prazo));
  expect(await servicos.rascunho.ler()).toMatchObject({
    dataCompra: '2026-12-20',
    itens: [{ nome: 'Geladeira', escolhido: true }],
  });
});

it('código lido sem consulta também aceita outro produto, e a tela vira lista', async () => {
  const servicos = await abrir(rascunhoDoCodigo());
  const outro = () => screen.queryByRole('button', { name: 'Adicionar outro produto desta nota' });
  expect(outro()).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Nome do produto'), 'Geladeira');
  expect(outro()).toBeTruthy();
  const [primeiro] = (await servicos.rascunho.ler())!.itens;
  await act(async () =>
    servicos.rascunho.salvar({
      ...(await servicos.rascunho.ler())!,
      itens: [primeiro!, { ...primeiro!, nome: 'Fogão' }],
    }),
  );
  expect(
    await screen.findByText('2 produtos nesta compra. Confira a data antes de seguir.'),
  ).toBeTruthy();
  expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(2);
});

it('código lido permite voltar à consulta; nota já consultada, não', async () => {
  await abrir(rascunhoDoCodigo());
  await tocar('Buscar os dados desta nota, Consultar');
  expect(screen).toHavePathname(rotas.consultarNota);
});

it('corrige loja e data e leva a adicionar o produto que faltou', async () => {
  const servicos = await abrir(rascunhoDaNota());
  await tocar('Corrigir ou juntar outra página');
  expect(screen.queryByRole('button', { name: /Buscar os dados/ })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Loja'), 'Outra loja');
  expect((await servicos.rascunho.ler())?.loja).toBe('Outra loja');
  await tocar('Adicionar produto que faltou');
  expect(screen).toHavePathname(rotas.preencherAMao);
  expect(screen).toHaveSearchParams({ novo: '1' });
});

it('data no futuro abre a correção e impede continuar', async () => {
  const itens = rascunhoDaNota().itens.map((item) => ({ ...item, escolhido: true }));
  await abrir(rascunhoDaNota({ itens, dataCompra: dataCivil('2027-01-02') }));
  expect(screen.getAllByText('A data da compra está no futuro. Confira.').length).toBeGreaterThan(
    0,
  );
  expect(continuar()).toBeDisabled();
});

it('mostra os quatro alertas da nota', async () => {
  await abrir(
    rascunhoDaNota({ alertas: ['cancelada', 'ficticia', 'conferir-valores', 'incompleta'] }),
  );
  expect(screen.getAllByRole('alert')).toHaveLength(4);
  expect(screen.getByText(/aparece como cancelada/)).toBeTruthy();
});
