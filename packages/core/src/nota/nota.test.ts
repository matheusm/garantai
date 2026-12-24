import { describe, expect, it } from 'vitest';
import { formatarChave, lerChave } from './chave';
import { cnpjValido, formatarCnpj } from './cnpj';
import { digitoModulo11 } from './modulo11';
import { lerCodigo, urlTrazComprador } from './qrCode';

const NFCE = '35261199999999000191650010000000011000000017';
const NFE = '35261199999999000191550010000000011000000014';

/** Monta uma chave válida a partir das 43 primeiras posições. */
const comDigito = (base: string): string => base + String(digitoModulo11(base));
const CONTINGENCIA = comDigito('3526119999999900019165001000000001900000001');
const ALFANUMERICA = comDigito('35261112ABC34501DE3565001000000001100000001');

describe('chave de acesso', () => {
  // Chaves fictícias publicadas pela FiscalAPI para homologação.
  it.each([
    NFCE,
    '35261199999999000272650010000000011000000010',
    '35261199999999000353650010000000011000000012',
    '35261199999999000434650010000000011000000015',
    '35261199999999000515650010000000011000000018',
    NFE,
  ])('aceita %s', (chave) => expect(lerChave(chave).ok).toBe(true));

  it('extrai os dados', () => {
    expect(lerChave(NFCE)).toEqual({
      ok: true,
      valor: {
        chave: NFCE,
        uf: 'SP',
        ano: 2026,
        mes: 11,
        documentoEmitente: '99999999000191',
        tipo: 'nfce',
        modelo: '65',
        contingencia: false,
      },
    });
    expect(lerChave(NFE)).toMatchObject({ valor: { tipo: 'nfe' } });
    expect(lerChave(CONTINGENCIA)).toMatchObject({ valor: { contingencia: true } });
  });

  it('aceita espaços, pontos e minúsculas', () => {
    expect(lerChave(formatarChave(NFCE))).toMatchObject({ ok: true });
    expect(lerChave(ALFANUMERICA.toLowerCase())).toMatchObject({
      valor: { chave: ALFANUMERICA, documentoEmitente: '12ABC34501DE35' },
    });
  });

  it('explica cada erro', () => {
    const erro = (texto: string) => lerChave(texto);
    expect(erro('  ')).toEqual({ ok: false, erro: 'vazia' });
    expect(erro(NFCE.slice(1))).toEqual({ ok: false, erro: 'tamanho' });
    expect(erro(`A${NFCE.slice(1)}`)).toEqual({ ok: false, erro: 'formato' });
    expect(erro(`${NFCE.slice(0, 43)}A`)).toEqual({ ok: false, erro: 'formato' });
    expect(erro(`99${NFCE.slice(2)}`)).toEqual({ ok: false, erro: 'estado' });
    expect(erro(`352613${NFCE.slice(6)}`)).toEqual({ ok: false, erro: 'mes' });
    expect(erro(`${NFCE.slice(0, 43)}8`)).toEqual({ ok: false, erro: 'digito-verificador' });
  });

  it('percebe um número trocado em qualquer posição do meio', () => {
    for (let i = 6; i < 43; i++) {
      const outro = NFCE.charAt(i) === '5' ? '6' : '5';
      expect(lerChave(NFCE.slice(0, i) + outro + NFCE.slice(i + 1)).ok).toBe(false);
    }
  });

  it('separa em grupos de quatro', () => {
    expect(formatarChave(NFCE)).toBe('3526 1199 9999 9900 0191 6500 1000 0000 0110 0000 0017');
  });
});

describe('CNPJ', () => {
  it('confere o exemplo alfanumérico da Receita e números antigos', () => {
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12.345.678/0001-95')).toBe(true);
    expect(cnpjValido('99999999000191')).toBe(true);
  });

  it.each(['12.ABC.345/01DE-36', '00000000000000', '123', '12ABC34501DEA5'])('recusa %s', (texto) =>
    expect(cnpjValido(texto)).toBe(false),
  );

  it('formata', () => {
    expect(formatarCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35');
    expect(formatarCnpj('123')).toBe('123');
  });
});

describe('QR Code', () => {
  const SITE = 'https://www.nfce.fazenda.sp.gov.br/qrcode';

  it('lê a versão 3 e guarda o endereço sem mexer', () => {
    const url = `${SITE}?p=${NFCE}%7C3%7C1`;
    expect(lerCodigo(` ${url}\n`)).toMatchObject({
      ok: true,
      valor: {
        nota: { chave: NFCE },
        urlQr: url,
        siteOficial: true,
        homologacao: false,
        dataEmissao: null,
        totalCentavos: null,
      },
    });
  });

  it('lê a versão 2 e o ambiente de teste', () => {
    expect(lerCodigo(`${SITE}?p=${NFCE}|2|2|1|ABCDEF`)).toMatchObject({
      valor: { homologacao: true, dataEmissao: null },
    });
  });

  it.each([
    `${CONTINGENCIA}|2|1|05|85.18|digest|1|HASH`,
    `${CONTINGENCIA}|3|1|05|85.18|||assinatura`,
  ])('tira dia e total da contingência', (p) => {
    expect(lerCodigo(`${SITE}?p=${p}`)).toMatchObject({
      valor: { dataEmissao: '2026-11-05', totalCentavos: 8518 },
    });
  });

  it.each([
    [`?chNFe=${NFCE}&nVersao=100&cDest=99999999000191&vNF=1.00`, true],
    [`?chNFe=${NFCE}&nVersao=100&cDest=&vNF=1.00`, false],
    [`?p=${CONTINGENCIA}|3|1|05|85.18|2|00000000000|assinatura`, true],
    [`?p=${CONTINGENCIA}%7C3%7C1%7C05%7C85.18%7C1%7C99999999000191%7Cassinatura`, true],
    [`?p=${CONTINGENCIA}|3|1|05|85.18|||assinatura`, false],
    // Na versão 2, o sétimo campo é o número do código de segurança da loja.
    [`?p=${CONTINGENCIA}|2|1|05|85.18|digest|1|HASH`, false],
    [`?p=${NFCE}|3|1`, false],
    ['', false],
  ])('percebe o documento do comprador no endereço %s', (consulta, esperado) => {
    expect(urlTrazComprador(SITE + consulta)).toBe(esperado);
  });

  it('lê a versão 1 com o exemplo da nota técnica', () => {
    const url =
      'https://www.sefaz.rs.gov.br/NFCE/NFCECOM.aspx?chNFe=43150108287693000157651010000000971000001251&nVersao=100&tpAmb=2&cDest=99999999000191&dhEmi=323031352d30312d32305431373a30303a34392d30323a3030&vNF=1.00&vICMS=0.00';
    expect(lerCodigo(url)).toMatchObject({
      valor: {
        nota: { uf: 'RS', tipo: 'nfce' },
        homologacao: true,
        dataEmissao: '2015-01-20',
        totalCentavos: 100,
      },
    });
  });

  it('aceita só a chave, como no código de barras', () => {
    expect(lerCodigo(NFE)).toMatchObject({ valor: { urlQr: null, nota: { tipo: 'nfe' } } });
  });

  it('tira a chave do QR do cupom SAT e do código com prefixo', () => {
    const sat = comDigito('3525119999999900019159000000001000000100000');
    for (const texto of [`${sat}|20251105101112|85.18||ASSINATURA==`, `CFe${sat}`]) {
      expect(lerCodigo(texto)).toMatchObject({
        valor: { nota: { chave: sat, tipo: 'cfe-sat' }, urlQr: null, totalCentavos: null },
      });
    }
  });

  it('não confia em endereço que só parece do governo', () => {
    for (const host of [
      'sefaz.gov.br.exemplo.com',
      'sefaz.gov.br@exemplo.com',
      'exemplo.com\\.gov.br',
      'exemplo.com\\@nfce.fazenda.sp.gov.br',
      'exemplo.com%2f.gov.br',
      'exemplo.com',
    ]) {
      expect(lerCodigo(`https://${host}/?p=${NFCE}|3|1`)).toMatchObject({
        valor: { siteOficial: false },
      });
    }
  });

  it('recusa link sem chave, chave errada e texto qualquer', () => {
    expect(lerCodigo('https://exemplo.com/')).toEqual({ ok: false, erro: 'link-sem-chave' });
    expect(lerCodigo('https://exemplo.com/?p=')).toEqual({ ok: false, erro: 'link-sem-chave' });
    expect(lerCodigo(`${SITE}?p=123|3|1`)).toEqual({ ok: false, erro: 'tamanho' });
    expect(lerCodigo('https://exemplo.com/?p=%E0%A4%A')).toMatchObject({ ok: false });
    expect(lerCodigo('javascript:alert(1)')).toMatchObject({ ok: false });
  });
});
