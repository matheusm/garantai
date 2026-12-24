import { dataCivil, type Conserto } from '@app/core';
import { compraFicticia, comprasEmMemoria, produtoFicticio } from '@app/core/testes';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';
import { AGORA, servicosFalsos } from '../../testes/servicosFalsos';
import { abrirEnvio, guardarConserto } from './index';

jest.mock('expo-sharing');
jest.mock('expo-clipboard');

const ARQUIVO = { uri: 'file:///teste/anexos/a.pdf', mime: 'application/pdf' };
const conserto: Conserto = {
  pedidoEm: dataCivil('2026-12-10'),
  entregueEm: null,
  prazoCombinadoDias: null,
  resolvidoEm: null,
  protocolo: 'TESTE-1',
  defeito: 'Não gela',
};

describe('abrirEnvio', () => {
  const share = jest.spyOn(Share, 'share');
  const confirmarColar = jest.fn();
  beforeEach(() => {
    jest.clearAllMocks();
    share.mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    confirmarColar.mockResolvedValue(true);
    jest.mocked(Clipboard.setStringAsync).mockResolvedValue(true);
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    jest.mocked(Sharing.shareAsync).mockResolvedValue(undefined);
  });

  const em = (os: 'ios' | 'android') => jest.replaceProperty(Platform, 'OS', os);

  it('no iOS leva nota e texto juntos, e também copia', async () => {
    em('ios');
    const envio = await abrirEnvio({ mensagem: 'Olá.', arquivo: ARQUIVO, confirmarColar });
    expect(envio).toEqual({ situacao: 'aberto', mensagemCopiada: true });
    expect(share).toHaveBeenCalledWith({ message: 'Olá.', url: ARQUIVO.uri });
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('Olá.');
    expect(confirmarColar).not.toHaveBeenCalled();
  });

  it('no Android avisa da cópia antes de abrir o arquivo', async () => {
    em('android');
    confirmarColar.mockImplementation(async () => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith('Olá.');
      expect(Sharing.shareAsync).not.toHaveBeenCalled();
      return true;
    });
    await abrirEnvio({ mensagem: 'Olá.', arquivo: ARQUIVO, confirmarColar });
    expect(confirmarColar).toHaveBeenCalledWith(true);
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      ARQUIVO.uri,
      expect.objectContaining({ mimeType: ARQUIVO.mime }),
    );
  });

  it('no Android, desistir não abre nada', async () => {
    em('android');
    confirmarColar.mockResolvedValue(false);
    const envio = await abrirEnvio({ mensagem: 'Olá.', arquivo: ARQUIVO, confirmarColar });
    expect(envio.situacao).toBe('desistiu');
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it.each(['ios', 'android'] as const)('sem arquivo, vai só o texto (%s)', async (os) => {
    em(os);
    await abrirEnvio({ mensagem: 'Olá.', arquivo: null, confirmarColar });
    expect(share).toHaveBeenCalledWith({ message: 'Olá.' });
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('separa aparelho sem suporte, falha e cópia que não funcionou', async () => {
    em('android');
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(false);
    jest.mocked(Clipboard.setStringAsync).mockRejectedValue(new Error('sistema'));
    await expect(
      abrirEnvio({ mensagem: 'Olá.', arquivo: ARQUIVO, confirmarColar }),
    ).resolves.toEqual({ situacao: 'nao-suportado', mensagemCopiada: false });
    share.mockRejectedValue(new Error('sistema'));
    await expect(
      abrirEnvio({ mensagem: 'Olá.', arquivo: null, confirmarColar }),
    ).resolves.toMatchObject({ situacao: 'falhou' });
  });
});

describe('guardarConserto', () => {
  const alvo = { compraId: 'compra-1', produtoId: 'produto-1' };

  it('troca só o conserto do produto certo', async () => {
    const outro = produtoFicticio({ id: 'produto-2', nome: 'Outro' });
    const compra = compraFicticia({ produtos: [produtoFicticio(), outro] });
    const servicos = servicosFalsos({}, [compra]);
    await expect(guardarConserto(servicos, alvo, conserto)).resolves.toMatchObject({ ok: true });
    await expect(servicos.compras.buscar('compra-1')).resolves.toEqual({
      ...compra,
      produtos: [produtoFicticio({ conserto }), outro],
      atualizadaEm: AGORA.toISOString(),
    });
  });

  it('avisa quando o produto sumiu ou o banco falha', async () => {
    await expect(guardarConserto(servicosFalsos(), alvo, conserto)).resolves.toEqual({
      ok: false,
      erro: 'produto-nao-existe',
    });
    const compras = {
      ...comprasEmMemoria([compraFicticia()]),
      salvar: () => Promise.reject(new Error('disco')),
    };
    await expect(guardarConserto(servicosFalsos({ compras }), alvo, conserto)).resolves.toEqual({
      ok: false,
      erro: 'nao-gravou',
    });
  });
});
