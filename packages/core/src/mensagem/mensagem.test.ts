import { describe, expect, it } from 'vitest';
import { dataCivil as d } from '../datas/dataCivil';
import { montarMensagem, type DadosMensagem, type ModeloMensagem } from './mensagem';

const texto = (modelo: ModeloMensagem, dados: DadosMensagem): string => {
  const r = montarMensagem(modelo, dados);
  if (!r.ok) throw new Error(r.erro);
  return r.valor;
};

describe('mensagem', () => {
  it('monta o pedido completo', () => {
    expect(
      texto('pedir-conserto', {
        produto: 'Geladeira 375 L',
        modelo: 'X1',
        numeroSerie: 'ABC',
        dataCompra: d('2026-02-06'),
        dataEntrega: d('2026-02-10'),
        dataDefeito: d('2026-12-20'),
        defeito: 'não gela.',
        comprovante: 'nota fiscal',
      }),
    ).toBe(
      'Olá. Comprei Geladeira 375 L, modelo X1, número de série ABC, em 06/02/2026, com entrega em 10/02/2026. Desde 20/12/2026, apresenta este problema: não gela. Peço o conserto pela garantia. Tenho este comprovante: nota fiscal. Por favor, informem o número de protocolo, o local de atendimento e o prazo. Peço resposta por escrito.',
    );
  });

  it.each<ModeloMensagem>([
    'pedir-conserto',
    'conserto-atrasado',
    'garantia-negada',
    'segunda-via',
  ])('some com lacunas vazias em %s', (modelo) => {
    const m = texto(modelo, { produto: ' TV ', dataReclamacao: d('2026-12-01'), modelo: '  ' });
    expect(m).not.toMatch(/undefined|null|\{|\s{2}|\.\.| ,|: \./);
    expect(m).toContain('TV');
  });

  it('usa o pedido escolhido sem afirmar direito', () => {
    const m = texto('conserto-atrasado', {
      produto: 'TV',
      dataReclamacao: d('2026-11-01'),
      pedido: 'dinheiro',
    });
    expect(m).toContain('Peço a devolução do valor pago, corrigido.');
    expect(m).not.toMatch(/tenho direito|são obrigados/i);
  });

  it('põe o destinatário na saudação sem repetir o ponto', () => {
    const para = (destinatario: string | null) =>
      texto('segunda-via', { produto: 'TV', destinatario });
    expect(para(' Loja  Azul ')).toMatch(/^Olá, Loja Azul\. Comprei/);
    expect(para("Loja $& $' S.A.")).toMatch(/^Olá, Loja \$& \$' S\.A\. Comprei/);
    expect(para(null)).toMatch(/^Olá\. Comprei/);
  });

  it('cita o prazo combinado no lugar dos 30 dias', () => {
    const m = texto('conserto-atrasado', {
      produto: 'TV',
      dataReclamacao: d('2026-11-01'),
      prazoCombinadoDias: 10,
    });
    expect(m).toContain('Combinamos por escrito o prazo de 10 dias.');
    expect(m).not.toContain('30 dias');
  });

  it('com o prazo acabado, não pede pela garantia', () => {
    const m = texto('pedir-conserto', { produto: 'TV', garantiaVencida: true });
    expect(m).toContain('Peço uma análise do defeito e as opções de conserto.');
    expect(m).toContain('avaliem se é um defeito de origem, que só apareceu agora');
    expect(m).toContain('informem a causa por escrito.');
    expect(m).not.toContain('garantia');
    expect(texto('pedir-conserto', { produto: 'TV' })).not.toContain('defeito de origem');
  });

  it('exige o mínimo', () => {
    expect(montarMensagem('segunda-via', { produto: ' ' })).toMatchObject({
      erro: 'falta-produto',
    });
    expect(montarMensagem('conserto-atrasado', { produto: 'TV' })).toMatchObject({
      erro: 'falta-data-da-reclamacao',
    });
  });
});
