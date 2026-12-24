import type { NotaConsultada } from '@app/core';
import { describe, expect, it } from 'vitest';
import { lerNfce } from './nfce';
import { lerNfe } from './nfe';
import { ehDeOutraNota, montarNota } from './nota';
import { NFCE, nfce, NFE, nfe, nfeResumida, OUTRA_NFCE, produtoNfce } from './testes/exemplos';

const deNfce = (mudancas: object = {}): NotaConsultada | null =>
  montarNota(lerNfce({ ...nfce, ...mudancas }).nota);
const deNfe = (mudancas: object = {}): NotaConsultada | null =>
  montarNota(lerNfe({ ...nfe, ...mudancas }).nota);

describe('NFC-e (respostas simuladas)', () => {
  it('traduz o exemplo publicado, sem dados do consumidor', () => {
    const nota = deNfce();
    expect(nota).toEqual({
      provedor: 'infosimples',
      loja: 'Exemplo de Nome',
      cnpj: '99999999000191',
      dataEmissao: '2026-11-05',
      totalCentavos: 3750,
      itens: [
        {
          nome: 'Exemplo de Nome',
          quantidade: 2,
          valorUnitarioCentavos: 2300,
          totalCentavos: 4600,
        },
      ],
      alertas: [],
    });
    expect(JSON.stringify(nota)).not.toMatch(/consumidor/i);
  });

  it('aceita o outro nome do total do item', () => {
    const nota = deNfce({
      produtos: [
        {
          ...produtoNfce,
          valor_total_produto: undefined,
          normalizado_valor_total_produto: undefined,
          normalizado_valor_total_do_produto: 46,
        },
      ],
    });
    expect(nota?.itens[0]?.totalCentavos).toBe(4600);
    expect(nota?.alertas).toEqual([]);
  });

  it('sem valor a pagar, usa o total menos o desconto', () => {
    const semPago = { valor_a_pagar: undefined, normalizado_valor_a_pagar: undefined };
    expect(deNfce(semPago)).toMatchObject({ totalCentavos: 3750, alertas: [] });
    expect(deNfce({ valor_a_pagar: '0,00', normalizado_valor_a_pagar: 0 })).toMatchObject({
      totalCentavos: 3750,
      alertas: ['conferir-valores'],
    });
  });

  it('não exige que a soma dos itens bata com o total', () => {
    expect(deNfce({ valor_a_pagar: '500,00', normalizado_valor_a_pagar: 500 })).toMatchObject({
      totalCentavos: 50000,
      alertas: [],
    });
  });

  it('avisa de cancelada, homologação e valor que não fecha', () => {
    expect(deNfce({ cancelada: true })?.alertas).toEqual(['cancelada']);
    expect(deNfce({ cancelada: undefined })?.alertas).toEqual(['situacao-nao-confirmada']);
    const informacoes_nota = { ...nfce.informacoes_nota, ambiente: 'Homologação' };
    expect(deNfce({ informacoes_nota })?.alertas).toEqual(['ficticia']);
    const produto = { ...produtoNfce, valor_total_produto: '99,00' };
    expect(
      deNfce({ produtos: [{ ...produto, normalizado_valor_total_produto: 99 }] })?.alertas,
    ).toEqual(['conferir-valores']);
  });

  it.each([null, [], 'x', undefined])('sem lista de itens (%s), avisa e segue', (produtos) =>
    expect(deNfce({ produtos })).toMatchObject({
      loja: 'Exemplo de Nome',
      itens: [],
      alertas: ['incompleta'],
    }),
  );

  it('item sem nome sai da lista, com aviso', () => {
    const nota = deNfce({ produtos: [produtoNfce, { ...produtoNfce, nome: ' ' }, null] });
    expect(nota?.itens).toHaveLength(1);
    expect(nota?.alertas).toEqual(['incompleta']);
  });

  it('campos nulos ou de outro tipo viram ausência, não erro', () => {
    const nota = deNfce({
      emitente: null,
      informacoes_nota: { data_emissao: '31/02/2026' },
      valor_a_pagar: null,
      normalizado_valor_a_pagar: 0,
      valor_total: {},
      normalizado_valor_total: null,
    });
    expect(nota).toMatchObject({
      loja: null,
      cnpj: null,
      dataEmissao: null,
      totalCentavos: null,
      alertas: ['incompleta'],
    });
  });

  it.each(['05/11/2026', '05/11/2026 23:59:59-03:00', '2026-11-05'])(
    'guarda o dia como está escrito: %s',
    (data_emissao) =>
      expect(deNfce({ informacoes_nota: { data_emissao } })?.dataEmissao).toBe('2026-11-05'),
  );

  it('CNPJ com letras passa; mascarado, inválido ou CPF fica de fora', () => {
    const cnpjDe = (cnpj: string) => deNfce({ emitente: { ...nfce.emitente, cnpj } })?.cnpj;
    expect(cnpjDe('12.ABC.345/01DE-35')).toBe('12ABC34501DE35');
    for (const ruim of ['**.999.999/0001-**', '12.345.678/9012-34', '']) {
      expect(cnpjDe(ruim)).toBeNull();
    }
  });

  it('resposta sem nada útil não vira nota', () => {
    expect(montarNota(lerNfce({}).nota)).toBeNull();
    expect(montarNota(lerNfe({ nfe_completa: false, resumida: {} }).nota)).toBeNull();
  });
});

describe('NF-e (respostas simuladas)', () => {
  it('traduz o exemplo completo e escolhe a quantidade que fecha a conta', () => {
    const nota = deNfe();
    expect(nota).toEqual({
      provedor: 'infosimples',
      loja: 'Fantasia de Exemplo',
      cnpj: '99999999000191',
      dataEmissao: '2026-11-05',
      totalCentavos: 877400,
      itens: [
        {
          nome: 'Exemplo de texto',
          quantidade: 1,
          valorUnitarioCentavos: 877400,
          totalCentavos: 877400,
        },
      ],
      alertas: [],
    });
    expect(JSON.stringify(nota)).not.toMatch(/consumidor/i);
  });

  it('lê a resumida e avisa que está incompleta', () => {
    expect(montarNota(lerNfe(nfeResumida).nota)).toEqual({
      provedor: 'infosimples',
      loja: 'Nome de Exemplo',
      cnpj: '99999999000191',
      dataEmissao: '2026-11-05',
      totalCentavos: 40272,
      itens: [
        {
          nome: 'Exemplo de texto',
          quantidade: 1.1,
          valorUnitarioCentavos: null,
          totalCentavos: 80872,
        },
      ],
      alertas: ['incompleta'],
    });
  });

  it('resumida sem o bloco `resumida` ainda usa o que há em `nfe`', () => {
    const dados = {
      nfe_completa: false,
      nfe: { ...nfe.nfe, emitente: { nome: 'Loja', normalizado_cnpj: '99999999000191' } },
    };
    expect(montarNota(lerNfe(dados).nota)).toMatchObject({
      loja: 'Loja',
      cnpj: '99999999000191',
      totalCentavos: 877400,
      itens: [],
      alertas: ['incompleta'],
    });
  });

  it.each([
    ['AUTORIZADA', []],
    ['Autorizado o uso da NF-e', []],
    [null, ['situacao-nao-confirmada']],
    ['CANCELADA', ['cancelada']],
    ['Autorizada, com cancelamento', ['cancelada']],
    ['DENEGADA', ['situacao-irregular']],
  ])('situação %s gera %j', (situacao, alertas) =>
    expect(deNfe({ nfe: { ...nfe.nfe, situacao } })?.alertas).toEqual(alertas),
  );

  it('avisa de nota de teste', () => {
    const situacao_ambiente = 'homologação';
    expect(deNfe({ nfe: { ...nfe.nfe, situacao_ambiente } })?.alertas).toEqual(['ficticia']);
  });

  it('normalizado diferente no total pede conferência', () => {
    const dados = { nfe: { ...nfe.nfe, normalizado_valor_total: 877.4 } };
    expect(deNfe(dados)).toMatchObject({ totalCentavos: 877400, alertas: ['conferir-valores'] });
  });
});

it('compara a chave devolvida sem espaços nem pontuação', () => {
  expect(ehDeOutraNota(lerNfce(nfce).chaves, NFCE)).toBe(false);
  expect(ehDeOutraNota(lerNfe(nfe).chaves, NFE)).toBe(false);
  expect(ehDeOutraNota(['35-2611-99.999.999/0001-91-65-001-000.000.001-100.000.001-7'], NFCE)).toBe(
    false,
  );
  expect(ehDeOutraNota([undefined, '', '3526****'], NFCE)).toBe(false);
  expect(ehDeOutraNota([OUTRA_NFCE], NFCE)).toBe(true);
});
