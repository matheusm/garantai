import {
  dataCivil,
  novoRascunho,
  type Anexo,
  type AvisoRegistrado,
  type ChaveAcesso,
  type Compra,
} from '@app/core';
import { compraFicticia, produtoFicticio } from '@app/core/testes';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { criarRepositorios } from './index';
import { migrar, MIGRACOES } from './migracoes';
import { conexaoDoNode } from './testes/sqliteDoNode';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
const abrir = jest.mocked(openDatabaseAsync);

function preparar() {
  const node = conexaoDoNode();
  abrir.mockResolvedValue(node.conexao as unknown as SQLiteDatabase);
  const contar = (tabela: string) => node.db.prepare(`SELECT count(*) n FROM ${tabela}`).get()?.n;
  return { ...node, contar, ...criarRepositorios() };
}

const anexo = (id: string): Anexo => ({
  id,
  tipo: 'pdf',
  nome: 'nota de teste.pdf',
  mime: 'application/pdf',
  tamanhoBytes: 10,
  caminho: `anexos/${id}.pdf`,
  criadoEm: '2026-02-06T12:00:00.000Z',
});

const CHAVE = '1'.repeat(44) as ChaveAcesso;

const completa: Compra = compraFicticia({
  cnpjLoja: '12ABC34501DE35',
  chaveNota: CHAVE,
  urlNota: 'https://exemplo.invalid/qr?p=1|2',
  origem: 'provedor',
  produtos: [
    produtoFicticio({
      id: 'z',
      nome: `Aspirador "D'água"; DROP TABLE compras; --`,
      quantidade: 1.5,
      numeroSerie: 'SÉRIE-1',
      testadoEm: dataCivil('2026-03-01'),
      garantia: {
        id: 'g-z',
        inicio: dataCivil('2026-02-10'),
        meses: 12,
        estendida: { tipo: 'meses', meses: 24 },
      },
      conserto: {
        pedidoEm: dataCivil('2026-04-01'),
        entregueEm: dataCivil('2026-04-03'),
        prazoCombinadoDias: 60,
        resolvidoEm: null,
        protocolo: 'P-1',
        defeito: 'Não liga',
      },
    }),
    produtoFicticio({
      id: 'a',
      garantia: {
        id: 'g-a',
        inicio: dataCivil('2026-02-06'),
        meses: 3,
        estendida: { tipo: 'ate', fim: dataCivil('2028-02-06') },
      },
    }),
    produtoFicticio({ id: 'm', valorCentavos: null, garantia: null }),
  ],
  anexos: [anexo('x2'), anexo('x1')],
});

beforeEach(() => abrir.mockReset());

describe('compras', () => {
  it('devolve a compra idêntica, na ordem gravada', async () => {
    const { compras } = preparar();
    await compras.salvar(completa);
    expect(await compras.buscar(completa.id)).toEqual(completa);
    expect(await compras.listar()).toEqual([completa]);
    expect(await compras.buscarPorChave(CHAVE)).toEqual(completa);
  });

  it('procura e não acha', async () => {
    const { compras } = preparar();
    expect(await compras.listar()).toEqual([]);
    expect(await compras.buscar('nada')).toBeNull();
    expect(await compras.buscarPorChave(CHAVE)).toBeNull();
    await expect(compras.apagar('nada')).resolves.toBeUndefined();
  });

  it('salvar de novo substitui produtos e anexos, sem sobra', async () => {
    const { compras, contar } = preparar();
    await compras.salvar(completa);
    const nova = { ...completa, loja: null, produtos: [completa.produtos[1]!], anexos: [] };
    await compras.salvar(nova);
    expect(await compras.listar()).toEqual([nova]);
    expect([contar('produtos'), contar('anexos')]).toEqual([1, 0]);
  });

  it('apagar leva os filhos e só os daquela compra', async () => {
    const { compras, contar } = preparar();
    const outra = compraFicticia({ id: 'outra', produtos: [produtoFicticio({ id: 'p-outra' })] });
    await compras.salvar(completa);
    await compras.salvar(outra);
    await compras.apagar(completa.id);
    expect(await compras.listar()).toEqual([outra]);
    expect([contar('produtos'), contar('anexos')]).toEqual([1, 0]);
  });

  it('lista a compra mais recente primeiro', async () => {
    const { compras } = preparar();
    const nova = (id: string, data: string) =>
      compraFicticia({ id, dataCompra: dataCivil(data), produtos: [] });
    await compras.salvar(nova('velha', '2024-01-01'));
    await compras.salvar(nova('nova', '2026-05-01'));
    expect((await compras.listar()).map(({ id }) => id)).toEqual(['nova', 'velha']);
  });

  it('se um produto não puder ser gravado, a compra anterior continua inteira', async () => {
    const { compras } = preparar();
    await compras.salvar(completa);
    const quebrada = {
      ...completa,
      loja: 'Outra',
      produtos: [produtoFicticio({ id: 'igual' }), produtoFicticio({ id: 'igual' })],
    };
    await expect(compras.salvar(quebrada)).rejects.toMatchObject({
      name: 'ErroPorto',
      codigo: 'armazenamento-falhou',
    });
    expect(await compras.listar()).toEqual([completa]);
  });

  it('substituirTudo troca tudo ou não troca nada', async () => {
    const { compras } = preparar();
    await compras.salvar(completa);
    const outra = compraFicticia({ id: 'outra' });
    await expect(compras.substituirTudo([outra, outra])).rejects.toMatchObject({
      codigo: 'armazenamento-falhou',
    });
    expect(await compras.listar()).toEqual([completa]);
    await compras.substituirTudo([outra]);
    expect(await compras.listar()).toEqual([outra]);
  });

  it('guardar do rascunho grava a compra e apaga o rascunho juntos, ou não muda nada', async () => {
    const { compras, rascunho, contar } = preparar();
    const aberto = { ...novoRascunho(completa.id, 'foto', new Date(0)), anexos: completa.anexos };
    await rascunho.salvar(aberto);
    const igual = produtoFicticio({ id: 'igual' });
    const quebrada = { ...completa, produtos: [igual, igual] };
    await expect(compras.guardarDoRascunho(quebrada)).rejects.toMatchObject({ name: 'ErroPorto' });
    expect(await rascunho.ler()).toEqual(aberto);
    expect(contar('compras')).toBe(0);
    await compras.guardarDoRascunho(completa);
    expect(await compras.listar()).toEqual([completa]);
    expect(await rascunho.ler()).toBeNull();
  });

  it('se o rascunho não puder sair, a compra também não entra', async () => {
    const { compras, rascunho, contar, db } = preparar();
    await rascunho.salvar(novoRascunho(completa.id, 'foto', new Date(0)));
    db.exec(`CREATE TRIGGER falha BEFORE DELETE ON rascunho BEGIN SELECT RAISE(ABORT, 'x'); END`);
    await expect(compras.guardarDoRascunho(completa)).rejects.toMatchObject({ name: 'ErroPorto' });
    expect([contar('compras'), contar('produtos'), contar('rascunho')]).toEqual([0, 0, 1]);
  });

  it('leitura pedida no meio de uma gravação espera ela terminar', async () => {
    const { compras } = preparar();
    await compras.salvar(completa);
    const gravando = compras.salvar({ ...completa, loja: 'Nova loja' });
    const lida = compras.buscar(completa.id);
    await gravando;
    expect(await lida).toEqual({ ...completa, loja: 'Nova loja' });
  });
});

describe('rascunho', () => {
  const rascunho = {
    ...novoRascunho('r1', 'foto', new Date(0)),
    anexos: [anexo('x')],
    alertas: ['ficticia', 'conferir-valores'] as const,
  };

  it('guarda um só, com os alertas', async () => {
    const repositorio = preparar().rascunho;
    expect(await repositorio.ler()).toBeNull();
    await repositorio.salvar({ ...rascunho, id: 'antigo' });
    await repositorio.salvar(rascunho);
    expect(await repositorio.ler()).toEqual(rascunho);
    await repositorio.apagar();
    expect(await repositorio.ler()).toBeNull();
  });

  it.each(['{"id":', 'null', '{"id":"r1"}'])('conteúdo estragado (%s) não trava', async (dados) => {
    const { rascunho: repositorio, db } = preparar();
    await repositorio.ler();
    db.prepare('INSERT INTO rascunho VALUES (1, ?)').run(dados);
    expect(await repositorio.ler()).toBeNull();
    await repositorio.salvar(rascunho);
    expect(await repositorio.ler()).toEqual(rascunho);
  });
});

it('registro de avisos troca o repetido e remove só o pedido', async () => {
  const { registroAvisos } = preparar();
  const prevista: AvisoRegistrado = { instante: 1234, entrega: 'prevista' };
  const confirmada: AvisoRegistrado = { instante: null, entrega: 'confirmada' };
  await registroAvisos.registrar(new Map([['a', prevista] as const, ['b', prevista] as const]));
  await registroAvisos.registrar(new Map([['b', confirmada] as const, ['c', prevista] as const]));
  await registroAvisos.remover(['a', 'inexistente']);
  expect(await registroAvisos.listar()).toEqual(
    new Map([
      ['b', confirmada],
      ['c', prevista],
    ]),
  );
});

describe('abertura e migração', () => {
  it('só abre na primeira chamada, uma vez, mesmo com chamadas juntas', async () => {
    const { compras, rascunho, db } = preparar();
    expect(abrir).not.toHaveBeenCalled();
    await Promise.all([compras.listar(), rascunho.ler(), compras.listar()]);
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: MIGRACOES.length });
    expect(db.prepare('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 });
  });

  it('se não abrir, falha com ErroPorto e a próxima chamada tenta de novo', async () => {
    const { compras } = preparar();
    abrir.mockRejectedValueOnce(new Error('sem acesso'));
    await expect(compras.listar()).rejects.toMatchObject({ codigo: 'armazenamento-falhou' });
    expect(await compras.listar()).toEqual([]);
  });

  it('disco cheio tem código próprio', async () => {
    const { compras } = preparar();
    abrir.mockRejectedValueOnce(new Error('Error code 13: database or disk is full'));
    await expect(compras.listar()).rejects.toMatchObject({ codigo: 'sem-espaco' });
  });

  it('recusa banco de versão mais nova, sem mexer nele', async () => {
    const { compras, db, conexao } = preparar();
    const fechar = jest.spyOn(conexao, 'closeAsync').mockResolvedValue();
    db.exec('PRAGMA user_version = 99');
    await expect(compras.listar()).rejects.toMatchObject({ codigo: 'nao-suportado' });
    expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 99 });
    expect(fechar).toHaveBeenCalled();
  });

  it('aviso registrado antes da entrega existir fica como confirmado', async () => {
    const { registroAvisos, db, conexao } = preparar();
    await migrar(conexao as unknown as SQLiteDatabase, MIGRACOES.slice(0, 1));
    db.exec("INSERT INTO avisos_registrados (id) VALUES ('antigo')");
    expect(await registroAvisos.listar()).toEqual(
      new Map([['antigo', { instante: null, entrega: 'confirmada' }]]),
    );
  });

  it('aplica só o que falta, e uma versão com erro não deixa resto', async () => {
    const { db, conexao } = conexaoDoNode();
    const alvo = conexao as unknown as SQLiteDatabase;
    await migrar(alvo, ['CREATE TABLE um (a)']);
    const comErro = ['CREATE TABLE um (a)', 'CREATE TABLE dois (a); CREATE TABLE dois (a)'];
    await expect(migrar(alvo, comErro)).rejects.toThrow();
    const tabelas = () => db.prepare('SELECT name FROM sqlite_schema').all();
    expect(tabelas()).toEqual([{ name: 'um' }]);
    await migrar(alvo, ['CREATE TABLE um (a)', 'CREATE TABLE dois (a)']);
    expect(tabelas()).toEqual([{ name: 'um' }, { name: 'dois' }]);
    expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 2 });
  });
});
