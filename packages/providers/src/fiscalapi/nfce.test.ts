import { describe, expect, it } from 'vitest';
import {
  CHAVE_NFCE,
  consulta,
  CREDENCIAL,
  NOTA_NFCE,
  preparar,
  respostaNfce,
  SITUACAO,
} from './respostasSimuladas';

const consultar = (corpo: unknown, segredo = CREDENCIAL.segredo, headers = {}) =>
  preparar(corpo, 200, headers).provedor.consultar(consulta(CHAVE_NFCE), { segredo, via: null });
const comNota = (mudancas: Readonly<Record<string, unknown>>) =>
  respostaNfce({ nota: { ...NOTA_NFCE, ...mudancas } });

describe('NFC-e com resposta simulada', () => {
  it('envia só a chave, uma vez, com o segredo no cabeçalho', async () => {
    const { chamadas, provedor } = preparar(respostaNfce());
    await provedor.consultar(consulta(CHAVE_NFCE), { segredo: ' fapi_exemplo\n', via: null });
    expect(chamadas).toHaveLength(1);
    const [url, opcoes] = chamadas[0]!;
    expect(url).toBe('https://api.fiscalapi.com.br/api/consultar-nfce');
    expect(opcoes.method).toBe('POST');
    expect(opcoes.headers['X-API-Key']).toBe('fapi_exemplo');
    expect(JSON.parse(opcoes.body!)).toEqual({ chave: CHAVE_NFCE });
  });

  it('traduz a nota sem levar dados do consumidor', async () => {
    const r = await consultar(comNota({ consumidor: { nome: 'PESSOA FICTICIA' } }));
    expect(r).toEqual({
      ok: true,
      valor: {
        provedor: 'fiscalapi',
        loja: 'EMPRESA DE HOMOLOGACAO 0191 LTDA',
        cnpj: '99999999000191',
        dataEmissao: '2026-11-15',
        totalCentavos: 2590,
        itens: [
          {
            nome: 'PRODUTO DE HOMOLOGACAO 1',
            quantidade: 1,
            valorUnitarioCentavos: 2590,
            totalCentavos: 2590,
          },
        ],
        alertas: [],
      },
    });
  });

  it('guarda o dia escrito na nota, sem passar para UTC', async () => {
    expect(await consultar(comNota({ emissao: '2026-11-15T23:50:00-03:00' }))).toMatchObject({
      valor: { dataEmissao: '2026-11-15' },
    });
  });

  it('aceita quantidade fracionada e soma diferente do total', async () => {
    const itens = [
      { descricao: 'CABO', quantidade: 1.234, valor_unitario: 10, valor_total: 12.34 },
      { descricao: 'FIO', quantidade: '1.234', valor_unitario: '1.005', valor_total: '1.24' },
    ];
    expect(await consultar(comNota({ itens, desconto: 2 }))).toMatchObject({
      valor: {
        totalCentavos: 2590,
        itens: [
          { quantidade: 1.234, totalCentavos: 1234 },
          { quantidade: 1.234, valorUnitarioCentavos: 101, totalCentavos: 124 },
        ],
        alertas: [],
      },
    });
  });

  it.each([
    ['sem data', { emissao: null }, { dataEmissao: null }],
    ['sem itens', { itens: [] }, { itens: [] }],
    ['itens fora do formato', { itens: 'x' }, { itens: [] }],
    ['total negativo', { valor_total: -1 }, { totalCentavos: null }],
    ['sem emitente', { emitente: null }, { loja: null, cnpj: null }],
    ['item sem nome', { itens: [...NOTA_NFCE.itens, { valor_total: 5 }] }, { loja: /EMPRESA/ }],
  ])('avisa quando a nota vem %s', async (_caso, mudancas, esperado) => {
    const r = await consultar(comNota(mudancas));
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(r.valor.alertas).toEqual(['incompleta']);
    for (const [nome, valor] of Object.entries(esperado)) {
      const lido = r.valor[nome as keyof typeof r.valor];
      if (valor instanceof RegExp) expect(lido).toMatch(valor);
      else expect(lido).toEqual(valor);
    }
  });

  it('avisa nota cancelada, pelo código ou pela data', async () => {
    for (const situacao of [
      { ...SITUACAO, codigo: 'cancelada' },
      { ...SITUACAO, codigo: 'nova-situacao', cancelada_em: '2026-11-16T10:00:00-03:00' },
    ]) {
      expect(await consultar(respostaNfce({ situacao }))).toMatchObject({
        valor: { alertas: ['cancelada'] },
      });
    }
  });

  it('situação desconhecida ou ausente não passa por autorizada', async () => {
    for (const situacao of [{ ...SITUACAO, codigo: 'desconhecida' }, null]) {
      expect(await consultar(respostaNfce({ situacao }))).toMatchObject({
        valor: { alertas: ['situacao-nao-confirmada'] },
      });
    }
  });

  it('marca como fictícia pela chave de teste ou pelo cabeçalho', async () => {
    const ficticia = { valor: { alertas: ['ficticia'] } };
    expect(await consultar(respostaNfce(), 'fapi_test_exemplo')).toMatchObject(ficticia);
    expect(
      await consultar(respostaNfce(), 'fapi_exemplo', { 'X-FiscalAPI-Ambiente': 'homologacao' }),
    ).toMatchObject(ficticia);
    expect(
      await consultar(respostaNfce(), 'fapi_exemplo', { 'X-FiscalAPI-Ambiente': 'producao' }),
    ).toMatchObject({ valor: { alertas: [] } });
  });

  it.each([
    ['nao_encontrado', 'nota-nao-encontrada', false],
    ['uf_indisponivel', 'estado-indisponivel', false],
    ['erro', 'sefaz-indisponivel', true],
  ])('status "%s" não cobra e vira %s', async (status, codigo, podeRepetir) => {
    const corpo = respostaNfce({ status, nota: null, mensagem: 'texto do provedor' });
    const esperado = { codigo, codigoOrigem: status, podeRepetir, foiCobrada: false };
    expect(await consultar(corpo)).toMatchObject({ ok: false, erro: esperado });
    expect(await consultar({ ...corpo, creditos_cobrados: undefined })).toMatchObject({
      erro: esperado,
    });
  });

  it('não chama de encontrada uma nota denegada', async () => {
    const situacao = { ...SITUACAO, codigo: 'denegada' };
    expect(await consultar(respostaNfce({ situacao, creditos_cobrados: 2 }))).toMatchObject({
      erro: { codigo: 'nota-nao-encontrada', codigoOrigem: 'denegada', foiCobrada: true },
    });
  });

  it.each([
    ['status novo', { status: 'texto livre' }, 'desconhecido', 'status-desconhecido'],
    ['sem status', { status: undefined }, 'resposta-inesperada', 'sem-status'],
    ['ok sem nota', { nota: null }, 'resposta-inesperada', 'sem-nota'],
    ['nota vazia', { nota: {} }, 'resposta-inesperada', 'nota-vazia'],
    [
      'nota de outra chave',
      { nota: { ...NOTA_NFCE, chave: '35261199999999000272650010000000011000000010' } },
      'resposta-inesperada',
      'chave-diferente',
    ],
  ])('recusa %s e diz que cobrou', async (_caso, mudancas, codigo, codigoOrigem) => {
    expect(await consultar(respostaNfce({ creditos_cobrados: 1, ...mudancas }))).toMatchObject({
      ok: false,
      erro: { codigo, codigoOrigem, foiCobrada: true },
    });
  });

  it.each(['', '<html></html>', 'null', '[]'])('recusa corpo "%s" com HTTP 200', async (corpo) => {
    expect(await consultar(corpo)).toMatchObject({
      erro: { codigo: 'resposta-inesperada', foiCobrada: null },
    });
  });
});
