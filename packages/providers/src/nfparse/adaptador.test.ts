import type { ConsultaNota, Credencial } from '@app/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarClienteHttp, type Buscar } from '../http/cliente';
import { nfparse } from './index';
import {
  consultaDe,
  direta,
  invoice,
  NFCE,
  NFE,
  OUTRA_NFCE,
  rapidapi,
  SEGREDO_DIRETO,
  SEGREDO_RAPIDAPI,
  sucessoSimulado,
  urlDe,
} from './respostasSimuladas';

/** Usa o cliente HTTP de verdade com uma rede simulada. */
function montar(corpo: unknown = sucessoSimulado, status = 200, cabecalhos = {}) {
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const buscar = vi.fn<Buscar>(async () => ({
    status,
    headers: new Headers(cabecalhos),
    text: async () => texto,
  }));
  return { buscar, provedor: nfparse.criar({ http: criarClienteHttp(buscar) }) };
}

const consultarCom = (corpo: unknown, status = 200, cabecalhos = {}, credencial = direta) =>
  montar(corpo, status, cabecalhos).provedor.consultar(consultaDe(NFCE), credencial);

afterEach(() => vi.useRealTimers());

describe('pedido', () => {
  it('via direta: Bearer e endereço do QR sem mudança', async () => {
    const { buscar, provedor } = montar();
    const resposta = await provedor.consultar(consultaDe(NFCE), direta);
    expect(resposta).toMatchObject({
      ok: true,
      valor: { provedor: 'nfparse', alertas: ['situacao-nao-confirmada'] },
    });
    expect(buscar).toHaveBeenCalledTimes(1);
    const [url, opcoes] = buscar.mock.calls[0]!;
    expect(url).toBe('https://nfparse.com.br/api/parse');
    expect(opcoes).toMatchObject({ method: 'POST', redirect: 'error', credentials: 'omit' });
    expect(opcoes.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SEGREDO_DIRETO}`,
    });
    expect(opcoes.body).toBe(`{"url":"${urlDe(NFCE)}"}`);
  });

  it('via RapidAPI: cabeçalhos próprios, sem Bearer nem segredo de proxy', async () => {
    const { buscar, provedor } = montar();
    const credencial = { ...rapidapi, segredo: ` ${SEGREDO_RAPIDAPI}\n` };
    expect((await provedor.consultar(consultaDe(NFCE), credencial)).ok).toBe(true);
    const [url, opcoes] = buscar.mock.calls[0]!;
    expect(url).toBe('https://nfparse-nf-e-parser-api.p.rapidapi.com/api/parse');
    expect(opcoes.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-RapidAPI-Key': SEGREDO_RAPIDAPI,
      'X-RapidAPI-Host': 'nfparse-nf-e-parser-api.p.rapidapi.com',
    });
  });

  it.each([
    ['NF-e com chNFe', NFE, `http://www.exemplo.gov.br/consulta?chNFe=${NFE}&nVersao=100`],
    ['barra vertical sem codificar', NFCE, `https://www.exemplo.gov.br/qr?p=${NFCE}|3|1`],
  ])('aceita %s', async (_nome, chave, urlQr) => {
    const { buscar, provedor } = montar({
      ...sucessoSimulado,
      invoice: { ...invoice, access_key: chave },
    });
    expect((await provedor.consultar(consultaDe(chave, urlQr), direta)).ok).toBe(true);
    expect(JSON.parse(buscar.mock.calls[0]![1].body!)).toEqual({ url: urlQr });
  });
});

it('sem a chave na resposta, avisa quando a loja ou o mês não bate', async () => {
  const alertas = async (mudancas: object) => {
    const corpo = { ...sucessoSimulado, invoice: { ...invoice, access_key: null, ...mudancas } };
    const r = await consultarCom(corpo);
    return r.ok ? r.valor.alertas : null;
  };
  expect(await alertas({})).toEqual(['situacao-nao-confirmada']);
  // Falta de dado não prova que é outra nota.
  expect(await alertas({ store_cnpj: null, issued_at: null })).not.toContain('dados-divergentes');
  expect(await alertas({ store_cnpj: '99999999000272' })).toContain('dados-divergentes');
  expect(await alertas({ issued_at: '2026-10-05T10:00:00-03:00' })).toContain('dados-divergentes');
});

describe('recusa antes da rede', () => {
  const sat = { ...consultaDe(NFCE), nota: { ...consultaDe(NFCE).nota, tipo: 'cfe-sat' as const } };
  const casos: [string, ConsultaNota, Credencial, object][] = [
    ['sem endereço', consultaDe(NFCE, null), direta, { codigo: 'nota-nao-aceita' }],
    ['só a chave', consultaDe(NFCE, NFCE), direta, { codigo: 'nota-nao-aceita' }],
    [
      'endereço sem chave',
      consultaDe(NFCE, 'https://www.exemplo.gov.br/'),
      direta,
      { codigo: 'nota-nao-aceita' },
    ],
    [
      'outro protocolo',
      consultaDe(NFCE, `ftp://exemplo.gov.br/?p=${NFCE}`),
      direta,
      { codigo: 'nota-nao-aceita' },
    ],
    [
      'endereço de outra nota',
      consultaDe(NFCE, urlDe(OUTRA_NFCE)),
      direta,
      { codigo: 'nota-nao-aceita' },
    ],
    ...[
      `https://golpe.example/x?p=${NFCE}|3|1`,
      `http://192.168.0.1/admin?p=${NFCE}|3|1`,
      `https://nfce.fazenda.sp.gov.br@golpe.example/qr?p=${NFCE}|3|1`,
      `https://golpe.example\\@nfce.fazenda.sp.gov.br/qr?p=${NFCE}|3|1`,
    ].map((urlQr): [string, ConsultaNota, Credencial, object] => [
      `site que não é do governo ${urlQr.slice(0, 40)}`,
      consultaDe(NFCE, urlQr),
      direta,
      { codigo: 'nota-nao-aceita', foiCobrada: false },
    ]),
    ['cupom SAT', sat, direta, { codigo: 'nota-nao-aceita' }],
    ...[null, '', 'Direta', 'toString'].map((via): [string, ConsultaNota, Credencial, object] => [
      `via ${JSON.stringify(via)}`,
      consultaDe(NFCE),
      { ...direta, via },
      { codigo: 'chave-recusada' },
    ]),
    ...['  ', 'nfp_a b', 'nfp_a\nb', 'nfp_é'].map(
      (segredo): [string, ConsultaNota, Credencial, object] => [
        `segredo ${JSON.stringify(segredo)}`,
        consultaDe(NFCE),
        { ...direta, segredo },
        { codigo: 'chave-recusada' },
      ],
    ),
  ];

  it.each(casos)('%s', async (_nome, consulta, credencial, erro) => {
    const { buscar, provedor } = montar();
    expect(await provedor.consultar(consulta, credencial)).toMatchObject({
      ok: false,
      erro: { ...erro, codigoOrigem: null, podeRepetir: false, foiCobrada: false },
    });
    expect(buscar).not.toHaveBeenCalled();
  });
});

describe('falhas do provedor', () => {
  it.each([
    [400, 'desconhecido', false],
    [401, 'chave-recusada', false],
    [403, 'chave-recusada', false],
    [404, 'desconhecido', false],
    [408, 'tempo-esgotado', true],
    [422, 'nota-nao-encontrada', false],
    [429, 'limite-atingido', false],
    [500, 'provedor-indisponivel', true],
    [504, 'tempo-esgotado', true],
  ])('HTTP %i vira %s, mesmo com corpo de sucesso', async (status, codigo, podeRepetir) => {
    expect(await consultarCom(sucessoSimulado, status)).toEqual({
      ok: false,
      erro: {
        provedor: 'nfparse',
        codigo,
        codigoOrigem: `HTTP_${status}`,
        idDoPedido: null,
        podeRepetir,
        foiCobrada: null,
        esperarSegundos: null,
      },
    });
  });

  it('envia pela via escolhida, mesmo que a chave pareça da outra', async () => {
    const { buscar, provedor } = montar({}, 403);
    const credencial = { ...rapidapi, segredo: SEGREDO_DIRETO };
    // No RapidAPI, 403 também é falta de assinatura da API.
    expect(await provedor.consultar(consultaDe(NFCE), credencial)).toMatchObject({
      erro: { codigo: 'sem-acesso', codigoOrigem: 'HTTP_403', foiCobrada: null },
    });
    expect(buscar.mock.calls.map(([url]) => url)).toEqual([
      'https://nfparse-nf-e-parser-api.p.rapidapi.com/api/parse',
    ]);
  });

  it.each([
    [{ 'Retry-After': '30', 'x-ratelimit-requests-reset': '99' }, 30],
    [{ 'x-ratelimit-requests-reset': '2591999' }, 2591999],
    [{ 'x-ratelimit-requests-reset': 'amanhã' }, null],
    [{}, null],
  ])('429 no RapidAPI lê a espera de %j', async (cabecalhos, esperarSegundos) => {
    expect(await consultarCom({}, 429, cabecalhos, rapidapi)).toMatchObject({
      erro: { codigo: 'limite-atingido', podeRepetir: true, esperarSegundos },
    });
  });

  it.each([['texto cru'], [{ message: 'texto cru' }], [undefined]])(
    'ok: false com error %j não expõe o texto',
    async (error) => {
      const resposta = await consultarCom({ ok: false, error }, 200, {}, rapidapi);
      expect(resposta).toMatchObject({
        ok: false,
        erro: { codigo: 'provedor-indisponivel', codigoOrigem: 'ok=false', foiCobrada: null },
      });
      expect(JSON.stringify(resposta)).not.toContain('texto cru');
    },
  );

  it.each([
    ['HTML', '<html>erro</html>'],
    ['vazio', ''],
    ['null', null],
    ['lista', []],
    ['formato do intermediário', { message: 'x' }],
    ['ok em texto', { ...sucessoSimulado, ok: 'true' }],
    ['sem ok', { ...sucessoSimulado, ok: undefined }],
    ['sem invoice', { ...sucessoSimulado, invoice: null }],
    ['invoice lista', { ...sucessoSimulado, invoice: [] }],
    ['items objeto', { ...sucessoSimulado, items: {} }],
    ['sem items', { ...sucessoSimulado, items: undefined }],
    ['itens sem nada útil', { ok: true, invoice: {}, items: [{}] }],
    ['outra nota', { ...sucessoSimulado, invoice: { ...invoice, access_key: OUTRA_NFCE } }],
  ])('corpo inesperado: %s, nas duas vias', async (_nome, corpo) => {
    for (const credencial of [direta, rapidapi]) {
      expect(await consultarCom(corpo, 200, {}, credencial)).toMatchObject({
        ok: false,
        erro: { codigo: 'resposta-inesperada', codigoOrigem: null },
      });
    }
  });

  it('lista vazia: guarda os dados da loja ou equivale ao 422', async () => {
    expect(await consultarCom({ ok: true, invoice, items: [] })).toMatchObject({
      ok: true,
      valor: { loja: 'Loja Exemplo', alertas: ['situacao-nao-confirmada', 'incompleta'] },
    });
    expect(await consultarCom({ ok: true, invoice: {}, items: [] })).toMatchObject({
      ok: false,
      erro: { codigo: 'nota-nao-encontrada' },
    });
  });
});

describe('rede', () => {
  const semResposta = () => {
    const buscar = vi.fn<Buscar>(
      (_url, { signal }) =>
        new Promise((_ok, recusar) => {
          signal.addEventListener('abort', () => recusar(new Error(SEGREDO_DIRETO)));
        }),
    );
    return { buscar, provedor: nfparse.criar({ http: criarClienteHttp(buscar) }) };
  };

  it('desiste em 30 s, sem repetir', async () => {
    vi.useFakeTimers();
    const { buscar, provedor } = semResposta();
    const terminou = vi.fn();
    const pedido = provedor.consultar(consultaDe(NFCE), direta).finally(terminou);
    await vi.advanceTimersByTimeAsync(29_999);
    expect(terminou).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await pedido).toMatchObject({ erro: { codigo: 'tempo-esgotado', foiCobrada: null } });
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('cancela pela pessoa', async () => {
    const { provedor } = semResposta();
    const controle = new AbortController();
    const pedido = provedor.consultar(consultaDe(NFCE), direta, { sinal: controle.signal });
    controle.abort();
    expect(await pedido).toMatchObject({ erro: { codigo: 'cancelada-pela-pessoa' } });
  });

  it('sem conexão, não vaza a chave nem o endereço', async () => {
    const buscar = vi.fn<Buscar>().mockRejectedValue(new Error(SEGREDO_DIRETO + urlDe(NFCE)));
    const provedor = nfparse.criar({ http: criarClienteHttp(buscar) });
    const resposta = await provedor.consultar(consultaDe(NFCE), direta);
    expect(resposta).toMatchObject({ erro: { codigo: 'sem-internet' } });
    expect(JSON.stringify(resposta)).not.toMatch(new RegExp(`${SEGREDO_DIRETO}|${NFCE}`));
  });
});

it('não oferece teste de chave, porque gastaria consulta', () => {
  expect(montar().provedor.testarCredencial).toBeUndefined();
});
