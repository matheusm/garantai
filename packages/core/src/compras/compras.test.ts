import { describe, expect, it } from 'vitest';
import { LIMITE_TEXTO } from '../comum/texto';
import { dataCivil as d } from '../datas/dataCivil';
import { lerCodigo } from '../nota/qrCode';
import type { NotaConsultada } from '../portos/provedorNota';
import { compraFicticia, produtoFicticio } from '../testes';
import { acharProduto, organizarProdutos, tirarProduto, trocarProduto } from './organizar';
import {
  compraDoRascunho,
  errosDoRascunho,
  novoRascunho,
  preencherComCodigo,
  preencherComNota,
  type ItemRascunho,
  type Rascunho,
} from './rascunho';

const AGORA = new Date(2026, 11, 24, 12);
const item = (mudancas: Partial<ItemRascunho> = {}): ItemRascunho => ({
  nome: 'Geladeira',
  quantidade: 1,
  valorCentavos: 100,
  escolhido: true,
  prazo: { meses: 12, estendida: null },
  ...mudancas,
});
const rascunho = (mudancas: Partial<Rascunho> = {}): Rascunho => ({
  ...novoRascunho('r', 'manual', AGORA),
  dataCompra: d('2026-12-01'),
  itens: [item()],
  ...mudancas,
});

describe('rascunho', () => {
  it('vira compra só com os produtos escolhidos', () => {
    let n = 0;
    const r = compraDoRascunho(
      rascunho({ itens: [item({ nome: '  TV  4K ' }), item({ escolhido: false })] }),
      { agora: AGORA, novoId: () => `id${++n}` },
    );
    expect(r).toMatchObject({
      ok: true,
      valor: {
        id: 'r',
        produtos: [
          { id: 'id1', nome: 'TV 4K', garantia: { id: 'id2', inicio: '2026-12-01', meses: 12 } },
        ],
      },
    });
    expect(r.ok && r.valor.produtos).toHaveLength(1);
  });

  it('lista tudo o que falta', () => {
    const hoje = d('2026-12-24');
    expect(errosDoRascunho(rascunho({ dataCompra: null, itens: [] }), hoje)).toEqual([
      'falta-data',
      'falta-produto',
    ]);
    expect(
      errosDoRascunho(
        rascunho({
          dataCompra: d('2026-12-25'),
          itens: [
            item({
              nome: ' ',
              prazo: { meses: 12, estendida: { tipo: 'meses', meses: 0 } },
            }),
          ],
        }),
        hoje,
      ),
    ).toEqual(['data-no-futuro', 'produto-sem-nome', 'meses-invalidos']);
    expect(errosDoRascunho(rascunho({ itens: [item({ prazo: null })] }), hoje)).toEqual([]);
  });

  it('a garantia começa na entrega, quando ela foi em outro dia', () => {
    const prazo = { meses: 12, estendida: null };
    const comEntrega = (recebidoEm: string) =>
      rascunho({
        dataCompra: d('2026-12-01'),
        recebidoEm: d(recebidoEm),
        itens: [item({ prazo })],
      });
    const contexto = { agora: new Date(2026, 11, 24, 12), novoId: () => 'id' };
    expect(compraDoRascunho(comEntrega('2026-12-10'), contexto)).toMatchObject({
      valor: { dataCompra: '2026-12-01', produtos: [{ garantia: { inicio: '2026-12-10' } }] },
    });
    for (const errada of ['2026-11-30', '2026-12-25']) {
      expect(compraDoRascunho(comEntrega(errada), contexto)).toEqual({
        ok: false,
        erro: ['entrega-invalida'],
      });
    }
    // Rascunho gravado por uma versão sem este campo.
    const antigo: Partial<Rascunho> = comEntrega('2026-12-10');
    Reflect.deleteProperty(antigo, 'recebidoEm');
    expect(compraDoRascunho(antigo as Rascunho, contexto)).toMatchObject({
      valor: { produtos: [{ garantia: { inicio: '2026-12-01' } }] },
    });
  });

  it('corta o texto do provedor no limite que o backup aceita', () => {
    const nota: NotaConsultada = {
      provedor: 'nfparse',
      loja: 'L'.repeat(LIMITE_TEXTO + 1),
      cnpj: null,
      dataEmissao: null,
      totalCentavos: null,
      itens: [
        {
          nome: `${'A'.repeat(LIMITE_TEXTO - 1)}\u{1F4FA}`,
          quantidade: 1,
          valorUnitarioCentavos: null,
          totalCentavos: 5,
        },
      ],
      alertas: [],
    };
    const { loja, itens } = preencherComNota(rascunho(), nota);
    expect(loja).toHaveLength(LIMITE_TEXTO);
    expect(itens[0]?.nome).toBe('A'.repeat(LIMITE_TEXTO - 1));
  });

  it('aproveita o código sem internet', () => {
    const codigo = lerCodigo('35261199999999000191650010000000011000000017');
    if (!codigo.ok) throw new Error(codigo.erro);
    expect(preencherComCodigo(rascunho(), codigo.valor)).toMatchObject({
      cnpjLoja: '99999999000191',
      dataCompra: '2026-12-01',
      urlNota: null,
    });
  });

  it('leva os alertas até a conferência', () => {
    const codigo = lerCodigo(
      'https://www.nfce.fazenda.sp.gov.br/qrcode?p=35261199999999000191650010000000011000000017|3|2',
    );
    if (!codigo.ok) throw new Error(codigo.erro);
    const lido = preencherComCodigo(rascunho(), codigo.valor);
    expect(lido.alertas).toEqual(['ficticia']);
    const nota: NotaConsultada = {
      provedor: 'fiscalapi',
      loja: null,
      cnpj: null,
      dataEmissao: null,
      totalCentavos: null,
      itens: [],
      alertas: ['cancelada', 'ficticia'],
    };
    expect(preencherComNota(lido, nota).alertas).toEqual(['ficticia', 'cancelada']);
  });

  it('não apaga dados quando o provedor devolve campo vazio', () => {
    const nota: NotaConsultada = {
      provedor: 'nfparse',
      loja: 'Loja',
      cnpj: null,
      dataEmissao: null,
      totalCentavos: null,
      itens: [{ nome: 'A', quantidade: null, valorUnitarioCentavos: null, totalCentavos: 5 }],
      alertas: [],
    };
    const cheio = rascunho({ cnpjLoja: '99999999000191' });
    expect(preencherComNota(cheio, nota)).toMatchObject({
      loja: 'Loja',
      cnpjLoja: '99999999000191',
      dataCompra: '2026-12-01',
      itens: [{ nome: 'A', quantidade: 1, escolhido: true }],
    });
    expect(preencherComNota(cheio, { ...nota, itens: [] }).itens).toEqual(cheio.itens);
  });
});

describe('lista', () => {
  const com = (id: string, inicio: string | null) =>
    produtoFicticio({
      id,
      garantia:
        inicio === null ? null : { id: `g${id}`, inicio: d(inicio), meses: 12, estendida: null },
    });
  const compra = compraFicticia({
    produtos: [
      com('velha', '2024-01-01'),
      com('longe', '2026-11-28'),
      com('sem', null),
      com('perto', '2026-02-06'),
      com('vencida', '2025-10-03'),
      com('meio', '2026-08-14'),
    ],
  });

  it('destaca a primeira a vencer e ordena o resto', () => {
    const { destaque, lista } = organizarProdutos([compra], d('2026-12-24'));
    expect(destaque?.produto.id).toBe('perto');
    expect(lista.map(({ produto }) => produto.id)).toEqual([
      'meio',
      'longe',
      'sem',
      'vencida',
      'velha',
    ]);
  });

  it('fica sem destaque quando tudo venceu ou está vazio', () => {
    expect(organizarProdutos([], d('2026-12-24'))).toEqual({ destaque: null, lista: [] });
    expect(organizarProdutos([compra], d('2030-01-01')).destaque).toBeNull();
  });

  it('tira um produto e mantém os outros, a nota e o total', () => {
    const [velha, ...outros] = compra.produtos;
    const menor = tirarProduto(compra, velha!.id, AGORA);
    expect(menor).toEqual({ ...compra, produtos: outros, atualizadaEm: AGORA.toISOString() });
    const deUm = compraFicticia();
    expect(tirarProduto(deUm, 'produto-1', AGORA)).toBe(deUm);
  });

  it('acha e troca um produto sem mudar o original', () => {
    const achado = acharProduto([compra], 'meio');
    if (!achado) throw new Error('produto não achado');
    const nova = trocarProduto(compra, { ...achado.produto, numeroSerie: 'S1' }, AGORA);
    expect(acharProduto([nova], 'meio')?.produto.numeroSerie).toBe('S1');
    expect(achado.produto.numeroSerie).toBeNull();
    expect(acharProduto([compra], 'x')).toBeNull();
  });
});
