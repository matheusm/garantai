import { describe, expect, it } from 'vitest';
import type { Conserto } from '../conserto/prazo';
import { dataCivil as d } from '../datas/dataCivil';
import type { Garantia } from '../garantia/garantia';
import {
  planejarAvisoConserto,
  planejarAvisosGarantia,
  selecionarProximosAvisos,
  type AvisoPlanejado,
} from './planejar';
import { textoDoAviso } from './texto';

const garantia: Garantia = { id: 'g', inicio: d('2026-02-06'), meses: 12, estendida: null };
const em = (data: string, minutos = 9 * 60) => ({ data: d(data), minutos });
const planejar = (agora: ReturnType<typeof em>, registrados: string[] = []) =>
  planejarAvisosGarantia('p', garantia, agora, new Set(registrados));
const resumo = (avisos: readonly AvisoPlanejado[]) =>
  avisos.map(({ quando, dias }) => [quando === 'agora' ? quando : quando.data, dias]);

describe('avisos de garantia', () => {
  it('planeja 45, 30 e 10 dias antes, às 10h', () => {
    const avisos = planejar(em('2026-03-01'));
    expect(resumo(avisos)).toEqual([
      ['2026-12-23', 45],
      ['2027-01-07', 30],
      ['2027-01-27', 10],
    ]);
    expect(avisos.every(({ quando }) => quando !== 'agora' && quando.minutos === 600)).toBe(true);
  });

  it('no dia do marco, agenda antes das 10h e avisa na hora depois', () => {
    expect(resumo(planejar(em('2026-12-23', 599)))[0]).toEqual(['2026-12-23', 45]);
    expect(resumo(planejar(em('2026-12-23', 600)))[0]).toEqual(['agora', 45]);
  });

  it('com menos de 45 dias, avisa agora com os dias reais e mantém os próximos', () => {
    expect(resumo(planejar(em('2026-12-28')))).toEqual([
      ['agora', 40],
      ['2027-01-07', 30],
      ['2027-01-27', 10],
    ]);
  });

  it('nunca manda mais de um imediato', () => {
    expect(resumo(planejar(em('2027-02-01')))).toEqual([['agora', 5]]);
    expect(resumo(planejar(em('2027-02-06')))).toEqual([['agora', 0]]);
  });

  it('não repete o que já foi entregue ao sistema', () => {
    const [imediato] = planejar(em('2026-12-28'));
    expect(resumo(planejar(em('2026-12-29'), [imediato?.id ?? '']))).toEqual([
      ['2027-01-07', 30],
      ['2027-01-27', 10],
    ]);
  });

  it('não avisa garantia vencida', () => expect(planejar(em('2027-02-07'))).toEqual([]));

  it('muda o id quando a data final muda', () => {
    const outra = planejarAvisosGarantia(
      'p',
      { ...garantia, meses: 24 },
      em('2026-03-01'),
      new Set(),
    );
    expect(outra[0]?.id).not.toBe(planejar(em('2026-03-01'))[0]?.id);
  });
});

describe('aviso de conserto', () => {
  const conserto: Conserto = {
    pedidoEm: d('2026-12-01'),
    entregueEm: null,
    prazoCombinadoDias: null,
    resolvidoEm: null,
    protocolo: null,
    defeito: null,
  };
  const planejarConserto = (c: Conserto, data: string, registrados: string[] = []) =>
    planejarAvisoConserto('p', c, em(data), new Set(registrados));

  it('avisa no dia seguinte ao fim do prazo', () => {
    expect(planejarConserto(conserto, '2026-12-02')).toMatchObject([
      { fim: '2026-12-31', quando: { data: '2027-01-01' } },
    ]);
    expect(planejarConserto({ ...conserto, prazoCombinadoDias: 60 }, '2026-12-02')).toMatchObject([
      { fim: '2027-01-30' },
    ]);
  });

  it('avisa uma vez se já passou e para quando resolve', () => {
    const [aviso] = planejarConserto(conserto, '2027-02-01');
    expect(aviso?.quando).toBe('agora');
    expect(planejarConserto(conserto, '2027-02-01', [aviso?.id ?? ''])).toEqual([]);
    expect(planejarConserto({ ...conserto, resolvidoEm: d('2026-12-10') }, '2026-12-11')).toEqual(
      [],
    );
  });
});

describe('seleção', () => {
  const muitos = Array.from({ length: 30 }, (_, i) =>
    planejarAvisosGarantia(
      `p${i}`,
      { ...garantia, id: `g${i}`, meses: 12 + i },
      em('2026-03-01'),
      new Set(),
    ),
  ).flat();
  const [imediato] = planejar(em('2026-12-28'));

  it('fica com os mais próximos, dentro do limite', () => {
    const escolhidos = selecionarProximosAvisos([...muitos].reverse());
    expect(escolhidos).toHaveLength(50);
    const datas = resumo(escolhidos).map(([data]) => data);
    expect(datas).toEqual([...datas].sort());
    const cortados = muitos.filter((aviso) => !escolhidos.includes(aviso));
    const ultima = String(datas.at(-1));
    expect(resumo(cortados).every(([data]) => String(data) >= ultima)).toBe(true);
  });

  it('nunca passa de 64 e põe o imediato na frente', () => {
    expect(selecionarProximosAvisos(muitos, 1000)).toHaveLength(64);
    expect(selecionarProximosAvisos(muitos, -1)).toHaveLength(0);
    expect(imediato && selecionarProximosAvisos([...muitos, imediato], 1)).toEqual([imediato]);
  });
});

it('escreve o texto conforme o caso', () => {
  const base = { id: 'x', tipo: 'garantia', produtoId: 'p', quando: 'agora' } as const;
  const fim = d('2027-02-06');
  expect(textoDoAviso({ ...base, dias: 45, fim }, 'Geladeira')).toEqual({
    titulo: 'A garantia acaba em 45 dias: Geladeira',
    corpo: 'Vale até 6 de fevereiro. Teste antes que acabe.',
  });
  expect(textoDoAviso({ ...base, dias: 1, fim }, 'Geladeira').titulo).toContain('em 1 dia:');
  expect(textoDoAviso({ ...base, dias: 0, fim }, 'Geladeira').titulo).toContain('Último dia');
  expect(textoDoAviso({ ...base, tipo: 'conserto', dias: 30, fim }, 'Geladeira').corpo).toContain(
    'exceções',
  );
});
