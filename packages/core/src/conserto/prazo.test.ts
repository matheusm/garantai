import { describe, expect, it } from 'vitest';
import { dataCivil as d } from '../datas/dataCivil';
import { EXCECOES_CONSERTO } from './excecoes';
import { calcularPrazoConserto } from './prazo';

const datas = {
  pedidoEm: d('2026-12-01'),
  entregueEm: null,
  prazoCombinadoDias: null,
  resolvidoEm: null,
};

describe('prazo de conserto', () => {
  it.each([
    ['2026-12-01', 0, 'correndo'],
    ['2026-12-30', 29, 'correndo'],
    ['2026-12-31', 30, 'ultimo-dia'],
    ['2027-01-01', 31, 'passou'],
  ])('em %s é o dia %i: %s', (hoje, dia, estado) => {
    expect(calcularPrazoConserto(datas, d(hoje))).toMatchObject({
      ok: true,
      valor: { prazoDias: 30, contagens: [{ dia, estado, completaEm: '2026-12-31' }] },
    });
  });

  it.each([7, 180])('aceita prazo combinado de %i dias', (prazoCombinadoDias) => {
    expect(calcularPrazoConserto({ ...datas, prazoCombinadoDias }, d('2026-12-02'))).toMatchObject({
      valor: { prazoDias: prazoCombinadoDias, combinado: true },
    });
  });

  it.each([0, 6, 181, 30.5])('recusa prazo combinado de %d dias', (prazoCombinadoDias) => {
    expect(calcularPrazoConserto({ ...datas, prazoCombinadoDias }, d('2026-12-02'))).toEqual({
      ok: false,
      erro: 'prazo-fora-da-faixa',
    });
  });

  it('mostra as duas contas quando as datas são diferentes', () => {
    const r = calcularPrazoConserto({ ...datas, entregueEm: d('2026-12-06') }, d('2027-01-02'));
    expect(r).toMatchObject({
      valor: {
        contagens: [
          { marco: 'reclamacao', dia: 32, estado: 'passou' },
          { marco: 'entrega', dia: 27, estado: 'correndo' },
        ],
      },
    });
    const mesma = calcularPrazoConserto({ ...datas, entregueEm: datas.pedidoEm }, d('2027-01-02'));
    expect(mesma.ok && mesma.valor.contagens).toHaveLength(1);
  });

  it('para de contar quando o aparelho volta', () => {
    const r = calcularPrazoConserto({ ...datas, resolvidoEm: d('2026-12-11') }, d('2027-06-01'));
    expect(r).toMatchObject({ valor: { resolvido: true, contagens: [{ dia: 10 }] } });
  });

  it('recusa datas impossíveis', () => {
    const hoje = d('2026-12-20');
    const erro = (mudanca: object) => calcularPrazoConserto({ ...datas, ...mudanca }, hoje);
    expect(erro({ pedidoEm: d('2026-12-21') })).toMatchObject({ erro: 'data-no-futuro' });
    expect(erro({ entregueEm: d('2026-11-30') })).toMatchObject({
      erro: 'entrega-antes-do-pedido',
    });
    expect(erro({ resolvidoEm: d('2026-11-30') })).toMatchObject({
      erro: 'solucao-antes-do-pedido',
    });
    const entregueEm = d('2026-12-10');
    expect(erro({ entregueEm, resolvidoEm: d('2026-12-09') })).toMatchObject({
      erro: 'solucao-antes-da-entrega',
    });
    expect(erro({ entregueEm, resolvidoEm: entregueEm })).toMatchObject({ ok: true });
  });
});

it('nenhuma exceção promete resultado', () => {
  expect(EXCECOES_CONSERTO).toHaveLength(6);
  for (const { texto, base } of EXCECOES_CONSERTO) {
    expect(texto).not.toMatch(/tem direito|é obrigad|causa ganha/i);
    expect(base).not.toBe('');
  }
});
