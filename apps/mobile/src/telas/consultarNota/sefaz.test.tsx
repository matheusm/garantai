import type { ConsultaSefaz, ErroProvedor, NotaConsultada } from '@app/core';
import { dataCivil } from '@app/core';
import { rascunhoEmMemoria } from '@app/core/testes';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { rotas } from '../../navegacao/rotas';
import { rotaDoRascunho } from '../../recursos/arquivos/captura';
import { abrirTela } from '../../recursos/cadastro/testes/navegar';
import { rascunhoDoCodigo } from '../../recursos/cadastro/testes/rascunhos';
import { servicosFalsos } from '../../testes/servicosFalsos';
import { TelaConsultarNota } from './index';

const NOTA: NotaConsultada = {
  provedor: 'sefaz',
  loja: 'Loja de teste',
  cnpj: null,
  dataEmissao: dataCivil('2026-12-19'),
  totalCentavos: 10_000,
  itens: [{ nome: 'TV', quantidade: 1, valorUnitarioCentavos: null, totalCentavos: 10_000 }],
  alertas: [],
};
const ERRO: ErroProvedor = {
  provedor: 'sefaz',
  codigo: 'resposta-inesperada',
  codigoOrigem: 'PAGINA_MUDOU',
  idDoPedido: null,
  podeRepetir: false,
  foiCobrada: false,
  esperarSegundos: null,
};

function montar(consultar: ConsultaSefaz['consultar'], comChave = false) {
  const base = servicosFalsos();
  const espiao = jest.fn(consultar);
  const servicos = servicosFalsos({
    rascunho: rascunhoEmMemoria(rascunhoDoCodigo()),
    sefaz: { nomePara: () => 'Sefaz de Alagoas', consultar: espiao },
    cofre: {
      ...base.cofre,
      ler: async (id) => (comChave && id === 'fiscalapi' ? { segredo: 'x', via: null } : null),
    },
  });
  return { servicos, espiao };
}
const tocar = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const abrir = async (montado: ReturnType<typeof montar>) => {
  await abrirTela(rotas.consultarNota, TelaConsultarNota, montado.servicos);
  await screen.findByRole('header', { name: 'Buscar na Sefaz de Alagoas?' });
};

it('sem chave nenhuma, a nota lida já leva à consulta na Sefaz', async () => {
  const { servicos } = montar(async () => ({ ok: true, valor: NOTA }));
  expect(await rotaDoRascunho(servicos, rascunhoDoCodigo())).toBe(rotas.consultarNota);
  const teste = rascunhoDoCodigo({ alertas: ['ficticia'] });
  expect(await rotaDoRascunho(servicos, teste)).toBe(rotas.conferirCompra);
  expect(await rotaDoRascunho(servicosFalsos(), rascunhoDoCodigo())).toBe(rotas.conferirCompra);
});

it('só busca depois do toque, preenche e abre a conferência', async () => {
  const montado = montar(async () => ({ ok: true, valor: NOTA }));
  await abrir(montado);
  expect(screen.getByText(/É grátis/)).toBeTruthy();
  expect(montado.espiao).not.toHaveBeenCalled();
  await tocar('Buscar os dados');
  await waitFor(() => expect(screen).toHavePathname(rotas.conferirCompra));
  expect(montado.espiao).toHaveBeenCalledTimes(1);
  expect(await montado.servicos.rascunho.ler()).toMatchObject({
    loja: 'Loja de teste',
    dataCompra: '2026-12-19',
    itens: [{ nome: 'TV', escolhido: true }],
  });
});

it('se a página mudou, não fala em cobrança e oferece os provedores', async () => {
  await abrir(montar(async () => ({ ok: false, erro: ERRO }), true));
  await tocar('Buscar os dados');
  expect(await screen.findByText(/Sefaz de Alagoas respondeu de um jeito/)).toBeTruthy();
  expect(screen.queryByText(/cobr/)).toBeNull();
  await tocar('Ver outras opções');
  expect(await screen.findByRole('button', { name: 'Consultar com a FiscalAPI' })).toBeTruthy();
});

it('cancelar não fala em cobrança', async () => {
  await abrir(montar(() => new Promise(() => undefined)));
  await tocar('Buscar os dados');
  expect(await screen.findByText(/Buscando na Sefaz de Alagoas/)).toBeTruthy();
  await tocar('Cancelar');
  expect(screen.getByText('Consulta cancelada.')).toBeTruthy();
});
