import { lerChave } from '@app/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarClienteHttp, type Buscar } from '../http/cliente';
import { fiscalapi } from './index';
import { CHAVE_NFCE, consulta, CREDENCIAL, preparar } from './respostasSimuladas';

const problema = (title: string, extra = {}) => ({
  type: 'urn:fiscalapi:error:x',
  title,
  detail: `texto livre com ${CHAVE_NFCE}`,
  ...extra,
});
const pedir = async (corpo: unknown, status: number, headers = {}) => {
  const { chamadas, provedor } = preparar(corpo, status, headers);
  const r = await provedor.consultar(consulta(CHAVE_NFCE), CREDENCIAL);
  if (r.ok) throw new Error('deveria falhar');
  expect(chamadas).toHaveLength(1);
  expect(JSON.stringify(r.erro)).not.toContain(CHAVE_NFCE);
  return r.erro;
};

afterEach(() => vi.useRealTimers());

describe('erros da FiscalAPI, com respostas simuladas', () => {
  it.each([
    [400, 'CHAVE_INVALIDA', 'codigo-recusado', false],
    [400, 'PARAMETRO_AUSENTE', 'desconhecido', false],
    [402, 'LIMITE_ATINGIDO', 'sem-saldo', false],
    [403, 'API_KEY_ERROR', 'chave-recusada', false],
    [403, 'ACESSO_NEGADO', 'sem-acesso', false],
    [403, 'IP_NAO_PERMITIDO', 'sem-acesso', false],
    [403, 'PRODUTO_NAO_LIBERADO', 'sem-acesso', false],
    [403, 'ROTA_SEM_HOMOLOGACAO', 'sem-acesso', false],
    [409, 'TERMS_UPDATE_REQUIRED', 'sem-acesso', false],
    [429, 'LIMITE_FALHAS_DIARIO', 'limite-atingido', true],
    [502, 'CODIGO_NOVO', 'provedor-indisponivel', true],
    [503, 'FEATURE_UNDER_REVIEW', 'provedor-indisponivel', true],
    [504, 'TIMEOUT', 'tempo-esgotado', true],
  ])('%i %s vira %s nos dois formatos', async (status, origem, codigo, podeRepetir) => {
    const esperado = {
      provedor: 'fiscalapi',
      codigo,
      codigoOrigem: origem,
      idDoPedido: null,
      podeRepetir,
      foiCobrada: false,
      esperarSegundos: null,
    };
    expect(await pedir(problema(origem), status)).toEqual(esperado);
    expect(await pedir({ error: origem, message: 'texto livre' }, status)).toEqual(esperado);
  });

  it('guarda o número do pedido para o suporte, do corpo ou do cabeçalho', async () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const cabecalho = { 'X-Request-ID': id };
    expect(await pedir(problema('TIMEOUT', { request_id: id }), 504)).toMatchObject({
      idDoPedido: id,
    });
    expect(await pedir(problema('TIMEOUT', { request_id: '' }), 504, cabecalho)).toMatchObject({
      idDoPedido: id,
    });
    expect(
      await pedir(problema('TIMEOUT', { request_id: 'texto livre da empresa' }), 504),
    ).toMatchObject({ idDoPedido: null });
  });

  it('separa conta sem plano de saldo no fim', async () => {
    expect(await pedir(problema('LIMITE_ATINGIDO', { motivo: 'SEM_PLANO' }), 402)).toMatchObject({
      codigo: 'sem-acesso',
      codigoOrigem: 'SEM_PLANO',
    });
  });

  it('422 com lista é defeito do pedido e não adianta repetir', async () => {
    expect(await pedir({ detail: [{ msg: 'Extra inputs' }] }, 422)).toMatchObject({
      codigo: 'desconhecido',
      codigoOrigem: 'HTTP_422',
      podeRepetir: false,
      foiCobrada: false,
    });
  });

  it('500 com título variável usa o código do tipo', async () => {
    const corpo = problema('Erro interno', { type: 'urn:fiscalapi:error:internal_error' });
    expect(await pedir(corpo, 500)).toMatchObject({
      codigo: 'provedor-indisponivel',
      codigoOrigem: 'INTERNAL_ERROR',
    });
  });

  it.each([
    [403, 'sem-acesso'],
    [404, 'desconhecido'],
    [429, 'limite-atingido'],
    [502, 'provedor-indisponivel'],
    [504, 'tempo-esgotado'],
  ])('página de erro %i vira %s, sem afirmar que não cobrou', async (status, codigo) => {
    expect(await pedir('<html>erro</html>', status)).toMatchObject({
      codigo,
      codigoOrigem: `HTTP_${status}`,
      foiCobrada: null,
    });
  });

  it('lê Retry-After, mesmo longo, sem esperar', async () => {
    const corpo = problema('RATE_LIMIT_EXCEEDED');
    expect(await pedir(corpo, 429, { 'Retry-After': '43200' })).toMatchObject({
      esperarSegundos: 43200,
    });
  });
});

describe('antes da rede e queda de conexão', () => {
  it('não envia modelo que a FiscalAPI não atende nem chave de nota errada', async () => {
    const { chamadas, provedor } = preparar({});
    const sat = lerChave('35251199999999000191590000000010000001000005');
    const base = consulta(CHAVE_NFCE);
    const errada = { ...base.nota, chave: '123' as typeof base.nota.chave };
    for (const nota of [errada, ...(sat.ok ? [sat.valor] : [])]) {
      expect(await provedor.consultar({ nota, urlQr: null }, CREDENCIAL)).toMatchObject({
        erro: { codigo: 'nota-nao-aceita', foiCobrada: false },
      });
    }
    expect(sat.ok).toBe(true);
    expect(chamadas).toEqual([]);
  });

  it.each(['', '  ', 'fapi exemplo', 'fapi_ção', 'fapi\nX: 1'])(
    'recusa chave de API que não cabe no cabeçalho: "%s"',
    async (segredo) => {
      const { chamadas, provedor } = preparar({});
      expect(await provedor.consultar(consulta(CHAVE_NFCE), { segredo, via: null })).toMatchObject({
        erro: { codigo: 'chave-recusada', foiCobrada: false },
      });
      expect(chamadas).toEqual([]);
    },
  );

  const parada: Buscar = (_url, { signal }) =>
    new Promise((_, rejeitar) => {
      signal.addEventListener('abort', () => rejeitar(new Error('parou')));
    });

  it('espera mais de 100 s e não sabe se cobrou', async () => {
    vi.useFakeTimers();
    let terminou = false;
    const provedor = fiscalapi.criar({ http: criarClienteHttp(parada) });
    const consultando = provedor.consultar(consulta(CHAVE_NFCE), CREDENCIAL).finally(() => {
      terminou = true;
    });
    await vi.advanceTimersByTimeAsync(100_000);
    expect(terminou).toBe(false);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await consultando).toMatchObject({
      erro: { codigo: 'tempo-esgotado', foiCobrada: null },
    });
  });

  it('para quando a pessoa cancela e separa falta de internet', async () => {
    const controle = new AbortController();
    const cancelada = fiscalapi
      .criar({ http: criarClienteHttp(parada) })
      .consultar(consulta(CHAVE_NFCE), CREDENCIAL, { sinal: controle.signal });
    controle.abort();
    expect(await cancelada).toMatchObject({
      erro: { codigo: 'cancelada-pela-pessoa', foiCobrada: null },
    });
    const semRede = criarClienteHttp(() => Promise.reject(new TypeError('rede')));
    expect(
      await fiscalapi.criar({ http: semRede }).consultar(consulta(CHAVE_NFCE), CREDENCIAL),
    ).toMatchObject({ erro: { codigo: 'sem-internet' } });
  });
});

describe('testar a chave pelo saldo', () => {
  const testar = (corpo: unknown, status = 200) => {
    const { chamadas, provedor } = preparar(corpo, status);
    return { chamadas, resultado: provedor.testarCredencial!(CREDENCIAL) };
  };

  it('aceita a chave mesmo com saldo zerado, sem enviar corpo', async () => {
    const { chamadas, resultado } = testar({
      consultas_restantes: 0,
      notas_restantes: 0,
      creditos: null,
    });
    expect(await resultado).toEqual({ ok: true, valor: null });
    const [url, opcoes] = chamadas[0]!;
    expect(url).toBe('https://api.fiscalapi.com.br/api/saldo');
    expect(opcoes).toMatchObject({ method: 'GET', headers: { 'X-API-Key': 'fapi_exemplo' } });
    expect(opcoes.body).toBeUndefined();
  });

  it('informa chave recusada e resposta estranha, sempre sem cobrança', async () => {
    expect(await testar(problema('API_KEY_ERROR'), 403).resultado).toMatchObject({
      erro: { codigo: 'chave-recusada', foiCobrada: false },
    });
    expect(await testar('<html></html>').resultado).toMatchObject({
      erro: { codigo: 'resposta-inesperada', foiCobrada: false },
    });
    expect(await testar('', 502).resultado).toMatchObject({
      erro: { codigo: 'provedor-indisponivel', foiCobrada: false },
    });
  });
});
