import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarClienteHttp, TAMANHO_MAXIMO_RESPOSTA, type Buscar, type PedidoHttp } from './cliente';

const pedido: PedidoHttp = {
  metodo: 'POST',
  url: 'https://exemplo.com/api',
  tempoLimiteMs: 1000,
};
const responder = (corpo: string, status = 200) =>
  vi.fn<Buscar>(async () => new Response(corpo, { status, headers: { 'Retry-After': '5' } }));

/** Só termina quando alguém cancela, como uma rede parada. */
const redeParada: Buscar = (_url, { signal }) =>
  new Promise((_, rejeitar) => {
    signal.addEventListener('abort', () => rejeitar(new Error('https://exemplo.com?token=x')));
  });

afterEach(() => vi.useRealTimers());

describe('cliente HTTP', () => {
  it('envia JSON e lê status, cabeçalho e corpo', async () => {
    const buscar = responder('{"a":1}', 422);
    const r = await criarClienteHttp(buscar).enviar({
      ...pedido,
      cabecalhos: { 'X-API-Key': 'k' },
      corpo: { tipo: 'json', valor: { chave: '1' } },
    });
    if (!r.ok) throw new Error(r.erro);
    expect(r.valor.status).toBe(422);
    expect(r.valor.cabecalho('retry-after')).toBe('5');
    expect(r.valor.json).toEqual({ a: 1 });
    expect(buscar.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: '{"chave":"1"}',
      redirect: 'error',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': 'k' },
    });
  });

  it('codifica formulário', async () => {
    const buscar = responder('{}');
    await criarClienteHttp(buscar).enviar({
      ...pedido,
      corpo: { tipo: 'formulario', campos: { token: 'a&b=c', nfce: 'ã 1' } },
    });
    expect(buscar.mock.calls[0]?.[1].body).toBe('token=a%26b%3Dc&nfce=%C3%A3%201');
  });

  it.each(['', '<html></html>', '{"a":'])('aceita corpo que não é JSON: "%s"', async (corpo) => {
    const r = await criarClienteHttp(responder(corpo)).enviar(pedido);
    expect(r.ok && r.valor.json).toBeUndefined();
  });

  it('separa tempo esgotado, cancelamento e falta de conexão', async () => {
    vi.useFakeTimers();
    const lento = criarClienteHttp(redeParada).enviar(pedido);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await lento).toEqual({ ok: false, erro: 'tempo-esgotado' });

    const controle = new AbortController();
    const cancelado = criarClienteHttp(redeParada).enviar({ ...pedido, sinal: controle.signal });
    controle.abort();
    expect(await cancelado).toEqual({ ok: false, erro: 'cancelada' });

    const caiu = criarClienteHttp(() => Promise.reject(new TypeError('rede')));
    expect(await caiu.enviar(pedido)).toEqual({ ok: false, erro: 'sem-conexao' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('não chama a rede se já foi cancelado ou se não for https', async () => {
    const buscar = responder('{}');
    const cliente = criarClienteHttp(buscar);
    expect(await cliente.enviar({ ...pedido, sinal: AbortSignal.abort() })).toMatchObject({
      erro: 'cancelada',
    });
    expect(await cliente.enviar({ ...pedido, url: 'http://exemplo.com' })).toMatchObject({
      erro: 'endereco-inseguro',
    });
    expect(buscar).not.toHaveBeenCalled();
  });

  it('recusa resposta grande demais', async () => {
    const r = await criarClienteHttp(responder('x'.repeat(TAMANHO_MAXIMO_RESPOSTA + 1))).enviar(
      pedido,
    );
    expect(r).toEqual({ ok: false, erro: 'resposta-grande-demais' });
  });
});
