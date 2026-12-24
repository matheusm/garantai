import { novoRascunho, type Anexo, type Rascunho } from '@app/core';
import { rascunhoEmMemoria } from '@app/core/testes';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { rotas } from '../../navegacao/rotas';
import { abrirTela } from '../../recursos/cadastro/testes/navegar';
import { rascunhoDaNota, rascunhoDoCodigo } from '../../recursos/cadastro/testes/rascunhos';
import { AGORA, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaPreencherAMao } from './index';

async function abrir(rascunho: Rascunho | null, rota: string = rotas.preencherAMao) {
  const servicos = servicosFalsos({ rascunho: rascunhoEmMemoria(rascunho) });
  await abrirTela(rota, TelaPreencherAMao, servicos);
  await screen.findByRole('header');
  return servicos;
}
const escrever = (rotulo: string, texto: string) =>
  fireEvent.changeText(screen.getByLabelText(rotulo), texto);
const continuar = () => fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

it('começa sem rascunho, cria um ao digitar e segue para o prazo', async () => {
  const servicos = await abrir(null);
  const campo = screen.getByLabelText('Produto');
  await escrever('Produto', 'Geladeira');
  // O mesmo campo continua na tela: se fosse outro, o teclado fecharia na primeira letra.
  expect(screen.getByLabelText('Produto')).toBe(campo);
  await escrever('Loja', 'Loja de teste');
  await escrever('Data da compra', '19122026');
  await escrever('Valor pago', '1.299,90');
  await continuar();
  await waitFor(() => expect(screen).toHavePathname(rotas.prazo));
  expect(await servicos.rascunho.ler()).toMatchObject({
    id: 'novo-1',
    origem: 'manual',
    loja: 'Loja de teste',
    dataCompra: '2026-12-19',
    itens: [{ nome: 'Geladeira', valorCentavos: 129_990, escolhido: true }],
  });
});

it('sem nome e data, diz o que falta e não sai da tela', async () => {
  await abrir(null);
  expect(screen.queryByText('Preencha a data da compra.')).toBeNull();
  await continuar();
  expect(screen.getByText('Preencha o nome do produto.')).toBeTruthy();
  expect(screen.getByText('Preencha a data da compra.')).toBeTruthy();
  expect(screen).toHavePathname(rotas.preencherAMao);
});

it('valor inválido não vira zero nem é ignorado em silêncio', async () => {
  const servicos = await abrir(null);
  await escrever('Produto', 'TV');
  await escrever('Data da compra', '19122026');
  await escrever('Valor pago', '12,,3');
  await continuar();
  expect(screen.getByText(/Escreva um valor como/)).toBeTruthy();
  expect(screen).toHavePathname(rotas.preencherAMao);
  expect((await servicos.rascunho.ler())?.itens[0]?.valorCentavos).toBeNull();
  await escrever('Valor pago', '');
  await continuar();
  await waitFor(() => expect(screen).toHavePathname(rotas.prazo));
});

it('aproveita o código lido e mantém a origem', async () => {
  const servicos = await abrir(rascunhoDoCodigo());
  await escrever('Produto', 'TV');
  const salvo = await servicos.rascunho.ler();
  expect(salvo?.itens[0]?.nome).toBe('TV');
  expect(salvo?.origem).toBe('codigo');
  expect(salvo?.chaveNota).not.toBeNull();
});

it('adiciona o produto que faltou sem mexer nos outros e volta para a lista', async () => {
  const servicos = await abrir(rascunhoDaNota(), `${rotas.preencherAMao}?novo=1`);
  const adicionar = () => fireEvent.press(screen.getByRole('button', { name: 'Adicionar' }));
  await adicionar();
  expect(screen.getByText('Preencha o nome do produto.')).toBeTruthy();
  await escrever('Produto', 'Capa');
  await escrever('Valor pago', '50');
  await adicionar();
  await waitFor(() => expect(screen).toHavePathname(rotas.conferirCompra));
  const itens = (await servicos.rascunho.ler())?.itens;
  expect(itens).toHaveLength(4);
  expect(itens?.[3]).toMatchObject({ nome: 'Capa', valorCentavos: 5000, escolhido: true });
});

const foto = (id: string): Anexo => ({
  id,
  tipo: 'foto',
  nome: `${id}.jpg`,
  mime: 'image/jpeg',
  tamanhoBytes: 10,
  caminho: `anexos/${id}.jpg`,
  criadoEm: '2026-12-24T12:00:00.000Z',
});

it('quem fotografou a nota vê que as fotos estão guardadas e pode abrir', async () => {
  const comFotos = { ...novoRascunho('r', 'foto', AGORA), anexos: [foto('um'), foto('dois')] };
  await abrir(comFotos);
  expect(screen.getByText('2 arquivos guardados')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'um.jpg, Abrir' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Tirar dois.jpg' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Juntar foto ou PDF' })).toBeTruthy();
});

it('sem provedor, a mesma nota aceita mais de um produto', async () => {
  const servicos = await abrir(null);
  const outro = () => screen.queryByRole('button', { name: 'Adicionar outro produto desta nota' });
  expect(outro()).toBeNull();
  await escrever('Produto', 'Geladeira');
  await escrever('Data da compra', '19122026');
  await fireEvent.press(outro()!);
  await waitFor(() => expect(screen).toHaveSearchParams({ novo: '1' }));
  await escrever('Produto', 'Fogão');
  await fireEvent.press(screen.getByRole('button', { name: 'Adicionar' }));
  await waitFor(() => expect(screen).toHavePathname(rotas.conferirCompra));
  expect(await servicos.rascunho.ler()).toMatchObject({
    origem: 'manual',
    itens: [
      { nome: 'Geladeira', escolhido: true },
      { nome: 'Fogão', escolhido: true },
    ],
  });
});

it('voltar ao formulário com dois produtos mantém o primeiro e leva à lista', async () => {
  const itens = rascunhoDaNota().itens.slice(0, 2);
  const servicos = await abrir(rascunhoDaNota({ origem: 'manual', itens }));
  expect(screen.getByLabelText('Produto').props.value).toBe('Notebook');
  expect(screen.getByRole('button', { name: 'Mais 1 produto nesta compra, Ver' })).toBeTruthy();
  await continuar();
  await waitFor(() => expect(screen).toHavePathname(rotas.conferirCompra));
  expect((await servicos.rascunho.ler())?.itens).toHaveLength(2);
});
