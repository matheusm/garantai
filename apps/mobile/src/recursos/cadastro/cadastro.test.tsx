import { ErroPorto, type Anexo, type Rascunho } from '@app/core';
import { rascunhoEmMemoria } from '@app/core/testes';
import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert, Text } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { ServicosProvider, type Servicos } from '../../servicos';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { AnexosDoRascunho, comNovoProduto, comPrimeiroProduto, useEdicaoRascunho } from './index';
import { ComRascunho } from './ComRascunho';
import { DescartarRascunho } from './DescartarRascunho';
import { abrirTela } from './testes/navegar';
import { rascunhoDaNota } from './testes/rascunhos';
import { escolherNota, fotografarNota } from '../arquivos';
import { abrirArquivo } from '../compartilhar';

jest.mock('../arquivos', () => ({ escolherNota: jest.fn(), fotografarNota: jest.fn() }));
jest.mock('../compartilhar');

const anexo = (id: string): Anexo => ({
  id,
  tipo: 'pdf',
  nome: `${id}.pdf`,
  mime: 'application/pdf',
  tamanhoBytes: 10,
  caminho: `anexos/${id}.pdf`,
  criadoEm: '2026-12-24T12:00:00.000Z',
});

const comLoja = (loja: string) => (atual: Rascunho) => ({ ...atual, loja });

async function editar(servicos: Servicos) {
  const { result } = await renderHook(useEdicaoRascunho, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ServicosProvider servicos={servicos}>{children}</ServicosProvider>
    ),
  });
  return {
    edicao: () => result.current,
    /** Loja na tela e situação da gravação. */
    visivel: () => {
      const { rascunho, situacao } = result.current;
      return [rascunho.estado === 'pronto' ? rascunho.valor?.loja : null, situacao];
    },
  };
}

it('mostra o que foi digitado na hora e só diz salvo depois de gravar', async () => {
  const banco = rascunhoEmMemoria(rascunhoDaNota());
  const liberar: (() => void)[] = [];
  const gravados: (string | null)[] = [];
  const salvar = async (novo: Rascunho) => {
    await new Promise<void>((resolver) => liberar.push(resolver));
    gravados.push(novo.loja);
    await banco.salvar(novo);
  };
  const { edicao, visivel } = await editar(servicosFalsos({ rascunho: { ...banco, salvar } }));
  await act(async () => ['A', 'AB', 'ABC'].forEach((loja) => edicao().mudar(comLoja(loja))));
  expect(visivel()).toEqual(['ABC', 'salvando']);
  await act(async () => liberar[0]?.());
  expect(visivel()).toEqual(['ABC', 'salvando']);
  await act(async () => liberar[1]?.());
  expect(visivel()).toEqual(['ABC', 'salvo']);
  expect(gravados).toEqual(['A', 'ABC']);
});

it('falha ao gravar mantém o texto na tela e concluir tenta de novo', async () => {
  const banco = rascunhoEmMemoria(rascunhoDaNota());
  const salvar = jest.fn(banco.salvar).mockRejectedValueOnce(new ErroPorto('sem-espaco', 'cheio'));
  const { edicao, visivel } = await editar(servicosFalsos({ rascunho: { ...banco, salvar } }));
  await act(async () => edicao().mudar(comLoja('Nova')));
  expect(visivel()).toEqual(['Nova', 'erro']);
  await act(async () => expect(await edicao().concluir()).toBe(true));
  expect(visivel()).toEqual(['Nova', 'salvo']);
  expect((await banco.ler())?.loja).toBe('Nova');
});

it('sem rascunho, mudar não inventa um', async () => {
  const servicos = servicosFalsos();
  const { edicao } = await editar(servicos);
  await act(async () => edicao().mudar(comLoja('Nova')));
  expect(await servicos.rascunho.ler()).toBeNull();
});

it('produto digitado preserva o prazo e o novo entra escolhido no fim', () => {
  const base = rascunhoDaNota();
  const prazo = { meses: 12, estendida: null };
  const comPrazo = { ...base, itens: base.itens.map((i) => ({ ...i, prazo })) };
  expect(comPrimeiroProduto(comPrazo, { nome: 'TV' }).itens[0]).toMatchObject({
    nome: 'TV',
    prazo,
    escolhido: true,
  });
  expect(comNovoProduto(base, { nome: '  Capa  ' }).itens[3]).toMatchObject({
    nome: 'Capa',
    escolhido: true,
  });
});

it('falha de leitura oferece tentar de novo', async () => {
  const banco = rascunhoEmMemoria(rascunhoDaNota());
  const ler = jest.fn(banco.ler).mockRejectedValueOnce(new Error('disco'));
  function Leitura() {
    const atual = useEdicaoRascunho();
    return (
      <ComRascunho estado={atual.rascunho}>
        {(rascunho) => <Text>{rascunho.loja}</Text>}
      </ComRascunho>
    );
  }
  await desenhar(<Leitura />, servicosFalsos({ rascunho: { ...banco, ler } }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByText('Loja de teste')).toBeTruthy();
});

describe('anexos', () => {
  function Paginas() {
    const atual = useEdicaoRascunho();
    if (atual.rascunho.estado !== 'pronto' || atual.rascunho.valor === null) return null;
    return <AnexosDoRascunho anexos={atual.rascunho.valor.anexos} edicao={atual} />;
  }
  const abrir = async (guardar: () => Promise<Anexo>) => {
    const apagar = jest.fn(async () => undefined);
    const servicos = servicosFalsos({
      rascunho: rascunhoEmMemoria(rascunhoDaNota({ anexos: [anexo('velho')] })),
      anexos: { ...servicosFalsos().anexos, guardar, apagar },
    });
    await desenhar(<Paginas />, servicos);
    return { servicos, apagar };
  };

  it('junta o arquivo escolhido e tira o que a pessoa não quer', async () => {
    jest
      .mocked(escolherNota)
      .mockResolvedValue([
        { uri: 'file:///tmp/a.pdf', nome: 'a.pdf', mime: null, tamanhoBytes: null },
      ]);
    const { servicos, apagar } = await abrir(async () => anexo('novo'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Juntar foto ou PDF' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Tirar velho.pdf' }));
    await waitFor(() => expect(apagar).toHaveBeenCalledWith(anexo('velho')));
    expect((await servicos.rascunho.ler())?.anexos).toEqual([anexo('novo')]);
  });

  it('conta os arquivos guardados e abre o que a pessoa toca', async () => {
    await abrir(async () => anexo('novo'));
    expect(await screen.findByText('1 arquivo guardado')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'velho.pdf, Abrir' }));
    expect(abrirArquivo).toHaveBeenCalledWith('file:///teste/anexos/velho.pdf', 'application/pdf');
    jest.mocked(abrirArquivo).mockRejectedValueOnce(new ErroPorto('arquivo-ausente', 'x'));
    await fireEvent.press(screen.getByRole('button', { name: 'velho.pdf, Abrir' }));
    expect(await screen.findByText('Não deu para abrir este arquivo.')).toBeTruthy();
  });

  it.each([
    ['arquivo-grande', /passa de 25 MB/],
    ['arquivo-invalido', /Não conseguimos abrir este arquivo/],
    ['permissao-negada', /câmera está desligada/],
    ['sem-espaco', /Falta espaço/],
    ['armazenamento-falhou', /Não deu para juntar/],
  ] as const)('explica a falha %s', async (codigo, texto) => {
    jest.mocked(fotografarNota).mockRejectedValue(new ErroPorto(codigo, 'técnico'));
    const { servicos } = await abrir(async () => anexo('novo'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Fotografar outra página' }));
    expect(await screen.findByText(texto)).toBeTruthy();
    expect((await servicos.rascunho.ler())?.anexos).toHaveLength(1);
  });
});

it('descartar pede confirmação, apaga os arquivos e volta para a lista', async () => {
  const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const apagar = jest.fn(async () => undefined);
  const servicos = servicosFalsos({
    rascunho: rascunhoEmMemoria(rascunhoDaNota({ anexos: [anexo('foto')] })),
    anexos: { ...servicosFalsos().anexos, apagar },
  });
  const Tela = () => <DescartarRascunho edicao={useEdicaoRascunho()} />;
  await abrirTela(rotas.conferirCompra, Tela, servicos);
  await fireEvent.press(await screen.findByRole('button', { name: 'Descartar esta compra' }));
  expect(await servicos.rascunho.ler()).not.toBeNull();
  await act(async () => alerta.mock.calls[0]?.[2]?.[1]?.onPress?.());
  expect(await servicos.rascunho.ler()).toBeNull();
  expect(apagar).toHaveBeenCalledWith(anexo('foto'));
  expect(screen).toHavePathname(rotas.compras);
});
