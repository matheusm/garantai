import { dataCivil } from '@app/core';
import { describe, expect, it } from 'vitest';
import {
  CAMPOS_MENSAGEM,
  montarMensagemPronta,
  quandoMostrar,
  type CampoMensagem,
} from './mensagem';

type Campos = Partial<Record<CampoMensagem, string>>;
const vazios = Object.fromEntries(CAMPOS_MENSAGEM.map((c) => [c, ''])) as Record<
  CampoMensagem,
  string
>;
const montar = (campos: Campos) =>
  montarMensagemPronta(
    { ...vazios, modelo: 'pedir-conserto', produto: 'uma TV', ...campos },
    dataCivil('2026-12-24'),
  );
function pronta(campos: Campos) {
  const r = montar(campos);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return r.valor;
}
function erros(campos: Campos) {
  const r = montar(campos);
  if (r.ok) throw new Error('deveria falhar');
  return r.erro;
}

it('põe o destinatário na saudação e some sem ele', () => {
  expect(pronta({}).texto).toMatch(/^Olá\. Comprei uma TV\./);
  expect(pronta({ destinatario: ' Loja  Azul ' }).texto).toMatch(/^Olá, Loja Azul\. Comprei/);
  expect(pronta({ destinatario: "Loja $& $' S.A." }).texto).toMatch(/^Olá, Loja \$& \$' S\.A\. C/);
});

it('ignora campo que o modelo não usa, mesmo inválido', () => {
  const { texto } = pronta({ modelo: 'segunda-via', defeito: 'chia', dataRecusa: '99/99/9999' });
  expect(texto).not.toContain('chia');
});

describe('conserto atrasado', () => {
  const modelo = 'conserto-atrasado';
  it('exige a data', () => expect(erros({ modelo })).toHaveProperty('dataReclamacao'));
  it('avisa quando os 30 dias ainda não se completaram', () => {
    expect(pronta({ modelo, dataReclamacao: '24/11/2026' }).aviso).toMatch(/^Atenção.*dia 30/);
    const depois = pronta({ modelo, dataReclamacao: '23/11/2026', pedido: 'abatimento' });
    expect(depois.aviso).toContain('se completaram em 23/12/2026');
    expect(depois.texto).toContain('o abatimento proporcional do preço');
  });

  it('usa o prazo combinado no texto e no aviso', () => {
    const acordo = { modelo, dataReclamacao: '01/11/2026', combinado: 'sim', prazoDias: '60' };
    const antes = pronta(acordo);
    expect(antes.aviso).toMatch(/^Atenção.*dia 53\. Os 60 dias só se completam em 31\/12\/2026/);
    expect(antes.texto).toContain('Combinamos por escrito o prazo de 60 dias.');
    expect(antes.texto).not.toContain('30 dias');
    expect(pronta({ ...acordo, prazoDias: '7' }).aviso).toContain('Os 7 dias se completaram em');
  });

  it.each(['6', '181', '', '7,5'])('recusa prazo combinado "%s"', (prazoDias) =>
    expect(
      erros({ modelo, dataReclamacao: '01/11/2026', combinado: 'sim', prazoDias }).prazoDias,
    ).toContain('7 a 180'),
  );

  it('ignora o prazo combinado de quem respondeu não ou mudou de modelo', () => {
    const sobra = { dataReclamacao: '01/11/2026', prazoDias: '999' };
    expect(pronta({ ...sobra, modelo, combinado: 'nao' }).texto).toContain('30 dias');
    expect(pronta({ ...sobra, combinado: 'sim' }).texto).not.toContain('Combinamos');
  });
});

it('os outros modelos não têm aviso de prazo', () => expect(pronta({}).aviso).toBeNull());

it('aponta o campo de cada erro', () => {
  expect(Object.keys(erros({ produto: ' ', dataCompra: '31/02/2026' })).sort()).toEqual([
    'dataCompra',
    'produto',
  ]);
  expect(erros({ dataDefeito: '25/12/2026' })).toHaveProperty('dataDefeito');
  expect(erros({ dataCompra: '10/03/2026', dataEntrega: '09/03/2026' })).toHaveProperty(
    'dataEntrega',
  );
});

it('recusa defeito de antes da compra ou, sem ela, de antes da entrega', () => {
  const dataDefeito = '01/01/2020';
  expect(erros({ dataCompra: '10/03/2026', dataDefeito }).dataDefeito).toContain('antes da compra');
  expect(erros({ dataEntrega: '14/03/2026', dataDefeito }).dataDefeito).toContain(
    'antes da entrega',
  );
  expect(pronta({ dataCompra: '10/03/2026', dataDefeito: '10/03/2026' }).texto).toContain('Desde');
});

it('o exemplo do erro de produto dá uma frase correta', () => {
  const exemplos = [...(erros({ produto: '' }).produto ?? '').matchAll(/"([^"]+)"/g)];
  expect(exemplos.length).toBeGreaterThan(0);
  for (const [, exemplo = ''] of exemplos) expect(exemplo).toMatch(/^(uma?|meu|minha) /);
});

it('a segunda via não herda a nota fiscal citada no pedido de conserto', () => {
  const campos = { comprovante: 'nota fiscal', provaDaCompra: 'a fatura do cartão' };
  expect(pronta(campos).texto).toContain('Tenho este comprovante: nota fiscal.');
  const { texto } = pronta({ ...campos, modelo: 'segunda-via' });
  expect(texto).toContain('Posso comprovar a compra com a fatura do cartão.');
  expect(texto).not.toContain('com nota fiscal');
});

it('diz em que modelos cada campo aparece', () => {
  expect(quandoMostrar('protocolo')).toBe('modelo=conserto-atrasado|garantia-negada');
  expect(quandoMostrar('defeito')).toBe('modelo=pedir-conserto');
});
