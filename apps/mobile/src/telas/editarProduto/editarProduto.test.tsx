import { dataCivil, type Compra } from '@app/core';
import { compraFicticia, comprasEmMemoria, produtoFicticio } from '@app/core/testes';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { desenhar, servicosFalsos } from '../../testes/servicosFalsos';
import { TelaEditarProduto } from './index';

jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn() },
  // A saída com navegação de verdade está em sair.test.tsx.
  usePreventRemove: () => () => undefined,
}));

const escrever = async (rotulo: string | RegExp, texto: string) =>
  fireEvent.changeText(await screen.findByLabelText(rotulo), texto);
const guardar = async (name = 'Guardar') =>
  fireEvent.press(await screen.findByRole('button', { name }));

async function abrir(compra: Compra = compraFicticia()) {
  const servicos = servicosFalsos({}, [compra]);
  await desenhar(<TelaEditarProduto produtoId="produto-1" />, servicos);
  return async () => (await servicos.compras.buscar(compra.id))!;
}

beforeEach(() => jest.clearAllMocks());

it('corrige todos os campos e fecha', async () => {
  const lerGravada = await abrir();
  await escrever('Nome do produto', '  Geladeira   375 L ');
  await escrever(/^Número de série/, 'SERIE-FICTICIA');
  await escrever(/^Valor/, '2.899,00');
  await escrever(/^Loja/, '');
  await escrever('Data da compra', '10/02/2026');
  await escrever(/^Prazo do fabricante/, '24');
  await escrever('Início da garantia', '15/02/2026');
  await escrever(/^Garantia estendida/, '12');
  await guardar();
  expect(await lerGravada()).toMatchObject({
    loja: null,
    dataCompra: '2026-02-10',
    totalCentavos: 289_900,
    produtos: [
      {
        nome: 'Geladeira 375 L',
        numeroSerie: 'SERIE-FICTICIA',
        valorCentavos: 289_900,
        garantia: {
          id: 'garantia-1',
          inicio: '2026-02-15',
          meses: 24,
          estendida: { tipo: 'meses', meses: 12 },
        },
      },
    ],
  });
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('o início acompanha a data da compra, inclusive nos outros produtos', async () => {
  const outro = produtoFicticio({ id: 'produto-2' });
  const entregueDepois = produtoFicticio({
    id: 'produto-3',
    garantia: { id: 'g3', inicio: dataCivil('2026-03-01'), meses: 12, estendida: null },
  });
  const lerGravada = await abrir(
    compraFicticia({ produtos: [produtoFicticio(), outro, entregueDepois], totalCentavos: 5 }),
  );
  await escrever('Data da compra', '01/02/202');
  await escrever('Data da compra', '01/02/2026');
  await guardar();
  const { produtos, totalCentavos } = await lerGravada();
  expect(produtos.map(({ garantia }) => garantia?.inicio)).toEqual([
    '2026-02-01',
    '2026-02-01',
    '2026-03-01',
  ]);
  expect(totalCentavos).toBe(5);
});

it.each([
  ['Nome do produto', ' ', 'Escreva o nome do produto.'],
  [/^Valor/, 'abc', 'Escreva o valor assim: 2.899,00.'],
  ['Data da compra', '25/12/2026', 'Essa data ainda não chegou.'],
  ['Data da compra', '25/1', 'Escreva a data da compra.'],
  [/^Prazo do fabricante/, '0', /de 1 a 600/],
  [/^Prazo do fabricante/, '1,5', /de 1 a 600/],
  ['Início da garantia', '05/02/2026', 'O início não pode ser antes da compra.'],
  ['Início da garantia', '01/01/9999', 'Confira o ano.'],
  [/^Garantia estendida/, '999', /de 1 a 600/],
])('recusa %s com "%s"', async (campo, texto, mensagem) => {
  const lerGravada = await abrir();
  await escrever(campo, texto);
  expect(screen.queryByText(mensagem)).toBeNull();
  await guardar();
  expect(screen.getByText(mensagem)).toBeTruthy();
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(await lerGravada()).toEqual(compraFicticia());
  expect(router.back).not.toHaveBeenCalled();
});

it('prazo em branco tira a garantia, mas não com a estendida preenchida', async () => {
  const lerGravada = await abrir();
  await escrever(/^Garantia estendida/, '6');
  await escrever(/^Prazo do fabricante/, '');
  await guardar();
  expect(screen.getByText(/ou tire a estendida/)).toBeTruthy();
  await escrever(/^Garantia estendida/, '');
  await guardar();
  expect((await lerGravada()).produtos[0]?.garantia).toBeNull();
});

it('cadastra a garantia que faltava, a partir da compra', async () => {
  const lerGravada = await abrir(
    compraFicticia({ produtos: [produtoFicticio({ garantia: null })] }),
  );
  await escrever(/^Prazo do fabricante/, '12');
  await guardar();
  expect((await lerGravada()).produtos[0]?.garantia).toEqual({
    id: 'novo-1',
    inicio: '2026-02-06',
    meses: 12,
    estendida: null,
  });
});

it('estendida com data final: exige data completa e pode ser tirada', async () => {
  const garantia = {
    id: 'garantia-1',
    inicio: dataCivil('2026-02-06'),
    meses: 12,
    estendida: { tipo: 'ate' as const, fim: dataCivil('2028-01-01') },
  };
  const lerGravada = await abrir(compraFicticia({ produtos: [produtoFicticio({ garantia })] }));
  await escrever('Garantia estendida até', '01/01');
  await guardar();
  expect(screen.getByText(/Escreva a data final/)).toBeTruthy();
  await guardar('Tirar garantia estendida');
  await guardar();
  expect((await lerGravada()).produtos[0]?.garantia?.estendida).toBeNull();
});

it('se não gravar, mantém o que foi escrito e deixa tentar de novo', async () => {
  const salvar = jest.fn().mockRejectedValueOnce(new Error('disco')).mockResolvedValue(undefined);
  const compras = { ...comprasEmMemoria([compraFicticia()]), salvar };
  await desenhar(<TelaEditarProduto produtoId="produto-1" />, servicosFalsos({ compras }));
  await escrever('Nome do produto', 'Nome novo');
  await guardar();
  expect(await screen.findByText(/Seus dados continuam aqui/)).toBeTruthy();
  expect(screen.getByLabelText('Nome do produto').props.value).toBe('Nome novo');
  await guardar('Tentar de novo');
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('produto inexistente mostra mensagem', async () => {
  await desenhar(<TelaEditarProduto produtoId="outro" />);
  expect(await screen.findByText('Produto não encontrado')).toBeTruthy();
});
