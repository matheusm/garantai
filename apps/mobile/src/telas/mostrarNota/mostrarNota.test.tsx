import {
  ErroPorto,
  formatarChave,
  lerChave,
  novoRascunho,
  type Anexo,
  type ChaveAcesso,
} from '@app/core';
import { compraFicticia } from '@app/core/testes';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router, useIsFocused } from 'expo-router';
import type * as React from 'react';
import { Linking } from 'react-native';
import { escolherNota, fotografarNota } from '../../recursos/arquivos';
import { usePermissaoDaCamera, type LeitorDeCodigoProps } from '../../recursos/leitor';
import { AGORA, desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaMostrarNota } from './index';
import { tamanhoDaMoldura } from './Visor';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useIsFocused: jest.fn(),
}));
jest.mock('../../recursos/arquivos');
let leitor: LeitorDeCodigoProps | null = null;
jest.mock('../../recursos/leitor', () => {
  const { useEffect } = jest.requireActual<typeof React>('react');
  return {
    usePermissaoDaCamera: jest.fn(),
    LeitorDeCodigo: (props: LeitorDeCodigoProps) => {
      useEffect(() => {
        leitor = props;
        return () => {
          leitor = null;
        };
      });
      return null;
    },
  };
});

const CHAVE = '35261199999999000191650010000000011000000017' as ChaveAcesso;
const COM_LETRAS = '35261112ABC34501DE3565001000000001100000001';
const foto = { uri: 'file:///a.jpg', nome: 'a.jpg', mime: 'image/jpeg', tamanhoBytes: null };
const aberto = { ...novoRascunho('antigo', 'manual', AGORA), loja: 'Loja de teste' };
const anexo: Anexo = {
  id: 'a',
  tipo: 'foto',
  nome: 'a.jpg',
  mime: 'image/jpeg',
  tamanhoBytes: 1,
  caminho: 'anexos/a.jpg',
  criadoEm: AGORA.toISOString(),
};

const comAnexos = (guardar: () => Promise<Anexo>) =>
  servicosFalsos({ anexos: { ...servicosFalsos().anexos, guardar } });
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const existe = (name: string) => screen.queryByRole('button', { name }) !== null;
const ler = (texto: string) => act(async () => leitor?.aoLer(texto));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useIsFocused).mockReturnValue(true);
  jest.mocked(usePermissaoDaCamera).mockReturnValue('concedida');
});

/** Acha o dígito verificador por tentativa: só um dos dez serve. */
const chaveValida = (base: string): string =>
  Array.from({ length: 10 }, (_, n) => `${base}${n}`).find((chave) => lerChave(chave).ok)!;

it('lê o código, cria o rascunho e segue para a conferência', async () => {
  const servicos = servicosFalsos();
  await desenhar(<TelaMostrarNota />, servicos);
  await ler(CHAVE);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/guardar/conferir');
  expect(await servicos.rascunho.ler()).toMatchObject({ origem: 'codigo', chaveNota: CHAVE });
});

it('código que não é de nota só muda a dica, e a câmera continua', async () => {
  const servicos = servicosFalsos();
  await desenhar(<TelaMostrarNota />, servicos);
  await ler('https://exemplo.invalid/cardapio');
  expect(screen.getByText(/não traz o código da nota/)).toBeTruthy();
  await ler('123');
  expect(screen.getByText(/não é de uma nota/)).toBeTruthy();
  expect(leitor).not.toBeNull();
  expect(await servicos.rascunho.ler()).toBeNull();
});

it('sem foco, a câmera sai da tela', async () => {
  jest.mocked(useIsFocused).mockReturnValue(false);
  await desenhar(<TelaMostrarNota />);
  expect(leitor).toBeNull();
  expect(usePermissaoDaCamera).not.toHaveBeenCalledWith(true);
});

it('sem permissão, oferece os ajustes e esconde Fotografar', async () => {
  jest.mocked(usePermissaoDaCamera).mockReturnValue('negada');
  const abrir = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await desenhar(<TelaMostrarNota />);
  await tocar('Abrir ajustes');
  expect(abrir).toHaveBeenCalled();
  expect(existe('Fotografar')).toBe(false);
  expect(['Foto ou PDF', 'Digitar a chave', 'Preencher à mão'].every(existe)).toBe(true);
});

it('câmera que não liga deixa as outras formas', async () => {
  await desenhar(<TelaMostrarNota />);
  await act(async () => leitor?.aoFalhar());
  expect(screen.getByText('Não deu para ligar a câmera')).toBeTruthy();
  expect(existe('Preencher à mão')).toBe(true);
});

it('avisa que a nota já está guardada antes de criar outra', async () => {
  const servicos = servicosFalsos({}, [compraFicticia({ chaveNota: CHAVE })]);
  await desenhar(<TelaMostrarNota />, servicos);
  await ler(CHAVE);
  expect(screen.getByText('Loja de teste, compra de 6 fev 2026.')).toBeTruthy();
  expect(await servicos.rascunho.ler()).toBeNull();
  await tocar('Guardar de novo');
  expect(router.push).toHaveBeenLastCalledWith('/guardar/conferir');
  expect(await servicos.rascunho.ler()).toMatchObject({ chaveNota: CHAVE });
});

it('abre a compra que já tem a nota', async () => {
  const servicos = servicosFalsos({}, [compraFicticia({ chaveNota: CHAVE })]);
  await desenhar(<TelaMostrarNota />, servicos);
  await ler(CHAVE);
  await tocar('Ver compra');
  expect(router.push).toHaveBeenCalledWith('/produto/produto-1');
});

it('pergunta antes de trocar e só apaga o antigo quando o novo chega', async () => {
  const servicos = servicosFalsos();
  await servicos.rascunho.salvar(aberto);
  await desenhar(<TelaMostrarNota />, servicos);
  expect(await screen.findByText('Você tem uma compra em aberto')).toBeTruthy();
  expect(leitor).toBeNull();
  await tocar('Começar outra');
  expect(await servicos.rascunho.ler()).toBe(aberto);
  await ler(CHAVE);
  expect(await servicos.rascunho.ler()).toMatchObject({ chaveNota: CHAVE, loja: null });
});

it.each(['Continuar a compra em aberto', 'Preencher à mão'])(
  '"%s" segue com a compra em aberto',
  async (botao) => {
    const servicos = servicosFalsos();
    await servicos.rascunho.salvar(aberto);
    await desenhar(<TelaMostrarNota />, servicos);
    await screen.findByText('Você tem uma compra em aberto');
    await tocar(botao);
    expect(router.push).toHaveBeenCalledWith('/guardar/manual');
    expect(await servicos.rascunho.ler()).toBe(aberto);
  },
);

it('fotografa com a câmera da tela desligada e guarda o anexo', async () => {
  const servicos = comAnexos(async () => anexo);
  jest.mocked(fotografarNota).mockImplementation(async () => {
    expect(leitor).toBeNull();
    return [foto];
  });
  await desenhar(<TelaMostrarNota />, servicos);
  await tocar('Fotografar');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/guardar/manual'));
  expect(await servicos.rascunho.ler()).toMatchObject({ origem: 'foto', anexos: [anexo] });
});

it('desistir da escolha volta para a câmera sem erro', async () => {
  jest.mocked(escolherNota).mockResolvedValue([]);
  await desenhar(<TelaMostrarNota />);
  await tocar('Foto ou PDF');
  await waitFor(() => expect(leitor).not.toBeNull());
  expect(router.push).not.toHaveBeenCalled();
});

it('arquivo recusado explica e deixa escolher outro', async () => {
  const servicos = comAnexos(() => Promise.reject(new ErroPorto('arquivo-invalido', 'tipo')));
  jest.mocked(escolherNota).mockResolvedValue([{ ...foto, nome: 'texto.doc' }]);
  await desenhar(<TelaMostrarNota />, servicos);
  await tocar('Foto ou PDF');
  expect(await screen.findByText('Não conseguimos abrir este arquivo')).toBeTruthy();
  expect(screen.getByText(/texto\.doc/)).toBeTruthy();
  await tocar('Escolher outro');
  await waitFor(() => expect(escolherNota).toHaveBeenCalledTimes(2));
});

it('falha ao guardar oferece tentar de novo com o mesmo código', async () => {
  const base = servicosFalsos();
  const salvar = jest
    .fn(base.rascunho.salvar)
    .mockRejectedValueOnce(new ErroPorto('armazenamento-falhou', 'SQLITE'));
  await desenhar(<TelaMostrarNota />, servicosFalsos({ rascunho: { ...base.rascunho, salvar } }));
  await ler(CHAVE);
  expect(screen.getByText('Não deu para guardar')).toBeTruthy();
  expect(screen.queryByText(/SQLITE/)).toBeNull();
  await tocar('Tentar de novo');
  expect(router.push).toHaveBeenCalledWith('/guardar/conferir');
});

it('digita a chave, explica o erro e aceita letras', async () => {
  const servicos = servicosFalsos();
  await desenhar(<TelaMostrarNota />, servicos);
  await tocar('Digitar a chave');
  expect(leitor).toBeNull();
  const campo = () => screen.getByLabelText('Chave de acesso');
  await tocar('Usar esta chave');
  expect(screen.getByText('Digite a chave que está na nota.')).toBeTruthy();
  await fireEvent.changeText(campo(), '35261');
  expect(campo().props.value).toBe('3526 1');
  expect(screen.getByText('5 de 44')).toBeTruthy();
  await tocar('Usar esta chave');
  expect(screen.getByText(/44 letras e números\. Aqui há 5/)).toBeTruthy();

  const comLetras = chaveValida(COM_LETRAS);
  await fireEvent.changeText(campo(), '');
  await fireEvent.changeText(campo(), comLetras.toLowerCase());
  expect(campo().props.value).toBe(formatarChave(comLetras));
  await tocar('Usar esta chave');
  expect(await servicos.rascunho.ler()).toMatchObject({ chaveNota: comLetras });
});

it('correção no meio da chave não reagrupa enquanto a pessoa digita', async () => {
  await desenhar(<TelaMostrarNota />);
  await tocar('Digitar a chave');
  const campo = () => screen.getByLabelText('Chave de acesso');
  await fireEvent.changeText(campo(), '35261199');
  await fireEvent.changeText(campo(), '352 1199');
  expect(campo().props.value).toBe('352 1199');
  await fireEvent(campo(), 'blur', {});
  expect(campo().props.value).toBe('3521 199');
});

it('Cancelar volta ou, sem tela anterior, vai para a lista', async () => {
  await desenhar(<TelaMostrarNota />);
  await tocar('Cancelar');
  expect(router.back).toHaveBeenCalled();
  jest.mocked(router.canGoBack).mockReturnValueOnce(false);
  await tocar('Cancelar');
  expect(router.replace).toHaveBeenCalledWith('/');
});

it('a moldura encolhe em tela pequena e nunca fica negativa', () => {
  expect(tamanhoDaMoldura(390, 474)).toBe(270);
  expect(tamanhoDaMoldura(320, 474)).toBe(224);
  expect(tamanhoDaMoldura(390, 135)).toBe(103);
  expect(tamanhoDaMoldura(390, 0)).toBe(0);
});
