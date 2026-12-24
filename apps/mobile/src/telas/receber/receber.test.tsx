import { ErroPorto, novoRascunho, type Anexo, type ArquivoRecebido } from '@app/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useArquivosRecebidos } from '../../recursos/arquivos/recebidos';
import { AGORA, desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaReceber } from './index';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('../../recursos/arquivos/recebidos');

const limpar = jest.fn();
const arquivo = (nome: string): ArquivoRecebido => ({
  uri: `file:///${nome}`,
  nome,
  mime: null,
  tamanhoBytes: 1,
});
const anexo = (nome: string): Anexo => ({
  id: nome,
  tipo: 'pdf',
  nome,
  mime: 'application/pdf',
  tamanhoBytes: 1,
  caminho: `anexos/${nome}`,
  criadoEm: AGORA.toISOString(),
});
const aberto = { ...novoRascunho('antigo', 'manual', AGORA), loja: 'Loja de teste' };

const chegou = (nomes: string[], semArquivo = 0) =>
  jest.mocked(useArquivosRecebidos).mockReturnValue({
    estado: 'pronto',
    recebidos: { arquivos: nomes.map(arquivo), semArquivo },
    limpar,
  });

function montar() {
  const guardar = jest.fn(async ({ nome }: ArquivoRecebido) => {
    if (nome.endsWith('.doc')) throw new ErroPorto('arquivo-invalido', 'tipo');
    // Se já tivesse limpado, o original não existiria mais.
    expect(limpar).not.toHaveBeenCalled();
    return anexo(nome);
  });
  return { guardar, servicos: servicosFalsos({ anexos: { ...servicosFalsos().anexos, guardar } }) };
}
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => jest.clearAllMocks());

it('guarda o arquivo, só depois limpa e segue', async () => {
  chegou(['nota.pdf']);
  const { servicos, guardar } = montar();
  await desenhar(<TelaReceber />, servicos);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/guardar/manual'));
  expect(guardar).toHaveBeenCalledTimes(1);
  expect(limpar).toHaveBeenCalledTimes(1);
  expect(await servicos.rascunho.ler()).toMatchObject({
    origem: 'pdf',
    anexos: [{ nome: 'nota.pdf' }],
  });
});

it('recusa tipo não aceito com o nome do arquivo e mantém o que estava em aberto', async () => {
  chegou(['texto.doc']);
  const { servicos } = montar();
  await servicos.rascunho.salvar(aberto);
  await desenhar(<TelaReceber />, servicos);
  expect(await screen.findByText(/texto\.doc.*Aceitamos PDF/)).toBeTruthy();
  expect(limpar).not.toHaveBeenCalled();
  expect(await servicos.rascunho.ler()).toBe(aberto);
  await tocar('Escolher outro');
  expect(limpar).toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/guardar');
});

it('texto compartilhado é recusado, e o arquivo que veio junto entra', async () => {
  chegou(['nota.pdf'], 1);
  const { servicos } = montar();
  await desenhar(<TelaReceber />, servicos);
  expect(await screen.findByText(/Texto ou endereço compartilhado/)).toBeTruthy();
  expect(router.replace).not.toHaveBeenCalled();
  await tocar('Continuar com os outros arquivos, que já foram guardados');
  expect(router.replace).toHaveBeenCalledWith('/guardar/manual');
});

it.each([
  ['Juntar a esta compra', { id: 'antigo', loja: 'Loja de teste' }],
  ['Começar outra', { loja: null, origem: 'pdf' }],
])('com compra em aberto, "%s"', async (botao, esperado) => {
  chegou(['nota.pdf']);
  const { servicos } = montar();
  await servicos.rascunho.salvar(aberto);
  await desenhar(<TelaReceber />, servicos);
  expect(await screen.findByText('Você tem uma compra em aberto')).toBeTruthy();
  expect(await servicos.rascunho.ler()).toBe(aberto);
  await tocar(botao);
  expect(await servicos.rascunho.ler()).toMatchObject({
    ...esperado,
    anexos: [{ nome: 'nota.pdf' }],
  });
  expect(limpar).toHaveBeenCalledTimes(1);
});

it('falha ao guardar não limpa e tenta de novo com o mesmo arquivo', async () => {
  chegou(['nota.pdf']);
  const { servicos, guardar } = montar();
  guardar.mockRejectedValueOnce(new ErroPorto('sem-espaco', 'disco'));
  await desenhar(<TelaReceber />, servicos);
  expect(await screen.findByText('Falta espaço no aparelho')).toBeTruthy();
  expect(limpar).not.toHaveBeenCalled();
  await tocar('Tentar de novo');
  expect(router.replace).toHaveBeenCalledWith('/guardar/manual');
  expect(guardar).toHaveBeenCalledTimes(2);
});

it.each([
  ['vazio', 'Nenhum arquivo chegou', 'Guardar uma nota'],
  ['erro', 'Não conseguimos abrir este arquivo', 'Escolher outro'],
] as const)('estado %s tem saída', async (estado, titulo, botao) => {
  jest.mocked(useArquivosRecebidos).mockReturnValue({ estado, limpar });
  await desenhar(<TelaReceber />);
  expect(screen.getByText(titulo)).toBeTruthy();
  await tocar(botao);
  expect(router.replace).toHaveBeenCalledWith('/guardar');
});
