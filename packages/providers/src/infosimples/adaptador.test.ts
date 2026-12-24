import { falha, sucesso } from '@app/core';
import { describe, expect, it, vi } from 'vitest';
import type { ClienteHttp } from '../http/cliente';
import { infosimples } from './index';
import {
  comData,
  comDigito,
  consultaDe,
  conta,
  credencial,
  NFCE,
  nfce,
  NFE,
  nfe,
  OUTRA_NFCE,
  semToken,
  TOKEN,
} from './testes/exemplos';

/** Provedor com a rede trocada por uma resposta simulada. */
function comResposta(json: unknown, status = 200) {
  const enviar = vi.fn<ClienteHttp['enviar']>(async () =>
    sucesso({ status, texto: '', cabecalho: () => null, json }),
  );
  return { enviar, provedor: infosimples.criar({ http: { enviar } }) };
}

const consultar = (json: unknown, status?: number) =>
  comResposta(json, status).provedor.consultar(consultaDe(NFCE), credencial);

describe('pedido', () => {
  it('manda só a chave da NFC-e, com o token no corpo', async () => {
    const { enviar, provedor } = comResposta(comData(nfce));
    const { signal: sinal } = new AbortController();
    expect(await provedor.consultar(consultaDe(NFCE), credencial, { sinal })).toMatchObject({
      ok: true,
      valor: { provedor: 'infosimples', totalCentavos: 3750 },
    });
    expect(enviar.mock.calls).toEqual([
      [
        {
          metodo: 'POST',
          url: 'https://api.infosimples.com/api/v2/consultas/sefaz/nfce',
          corpo: {
            tipo: 'formulario',
            campos: { token: TOKEN, nfce: NFCE, timeout: '300', ignore_site_receipt: '1' },
          },
          tempoLimiteMs: 330_000,
          sinal,
        },
      ],
    ]);
  });

  it('manda a NF-e para a outra rota e tira espaços do token', async () => {
    const { enviar, provedor } = comResposta(comData(nfe, 'sefaz/nfe'));
    const r = await provedor.consultar(consultaDe(NFE), { segredo: ` ${TOKEN}\n`, via: null });
    expect(r).toMatchObject({ ok: true, valor: { totalCentavos: 877400 } });
    expect(enviar.mock.calls[0]?.[0]).toMatchObject({
      url: 'https://api.infosimples.com/api/v2/consultas/sefaz/nfe',
      corpo: { campos: { token: TOKEN, nfe: NFE } },
    });
  });
});

describe('recusa antes da rede', () => {
  const recusada = async (chave: string, segredo = TOKEN) => {
    const { enviar, provedor } = comResposta(comData(nfce));
    const r = await provedor.consultar(consultaDe(chave), { segredo, via: null });
    expect(enviar).not.toHaveBeenCalled();
    return r;
  };

  it.each(['32', '53'])('NFC-e do ES e do DF, que pedem login (código %s)', async (uf) =>
    expect(await recusada(comDigito(uf + NFCE.slice(2, 43)))).toMatchObject({
      ok: false,
      erro: { codigo: 'estado-indisponivel', podeRepetir: false, foiCobrada: false },
    }),
  );

  it('outros modelos, chave estragada e token vazio', async () => {
    const sat = comDigito(`${NFCE.slice(0, 20)}59${NFCE.slice(22, 43)}`);
    const naoAceita = { erro: { codigo: 'nota-nao-aceita', foiCobrada: false } };
    expect(await recusada(sat)).toMatchObject(naoAceita);
    expect(await recusada(NFCE, '  ')).toMatchObject({ erro: { codigo: 'chave-recusada' } });

    const { enviar, provedor } = comResposta(comData(nfce));
    const { nota } = consultaDe(NFCE);
    const estragada = { ...nota, chave: `${NFCE.slice(0, 43)}8` as typeof nota.chave };
    expect(await provedor.consultar({ nota: estragada, urlQr: null }, credencial)).toMatchObject(
      naoAceita,
    );
    expect(enviar).not.toHaveBeenCalled();
  });

  it('NF-e do ES segue: a documentação só pede login na NFC-e', async () => {
    const { enviar, provedor } = comResposta(semToken);
    await provedor.consultar(consultaDe(comDigito(`32${NFE.slice(2, 43)}`)), credencial);
    expect(enviar).toHaveBeenCalledOnce();
  });
});

describe('erros', () => {
  it('lê o corpo mesmo com HTTP 200 e não leva texto da resposta', async () => {
    const r = await consultar({ ...semToken, errors: ['detalhe interno'] });
    expect(r).toEqual({
      ok: false,
      erro: {
        provedor: 'infosimples',
        codigo: 'chave-recusada',
        codigoOrigem: '601',
        idDoPedido: null,
        podeRepetir: false,
        foiCobrada: false,
        esperarSegundos: null,
      },
    });
  });

  it('ignora o status HTTP quando o corpo traz sucesso', async () => {
    expect(await consultar(comData(nfce), 500)).toMatchObject({ ok: true });
  });

  // código, erro, cobra, pode repetir
  it.each([
    [600, 'provedor-indisponivel', false, true],
    [602, 'desconhecido', false, false],
    [603, 'sem-acesso', false, false],
    [604, 'codigo-recusado', false, false],
    [605, 'tempo-esgotado', false, true],
    [606, 'desconhecido', true, false],
    [607, 'codigo-recusado', true, false],
    [608, 'codigo-recusado', true, false],
    [609, 'sefaz-indisponivel', false, true],
    [610, 'sefaz-indisponivel', false, true],
    [611, 'resposta-inesperada', true, false],
    [612, 'nota-nao-encontrada', true, false],
    [613, 'sefaz-indisponivel', false, true],
    [614, 'sefaz-indisponivel', false, true],
    [615, 'sefaz-indisponivel', false, true],
    [617, 'provedor-indisponivel', false, true],
    [618, 'sefaz-indisponivel', false, true],
    [619, 'desconhecido', true, false],
    [620, 'desconhecido', true, false],
    [621, 'provedor-indisponivel', false, true],
    [622, 'limite-atingido', false, false],
    [616, 'desconhecido', null, false],
    [999, 'desconhecido', null, false],
  ])('código %d vira %s', async (code, codigo, foiCobrada, podeRepetir) => {
    const { enviar, provedor } = comResposta({ code, data: [] });
    expect(await provedor.consultar(consultaDe(NFCE), credencial)).toMatchObject({
      ok: false,
      erro: { codigo, foiCobrada, podeRepetir, codigoOrigem: String(code) },
    });
    expect(enviar).toHaveBeenCalledOnce();
  });

  it('acredita no header quando ele diz se cobrou', async () => {
    expect(await consultar({ code: 612, header: { billable: false } })).toMatchObject({
      erro: { foiCobrada: false },
    });
  });

  it.each([undefined, null, [], 'erro', {}, { code: null }, { code: 'segredo' }])(
    'corpo sem código útil: %j',
    async (json) =>
      expect(await consultar(json)).toMatchObject({
        erro: { codigo: 'resposta-inesperada', codigoOrigem: null, foiCobrada: null },
      }),
  );

  it.each([
    [429, 'limite-atingido', true],
    [408, 'tempo-esgotado', true],
    [504, 'tempo-esgotado', true],
    [502, 'provedor-indisponivel', true],
    [404, 'resposta-inesperada', false],
  ])('sem código no corpo, o HTTP %d vira %s', async (status, codigo, podeRepetir) => {
    expect(await consultar(undefined, status)).toMatchObject({
      erro: { codigo, podeRepetir, codigoOrigem: `HTTP_${status}`, foiCobrada: null },
    });
    expect(await consultar({ code: 612 }, status)).toMatchObject({
      erro: { codigo: 'nota-nao-encontrada', codigoOrigem: '612' },
    });
  });

  it.each([{ code: 200 }, { ...comData(null) }, { ...comData(nfce), data: [] }, comData({})])(
    'sucesso sem dados não vira nota, e pode ter sido cobrado',
    async (json) =>
      expect(await consultar(json)).toMatchObject({
        erro: { codigo: 'resposta-inesperada', codigoOrigem: '200', foiCobrada: true },
      }),
  );

  it('sem a chave na resposta, avisa quando a loja ou o mês não bate', async () => {
    const informacoes_nota = { ...nfce.informacoes_nota, chave_acesso: null };
    const semChave = { ...nfce, informacoes_nota };
    const igual = await consultar(comData(semChave));
    expect(igual.ok && igual.valor.alertas).not.toContain('dados-divergentes');
    const emitente = { ...nfce.emitente, cnpj: '99.999.999/0002-72' };
    const outra = await consultar(comData({ ...semChave, emitente }));
    expect(outra.ok && outra.valor.alertas).toContain('dados-divergentes');
  });

  it('recusa resposta de outra nota', async () => {
    const informacoes_nota = { ...nfce.informacoes_nota, chave_acesso: OUTRA_NFCE };
    expect(await consultar(comData({ ...nfce, informacoes_nota }))).toMatchObject({
      ok: false,
      erro: { codigo: 'resposta-inesperada' },
    });
  });

  it.each([
    ['tempo-esgotado', 'tempo-esgotado'],
    ['cancelada', 'cancelada-pela-pessoa'],
    ['sem-conexao', 'sem-internet'],
  ] as const)('falha de rede %s não afirma se houve cobrança nem repete', async (http, codigo) => {
    const enviar = vi.fn<ClienteHttp['enviar']>(async () => falha(http));
    const provedor = infosimples.criar({ http: { enviar } });
    expect(await provedor.consultar(consultaDe(NFCE), credencial)).toMatchObject({
      erro: { codigo, foiCobrada: null },
    });
    expect(enviar).toHaveBeenCalledOnce();
  });
});

describe('teste da chave de API', () => {
  it('usa POST na conta, sem token no endereço, e descarta os dados do titular', async () => {
    const { enviar, provedor } = comResposta(conta);
    expect(await provedor.testarCredencial?.(credencial)).toEqual({ ok: true, valor: null });
    const pedido = enviar.mock.calls[0]?.[0];
    expect(pedido).toMatchObject({
      metodo: 'POST',
      url: 'https://api.infosimples.com/api/admin/account',
      corpo: { tipo: 'formulario', campos: { token: TOKEN } },
    });
    expect(pedido?.url).not.toContain(TOKEN);
  });

  it('separa chave recusada de resposta que não dá para entender', async () => {
    expect(await comResposta(semToken).provedor.testarCredencial?.(credencial)).toMatchObject({
      erro: { codigo: 'chave-recusada', foiCobrada: false },
    });
    // Se a conta só aceitar GET, a chave não pode aparecer como recusada.
    expect(await comResposta(undefined, 405).provedor.testarCredencial?.(credencial)).toMatchObject(
      { erro: { codigo: 'resposta-inesperada', foiCobrada: false } },
    );
  });

  it('chave vazia não vai para a rede', async () => {
    const { enviar, provedor } = comResposta(conta);
    expect(await provedor.testarCredencial?.({ segredo: ' ', via: null })).toMatchObject({
      erro: { codigo: 'chave-recusada' },
    });
    expect(enviar).not.toHaveBeenCalled();
  });
});
