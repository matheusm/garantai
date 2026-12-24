import {
  dataCivil,
  type CodigoErroProvedor,
  type Credencial,
  type ErroProvedor,
  type IdProvedor,
  type NotaConsultada,
  type ProvedorNota,
  type Rascunho,
} from '@app/core';
import { rascunhoEmMemoria } from '@app/core/testes';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { rotas } from '../../navegacao/rotas';
import { abrirTela } from '../../recursos/cadastro/testes/navegar';
import { rascunhoDaNota, rascunhoDoCodigo } from '../../recursos/cadastro/testes/rascunhos';
import type { Portos } from '../../servicos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { TelaConsultarNota } from './index';
import { motivoDoErro, textoDaCobranca, textoDaEspera } from './textos';

const CREDENCIAL: Credencial = { segredo: 'segredo-de-teste', via: null };
const NOTA: NotaConsultada = {
  provedor: 'fiscalapi',
  loja: 'Loja de teste',
  cnpj: null,
  dataEmissao: dataCivil('2026-12-19'),
  totalCentavos: 10_000,
  itens: [{ nome: 'TV', quantidade: 1, valorUnitarioCentavos: null, totalCentavos: 10_000 }],
  alertas: ['conferir-valores'],
};
const erro = (codigo: CodigoErroProvedor, mais: Partial<ErroProvedor> = {}): ErroProvedor => ({
  provedor: 'fiscalapi',
  codigo,
  codigoOrigem: null,
  podeRepetir: false,
  foiCobrada: null,
  idDoPedido: null,
  esperarSegundos: null,
  ...mais,
});

type Consultar = ProvedorNota['consultar'];
const simular = (consultar: Consultar) =>
  jest.fn<ReturnType<Consultar>, Parameters<Consultar>>(consultar);

async function abrir({
  consultar = simular(async () => ({ ok: true, valor: NOTA })),
  comChave = ['fiscalapi'] as readonly IdProvedor[],
  rascunho = rascunhoDoCodigo() as Rascunho,
  portos = {} as Partial<Portos>,
} = {}) {
  const provedor = (id: IdProvedor): ProvedorNota => ({ id, consultar });
  const base = servicosFalsos();
  const servicos = servicosFalsos({
    rascunho: rascunhoEmMemoria(rascunho),
    cofre: { ...base.cofre, ler: async (id) => (comChave.includes(id) ? CREDENCIAL : null) },
    provedores: {
      infosimples: provedor('infosimples'),
      fiscalapi: provedor('fiscalapi'),
      nfparse: provedor('nfparse'),
    },
    ...portos,
  });
  await abrirTela(rotas.consultarNota, TelaConsultarNota, servicos);
  await screen.findByRole('header');
  return { servicos, consultar };
}
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const CONSULTAR = 'Consultar com a FiscalAPI';

it('antes de consultar, diz o que sai, o custo e que não foi testado', async () => {
  const { consultar } = await abrir();
  expect(screen.getByText(/vai para a FiscalAPI/)).toBeTruthy();
  expect(screen.getByText('Quanto pode custar')).toBeTruthy();
  expect(screen.getByText(/ainda não testada com chave real/)).toBeTruthy();
  expect(consultar).not.toHaveBeenCalled();
});

it('Infosimples traz o aviso de mínimo mensal e de uso em app de terceiro', async () => {
  await abrir({ comChave: ['infosimples', 'fiscalapi'] });
  expect(screen.getByText(/mínimo por mês/)).toBeTruthy();
  expect(screen.getByText(/Infosimples ainda não confirmou se aceita/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'FiscalAPI' }));
  expect(screen.queryByText(/mínimo por mês/)).toBeNull();
  expect(screen.getByRole('button', { name: CONSULTAR })).toBeTruthy();
});

it('sucesso preenche o rascunho, leva os alertas e abre a conferência', async () => {
  const { servicos, consultar } = await abrir();
  await tocar(CONSULTAR);
  await waitFor(() => expect(screen).toHavePathname(rotas.conferirCompra));
  expect(consultar).toHaveBeenCalledTimes(1);
  expect(consultar.mock.calls[0]?.[1]).toBe(CREDENCIAL);
  expect(await servicos.rascunho.ler()).toMatchObject({
    origem: 'provedor',
    loja: 'Loja de teste',
    alertas: ['conferir-valores'],
    itens: [{ nome: 'TV', escolhido: true }],
  });
});

it('cancelar aborta o pedido e ignora a resposta atrasada', async () => {
  let responder: (() => void) | undefined;
  const consultar = simular(
    () => new Promise((ok) => (responder = () => ok({ ok: true, valor: NOTA }))),
  );
  const { servicos } = await abrir({ consultar });
  await tocar(CONSULTAR);
  expect(await screen.findByRole('header', { name: 'Consultando a nota' })).toBeTruthy();
  await tocar('Cancelar');
  expect(consultar.mock.calls[0]?.[2]?.sinal?.aborted).toBe(true);
  expect(screen.getByText(/Consulta cancelada/)).toBeTruthy();
  await act(async () => responder?.());
  expect(screen).toHavePathname(rotas.consultarNota);
  expect((await servicos.rascunho.ler())?.origem).toBe('codigo');
});

it('preencher à mão durante a consulta também cancela', async () => {
  const consultar = simular(() => new Promise(() => undefined));
  await abrir({ consultar });
  await tocar(CONSULTAR);
  await screen.findByRole('header', { name: 'Consultando a nota' });
  await tocar('Preencher à mão');
  expect(consultar.mock.calls[0]?.[2]?.sinal?.aborted).toBe(true);
  expect(screen).toHavePathname(rotas.preencherAMao);
});

const MOTIVOS: Readonly<Record<CodigoErroProvedor, RegExp>> = {
  'chave-recusada': /não foi aceita/,
  'sem-acesso': /não dá acesso/,
  'sem-saldo': /sem saldo/,
  'limite-atingido': /limite de consultas/,
  'nota-nao-encontrada': /não encontrou esta nota/,
  'codigo-recusado': /recusou o código da nota/,
  'nota-nao-aceita': /ou precisa do QR Code/,
  'estado-indisponivel': /estado desta loja/,
  'sefaz-indisponivel': /site da Sefaz/,
  'provedor-indisponivel': /fora do ar/,
  'tempo-esgotado': /demorou demais/,
  'sem-internet': /conexão falhou ou caiu no meio/,
  'cancelada-pela-pessoa': /Você cancelou/,
  'resposta-inesperada': /não entendeu/,
  desconhecido: /não reconhece/,
};

it.each(Object.entries(MOTIVOS) as [CodigoErroProvedor, RegExp][])(
  'erro %s tem texto próprio e não repete sozinho',
  async (codigo, texto) => {
    const consultar = simular(async () => ({ ok: false, erro: erro(codigo) }));
    await abrir({ consultar });
    await tocar(CONSULTAR);
    expect(await screen.findByText('Não deu para consultar a nota')).toBeTruthy();
    expect(screen.getByText(texto)).toBeTruthy();
    expect(screen.getByText('O código ficou salvo')).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(120_000));
    expect(consultar).toHaveBeenCalledTimes(1);
  },
);

it('só diz que houve cobrança quando o provedor informa, e mostra a espera', async () => {
  const respostas = [
    erro('limite-atingido', {
      podeRepetir: true,
      foiCobrada: false,
      codigoOrigem: 'HTTP_429',
      idDoPedido: 'pedido-123',
      esperarSegundos: 90,
    }),
    erro('tempo-esgotado', { podeRepetir: true }),
    erro('nota-nao-encontrada', { foiCobrada: true }),
  ];
  let n = 0;
  const consultar = simular(async () => ({ ok: false, erro: respostas[n++]! }));
  await abrir({ consultar });
  await tocar(CONSULTAR);
  expect(await screen.findByText('Espere 2 minutos antes de tentar de novo.')).toBeTruthy();
  expect(screen.getByText(/este erro não é cobrado/)).toBeTruthy();
  expect(screen.getByText(/para o suporte da FiscalAPI: pedido-123/)).toBeTruthy();
  await tocar('Tentar de novo');
  expect(await screen.findByText(/Não sabemos se a FiscalAPI cobrou/)).toBeTruthy();
  await tocar('Tentar de novo');
  expect(await screen.findByText(/informou que cobrou esta consulta/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
});

it.each([
  [1, '1 segundo'],
  [59, '59 segundos'],
  [60, '1 minuto'],
  [3601, '2 horas'],
  [2_592_000, '30 dias'],
])('espera de %i segundos vira "%s"', (esperarSegundos, texto) => {
  expect(textoDaEspera(erro('limite-atingido', { esperarSegundos }))).toBe(
    `Espere ${texto} antes de tentar de novo.`,
  );
});

it('conexão que cai pode ter sido cobrada, e a tela diz isso antes de repetir', async () => {
  const caiu = erro('sem-internet', { podeRepetir: true });
  await abrir({ consultar: simular(async () => ({ ok: false, erro: caiu })) });
  await tocar(CONSULTAR);
  expect(await screen.findByText(/conexão falhou ou caiu no meio/)).toBeTruthy();
  expect(screen.getByText(/Não sabemos se a FiscalAPI cobrou esta consulta/)).toBeTruthy();
  expect(screen.queryByText(/Nada foi enviado/)).toBeNull();
  expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
});

it('sem acesso pelo RapidAPI cita as duas causas', () => {
  const { provedor, ...resto } = erro('sem-acesso');
  expect(motivoDoErro({ ...resto, provedor: 'nfparse' }, 'NFParse')).toMatch(
    /chave pode estar errada, ou falta assinar .* plano grátis/,
  );
  expect(motivoDoErro({ ...resto, provedor }, 'FiscalAPI')).not.toMatch(/RapidAPI/);
});

it('QR de site que não é do governo não é oferecido à NFParse', async () => {
  const urlNota = `https://golpe.example/x?p=${rascunhoDoCodigo().chaveNota}|3|1`;
  const { consultar } = await abrir({
    comChave: ['nfparse'],
    rascunho: rascunhoDoCodigo({ urlNota }),
  });
  expect(await screen.findByText(/não é de um site do governo.*preencher à mão/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Consultar com/ })).toBeNull();
  expect(consultar).not.toHaveBeenCalled();
});

it('avisa que o endereço leva o documento do comprador só quando leva', async () => {
  const chave = rascunhoDoCodigo().chaveNota;
  const site = 'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx';
  const comUrl = (consulta: string) =>
    abrir({
      comChave: ['nfparse'],
      rascunho: rascunhoDoCodigo({ urlNota: `${site}?chNFe=${chave}&nVersao=100${consulta}` }),
    });
  await comUrl('&cDest=00000000000');
  expect(await screen.findByText(/Nesta nota, o endereço traz o CPF ou CNPJ/)).toBeTruthy();
  await screen.unmount();
  await comUrl('');
  expect(await screen.findByRole('button', { name: 'Consultar com a NFParse' })).toBeTruthy();
  expect(screen.queryByText(/Nesta nota, o endereço traz/)).toBeNull();
});

it('recusa feita no aparelho não vira notícia da empresa', () => {
  expect(textoDaCobranca(erro('chave-recusada', { foiCobrada: false }), 'NFParse')).toBe(
    'Nada foi enviado, então não houve cobrança.',
  );
});

it('chave recusada leva aos ajustes e volta para a confirmação, sem consultar', async () => {
  const consultar = simular(async () => ({ ok: false, erro: erro('chave-recusada') }));
  await abrir({ consultar });
  await tocar(CONSULTAR);
  await fireEvent.press(await screen.findByRole('button', { name: 'Ver chave' }));
  expect(screen).toHavePathname(rotas.provedores);
  expect(consultar).toHaveBeenCalledTimes(1);
});

it('nota lida que não grava pode ser guardada sem consultar de novo', async () => {
  const banco = rascunhoEmMemoria(rascunhoDoCodigo());
  const salvar = jest.fn(banco.salvar).mockRejectedValueOnce(new Error('cheio'));
  const { consultar } = await abrir({ portos: { rascunho: { ...banco, salvar } } });
  await tocar(CONSULTAR);
  expect(await screen.findByText(/A nota foi lida, mas/)).toBeTruthy();
  await tocar('Guardar');
  await waitFor(() => expect(screen).toHavePathname(rotas.conferirCompra));
  expect(consultar).toHaveBeenCalledTimes(1);
});

it('sem chave cadastrada, oferece preencher à mão e cadastrar', async () => {
  await abrir({ comChave: [] });
  expect(await screen.findByText(/É opcional/)).toBeTruthy();
  await tocar('Cadastrar uma chave');
  expect(screen).toHavePathname(rotas.provedores);
});

it('provedor que precisa do QR não é oferecido só com a chave da nota', async () => {
  const { consultar } = await abrir({ comChave: ['nfparse'] });
  expect(await screen.findByText(/precisa do QR Code da nota/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Consultar com/ })).toBeNull();
  expect(consultar).not.toHaveBeenCalled();
});

it('cofre que não abre é explicado', async () => {
  const cofre = { ...servicosFalsos().cofre, ler: () => Promise.reject(new Error('cofre')) };
  await abrir({ portos: { cofre } });
  expect(await screen.findByText(/Não deu para ler as suas chaves/)).toBeTruthy();
});

it('alerta de nota fictícia aparece antes de gastar uma consulta', async () => {
  await abrir({ rascunho: rascunhoDoCodigo({ alertas: ['ficticia'] }) });
  expect(screen.getByText(/ambiente de teste/)).toBeTruthy();
});

it('rascunho sem código explica o que falta', async () => {
  await abrir({ rascunho: rascunhoDaNota() });
  expect(screen.getByText('Falta o código da nota')).toBeTruthy();
});
