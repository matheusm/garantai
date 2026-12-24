import { dataCivil, ErroPorto, lerChave, type Anexo, type Compra } from '@app/core';
import { compraFicticia, comprasEmMemoria, produtoFicticio } from '@app/core/testes';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert, Dimensions, StyleSheet } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { escolherNota } from '../../recursos/arquivos';
import { abrirArquivo, compartilharArquivo, copiarTexto } from '../../recursos/compartilhar';
import { compartilharResumo, salvarNoAparelho, uriParaSair } from '../../recursos/nota/arquivos';
import type * as Arquivos from '../../recursos/nota/arquivos';
import type { Portos } from '../../servicos';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaProduto } from './index';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), dismissTo: jest.fn(), canGoBack: () => true, back: jest.fn() },
}));
jest.mock('../../recursos/arquivos', () => ({ escolherNota: jest.fn() }));
jest.mock('../../recursos/compartilhar');
jest.mock('../../recursos/nota/arquivos', () => ({
  ...jest.requireActual<typeof Arquivos>('../../recursos/nota/arquivos'),
  compartilharResumo: jest.fn(),
  salvarNoAparelho: jest.fn(),
  uriParaSair: jest.fn(),
}));

const anexo = (id: string, tipo: Anexo['tipo']): Anexo => ({
  id,
  tipo,
  nome: id,
  mime: tipo === 'pdf' ? 'application/pdf' : 'image/jpeg',
  tamanhoBytes: 10,
  caminho: `anexos/${id}`,
  criadoEm: '2026-02-06T12:00:00.000Z',
});
const pdf = anexo('nota.pdf', 'pdf');
const foto = anexo('foto.jpg', 'foto');

const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const tocar = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));

async function abrir(compra: Compra, portos: Partial<Portos> = {}) {
  const servicos = servicosFalsos(portos, [compra]);
  await desenhar(<TelaProduto produtoId="produto-1" />, servicos);
  return servicos;
}
const semArquivo = (mudancas: Partial<Portos['anexos']> = {}): Partial<Portos> => ({
  anexos: { ...servicosFalsos().anexos, existe: async () => false, ...mudancas },
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(uriParaSair).mockResolvedValue('file:///copias/nota-2026-02-06.pdf');
  const medidas = { width: 390, height: 844, scale: 2, fontScale: 1 };
  Dimensions.set({ window: medidas, screen: medidas });
});

it('com PDF, mostra o cupom, abre o original, compartilha e baixa', async () => {
  jest.mocked(salvarNoAparelho).mockResolvedValue(true);
  const compra = compraFicticia({ anexos: [pdf] });
  await abrir(compra);
  expect(await screen.findByText('Na garantia por mais 44 dias')).toBeTruthy();
  expect(screen.getByText('Loja de teste')).toBeTruthy();
  expect(screen.getByText('R$ 100,00')).toBeTruthy();
  await tocar('Resumo da nota. Abrir original');
  expect(abrirArquivo).toHaveBeenCalledWith(
    'file:///copias/nota-2026-02-06.pdf',
    'application/pdf',
  );
  await tocar('Compartilhar');
  expect(compartilharArquivo).toHaveBeenCalledWith(
    'file:///copias/nota-2026-02-06.pdf',
    'application/pdf',
  );
  await tocar('Baixar PDF');
  expect(await screen.findByText('Arquivo salvo na pasta escolhida.')).toBeTruthy();
  await tocar('Deu defeito');
  expect(router.push).toHaveBeenLastCalledWith(rotas.defeito('produto-1'));
});

it('com foto, mostra a miniatura e passa por todos os arquivos', async () => {
  await abrir(compraFicticia({ anexos: [foto, pdf] }));
  await tocar('Arquivo 1 de 2, Ver próximo');
  expect(screen.getByRole('button', { name: 'Foto da nota. Abrir original' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Salvar foto' })).toBeTruthy();
  expect(screen.getByLabelText('Loja: Loja de teste')).toBeTruthy();
  await tocar('Arquivo 2 de 2, Ver próximo');
  expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeTruthy();
});

it('sem arquivo, o cupom não é botão e o que sai é o resumo', async () => {
  const compra = compraFicticia();
  await abrir(compra);
  await tocar('Compartilhar resumo');
  expect(compartilharResumo).toHaveBeenCalledWith(compra);
  expect(screen.queryByRole('button', { name: /Abrir original|Baixar/ })).toBeNull();
});

it('arquivo ausente: explica, mantém os dados e aceita outro', async () => {
  const novo = anexo('novo.jpg', 'foto');
  const guardar = jest.fn().mockResolvedValue(novo);
  const existe = async ({ id }: Anexo) => id === novo.id;
  jest
    .mocked(escolherNota)
    .mockResolvedValueOnce([])
    .mockResolvedValue([{ uri: 'file:///n', nome: 'n', mime: null, tamanhoBytes: null }]);
  const servicos = await abrir(compraFicticia({ anexos: [pdf] }), semArquivo({ guardar, existe }));
  expect(await screen.findByText('Não conseguimos abrir este arquivo')).toBeTruthy();
  expect(screen.getByLabelText('Garantia até: 6 fev 2027')).toBeTruthy();
  await tocar('Escolher outro');
  expect(guardar).not.toHaveBeenCalled();
  await tocar('Escolher outro');
  expect(await screen.findByRole('button', { name: 'Foto da nota. Abrir original' })).toBeTruthy();
  expect((await servicos.compras.buscar('compra-1'))?.anexos).toEqual([novo]);
});

it('arquivo que não serve ou some na hora de abrir vira mensagem', async () => {
  jest.mocked(abrirArquivo).mockRejectedValue(new ErroPorto('arquivo-ausente', 'teste'));
  const guardar = () => Promise.reject(new ErroPorto('arquivo-invalido', 'teste'));
  jest
    .mocked(escolherNota)
    .mockResolvedValue([{ uri: 'file:///n', nome: 'n', mime: null, tamanhoBytes: null }]);
  await abrir(compraFicticia({ anexos: [pdf] }), semArquivo({ existe: async () => true, guardar }));
  await tocar('Resumo da nota. Abrir original');
  await tocar('Escolher outro');
  expect(await screen.findByText(/Escolha uma foto ou um PDF/)).toBeTruthy();
});

it('miniatura que não carrega conta como arquivo ausente', async () => {
  await abrir(compraFicticia({ anexos: [foto] }));
  await fireEvent(await screen.findByTestId('miniatura'), 'error', { nativeEvent: {} });
  expect(await screen.findByText('Não conseguimos abrir este arquivo')).toBeTruthy();
});

it('falha ao compartilhar aparece na tela', async () => {
  jest.mocked(compartilharArquivo).mockRejectedValueOnce(new ErroPorto('nao-suportado', 'teste'));
  await abrir(compraFicticia({ anexos: [pdf] }));
  await tocar('Compartilhar');
  expect(await screen.findByText('Este aparelho não oferece compartilhamento.')).toBeTruthy();
});

it('número de série vazio é uma ação; código da nota pode ser copiado', async () => {
  // Chave fictícia, com dígito verificador válido.
  jest.mocked(copiarTexto).mockResolvedValue(undefined);
  const lida = lerChave('35261211222333000181550010000001231000000010');
  const chaveNota = lida.ok ? lida.valor.chave : null;
  expect(chaveNota).not.toBeNull();
  await abrir(compraFicticia({ chaveNota }));
  await tocar('Número de série, Adicionar');
  expect(router.push).toHaveBeenLastCalledWith(rotas.editarProduto('produto-1'));
  await tocar('Código da nota, Copiar');
  expect(copiarTexto).toHaveBeenCalledWith(chaveNota);
  expect(await screen.findByText('Copiado')).toBeTruthy();
});

it.each([
  ['2025-10-03', 'Garantia vencida em 3 out 2026', '#C8102E'],
  ['2025-12-24', 'Último dia de garantia', '#595959'],
  [null, 'Sem garantia cadastrada', '#595959'],
])('garantia desde %s', async (inicio, texto, cor) => {
  const garantia = inicio && { id: 'g', inicio: dataCivil(inicio), meses: 12, estendida: null };
  await abrir(compraFicticia({ produtos: [produtoFicticio({ garantia: garantia || null })] }));
  expect(StyleSheet.flatten((await screen.findByText(texto)).props.style).color).toBe(cor);
  expect(screen.getByRole('button', { name: 'Deu defeito' })).toBeTruthy();
});

it('com arquivo guardado, junta outra página, troca e tira com confirmação', async () => {
  const novo = anexo('novo.jpg', 'foto');
  const troca = anexo('troca.pdf', 'pdf');
  const guardar = jest.fn().mockResolvedValueOnce(novo).mockResolvedValueOnce(troca);
  const apagar = jest.fn().mockResolvedValue(undefined);
  jest
    .mocked(escolherNota)
    .mockResolvedValue([{ uri: 'file:///n', nome: 'n', mime: null, tamanhoBytes: null }]);
  const servicos = await abrir(
    compraFicticia({ anexos: [pdf] }),
    semArquivo({ existe: async () => true, guardar, apagar }),
  );
  const guardados = async () => (await servicos.compras.buscar('compra-1'))?.anexos;
  const responder = async (texto: string) => {
    await tocar('Trocar ou tirar este arquivo');
    const botoes = alerta.mock.calls.at(-1)?.[2];
    await act(async () => botoes?.find(({ text }) => text === texto)?.onPress?.());
  };
  await tocar('Juntar outro arquivo');
  expect(await guardados()).toEqual([pdf, novo]);
  expect(apagar).not.toHaveBeenCalled();
  await responder('Trocar');
  expect(await guardados()).toEqual([troca, novo]);
  expect(apagar).toHaveBeenLastCalledWith(pdf);
  await responder('Tirar');
  expect(await guardados()).toEqual([novo]);
  expect(apagar).toHaveBeenLastCalledWith(troca);
});

describe('apagar', () => {
  const confirmar = async () => {
    await tocar('Apagar compra');
    const botoes = alerta.mock.calls.at(-1)?.[2];
    await act(async () => botoes?.find(({ text }) => text === 'Apagar')?.onPress?.());
  };

  it('pede confirmação, apaga a compra e a nota e volta para a lista', async () => {
    const apagar = jest.fn().mockResolvedValue(undefined);
    const compra = compraFicticia({
      anexos: [pdf],
      produtos: [produtoFicticio(), produtoFicticio({ id: 'produto-2', nome: 'Outro' })],
    });
    const servicos = await abrir(compra, semArquivo({ existe: async () => true, apagar }));
    await tocar('Apagar compra');
    expect(alerta.mock.calls[0]?.[1]).toMatch(/Os 2 produtos.*junto com a nota guardada/);
    expect(await servicos.compras.listar()).toHaveLength(1);
    await confirmar();
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith(rotas.compras));
    expect(await servicos.compras.listar()).toEqual([]);
    expect(apagar).toHaveBeenCalledWith(pdf);
    expect(screen.queryByText('Produto não encontrado')).toBeNull();
  });

  it('com vários produtos, tira só um e mantém a nota e os outros', async () => {
    const apagar = jest.fn();
    const outro = produtoFicticio({ id: 'produto-2', nome: 'Outro' });
    const compra = compraFicticia({ anexos: [pdf], produtos: [produtoFicticio(), outro] });
    const servicos = await abrir(compra, semArquivo({ existe: async () => true, apagar }));
    await tocar('Tirar só este produto');
    expect(alerta.mock.calls.at(-1)?.[1]).toMatch(/O outro produto e a nota continuam/);
    const botoes = alerta.mock.calls.at(-1)?.[2];
    await act(async () => botoes?.find(({ text }) => text === 'Tirar')?.onPress?.());
    expect(router.dismissTo).toHaveBeenCalledWith(rotas.compras);
    expect(await servicos.compras.listar()).toMatchObject([{ anexos: [pdf], produtos: [outro] }]);
    expect(apagar).not.toHaveBeenCalled();
  });

  it('com um produto só, não oferece tirar o produto', async () => {
    await abrir(compraFicticia());
    expect(await screen.findByRole('button', { name: 'Apagar compra' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tirar só este produto' })).toBeNull();
  });

  it('se falhar, mostra o erro e mantém o produto', async () => {
    const compra = compraFicticia();
    const compras = { ...comprasEmMemoria([compra]), apagar: () => Promise.reject(new Error('x')) };
    await abrir(compra, { compras });
    await confirmar();
    expect(await screen.findByText('Não deu para apagar. Tente de novo.')).toBeTruthy();
    expect(screen.getAllByText('Produto de teste').length).toBeGreaterThan(0);
    expect(router.dismissTo).not.toHaveBeenCalled();
  });
});

it('produto inexistente e banco com erro mostram mensagem', async () => {
  const tela = await desenhar(<TelaProduto produtoId="outro" />);
  expect(await screen.findByText('Produto não encontrado')).toBeTruthy();
  await tela.unmount();
  const compras = { ...comprasEmMemoria(), listar: () => Promise.reject(new Error('disco')) };
  await desenhar(<TelaProduto produtoId="outro" />, servicosFalsos({ compras }));
  expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
});
