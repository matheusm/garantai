import { describe, expect, it } from 'vitest';
import {
  CHAVE_NFCE,
  CHAVE_NFE,
  consulta,
  CREDENCIAL,
  DET,
  EMIT,
  infNfe,
  preparar,
  respostaNfe,
  xmlNfe,
} from './respostasSimuladas';
import { TAMANHO_MAXIMO_XML } from './xml';

const consultar = (corpo: unknown) =>
  preparar(corpo).provedor.consultar(consulta(CHAVE_NFE), CREDENCIAL);
const comXml = (xml: unknown) => consultar(respostaNfe({ xml }));
const comNome = (nome: string) =>
  comXml(xmlNfe(infNfe(DET.replace('CAFETEIRA &amp; FILTRO 110V', nome))));

describe('NF-e com XML simulado, de mapa não verificado', () => {
  it('usa a rota sem certificado e envia só a chave', async () => {
    const { chamadas, provedor } = preparar(respostaNfe());
    await provedor.consultar(consulta(CHAVE_NFE), CREDENCIAL);
    const [url, opcoes] = chamadas[0]!;
    expect(url).toBe('https://api.fiscalapi.com.br/api/consultar-nfe-xml-sem-certificado');
    expect(JSON.parse(opcoes.body!)).toEqual({ chave: CHAVE_NFE });
  });

  it('lê loja, dia, itens e o total a pagar', async () => {
    expect(await consultar(respostaNfe())).toEqual({
      ok: true,
      valor: {
        provedor: 'fiscalapi',
        loja: 'LOJA FICTICIA LTDA',
        cnpj: '99999999000191',
        dataEmissao: '2026-11-15',
        totalCentavos: 44990,
        itens: [
          {
            nome: 'CAFETEIRA & FILTRO 110V',
            quantidade: 1,
            valorUnitarioCentavos: 45990,
            totalCentavos: 45990,
          },
        ],
        alertas: ['situacao-nao-confirmada'],
      },
    });
  });

  it('aceita raiz NFe, prefixo de namespace e outra ordem', async () => {
    const reta = await comXml(xmlNfe());
    expect(await comXml(`<NFe>${infNfe()}</NFe>`)).toEqual(reta);
    const comPrefixo = xmlNfe().replace(/<(\/?)([a-zA-Z])/g, '<$1n:$2');
    expect(await comXml(comPrefixo)).toEqual(reta);
    const trocada = infNfe('', '').replace('</infNFe>', `${DET}${EMIT}</infNFe>`);
    expect(await comXml(xmlNfe(trocada))).toEqual(reta);
  });

  it('lê vários itens, com quantidade de três casas e nome só com números', async () => {
    const outro =
      '<det><prod><xProd>007</xProd><qCom>1.234</qCom><vUnCom>2</vUnCom><vProd>2.47</vProd></prod></det>';
    expect(await comXml(xmlNfe(infNfe(DET + outro)))).toMatchObject({
      valor: { itens: [{ quantidade: 1 }, { nome: '007', quantidade: 1.234, totalCentavos: 247 }] },
    });
  });

  it('troca só as entidades básicas, uma vez', async () => {
    const casos = [
      ['TV 32&quot; &#38; CABO', 'TV 32" & CABO'],
      ['A &amp;lt;B&amp;gt;', 'A &lt;B&gt;'],
      ['CAF&#xC9; &#0;&#x110000;1', 'CAFÉ 1'],
      ['A &nbsp; B', 'A &nbsp; B'],
    ] as const;
    for (const [entrada, nome] of casos) {
      expect(await comNome(entrada)).toMatchObject({ valor: { itens: [{ nome }] } });
    }
  });

  it('não guarda CPF de emitente pessoa física', async () => {
    const emit = '<emit><CPF>00000000000</CPF><xFant>BANCA FICTICIA</xFant></emit>';
    const r = await comXml(xmlNfe(infNfe(DET, emit)));
    expect(r).toMatchObject({
      valor: { loja: 'BANCA FICTICIA', cnpj: null, alertas: ['situacao-nao-confirmada'] },
    });
    expect(JSON.stringify(r)).not.toContain('00000000000');
  });

  it('avisa nota de homologação e nota sem itens', async () => {
    expect(await comXml(xmlNfe(infNfe('', EMIT, '2')))).toMatchObject({
      valor: { itens: [], alertas: ['situacao-nao-confirmada', 'ficticia', 'incompleta'] },
    });
  });

  it.each([
    ['cortado', xmlNfe().slice(0, -30)],
    ['de outra raiz', '<resNFe><xNome>LOJA</xNome></resNFe>'],
    ['vazio', ''],
    ['que não é XML', 'erro interno'],
    ['fundo demais', xmlNfe('<a>'.repeat(60) + '</a>'.repeat(60) + infNfe())],
    ['grande demais', xmlNfe(infNfe() + ' '.repeat(TAMANHO_MAXIMO_XML))],
    [
      'com entidade própria',
      xmlNfe().replace('<nfeProc', '<!DOCTYPE n [<!ENTITY x SYSTEM "file:///x">]><nfeProc'),
    ],
  ])('recusa XML %s', async (_caso, xml) => {
    expect(await comXml(xml)).toMatchObject({
      ok: false,
      erro: { codigo: 'resposta-inesperada', codigoOrigem: 'xml-ilegivel', foiCobrada: true },
    });
  });

  it('recusa nota sem XML, vazia ou de outra chave', async () => {
    const origem = async (resultado: Readonly<Record<string, unknown>>) => {
      const r = await consultar(respostaNfe(resultado));
      return r.ok ? null : r.erro.codigoOrigem;
    };
    expect(await origem({ xml: null })).toBe('sem-xml');
    expect(await origem({ xml: xmlNfe('<infNFe><ide/></infNFe>') })).toBe('nota-vazia');
    expect(await origem({ chave: CHAVE_NFCE })).toBe('chave-diferente');
    // O próprio XML diz de qual nota é, mesmo que a resposta não repita a chave.
    const comId = (id: string) => xmlNfe().replace('<infNFe ', `<infNFe Id="${id}" `);
    expect(await origem({ chave: null, xml: comId(`NFe${CHAVE_NFCE}`) })).toBe('chave-diferente');
    expect(await origem({ chave: null, xml: comId(`NFe${CHAVE_NFE}`) })).toBeNull();
    expect(await origem({ chave: null, xml: comId('NFe3526') })).toBeNull();
    expect(await origem({ status: 'novo' })).toBe('status-desconhecido');
  });

  it('avisa quando o CNPJ ou o mês do XML não bate com a chave pedida', async () => {
    for (const [de, para] of [
      ['99999999000191', '99999999000272'],
      ['2026-11-15T', '2026-10-15T'],
    ] as const) {
      expect(await comXml(xmlNfe().replace(de, para))).toMatchObject({
        ok: true,
        valor: { alertas: ['dados-divergentes', 'situacao-nao-confirmada'] },
      });
    }
  });

  it('nota não encontrada informa a cobrança como veio, ou "não sei"', async () => {
    const corpo = (creditos: number | null) =>
      respostaNfe({ status: 'nao_encontrado', xml: null }, creditos);
    for (const [creditos, foiCobrada] of [
      [3, true],
      [0, false],
      [null, null],
    ] as const) {
      expect(await consultar(corpo(creditos))).toMatchObject({
        erro: { codigo: 'nota-nao-encontrada', podeRepetir: false, foiCobrada },
      });
    }
  });

  it('status "erro" não cobra; lista vazia é resposta inesperada', async () => {
    expect(await consultar(respostaNfe({ status: 'erro', xml: null }, null))).toMatchObject({
      erro: { codigo: 'sefaz-indisponivel', podeRepetir: true, foiCobrada: false },
    });
    expect(await consultar({ ...respostaNfe(), resultados: [] })).toMatchObject({
      erro: { codigo: 'resposta-inesperada' },
    });
  });
});
