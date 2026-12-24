import {
  falha,
  sucesso,
  type Credencial,
  type IdProvedor,
  type OpcoesConsulta,
  type ProvedorNota,
} from '@app/core';
import { DESCRICOES_PROVEDORES } from '@app/providers';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaProvedores } from './index';
import { resumirChave } from './useChaves';

const SEGREDO = 'chave-de-mentira-para-teste-9876';

function preparar(
  inicial: Partial<Record<IdProvedor, Credencial>> = {},
  testarCredencial?: ProvedorNota['testarCredencial'],
) {
  const guardadas = new Map(Object.entries(inicial) as [IdProvedor, Credencial][]);
  const cofre = {
    ler: jest.fn(async (id: IdProvedor) => guardadas.get(id) ?? null),
    guardar: jest.fn(async (id: IdProvedor, c: Credencial) => void guardadas.set(id, c)),
    apagar: jest.fn(async (id: IdProvedor) => void guardadas.delete(id)),
  };
  const consultar = jest.fn();
  const criar = (id: IdProvedor): ProvedorNota => ({
    id,
    consultar,
    ...(testarCredencial && { testarCredencial }),
  });
  const provedores = {
    infosimples: criar('infosimples'),
    fiscalapi: criar('fiscalapi'),
    nfparse: criar('nfparse'),
  };
  return { cofre, consultar, guardadas, servicos: servicosFalsos({ cofre, provedores }) };
}
const escolher = async (nome: string) =>
  fireEvent.press(await screen.findByRole('radio', { name: new RegExp(`^${nome}`) }));
const tocar = (nome: string) => fireEvent.press(screen.getByRole('button', { name: nome }));

afterEach(() => jest.restoreAllMocks());

it.each(DESCRICOES_PROVEDORES)('$nome mostra custo, dados enviados e links', async (descricao) => {
  const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  await desenhar(<TelaProvedores />, preparar().servicos);
  await escolher(descricao.nome);
  expect(screen.getByText(new RegExp(`^${descricao.avisoDeCusto.slice(0, 30)}`))).toBeTruthy();
  expect(screen.getByText(descricao.avisoDePrivacidade)).toBeTruthy();
  expect(screen.getByText(/Integração ainda não testada com chave real/)).toBeTruthy();
  await tocar('Site oficial, Abrir site');
  expect(abrir).toHaveBeenCalledWith(descricao.site);
});

it('Infosimples avisa do mínimo mensal e do uso ainda não confirmado', async () => {
  await desenhar(<TelaProvedores />, preparar().servicos);
  await escolher('Infosimples');
  expect(screen.getByText(/^Cobra um mínimo por mês/)).toBeTruthy();
  expect(screen.getByText(/Infosimples ainda não confirmou se aceita/)).toBeTruthy();
});

it.each([
  ['nfp_exemplo', 'Pelo RapidAPI', /parece criada direto na NFParse/],
  ['exemplo', 'Direto na NFParse', /não parece criada direto/],
])('NFParse avisa, sem bloquear, quando a chave %s não combina com "%s"', async (...caso) => {
  const [segredo, via, texto] = caso;
  const { cofre, servicos } = preparar();
  await desenhar(<TelaProvedores />, servicos);
  await escolher('NFParse');
  await escolher(via);
  await fireEvent.changeText(screen.getByLabelText('Chave da NFParse'), segredo);
  expect(screen.getByText(texto)).toBeTruthy();
  await tocar('Guardar chave');
  expect(cofre.guardar).toHaveBeenCalled();
});

it('guarda sem espaços nas pontas, limpa o campo e não consulta nada', async () => {
  const { cofre, consultar, servicos } = preparar();
  await desenhar(<TelaProvedores />, servicos);
  await escolher('FiscalAPI');
  const campo = screen.getByLabelText('Chave da FiscalAPI');
  expect(campo.props.secureTextEntry).toBe(true);
  await fireEvent.changeText(campo, `  ${SEGREDO}\n`);
  await tocar('Guardar chave');
  expect(cofre.guardar).toHaveBeenCalledWith('fiscalapi', { segredo: SEGREDO, via: null });
  expect(await screen.findByLabelText('Sua chave: Termina em 9876')).toBeTruthy();
  expect(screen.getByLabelText('Nova chave da FiscalAPI').props.value).toBe('');
  expect(screen.getByText(/ainda não foi testada\.$/)).toBeTruthy();
  expect(consultar).not.toHaveBeenCalled();
  expect(JSON.stringify(screen.toJSON())).not.toContain(SEGREDO);
});

it('recusa campo vazio, espaço no meio e via não escolhida', async () => {
  const { cofre, servicos } = preparar();
  await desenhar(<TelaProvedores />, servicos);
  await escolher('NFParse');
  await tocar('Guardar chave');
  expect(screen.getByText('Cole a chave criada no site do provedor')).toBeTruthy();
  expect(screen.getByText('Escolha onde você criou a chave')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Chave da NFParse'), 'duas partes');
  expect(screen.getByText('A chave não pode ter espaço no meio')).toBeTruthy();
  expect(cofre.guardar).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Chave da NFParse'), SEGREDO);
  await fireEvent.press(screen.getByRole('radio', { name: 'Pelo RapidAPI' }));
  await tocar('Guardar chave');
  expect(cofre.guardar).toHaveBeenCalledWith('nfparse', { segredo: SEGREDO, via: 'rapidapi' });
  expect(await screen.findByLabelText('Sua chave: Termina em 9876 (Pelo RapidAPI)')).toBeTruthy();
});

it('falha ao guardar mantém o texto e não mostra a chave no erro', async () => {
  const { cofre, servicos } = preparar();
  cofre.guardar.mockRejectedValue(new Error(SEGREDO));
  await desenhar(<TelaProvedores />, servicos);
  await escolher('FiscalAPI');
  await fireEvent.changeText(screen.getByLabelText('Chave da FiscalAPI'), SEGREDO);
  await tocar('Guardar chave');
  expect(await screen.findByText('Não deu para guardar a chave. Tente de novo.')).toBeTruthy();
  expect(screen.getByLabelText('Chave da FiscalAPI').props.value).toBe(SEGREDO);
});

it('apaga só depois da confirmação e continua no mesmo provedor', async () => {
  const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const { cofre, servicos } = preparar({ fiscalapi: { segredo: SEGREDO, via: null } });
  await desenhar(<TelaProvedores />, servicos);
  await screen.findByRole('radio', { name: 'FiscalAPI, Com chave', checked: true });
  await tocar('Apagar chave');
  expect(cofre.apagar).not.toHaveBeenCalled();
  await act(async () => alerta.mock.calls[0]?.[2]?.[1]?.onPress?.());
  expect(cofre.apagar).toHaveBeenCalledWith('fiscalapi');
  expect(await screen.findByText('Chave apagada deste aparelho.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Apagar chave' })).toBeNull();
});

describe('testar', () => {
  const guardada = { fiscalapi: { segredo: SEGREDO, via: null } };

  it('some quando o adaptador não oferece', async () => {
    await desenhar(<TelaProvedores />, preparar(guardada).servicos);
    expect(await screen.findByRole('button', { name: 'Apagar chave' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Testar chave guardada' })).toBeNull();
  });

  it('só roda pelo toque e mostra o resultado', async () => {
    const testar = jest.fn<
      ReturnType<NonNullable<ProvedorNota['testarCredencial']>>,
      [Credencial, OpcoesConsulta?]
    >();
    testar.mockResolvedValueOnce(sucesso(null)).mockResolvedValueOnce(
      falha({
        provedor: 'fiscalapi',
        codigo: 'chave-recusada',
        codigoOrigem: null,
        podeRepetir: false,
        foiCobrada: false,
        idDoPedido: null,
        esperarSegundos: null,
      }),
    );
    const { consultar, servicos } = preparar(guardada, testar);
    await desenhar(<TelaProvedores />, servicos);
    await screen.findByRole('button', { name: 'Testar chave guardada' });
    expect(testar).not.toHaveBeenCalled();
    await tocar('Testar chave guardada');
    expect(await screen.findByText('O provedor aceitou a chave.')).toBeTruthy();
    await tocar('Testar chave guardada');
    expect(await screen.findByText(/O provedor não aceitou a chave/)).toBeTruthy();
    expect(consultar).not.toHaveBeenCalled();
  });

  it('trocar de provedor cancela o teste', async () => {
    const sinais: OpcoesConsulta['sinal'][] = [];
    const { servicos } = preparar(guardada, (_credencial, opcoes) => {
      sinais.push(opcoes?.sinal);
      return new Promise(() => undefined);
    });
    await desenhar(<TelaProvedores />, servicos);
    await screen.findByRole('button', { name: 'Testar chave guardada' });
    await tocar('Testar chave guardada');
    expect(sinais[0]?.aborted).toBe(false);
    await escolher('Infosimples');
    expect(sinais[0]?.aborted).toBe(true);
  });
});

it('cofre que não abre vira mensagem, com nova tentativa', async () => {
  const { cofre, servicos } = preparar();
  cofre.ler.mockRejectedValueOnce(new Error('cofre'));
  await desenhar(<TelaProvedores />, servicos);
  expect(await screen.findByText(/Não deu para ler as chaves/)).toBeTruthy();
  await tocar('Tentar de novo');
  expect(screen.queryByText(/Não deu para ler as chaves/)).toBeNull();
});

it('chave curta não mostra nenhum pedaço', () => {
  expect(resumirChave({ segredo: 'curta', via: null }).final).toBeNull();
});
