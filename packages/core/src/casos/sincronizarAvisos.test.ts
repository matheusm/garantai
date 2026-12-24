import { describe, expect, it, vi } from 'vitest';
import { dataCivil as d } from '../datas/dataCivil';
import {
  agendaEmMemoria,
  compraFicticia,
  comprasEmMemoria,
  produtoFicticio,
  registroEmMemoria,
} from '../testes';
import { criarSincronizadorDeAvisos } from './sincronizarAvisos';

function montar(instante: Date, inicial: 'concedida' | 'negada' = 'concedida') {
  let agora = instante;
  let permissao = inicial;
  const portos = {
    compras: comprasEmMemoria([compraFicticia()]),
    agenda: { ...agendaEmMemoria(), permissao: async () => permissao },
    registroAvisos: registroEmMemoria(),
    relogio: { agora: () => agora },
  };
  return {
    ...portos,
    sincronizar: criarSincronizadorDeAvisos(portos),
    irPara: (data: Date) => {
      agora = data;
    },
    mudarPermissao: (nova: 'concedida' | 'negada') => {
      permissao = nova;
    },
  };
}

describe('sincronizar avisos', () => {
  it('cria uma vez e não repete', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 3, cancelados: 0 });
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 0, cancelados: 0 });
  });

  it('manda o imediato só uma vez, mesmo com duas chamadas juntas', async () => {
    const t = montar(new Date(2026, 11, 28, 9));
    await Promise.all([t.sincronizar(), t.sincronizar()]);
    await t.sincronizar();
    expect(t.agenda.historico.filter(({ quando }) => quando === 'agora')).toHaveLength(1);
    expect(t.agenda.historico).toHaveLength(3);
  });

  it('refaz os avisos quando o prazo muda ou a compra sai', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    await t.sincronizar();
    const garantia = { id: 'garantia-1', inicio: d('2026-02-06'), meses: 24, estendida: null };
    await t.compras.salvar(compraFicticia({ produtos: [produtoFicticio({ garantia })] }));
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 3, cancelados: 3 });
    await t.compras.apagar('compra-1');
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 0, cancelados: 3 });
    expect(await t.agenda.agendados()).toEqual(new Map());
    expect(await t.registroAvisos.listar()).toEqual(new Map());
  });

  it('não repete aviso que já apareceu nem perde o que o sistema atrasou', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    await t.sincronizar();
    const id45 = 'garantia:garantia-1:2027-02-06:45';

    // 10h05 do dia do marco, e o Android ainda não entregou: fica pendente, sem cópia.
    t.irPara(new Date(2026, 11, 23, 10, 5));
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 0, cancelados: 0 });
    expect((await t.agenda.agendados()).has(id45)).toBe(true);

    // O sistema entregou: sai da fila e não volta.
    t.agenda.mostrar(id45);
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 0, cancelados: 0 });
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 0, cancelados: 0 });
    expect(t.agenda.historico).toHaveLength(3);
  });

  const imediatos = (t: ReturnType<typeof montar>) =>
    t.agenda.historico.filter(({ quando }) => quando === 'agora').map(({ id }) => id);

  it('aviso que o Android descartou ao religar volta uma única vez, com os dias de hoje', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    await t.sincronizar();
    const id45 = 'garantia:garantia-1:2027-02-06:45';
    t.irPara(new Date(2026, 11, 25, 9));
    t.agenda.perder(id45);
    expect(await t.sincronizar()).toMatchObject({ criados: 1 });
    expect(await t.sincronizar()).toMatchObject({ criados: 0 });
    expect(imediatos(t)).toEqual([id45]);
    expect(t.agenda.historico.at(-1)?.dias).toBe(43);
  });

  it('aviso que venceu com a permissão desligada volta uma única vez quando ela é ligada', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    await t.sincronizar();
    const id45 = 'garantia:garantia-1:2027-02-06:45';
    t.mudarPermissao('negada');
    t.irPara(new Date(2026, 11, 22, 9));
    await t.sincronizar();
    // O sistema tira da fila e diz que mostrou, mas nada apareceu.
    t.agenda.mostrar(id45);
    t.irPara(new Date(2026, 11, 24, 9));
    await t.sincronizar();
    expect(imediatos(t)).toEqual([]);
    t.mudarPermissao('concedida');
    await t.sincronizar();
    await t.sincronizar();
    expect(imediatos(t)).toEqual([id45]);
  });

  it('ligar a permissão antes da hora não cria repetição depois', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    await t.sincronizar();
    t.mudarPermissao('negada');
    await t.sincronizar();
    t.mudarPermissao('concedida');
    await t.sincronizar();
    t.irPara(new Date(2026, 11, 23, 11));
    t.agenda.mostrar('garantia:garantia-1:2027-02-06:45');
    await t.sincronizar();
    expect(imediatos(t)).toEqual([]);
  });

  it('refaz o aviso preso na fila, de conserto ou de garantia, quando a hora ficou para trás', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    const conserto = {
      pedidoEm: d('2026-03-01'),
      entregueEm: null,
      prazoCombinadoDias: null,
      resolvidoEm: null,
      protocolo: null,
      defeito: null,
    };
    const produtos = [produtoFicticio({ garantia: null, conserto })];
    await t.compras.salvar(compraFicticia({ produtos }));
    await t.sincronizar();
    const [id] = (await t.agenda.agendados()).keys();
    t.irPara(new Date(2026, 3, 1, 10, 40));
    expect(await t.sincronizar()).toMatchObject({ criados: 0 });
    t.irPara(new Date(2026, 3, 3, 9));
    expect(await t.sincronizar()).toMatchObject({ criados: 1 });
    expect(imediatos(t)).toEqual([id]);
    expect(await t.agenda.agendados()).toEqual(new Map());
    expect(await t.sincronizar()).toMatchObject({ criados: 0 });
  });

  it('refaz o texto quando o produto muda de nome, sem repetir o imediato', async () => {
    const t = montar(new Date(2026, 11, 28, 9));
    await t.sincronizar();
    await t.compras.salvar(compraFicticia({ produtos: [produtoFicticio({ nome: 'Fogão' })] }));
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 2, cancelados: 0 });
    expect([...(await t.agenda.agendados()).values()].map(({ titulo }) => titulo)).toEqual([
      'A garantia acaba em 30 dias: Fogão',
      'A garantia acaba em 10 dias: Fogão',
    ]);
    expect(t.agenda.historico.filter(({ quando }) => quando === 'agora')).toHaveLength(1);
  });

  it('troca o aviso quando o fuso muda, para continuar às 10h locais', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    await t.sincronizar();
    const { agenda } = t;
    const lerAntes = agenda.agendados;
    // O sistema guardou o instante do fuso antigo, três horas depois do atual.
    agenda.agendados = async () =>
      new Map(
        [...(await lerAntes())].map(([id, aviso]) => [
          id,
          { ...aviso, instante: (aviso.instante ?? 0) + 3 * 3_600_000 },
        ]),
      );
    expect(await t.sincronizar()).toEqual({ estado: 'pronto', criados: 3, cancelados: 0 });
    // Sem saber o instante, não refaz sempre os mesmos avisos.
    agenda.agendados = async () =>
      new Map([...(await lerAntes())].map(([id, aviso]) => [id, { ...aviso, instante: null }]));
    expect(await t.sincronizar()).toMatchObject({ criados: 0 });
  });

  it('com muitas garantias, nunca passa do teto e completa a fila com o tempo', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    const produtos = Array.from({ length: 70 }, (_, i) =>
      produtoFicticio({
        id: `p${i}`,
        garantia: { id: `g${i}`, inicio: d('2026-02-06'), meses: 12, estendida: null },
      }),
    );
    await t.compras.salvar(compraFicticia({ produtos }));
    await t.sincronizar();
    expect((await t.agenda.agendados()).size).toBe(50);

    // Os 50 do primeiro marco apareceram; os 20 que não couberam viram aviso imediato.
    t.irPara(new Date(2026, 11, 23, 11));
    for (const id of (await t.agenda.agendados()).keys()) t.agenda.mostrar(id);
    await t.sincronizar();
    expect(t.agenda.historico.filter(({ quando }) => quando === 'agora')).toHaveLength(20);
    expect((await t.agenda.agendados()).size).toBeLessThanOrEqual(50);
    const primeiroMarco = t.agenda.historico.filter(({ id }) => id.endsWith(':45'));
    expect(new Set(primeiroMarco.map(({ id }) => id)).size).toBe(70);
    expect(primeiroMarco).toHaveLength(70);
  });

  it('não faz nada sem permissão', async () => {
    const t = montar(new Date(2026, 2, 1, 9), 'negada');
    expect(await t.sincronizar()).toEqual({ estado: 'sem-permissao' });
    expect(t.agenda.historico).toEqual([]);
  });

  it('continua funcionando depois de uma falha', async () => {
    const t = montar(new Date(2026, 2, 1, 9));
    vi.spyOn(t.compras, 'listar').mockRejectedValueOnce(new Error('falhou'));
    await expect(t.sincronizar()).rejects.toThrow('falhou');
    expect(await t.sincronizar()).toMatchObject({ criados: 3 });
  });
});
