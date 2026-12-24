import { dataCivil, EXCECOES_CONSERTO, AVISO_JURIDICO, type Anexo, type Conserto } from '@app/core';
import {
  agendaEmMemoria,
  compraFicticia,
  comprasEmMemoria,
  produtoFicticio,
} from '@app/core/testes';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert, Linking, Platform, Share, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { rotas } from '../../navegacao/rotas';
import { ServicosProvider, type Servicos } from '../../servicos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { TelaDefeito } from './index';

jest.mock('expo-clipboard');
jest.mock('expo-sharing');

const PDF: Anexo = {
  id: 'anexo-1',
  tipo: 'pdf',
  nome: 'nota.pdf',
  mime: 'application/pdf',
  tamanhoBytes: 10,
  caminho: 'anexos/anexo-1.pdf',
  criadoEm: '2026-02-06T12:00:00.000Z',
};
const conserto = (mudancas: Partial<Conserto> = {}): Conserto => ({
  pedidoEm: dataCivil('2026-12-10'),
  entregueEm: null,
  prazoCombinadoDias: null,
  resolvidoEm: null,
  protocolo: null,
  defeito: null,
  ...mudancas,
});
const compraCom = (produto: Parameters<typeof produtoFicticio>[0], anexos = [PDF]) =>
  compraFicticia({ produtos: [produtoFicticio(produto)], anexos });

const vazia = () => null;
async function abrir(servicos: Servicos) {
  const Defeito = () => (
    <SafeAreaProvider>
      <ServicosProvider servicos={servicos}>
        <TelaDefeito produtoId="produto-1" />
      </ServicosProvider>
    </SafeAreaProvider>
  );
  const telas = {
    index: vazia,
    'produto/[produtoId]/defeito': Defeito,
    'produto/[produtoId]/editar': vazia,
  };
  await renderRouter(telas, { initialUrl: '/' });
  await act(() => router.push(rotas.defeito('produto-1')));
  // Deixa terminar as leituras feitas ao abrir: banco, arquivos e permissão.
  await act(async () => undefined);
}

const botao = (name: string | RegExp) => screen.getByRole('button', { name });
const tocar = (name: string | RegExp) => fireEvent.press(botao(name));
const escrever = (rotulo: string, texto: string) =>
  fireEvent.changeText(screen.getByLabelText(rotulo), texto);

const share = jest.spyOn(Share, 'share');
const alerta = jest.spyOn(Alert, 'alert');
const responderAlerta = (texto: string) => {
  const botoes: AlertButton[] = alerta.mock.lastCall?.[2] ?? [];
  return act(async () => botoes.find((b) => b.text === texto)?.onPress?.());
};
beforeEach(() => {
  jest.clearAllMocks();
  share.mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  alerta.mockImplementation(() => undefined);
  jest.mocked(Clipboard.setStringAsync).mockResolvedValue(true);
});

it('mostra a faixa com o que existe e os três passos', async () => {
  await abrir(servicosFalsos({}, [compraCom({ nome: 'Geladeira' })]));
  expect(screen.getByRole('header', { name: 'Vamos acionar a garantia' })).toBeTruthy();
  expect(screen.getByText('Geladeira')).toBeTruthy();
  expect(screen.getByText('Nota e data da compra')).toBeTruthy();
  expect(screen.getByText('Registre o defeito')).toBeTruthy();
  expect(screen.getByText('Fale com a loja, a assistência ou o fabricante')).toBeTruthy();
  expect(screen.getByText(/mas há exceções\. Anote a data do pedido/)).toBeTruthy();
  await tocar('Adicionar número de série');
  expect(screen).toHavePathname(rotas.editarProduto('produto-1'));
});

it('envia a nota com a mensagem e não diz que o envio terminou', async () => {
  await abrir(servicosFalsos({}, [compraCom({ numeroSerie: 'SERIE-TESTE' })]));
  expect(screen.getByText('Nota, data da compra e número de série')).toBeTruthy();
  await tocar('Enviar mensagem');
  expect(share).toHaveBeenCalledWith({
    message: expect.stringContaining('número de série SERIE-TESTE'),
    url: 'file:///teste/anexos/anexo-1.pdf',
  });
  expect(screen.getByText('Mensagem copiada. Se ela não aparecer na conversa, cole.')).toBeTruthy();
  expect(screen.queryByText(/enviad[ao]/i)).toBeNull();
});

it.each([
  ['Continuar', 1],
  ['Agora não', 0],
])('no Android, "%s" no aviso de colar decide se abre o envio', async (resposta, vezes) => {
  const plataforma = jest.replaceProperty(Platform, 'OS', 'android');
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
  await abrir(servicosFalsos({}, [compraCom({})]));
  await tocar('Enviar mensagem');
  expect(alerta).toHaveBeenCalledWith(
    'Mensagem copiada.',
    expect.stringContaining('cole a mensagem'),
    expect.any(Array),
    expect.any(Object),
  );
  await responderAlerta(resposta);
  expect(Sharing.shareAsync).toHaveBeenCalledTimes(vezes);
  expect(share).not.toHaveBeenCalled();
  expect(screen.getByText(/^Mensagem copiada\./)).toBeTruthy();
  plataforma.restore();
});

it('sem prazo cadastrado, oferece cadastrar', async () => {
  await abrir(servicosFalsos({}, [compraCom({ garantia: null })]));
  await tocar('O prazo da garantia não está cadastrado, Adicionar');
  expect(screen).toHavePathname(rotas.editarProduto('produto-1'));
});

it('percebe o arquivo que sumiu e oferece enviar sem ele', async () => {
  const base = servicosFalsos();
  let existe = true;
  const anexos = { ...base.anexos, existe: async () => existe };
  await abrir(servicosFalsos({ anexos }, [compraCom({})]));
  existe = false;
  await tocar('Enviar mensagem');
  expect(screen.getByText(/Não achamos esse arquivo/)).toBeTruthy();
  expect(share).not.toHaveBeenCalled();
  expect(screen.getByText('Data da compra')).toBeTruthy();
  await tocar('Enviar mensagem');
  expect(share).toHaveBeenCalledWith({ message: expect.not.stringContaining('comprovante') });
});

it('copia o texto que a pessoa corrigiu, e não perde ao abrir o registro', async () => {
  await abrir(servicosFalsos({}, [compraCom({})]));
  await tocar('Mensagem pronta, Ler e editar');
  await escrever('Texto da mensagem', 'Meu texto');
  await tocar('Data do pedido e protocolo, Anotar');
  await tocar('Cancelar');
  await tocar('Copiar mensagem pronta');
  expect(Clipboard.setStringAsync).toHaveBeenLastCalledWith('Meu texto');
  await tocar('Voltar ao texto original');
  expect(screen.getByLabelText('Texto da mensagem').props.value).toMatch(/^Olá\. Comprei/);
  await escrever('Texto da mensagem', ' ');
  await tocar('Copiar mensagem pronta');
  expect(screen.getByText('A mensagem está vazia. Escreva algo antes.')).toBeTruthy();
});

it('avisa quando a cópia falha', async () => {
  jest.mocked(Clipboard.setStringAsync).mockRejectedValue(new Error('sistema'));
  await abrir(servicosFalsos({}, [compraCom({})]));
  await tocar('Copiar mensagem pronta');
  expect(screen.getByText('Não deu para copiar a mensagem.')).toBeTruthy();
});

it('guarda o registro, mostra duas contas, todas as exceções e agenda o aviso', async () => {
  const servicos = servicosFalsos({}, [compraCom({})]);
  await abrir(servicos);
  await tocar('Data do pedido e protocolo, Anotar');
  await escrever('Data do pedido', '10122026');
  await escrever('Entrega na assistência (opcional)', '12122026');
  await escrever('Protocolo (opcional)', 'TESTE-1');
  await tocar('Guardar registro');

  expect((await servicos.compras.buscar('compra-1'))?.produtos[0]?.conserto).toEqual(
    conserto({ entregueEm: dataCivil('2026-12-12'), protocolo: 'TESTE-1' }),
  );
  expect(screen.getByText('Desde o pedido, em 10/12/2026')).toBeTruthy();
  expect(screen.getByText('Desde a entrega na assistência, em 12/12/2026')).toBeTruthy();
  for (const { titulo, texto, base } of EXCECOES_CONSERTO) {
    expect(screen.getByText(titulo)).toBeTruthy();
    expect(screen.getByText(texto)).toBeTruthy();
    expect(screen.getAllByText(base).length).toBeGreaterThan(0);
  }
  expect(screen.getByText(AVISO_JURIDICO)).toBeTruthy();
  expect(screen.getByText('Avisamos em 10 de janeiro, pela conta desde o pedido.')).toBeTruthy();
  const ids = [...(await servicos.agenda.agendados()).keys()];
  expect(ids).toContain('conserto:produto-1:2026-12-10:30');
});

it('marca o campo errado e não grava', async () => {
  const servicos = servicosFalsos({}, [compraCom({})]);
  await abrir(servicos);
  await tocar('Data do pedido e protocolo, Anotar');
  await escrever('Data do pedido', '1012');
  await tocar('Guardar registro');
  expect(screen.getByText('Escreva uma data que existe: dia, mês e ano.')).toBeTruthy();
  expect(screen.getByText('Confira os campos marcados.')).toBeTruthy();
  expect((await servicos.compras.buscar('compra-1'))?.produtos[0]?.conserto).toBeNull();
});

it('se a gravação falha, mantém o que foi escrito e deixa tentar de novo', async () => {
  const banco = comprasEmMemoria([compraCom({})]);
  const salvar = jest.fn(banco.salvar).mockRejectedValueOnce(new Error('disco'));
  await abrir(servicosFalsos({ compras: { ...banco, salvar } }));
  await tocar('Data do pedido e protocolo, Anotar');
  await escrever('Data do pedido', '10122026');
  await tocar('Guardar registro');
  expect(screen.getByText('Não deu para guardar. Seus dados continuam aqui.')).toBeTruthy();
  expect(screen.getByLabelText('Data do pedido').props.value).toBe('10/12/2026');
  await tocar('Tentar de novo');
  expect(screen.getByText('Desde o pedido, em 10/12/2026')).toBeTruthy();
});

it('voltar com texto escrito pede confirmação e fecha só o registro', async () => {
  await abrir(servicosFalsos({}, [compraCom({})]));
  await tocar('Data do pedido e protocolo, Anotar');
  await escrever('Defeito (opcional)', 'Não gela');
  await act(() => router.back());
  expect(alerta).toHaveBeenCalledWith('Sair sem guardar?', expect.any(String), expect.any(Array));
  expect(screen.getByLabelText('Defeito (opcional)').props.value).toBe('Não gela');
  await responderAlerta('Sair sem guardar');
  expect(screen).toHavePathname(rotas.defeito('produto-1'));
  expect(botao('Enviar mensagem')).toBeTruthy();
  await act(() => router.back());
  expect(screen).toHavePathname(rotas.compras);
});

it('conserto resolvido explica o que fazer se o mesmo defeito voltar', async () => {
  const resolvido = conserto({ resolvidoEm: dataCivil('2026-12-20') });
  await abrir(servicosFalsos({}, [compraCom({ conserto: resolvido })]));
  expect(screen.getByText(/mantenha a data da primeira reclamação/)).toBeTruthy();
  await tocar('Registro do conserto, Editar');
  expect(screen.getByText(/A conta para nesse dia\. Se o mesmo defeito voltar/)).toBeTruthy();
});

it('apagar o registro pede confirmação', async () => {
  const servicos = servicosFalsos({}, [compraCom({ conserto: conserto() })]);
  await abrir(servicos);
  await tocar('Registro do conserto, Editar');
  await tocar('Apagar registro');
  expect((await servicos.compras.buscar('compra-1'))?.produtos[0]?.conserto).not.toBeNull();
  await responderAlerta('Apagar');
  expect(botao('Data do pedido e protocolo, Anotar')).toBeTruthy();
});

it('depois do prazo, mostra as alternativas e a mensagem de atraso', async () => {
  const atrasado = conserto({ pedidoEm: dataCivil('2026-11-20'), protocolo: 'TESTE-1' });
  await abrir(servicosFalsos({}, [compraCom({ conserto: atrasado })]));
  expect(screen.getByText(/a lei prevê três alternativas/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'O conserto passou do prazo' }));
  await fireEvent.press(screen.getByRole('radio', { name: /^O abatimento/ }));
  const texto: string = screen.getByLabelText('Texto da mensagem').props.value;
  expect(texto).toContain('em 20/11/2026, protocolo TESTE-1');
  expect(texto).toContain('Peço o abatimento proporcional do preço.');
});

it('dentro do prazo, não oferece a mensagem de atraso', async () => {
  await abrir(servicosFalsos({}, [compraCom({ conserto: conserto() })]));
  await tocar('Mensagem pronta, Ler e editar');
  expect(screen.queryByRole('radio', { name: 'O conserto passou do prazo' })).toBeNull();
  expect(screen.queryByText(/três alternativas/)).toBeNull();
});

it('registro com data à frente do relógio mostra o motivo, não uma conta', async () => {
  const futuro = conserto({ pedidoEm: dataCivil('2026-12-30') });
  await abrir(servicosFalsos({}, [compraCom({ conserto: futuro })]));
  expect(screen.getByText('Não deu para contar o prazo')).toBeTruthy();
  expect(screen.queryByText(/Hoje é o dia/)).toBeNull();
});

it('garantia vencida muda o título e a mensagem', async () => {
  const garantia = {
    id: 'garantia-1',
    inicio: dataCivil('2025-01-10'),
    meses: 12,
    estendida: null,
  };
  await abrir(servicosFalsos({}, [compraCom({ garantia })]));
  expect(screen.getByRole('header', { name: 'O que fazer agora' })).toBeTruthy();
  expect(screen.getByText(/Ainda pode valer a pena falar com a loja/)).toBeTruthy();
  expect(screen.getByText(/defeito estava escondido .*art\. 26, § 3º/)).toBeTruthy();
  await tocar('Copiar mensagem pronta');
  expect(Clipboard.setStringAsync).toHaveBeenLastCalledWith(
    expect.not.stringContaining('garantia'),
  );
});

it('com avisos desligados, diz isso e abre os ajustes', async () => {
  const abrirAjustes = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  const agenda = agendaEmMemoria('negada');
  await abrir(servicosFalsos({ agenda }, [compraCom({ conserto: conserto() })]));
  expect(screen.getByText('Os avisos estão desligados neste aparelho.')).toBeTruthy();
  await tocar(/Ligar avisos/);
  expect(abrirAjustes).toHaveBeenCalled();
});

it('com vários arquivos, deixa enviar cada um', async () => {
  await abrir(servicosFalsos({}, [compraCom({})]));
  expect(screen.queryByText(/pode levar junto o local/)).toBeNull();
  const foto: Anexo = { ...PDF, id: 'anexo-2', tipo: 'foto', mime: 'image/jpeg' };
  await abrir(servicosFalsos({}, [compraCom({}, [foto, PDF])]));
  expect(botao('PDF, arquivo 1, Enviar só este')).toBeTruthy();
  expect(botao('Foto, arquivo 2, Enviar só este')).toBeTruthy();
  expect(screen.getByText(/pode levar junto o local/)).toBeTruthy();
});

it('produto que não existe e banco com erro têm mensagem própria', async () => {
  await abrir(servicosFalsos());
  expect(screen.getByRole('header', { name: 'Produto não encontrado' })).toBeTruthy();
  await tocar('Ver minhas compras');
  expect(screen).toHavePathname(rotas.compras);

  const banco = comprasEmMemoria([compraCom({})]);
  const listar = jest.fn(banco.listar).mockRejectedValueOnce(new Error('disco'));
  await abrir(servicosFalsos({ compras: { ...banco, listar } }));
  expect(screen.getByRole('header', { name: 'Não deu para abrir seus dados' })).toBeTruthy();
  await tocar('Tentar de novo');
  expect(screen.getByRole('header', { name: 'Vamos acionar a garantia' })).toBeTruthy();
});
