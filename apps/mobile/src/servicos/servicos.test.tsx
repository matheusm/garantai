import { novoRascunho } from '@app/core';
import { compraFicticia, comprasEmMemoria, produtoFicticio } from '@app/core/testes';
import { act, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { AGORA, desenhar, servicosFalsos } from '../testes/servicosFalsos';
import { useCompras, useHoje, useProduto } from './index';
import { criarLoja } from './loja';

function Resumo() {
  const compras = useCompras();
  const produto = useProduto('produto-1');
  const hoje = useHoje();
  const total = compras.estado === 'pronto' ? compras.valor.length : compras.estado;
  const nome = produto.estado === 'pronto' ? (produto.valor?.produto.nome ?? 'nenhum') : '...';
  return <Text>{`${total} ${nome} ${hoje}`}</Text>;
}

it('gravar atualiza a tela e agenda os avisos', async () => {
  const servicos = servicosFalsos();
  await desenhar(<Resumo />, servicos);
  expect(await screen.findByText('0 nenhum 2026-12-24')).toBeTruthy();
  await act(() => servicos.compras.salvar(compraFicticia()));
  expect(screen.getByText('1 Produto de teste 2026-12-24')).toBeTruthy();
  expect((await servicos.agenda.agendados()).size).toBe(2);
  await act(() => servicos.compras.apagar('compra-1'));
  expect(screen.getByText('0 nenhum 2026-12-24')).toBeTruthy();
  expect((await servicos.agenda.agendados()).size).toBe(0);
});

it('ao abrir, o rascunho que já virou compra some da tela sem perder os arquivos', async () => {
  const limparSobras = jest.fn().mockResolvedValue(undefined);
  const apagar = jest.fn();
  const base = servicosFalsos();
  const servicos = servicosFalsos({ anexos: { ...base.anexos, limparSobras, apagar } }, [
    compraFicticia(),
  ]);
  await servicos.rascunho.salvar(novoRascunho('compra-1', 'foto', AGORA));
  await servicos.arrumarNaAbertura();
  expect(servicos.lojaRascunho.ler()).toEqual({ estado: 'pronto', valor: null });
  expect(apagar).not.toHaveBeenCalled();
  expect(limparSobras).toHaveBeenCalledTimes(1);
});

it('trocar o nome do produto troca o texto dos avisos já agendados', async () => {
  const servicos = servicosFalsos();
  await servicos.compras.salvar(compraFicticia());
  const nova = compraFicticia({ produtos: [produtoFicticio({ nome: 'Geladeira' })] });
  await servicos.compras.salvar(nova);
  const titulos = [...(await servicos.agenda.agendados()).values()].map(({ titulo }) => titulo);
  expect(titulos).toHaveLength(2);
  expect(titulos.every((titulo) => titulo.endsWith(': Geladeira'))).toBe(true);
});

it('falha no aviso não parece falha ao guardar', async () => {
  const agendar = jest.fn().mockRejectedValue(new Error('sistema'));
  const base = servicosFalsos();
  const servicos = servicosFalsos({ agenda: { ...base.agenda, agendar } });
  await servicos.compras.salvar(compraFicticia());
  expect(agendar).toHaveBeenCalled();
  expect(servicos.lojaCompras.ler()).toMatchObject({ estado: 'pronto' });
});

it('mostra erro quando o banco não abre', async () => {
  const compras = { ...comprasEmMemoria(), listar: () => Promise.reject(new Error('disco')) };
  await desenhar(<Resumo />, servicosFalsos({ compras }));
  expect(await screen.findByText('erro ... 2026-12-24')).toBeTruthy();
});

it('ignora leitura antiga que termina depois', async () => {
  const respostas: ((valor: string) => void)[] = [];
  const loja = criarLoja(() => new Promise<string>((resolver) => respostas.push(resolver)));
  const [velha, nova] = [loja.recarregar(), loja.recarregar()];
  respostas[1]?.('nova');
  await nova;
  respostas[0]?.('velha');
  await velha;
  expect(loja.ler()).toEqual({ estado: 'pronto', valor: 'nova' });
});
