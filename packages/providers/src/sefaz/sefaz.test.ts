import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarClienteHttp, type Buscar } from '../http/cliente';
import { criarConsultaSefaz } from './index';
import {
  CHAVE,
  CHAVE_NFE,
  CHAVE_SP,
  consultaDe,
  CPF_FICTICIO,
  linha,
  OUTRA_CHAVE,
  pagina,
  paginaDeErro,
  URL_QR,
} from './paginaSimulada';

afterEach(() => vi.useRealTimers());

/** Cliente HTTP de verdade com rede simulada: uma resposta por pedido, e a última se repete. */
function montar(...paginas: readonly (string | { status: number; html: string })[]) {
  let n = 0;
  const buscar = vi.fn<Buscar>(async () => {
    const atual = paginas[Math.min(n++, paginas.length - 1)] ?? '';
    const { status, html } = typeof atual === 'string' ? { status: 200, html: atual } : atual;
    return { status, headers: new Headers(), text: async () => html };
  });
  return { buscar, sefaz: criarConsultaSefaz({ http: criarClienteHttp(buscar) }) };
}
const ler = (html: string) => montar(html).sefaz.consultar(consultaDe(CHAVE, URL_QR));

describe('pedido', () => {
  it('usa o endereço do QR, troca http por https e escapa a barra', async () => {
    const { buscar, sefaz } = montar(pagina());
    expect((await sefaz.consultar(consultaDe(CHAVE, URL_QR))).ok).toBe(true);
    expect(buscar).toHaveBeenCalledTimes(1);
    expect(buscar.mock.calls[0]?.[0]).toBe(
      `https://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp?p=${CHAVE}%7C2%7C1%7C2%7CABCDEF`,
    );
    expect(buscar.mock.calls[0]?.[1]).toMatchObject({ method: 'GET', credentials: 'omit' });
  });

  it('só com a chave, usa o formulário', async () => {
    const { buscar, sefaz } = montar(pagina());
    expect((await sefaz.consultar(consultaDe(CHAVE))).ok).toBe(true);
    expect(buscar.mock.calls[0]?.[0]).toBe('https://nfce.sefaz.al.gov.br/consultarNFCe.htm');
    expect(buscar.mock.calls[0]?.[1].body).toBe(`tipoAmbiente=1&chaveAcesso=${CHAVE}`);
  });

  it.each([
    `https://nfce.sefaz.al.gov.br@golpe.example/QRCode/consultarNFCe.jsp?p=${CHAVE}`,
    `https://nfce.sefaz.al.gov.br.golpe.example/QRCode/consultarNFCe.jsp?p=${CHAVE}`,
    `https://golpe.example/QRCode/consultarNFCe.jsp?p=${CHAVE}`,
  ])('não abre outro site: %s', async (urlQr) => {
    const { buscar, sefaz } = montar(pagina());
    await sefaz.consultar(consultaDe(CHAVE, urlQr));
    expect(buscar.mock.calls.map(([url]) => url)).toEqual([
      'https://nfce.sefaz.al.gov.br/consultarNFCe.htm',
    ]);
  });

  it('QR recusado tenta a chave uma vez', async () => {
    const { buscar, sefaz } = montar(paginaDeErro('1 ou mais parâmetros inválidos.'), pagina());
    expect((await sefaz.consultar(consultaDe(CHAVE, URL_QR))).ok).toBe(true);
    expect(buscar.mock.calls.map(([, { method }]) => method)).toEqual(['GET', 'POST']);
  });

  it('só atende NFC-e de estado conhecido, e recusa antes da rede', async () => {
    const { buscar, sefaz } = montar(pagina());
    expect(sefaz.nomePara(consultaDe(CHAVE).nota)).toBe('Sefaz de Alagoas');
    for (const chave of [CHAVE_NFE, CHAVE_SP]) {
      expect(sefaz.nomePara(consultaDe(chave).nota)).toBeNull();
      expect(await sefaz.consultar(consultaDe(chave))).toMatchObject({
        erro: { codigo: 'nota-nao-aceita' },
      });
    }
    expect(buscar).not.toHaveBeenCalled();
  });
});

describe('leitura', () => {
  it('lê loja, data, itens e total, e não traz dados de quem comprou', async () => {
    const lida = await ler(pagina());
    expect(lida).toEqual({
      ok: true,
      valor: {
        provedor: 'sefaz',
        loja: 'LOJA DE TESTE',
        cnpj: '00000000000191',
        dataEmissao: '2026-12-19',
        totalCentavos: 132_090,
        itens: [
          {
            nome: 'CAFÉ & CIA 500G',
            quantidade: 2,
            valorUnitarioCentavos: 1050,
            totalCentavos: 2100,
          },
          {
            nome: 'LIQUIDIFICADOR',
            quantidade: 1,
            valorUnitarioCentavos: 129_990,
            totalCentavos: 129_990,
          },
        ],
        alertas: [],
      },
    });
    expect(JSON.stringify(lida)).not.toMatch(new RegExp(`${CPF_FICTICIO}|PESSOA`));
  });

  it.each([
    [pagina({ avisos: 'NFC-e CANCELADA' }), 'cancelada'],
    [pagina({ protocolo: '' }), 'situacao-nao-confirmada'],
    [pagina({ ambiente: 'Homologa&ccedil;&atilde;o' }), 'ficticia'],
    [pagina({ linhas: linha('TV', '1', '10,00', '') }), 'incompleta'],
  ])('página %# gera o alerta %s', async (html, alerta) => {
    expect(await ler(html)).toMatchObject({ ok: true, valor: { alertas: [alerta] } });
  });

  it.each([
    [paginaDeErro('Nota Fiscal não encontrada.'), 'nota-nao-encontrada'],
    [paginaDeErro('URL inválida.'), 'codigo-recusado'],
    ['<html>Responda ao captcha</html>', 'resposta-inesperada'],
    ['<div id="conteudo"></div>', 'resposta-inesperada'],
    [pagina({ chave: OUTRA_CHAVE }), 'resposta-inesperada'],
    [{ status: 503, html: '' }, 'sefaz-indisponivel'],
    [{ status: 403, html: '' }, 'resposta-inesperada'],
  ])('resposta %# vira %s, sem cobrança', async (resposta, codigo) => {
    expect(await montar(resposta).sefaz.consultar(consultaDe(CHAVE))).toMatchObject({
      ok: false,
      erro: { provedor: 'sefaz', codigo, foiCobrada: false },
    });
  });

  it('página enorme e malformada não trava', async () => {
    const inicio = performance.now();
    await ler(`<div id="conteudo"><table id="tabResult">${'<tr><span class="'.repeat(20_000)}`);
    expect(performance.now() - inicio).toBeLessThan(2000);
  });
});
