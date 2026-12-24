import { ErroPorto, falha, LIMITE_TEXTO, sucesso, type Anexo } from '@app/core';
import { compraFicticia, produtoFicticio } from '@app/core/testes';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { escolherArquivos } from '../../recursos/arquivos';
import {
  compartilharBackup,
  criarArquivoDeBackup,
  lerArquivoDeBackup,
  salvarBackupNaPasta,
} from '../../recursos/backup';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaDados } from './index';

jest.mock('../../recursos/arquivos', () => ({ escolherArquivos: jest.fn() }));
jest.mock('../../recursos/backup', () => ({
  ...jest.requireActual<object>('../../recursos/backup'),
  compartilharBackup: jest.fn(),
  criarArquivoDeBackup: jest.fn(),
  lerArquivoDeBackup: jest.fn(),
  salvarBackupNaPasta: jest.fn(),
}));

const criar = jest.mocked(criarArquivoDeBackup);
const compartilhar = jest.mocked(compartilharBackup);
const ler = jest.mocked(lerArquivoDeBackup);
const ARQUIVO = { uri: 'file:///b.zip', nome: 'b.zip', mime: null, tamanhoBytes: 10 };
const CRIADO = sucesso({
  uri: 'file:///b.zip',
  contagem: { compras: 1, produtos: 1, anexos: 2 },
  ausentes: 0,
  deixados: 0,
});
const BACKUP = {
  criadoEm: '2026-12-20T15:00:00.000Z',
  compras: [compraFicticia({ id: 'nova-1' }), compraFicticia({ id: 'nova-2', produtos: [] })],
  arquivos: new Map<string, Uint8Array>(),
};
const comUmaCompra = () => servicosFalsos({}, [compraFicticia()]);
const tocar = (nome: string) => fireEvent.press(screen.getByRole('button', { name: nome }));

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(escolherArquivos).mockResolvedValue([ARQUIVO]);
  compartilhar.mockResolvedValue();
});
afterEach(() => jest.restoreAllMocks());

it('diz que o ZIP não tem senha e que as chaves não entram', async () => {
  await desenhar(<TelaDados />, comUmaCompra());
  expect(screen.getByText(/não tem senha/)).toBeTruthy();
  expect(screen.getByText(/chaves de consulta .* não entram/)).toBeTruthy();
});

it('exporta sem afirmar que o envio terminou', async () => {
  criar.mockResolvedValue(sucesso({ ...CRIADO.valor, ausentes: 1 }));
  await desenhar(<TelaDados />, comUmaCompra());
  await tocar('Exportar backup');
  expect(compartilhar).toHaveBeenCalledWith('file:///b.zip');
  expect(
    await screen.findByText(
      /1 compra, 1 produto e 2 arquivos\. O app não sabe se você concluiu.* 1 arquivo não foi encontrado/,
    ),
  ).toBeTruthy();
});

it('sem compras não há o que exportar', async () => {
  await desenhar(<TelaDados />);
  expect(await screen.findByText('Ainda não há compras para exportar.')).toBeTruthy();
  await tocar('Exportar backup');
  expect(criar).not.toHaveBeenCalled();
});

it('explica por que não exportou', async () => {
  await desenhar(<TelaDados />, comUmaCompra());
  criar.mockResolvedValueOnce(falha('grande-demais'));
  await tocar('Exportar backup');
  expect(await screen.findByText(/passam de 100 MB/)).toBeTruthy();
  criar.mockRejectedValueOnce(new ErroPorto('sem-espaco', 'interno'));
  await tocar('Exportar backup');
  expect(await screen.findByText(/Falta espaço/)).toBeTruthy();
  expect(screen.queryByText(/interno/)).toBeNull();
});

it('mostra o espaço usado e, passado o limite, oferece exportar só os dados', async () => {
  const grande = (tamanhoBytes: number): Anexo => ({
    id: 'a1',
    tipo: 'pdf',
    nome: 'nota.pdf',
    mime: 'application/pdf',
    tamanhoBytes,
    caminho: 'anexos/a1.pdf',
    criadoEm: '2026-12-24T12:00:00.000Z',
  });
  const servicos = servicosFalsos({}, [compraFicticia({ anexos: [grande(80 * 1024 * 1024)] })]);
  await desenhar(<TelaDados />, servicos);
  expect(await screen.findByText(/ocupam 80 MB\. Um backup completo leva até 100 MB/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Exportar só os dados' })).toBeNull();
  criar.mockResolvedValueOnce(falha('grande-demais'));
  await tocar('Exportar backup');
  criar.mockResolvedValueOnce(sucesso({ ...CRIADO.valor, deixados: 3 }));
  await tocar('Exportar só os dados');
  expect(criar).toHaveBeenLastCalledWith(expect.anything(), { soDados: true });
  expect(await screen.findByText(/3 arquivos de notas ficaram de fora/)).toBeTruthy();
});

it('dado recusado aponta a compra que precisa de correção', async () => {
  const servicos = servicosFalsos({}, [
    compraFicticia(),
    compraFicticia({
      id: 'compra-2',
      loja: 'x'.repeat(LIMITE_TEXTO + 1),
      produtos: [produtoFicticio({ id: 'produto-2', nome: 'Fogão' })],
    }),
  ]);
  await desenhar(<TelaDados />, servicos);
  criar.mockResolvedValueOnce(falha('dados-invalidos'));
  await tocar('Exportar backup');
  expect(
    await screen.findByText(/não aceita: Fogão, de .* 20\d\d\. Confira nome, loja/),
  ).toBeTruthy();
});

it('no Android, salva em uma pasta; desistir não vira erro', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  criar.mockResolvedValue(CRIADO);
  jest.mocked(salvarBackupNaPasta).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await desenhar(<TelaDados />, comUmaCompra());
  await tocar('Salvar em uma pasta');
  expect(screen.queryByText(/Backup salvo/)).toBeNull();
  await tocar('Salvar em uma pasta');
  expect(await screen.findByText(/Backup salvo na pasta/)).toBeTruthy();
  expect(compartilhar).not.toHaveBeenCalled();
});

it('desistir de escolher não muda nada', async () => {
  jest.mocked(escolherArquivos).mockResolvedValue([]);
  await desenhar(<TelaDados />, comUmaCompra());
  await tocar('Escolher backup');
  expect(escolherArquivos).toHaveBeenCalledWith({
    tipos: expect.arrayContaining(['application/zip']),
    varios: false,
  });
  expect(ler).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Exportar backup' })).toBeTruthy();
});

it('arquivo recusado diz o motivo e que nada mudou', async () => {
  ler.mockResolvedValue(falha('corrompido'));
  await desenhar(<TelaDados />, comUmaCompra());
  await tocar('Escolher backup');
  expect(
    await screen.findByText(/incompleto ou foi alterado\. Nada mudou neste aparelho/),
  ).toBeTruthy();
});

it('só troca os dados depois da confirmação', async () => {
  ler.mockResolvedValue(sucesso(BACKUP));
  const servicos = comUmaCompra();
  const ids = async () => (await servicos.compras.listar()).map(({ id }) => id);
  await desenhar(<TelaDados />, servicos);
  await tocar('Escolher backup');
  expect(await screen.findByText('Backup de 20 de dezembro de 2026')).toBeTruthy();
  expect(screen.getByText('2 compras, 1 produto e 0 arquivos')).toBeTruthy();
  expect(screen.getByText(/Neste aparelho há 1 compra\. Tudo, .* será apagado/)).toBeTruthy();
  await tocar('Cancelar');
  expect(await ids()).toEqual(['compra-1']);

  await tocar('Escolher backup');
  await tocar('Trocar meus dados');
  expect(await screen.findByText(/Pronto: 2 compras/)).toBeTruthy();
  expect(await ids()).toEqual(['nova-1', 'nova-2']);
});

it('falha ao restaurar mantém os dados e permite tentar de novo', async () => {
  ler.mockResolvedValue(sucesso(BACKUP));
  const base = comUmaCompra();
  const substituirTudo = jest.fn().mockRejectedValueOnce(new Error('disco'));
  const servicos = { ...base, compras: { ...base.compras, substituirTudo } };
  await desenhar(<TelaDados />, servicos);
  await tocar('Escolher backup');
  await tocar('Trocar meus dados');
  expect(await screen.findByText(/Suas compras continuam como estavam/)).toBeTruthy();
  expect(await base.compras.listar()).toHaveLength(1);
  await tocar('Trocar meus dados');
  expect(substituirTudo).toHaveBeenCalledTimes(2);
});
