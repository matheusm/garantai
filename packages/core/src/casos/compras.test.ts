import { describe, expect, it, vi } from 'vitest';
import type { Anexo, Compra } from '../compras/compra';
import { novoRascunho } from '../compras/rascunho';
import { dataCivil as d } from '../datas/dataCivil';
import type { ArmazemAnexos } from '../portos/dispositivo';
import { compraFicticia, comprasEmMemoria, rascunhoEmMemoria, relogioParado } from '../testes';
import {
  apagarCompra,
  arrumarNaAbertura,
  descartarRascunho,
  guardarRascunhoComoCompra,
} from './compras';

describe('guardar e apagar', () => {
  const agora = new Date(2026, 11, 24, 12);
  const pronto = {
    ...novoRascunho('r', 'manual', agora),
    dataCompra: d('2026-12-01'),
    itens: [{ nome: 'TV', quantidade: 1, valorCentavos: null, escolhido: true, prazo: null }],
  };
  const portos = () => {
    const rascunho = rascunhoEmMemoria(pronto);
    return {
      compras: comprasEmMemoria([], rascunho),
      rascunho,
      relogio: relogioParado(agora),
      novoId: () => 'novo',
    };
  };

  it('grava e limpa o rascunho', async () => {
    const p = portos();
    expect(await guardarRascunhoComoCompra(p)).toMatchObject({ ok: true, valor: { id: 'r' } });
    expect(await p.rascunho.ler()).toBeNull();
    expect(await p.compras.listar()).toHaveLength(1);
    expect(await guardarRascunhoComoCompra(p)).toEqual({ ok: false, erro: ['sem-rascunho'] });
  });

  it('mantém o rascunho se a gravação falhar', async () => {
    const p = portos();
    vi.spyOn(p.compras, 'guardarDoRascunho').mockRejectedValueOnce(new Error('disco'));
    await expect(guardarRascunhoComoCompra(p)).rejects.toThrow('disco');
    expect(await p.rascunho.ler()).toEqual(pronto);
  });

  it('não grava a compra em um passo e apaga o rascunho em outro', async () => {
    const p = portos();
    // Se dependesse de um segundo passo, esta falha deixaria os dois com os mesmos arquivos.
    p.rascunho.apagar = vi.fn().mockRejectedValue(new Error('app fechou'));
    const juntos = vi.spyOn(p.compras, 'guardarDoRascunho').mockResolvedValue();
    await expect(guardarRascunhoComoCompra(p)).resolves.toMatchObject({ ok: true });
    expect(juntos).toHaveBeenCalledTimes(1);
    expect(p.rascunho.apagar).not.toHaveBeenCalled();
  });

  it('desistir do rascunho apaga também os arquivos dele', async () => {
    const anexo = { id: 'a', caminho: 'anexos/a.jpg' } as Anexo;
    const rascunho = rascunhoEmMemoria({ ...pronto, anexos: [anexo] });
    const apagar = vi.fn().mockRejectedValue(new Error('preso'));
    const anexos = { apagar } as unknown as ArmazemAnexos;
    const compras = comprasEmMemoria();
    await descartarRascunho({ compras, rascunho, anexos });
    await descartarRascunho({ compras, rascunho, anexos });
    expect(await rascunho.ler()).toBeNull();
    expect(apagar.mock.calls).toEqual([[anexo]]);
  });

  it('desistir do rascunho não apaga arquivo que uma compra cita', async () => {
    const daCompra = { id: 'a', caminho: 'anexos/a.jpg' } as Anexo;
    const so = { id: 'b', caminho: 'anexos/b.jpg' } as Anexo;
    const rascunho = rascunhoEmMemoria({ ...pronto, anexos: [daCompra, so] });
    const compras = comprasEmMemoria([compraFicticia({ anexos: [daCompra] })]);
    const apagar = vi.fn().mockResolvedValue(undefined);
    await descartarRascunho({
      compras,
      rascunho,
      anexos: { apagar } as unknown as ArmazemAnexos,
    });
    expect(apagar.mock.calls).toEqual([[so]]);
  });

  describe('ao abrir o app', () => {
    const anexo = (id: string) => ({ id, caminho: `anexos/${id}.jpg` }) as Anexo;
    const abrir = (guardadas: readonly Compra[]) => {
      const rascunho = rascunhoEmMemoria({ ...pronto, anexos: [anexo('do-rascunho')] });
      const limparSobras = vi.fn().mockResolvedValue(undefined);
      const apagar = vi.fn();
      const anexos = { limparSobras, apagar } as unknown as ArmazemAnexos;
      return { compras: comprasEmMemoria(guardadas), rascunho, anexos, limparSobras, apagar };
    };

    it('limpa só o que nem compra nem rascunho cita', async () => {
      const p = abrir([compraFicticia({ anexos: [anexo('da-compra')] })]);
      await arrumarNaAbertura(p);
      expect(p.limparSobras.mock.calls).toEqual([
        [new Set(['anexos/da-compra.jpg', 'anexos/do-rascunho.jpg'])],
      ]);
      expect(await p.rascunho.ler()).not.toBeNull();
    });

    it('tira o rascunho que já virou compra sem apagar os arquivos dela', async () => {
      const p = abrir([compraFicticia({ id: pronto.id, anexos: [anexo('do-rascunho')] })]);
      await arrumarNaAbertura(p);
      expect(await p.rascunho.ler()).toBeNull();
      expect(p.apagar).not.toHaveBeenCalled();
      expect(p.limparSobras).toHaveBeenCalledWith(new Set(['anexos/do-rascunho.jpg']));
    });

    it.each(['compras', 'rascunho'] as const)('não limpa nada se não ler %s', async (qual) => {
      const p = abrir([]);
      if (qual === 'compras') vi.spyOn(p.compras, 'listar').mockRejectedValue(new Error('disco'));
      else vi.spyOn(p.rascunho, 'ler').mockRejectedValue(new Error('disco'));
      await expect(arrumarNaAbertura(p)).rejects.toThrow('disco');
      expect(p.limparSobras).not.toHaveBeenCalled();
    });
  });

  it('apaga a compra mesmo se um arquivo não sair', async () => {
    const anexo: Anexo = {
      id: 'a',
      tipo: 'pdf',
      nome: 'nota.pdf',
      mime: 'application/pdf',
      tamanhoBytes: 1,
      caminho: 'anexos/a.pdf',
      criadoEm: agora.toISOString(),
    };
    const compras = comprasEmMemoria([compraFicticia({ anexos: [anexo] })]);
    const apagar = vi.fn().mockRejectedValue(new Error('preso'));
    await apagarCompra({ compras, anexos: { apagar } as unknown as ArmazemAnexos }, 'compra-1');
    expect(apagar).toHaveBeenCalledWith(anexo);
    expect(await compras.listar()).toEqual([]);
  });
});
