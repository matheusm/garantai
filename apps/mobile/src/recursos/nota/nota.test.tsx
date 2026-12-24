import { ErroPorto, type Anexo } from '@app/core';
import { compraFicticia, comprasEmMemoria, produtoFicticio } from '@app/core/testes';
import { screen } from '@testing-library/react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { StyleSheet, type TextStyle } from 'react-native';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { compartilharArquivo } from '../compartilhar';
import {
  compartilharResumo,
  htmlDoResumo,
  NumeroGigante,
  principalPrimeiro,
  salvarNoAparelho,
  tamanhoDoNumero,
  trocarAnexo,
} from './index';

jest.mock('expo-router', () => ({ router: {} }));
jest.mock('expo-print');
jest.mock('../compartilhar');

const anexo = (mudancas: Partial<Anexo> = {}): Anexo => ({
  id: 'anexo-1',
  tipo: 'pdf',
  nome: 'nota.pdf',
  mime: 'application/pdf',
  tamanhoBytes: 10,
  caminho: 'anexos/anexo-1.pdf',
  criadoEm: '2026-02-06T12:00:00.000Z',
  ...mudancas,
});
const recebido = { uri: 'file:///x.jpg', nome: 'x.jpg', mime: 'image/jpeg', tamanhoBytes: 1 };

describe('número gigante', () => {
  const hero = { estilo: 'countdownHero', ampliacao: 1 } as const;

  it('usa o tamanho desenhado quando cabe e reduz quando não cabe', () => {
    expect(tamanhoDoNumero({ ...hero, algarismos: 2, larguraLivre: 246 })).toBe(120);
    const reduzido = tamanhoDoNumero({ ...hero, algarismos: 3, larguraLivre: 176 });
    expect(reduzido).toBeLessThan(120);
    expect(reduzido).toBeGreaterThanOrEqual(72);
  });

  it('só amplia até 1,2 vez', () => {
    expect(tamanhoDoNumero({ ...hero, ampliacao: 3, algarismos: 1, larguraLivre: 999 })).toBe(144);
  });

  it('desenha uma linha com a altura proporcional', async () => {
    await desenhar(
      <NumeroGigante valor={45} estilo="countdownFull" larguraLivre={342} ampliacao={1} />,
    );
    const texto = screen.getByText('45');
    expect(StyleSheet.flatten(texto.props.style)).toMatchObject({ fontSize: 220, lineHeight: 200 });
    expect(texto.props).toMatchObject({ numberOfLines: 1, allowFontScaling: false });
    // Sem esta folga, o espaço negativo corta a ponta do último algarismo.
    const estilo: TextStyle = StyleSheet.flatten(texto.props.style);
    const { letterSpacing = 0, paddingRight } = estilo;
    expect(letterSpacing).toBeLessThan(0);
    expect(paddingRight).toBeCloseTo(-letterSpacing);
  });
});

describe('resumo em PDF', () => {
  it('escapa todo texto que veio da nota ou da pessoa', () => {
    const html = htmlDoResumo(
      compraFicticia({
        loja: '<script>alert("1")</script>',
        produtos: [
          produtoFicticio({ nome: "<img src='x'> & cia", numeroSerie: '</table><b>9</b>' }),
        ],
      }),
    );
    expect(html).not.toMatch(/<script|<img|<b>/);
    expect(html).toContain('&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=&#39;x&#39;&gt; &amp; cia');
  });

  it('diz que não é a nota e omite o que falta', () => {
    const html = htmlDoResumo(
      compraFicticia({
        loja: null,
        totalCentavos: null,
        produtos: [produtoFicticio({ garantia: null })],
      }),
    );
    expect(html).toContain('Não é a nota fiscal');
    expect(html).toContain('R$ 100,00');
    expect(html).not.toMatch(/Loja<|Total da nota|Garantia até|Número de série|null/);
  });

  it('gera o arquivo e abre o compartilhamento', async () => {
    const gerado = { uri: 'file:///resumo.pdf', numberOfPages: 1 };
    jest.mocked(Print.printToFileAsync).mockResolvedValue(gerado);
    await compartilharResumo(compraFicticia());
    expect(compartilharArquivo).toHaveBeenCalledWith('file:///resumo.pdf', 'application/pdf');
  });
});

it('mostra o PDF antes da foto e do XML', () => {
  const lista = [
    anexo({ id: 'x', tipo: 'xml' }),
    anexo({ id: 'f', tipo: 'foto' }),
    anexo({ id: 'p' }),
  ];
  expect(principalPrimeiro(lista).map(({ id }) => id)).toEqual(['p', 'f', 'x']);
});

describe('salvar no aparelho', () => {
  const pasta = new Directory(Paths.document, 'escolhida');
  const original = new File(Paths.document, 'anexo-1.pdf');
  const escolher = jest.spyOn(Directory, 'pickDirectoryAsync');

  beforeAll(async () => {
    pasta.create();
    original.create();
    await original.write('conteudo');
  });

  it('copia com um nome reconhecível, troca a cópia anterior e não deixa sobra', async () => {
    escolher.mockResolvedValue(pasta);
    expect(await salvarNoAparelho(compraFicticia(), anexo(), original.uri)).toBe(true);
    expect(await salvarNoAparelho(compraFicticia(), anexo(), original.uri)).toBe(true);
    expect(pasta.list().map(({ name }) => name)).toEqual(['nota-2026-02-06-anexo1.pdf']);
    expect(new File(Paths.cache, 'nota-2026-02-06-anexo1.pdf').exists).toBe(false);
    expect(original.exists).toBe(true);
  });

  it.each(['ERR_FILE_PICKING_CANCELLED', 'ERR_PICKER_CANCELLED'])(
    'desistir (%s) não é erro',
    async (code) => {
      escolher.mockRejectedValue(Object.assign(new Error('cancelado'), { code }));
      expect(await salvarNoAparelho(compraFicticia(), anexo(), original.uri)).toBe(false);
    },
  );

  it('repassa a falha de verdade', async () => {
    escolher.mockRejectedValue(new Error('disco'));
    await expect(salvarNoAparelho(compraFicticia(), anexo(), original.uri)).rejects.toThrow();
  });
});

describe('trocar arquivo', () => {
  const novo = anexo({ id: 'anexo-2', tipo: 'foto', caminho: 'anexos/anexo-2.jpg' });
  const compra = compraFicticia({ anexos: [anexo()] });

  function preparar(salvar?: () => Promise<void>) {
    const apagar = jest.fn().mockResolvedValue(undefined);
    const base = servicosFalsos();
    const servicos = servicosFalsos({
      anexos: { ...base.anexos, guardar: async () => novo, apagar },
      compras: { ...comprasEmMemoria([compra]), ...(salvar && { salvar }) },
    });
    return { servicos, apagar };
  }

  it('grava o novo e só então apaga o antigo', async () => {
    const { servicos, apagar } = preparar();
    await trocarAnexo(servicos, compra, anexo(), recebido);
    expect((await servicos.compras.buscar('compra-1'))?.anexos).toEqual([novo]);
    expect(apagar.mock.calls).toEqual([[anexo()]]);
  });

  it('junta mais um sem apagar nada', async () => {
    const { servicos, apagar } = preparar();
    await trocarAnexo(servicos, compra, null, recebido);
    expect((await servicos.compras.buscar('compra-1'))?.anexos).toHaveLength(2);
    expect(apagar).not.toHaveBeenCalled();
  });

  it('se a gravação falhar, apaga o novo e mantém o antigo', async () => {
    const { servicos, apagar } = preparar(() =>
      Promise.reject(new ErroPorto('sem-espaco', 'teste')),
    );
    await expect(trocarAnexo(servicos, compra, anexo(), recebido)).rejects.toMatchObject({
      codigo: 'sem-espaco',
    });
    expect(apagar.mock.calls).toEqual([[novo]]);
  });
});
