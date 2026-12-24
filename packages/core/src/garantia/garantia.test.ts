import { describe, expect, it } from 'vitest';
import { dataCivil as d } from '../datas/dataCivil';
import {
  calcularGarantias,
  errosDaCalculadora,
  fimDaGarantia,
  fimDaGarantiaLegal,
  mesesValidos,
  situacaoDaGarantia,
  textoDiasRestantes,
} from './garantia';

const inicio = d('2026-02-06');

describe('fim da garantia', () => {
  it('soma os meses do fabricante e da estendida', () => {
    expect(fimDaGarantia({ inicio, meses: 12, estendida: null })).toBe('2027-02-06');
    expect(fimDaGarantia({ inicio, meses: 12, estendida: { tipo: 'meses', meses: 24 } })).toBe(
      '2029-02-06',
    );
  });

  it('não acumula ajuste de fim de mês', () => {
    const g = {
      inicio: d('2026-01-31'),
      meses: 1,
      estendida: { tipo: 'meses', meses: 1 },
    } as const;
    expect(fimDaGarantia(g)).toBe('2026-03-31');
  });

  it('usa a data da apólice só se ela for maior', () => {
    const ate = (fim: string) =>
      fimDaGarantia({ inicio, meses: 12, estendida: { tipo: 'ate', fim: d(fim) } });
    expect(ate('2028-01-01')).toBe('2028-01-01');
    expect(ate('2026-12-01')).toBe('2027-02-06');
  });
});

it.each([
  ['2026-12-23', 45, 'ativa', '45 dias'],
  ['2027-02-05', 1, 'ativa', '1 dia'],
  ['2027-02-06', 0, 'ultimo-dia', 'Último dia'],
  ['2027-02-07', -1, 'vencida', 'Vencida'],
])('em %s faltam %i dias (%s)', (hoje, diasRestantes, estado, texto) => {
  const situacao = situacaoDaGarantia({ inicio, meses: 12, estendida: null }, d(hoje));
  expect(situacao).toEqual({ fim: '2027-02-06', diasRestantes, estado });
  expect(textoDiasRestantes(situacao)).toBe(texto);
});

it('aceita de 1 a 600 meses inteiros', () => {
  expect([1, 12, 600].every(mesesValidos)).toBe(true);
  expect([0, -1, 1.5, 601, NaN].some(mesesValidos)).toBe(false);
});

describe('calculadora do site', () => {
  const base = { entrega: inicio, bem: 'duravel', hoje: d('2026-03-01') } as const;

  it('mostra cada garantia em separado', () => {
    const r = calcularGarantias({
      ...base,
      fabricante: { inicio, meses: 12 },
      estendida: { inicio: d('2027-02-07'), fim: d('2028-02-06') },
    });
    expect(r.legal.fim).toBe('2026-05-07');
    expect(r.fabricante?.fim).toBe('2027-02-06');
    expect(r.estendida?.fim).toBe('2028-02-06');
    expect(r.possivelLegalDepoisDoFabricante).toBe('2027-05-07');
  });

  it('funciona só com a garantia legal', () => {
    const r = calcularGarantias({ ...base, fabricante: null, estendida: null });
    expect(r).toMatchObject({ fabricante: null, possivelLegalDepoisDoFabricante: null });
    expect(fimDaGarantiaLegal(inicio, 'nao-duravel')).toBe('2026-03-08');
  });

  it('aponta entradas erradas', () => {
    expect(
      errosDaCalculadora({
        ...base,
        fabricante: { inicio, meses: 0 },
        estendida: { inicio: d('2027-02-07'), fim: d('2027-02-06') },
      }),
    ).toEqual(['meses-invalidos', 'fim-antes-do-inicio']);
    expect(errosDaCalculadora({ ...base, fabricante: null, estendida: null })).toEqual([]);
  });
});
