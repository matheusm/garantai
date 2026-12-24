import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  criarData,
  dataCivil as d,
  diasEntre,
  instanteLocal,
  lerData,
  momentoLocal,
  somarDias,
  somarMeses,
} from './dataCivil';
import {
  formatarDataCurta,
  formatarDataLonga,
  formatarDataNumerica,
  formatarDiaMes,
  formatarDiaMesCurto,
} from './formatar';

afterEach(() => vi.unstubAllEnvs());

describe('leitura', () => {
  it.each([
    ['2026-05-05T23:15:55-03:00', '2026-05-05'],
    ['2026-05-05', '2026-05-05'],
    ['05/05/2026 11:11:11-11:11', '2026-05-05'],
    ['5/5/2026', '2026-05-05'],
  ])('lê %s mantendo o dia escrito', (texto, esperado) => {
    expect(lerData(texto)).toBe(esperado);
  });

  it.each(['', '31/02/2026', '2026-13-01', '2026-02-29', '20260505', 'ontem', '2026-05-051', null])(
    'recusa %s',
    (texto) => expect(lerData(texto)).toBeNull(),
  );

  it('recusa parte quebrada ou fora do calendário', () => {
    expect(criarData(2026, 1.5, 1)).toBeNull();
    expect(criarData(1800, 1, 1)).toBeNull();
    expect(() => d('x')).toThrow(RangeError);
  });
});

describe('soma de meses', () => {
  it.each([
    ['2026-02-06', 12, '2027-02-06'],
    ['2026-01-31', 1, '2026-03-01'],
    ['2024-01-31', 1, '2024-03-01'],
    ['2024-01-29', 1, '2024-02-29'],
    ['2026-08-31', 1, '2026-10-01'],
    ['2024-02-29', 12, '2025-03-01'],
    ['2024-02-29', 48, '2028-02-29'],
    ['2026-12-31', 2, '2027-03-01'],
    ['2026-11-30', 3, '2027-03-01'],
    ['2026-12-15', 1, '2027-01-15'],
    ['2026-01-15', -1, '2025-12-15'],
    ['2026-01-15', 0, '2026-01-15'],
  ])('%s mais %i meses é %s', (inicio, meses, fim) => {
    expect(somarMeses(d(inicio), meses)).toBe(fim);
  });

  it('recusa meio mês', () => expect(() => somarMeses(d('2026-01-01'), 1.5)).toThrow(RangeError));
});

describe('dias', () => {
  it('atravessa ano e 29 de fevereiro', () => {
    expect(somarDias(d('2026-12-31'), 1)).toBe('2027-01-01');
    expect(diasEntre(d('2024-02-28'), d('2024-03-01'))).toBe(2);
    expect(diasEntre(d('2026-12-24'), d('2027-02-06'))).toBe(44);
    expect(diasEntre(d('2027-01-01'), d('2026-12-31'))).toBe(-1);
  });

  // Em São Paulo, o horário de verão de 2018 pulou a meia-noite de 4 de novembro.
  it.each([
    'America/Sao_Paulo',
    'America/Rio_Branco',
    'America/Noronha',
    'Pacific/Kiritimati',
    'America/New_York',
    'UTC',
  ])('não muda com o fuso %s', (fuso) => {
    vi.stubEnv('TZ', fuso);
    expect(diasEntre(d('2018-11-03'), d('2018-11-05'))).toBe(2);
    expect(somarDias(d('2018-11-03'), 1)).toBe('2018-11-04');
    const momento = { data: d('2026-12-24'), minutos: 600 };
    expect(momentoLocal(instanteLocal(momento))).toEqual(momento);
  });

  it('no mesmo instante, São Paulo já virou o ano e o Acre ainda não', () => {
    const instante = new Date('2027-01-01T03:30:00Z');
    vi.stubEnv('TZ', 'America/Sao_Paulo');
    expect(momentoLocal(instante)).toEqual({ data: '2027-01-01', minutos: 30 });
    vi.stubEnv('TZ', 'America/Rio_Branco');
    expect(momentoLocal(instante)).toEqual({ data: '2026-12-31', minutos: 22 * 60 + 30 });
    expect(instanteLocal({ data: d('2027-01-01'), minutos: 600 }).toISOString()).toBe(
      '2027-01-01T15:00:00.000Z',
    );
  });

  it('usa o dia local, não o de UTC', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo');
    expect(momentoLocal(new Date('2026-12-25T02:30:00Z'))).toEqual({
      data: '2026-12-24',
      minutos: 23 * 60 + 30,
    });
  });
});

it('formata em português', () => {
  expect(formatarDataLonga(d('2027-02-06'))).toBe('6 de fevereiro de 2027');
  expect(formatarDiaMes(d('2027-03-01'))).toBe('1º de março');
  expect(formatarDataCurta(d('2027-08-14'))).toBe('14 ago 2027');
  expect(formatarDiaMesCurto(d('2027-12-19'))).toBe('19 dez');
  expect(formatarDataNumerica(d('2027-08-04'))).toBe('04/08/2027');
});
