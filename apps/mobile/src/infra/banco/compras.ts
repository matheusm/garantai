import type { Compra, RepositorioCompras } from '@app/core';
import type { Banco, Conexao } from './conexao';
import {
  compraDasLinhas,
  linhaDaCompra,
  linhaDoAnexo,
  linhaDoProduto,
  type LinhaAnexo,
  type LinhaCompra,
  type LinhaProduto,
} from './linhas';

/** Tabela e colunas vêm do código; só os valores vêm da pessoa, sempre por parâmetro. */
async function inserir(
  db: Conexao,
  tabela: 'compras' | 'produtos' | 'anexos',
  linha: Readonly<Record<string, string | number | null>>,
): Promise<void> {
  const colunas = Object.keys(linha);
  const marcas = colunas.map(() => '?').join(', ');
  await db.runAsync(
    `INSERT INTO ${tabela} (${colunas.join(', ')}) VALUES (${marcas})`,
    Object.values(linha),
  );
}

async function inserirCompra(db: Conexao, compra: Compra): Promise<void> {
  await inserir(db, 'compras', linhaDaCompra(compra));
  for (const [ordem, produto] of compra.produtos.entries()) {
    await inserir(db, 'produtos', linhaDoProduto(produto, compra.id, ordem));
  }
  for (const [ordem, anexo] of compra.anexos.entries()) {
    await inserir(db, 'anexos', linhaDoAnexo(anexo, compra.id, ordem));
  }
}

async function apagarCompra(db: Conexao, id: string): Promise<void> {
  await db.runAsync('DELETE FROM produtos WHERE compra_id = ?', [id]);
  await db.runAsync('DELETE FROM anexos WHERE compra_id = ?', [id]);
  await db.runAsync('DELETE FROM compras WHERE id = ?', [id]);
}

function agruparPorCompra<T extends { compra_id: string }>(linhas: readonly T[]): Map<string, T[]> {
  const grupos = new Map<string, T[]>();
  for (const linha of linhas) {
    const grupo = grupos.get(linha.compra_id);
    if (grupo) grupo.push(linha);
    else grupos.set(linha.compra_id, [linha]);
  }
  return grupos;
}

async function listar(db: Conexao): Promise<readonly Compra[]> {
  const compras = await db.getAllAsync<LinhaCompra>(
    'SELECT * FROM compras ORDER BY data_compra DESC, criada_em DESC, id',
    [],
  );
  const produtos = agruparPorCompra(
    await db.getAllAsync<LinhaProduto>('SELECT * FROM produtos ORDER BY ordem', []),
  );
  const anexos = agruparPorCompra(
    await db.getAllAsync<LinhaAnexo>('SELECT * FROM anexos ORDER BY ordem', []),
  );
  return compras.map((c) => compraDasLinhas(c, produtos.get(c.id) ?? [], anexos.get(c.id) ?? []));
}

async function completar(db: Conexao, linha: LinhaCompra | null): Promise<Compra | null> {
  if (linha === null) return null;
  const produtos = await db.getAllAsync<LinhaProduto>(
    'SELECT * FROM produtos WHERE compra_id = ? ORDER BY ordem',
    [linha.id],
  );
  const anexos = await db.getAllAsync<LinhaAnexo>(
    'SELECT * FROM anexos WHERE compra_id = ? ORDER BY ordem',
    [linha.id],
  );
  return compraDasLinhas(linha, produtos, anexos);
}

export const criarRepositorioCompras = (banco: Banco): RepositorioCompras => ({
  listar: () => banco.ler('compras.listar', listar),
  buscar: (id) =>
    banco.ler('compras.buscar', async (db) =>
      completar(
        db,
        await db.getFirstAsync<LinhaCompra>('SELECT * FROM compras WHERE id = ?', [id]),
      ),
    ),
  buscarPorChave: (chave) =>
    banco.ler('compras.buscarPorChave', async (db) =>
      completar(
        db,
        await db.getFirstAsync<LinhaCompra>(
          'SELECT * FROM compras WHERE chave_nota = ? ORDER BY criada_em DESC, id LIMIT 1',
          [chave],
        ),
      ),
    ),
  salvar: (compra) =>
    banco.gravar('compras.salvar', async (db) => {
      await apagarCompra(db, compra.id);
      await inserirCompra(db, compra);
    }),
  guardarDoRascunho: (compra) =>
    banco.gravar('compras.guardarDoRascunho', async (db) => {
      await apagarCompra(db, compra.id);
      await inserirCompra(db, compra);
      await db.runAsync('DELETE FROM rascunho', []);
    }),
  apagar: (id) => banco.gravar('compras.apagar', (db) => apagarCompra(db, id)),
  substituirTudo: (compras) =>
    banco.gravar('compras.substituirTudo', async (db) => {
      await db.runAsync('DELETE FROM produtos', []);
      await db.runAsync('DELETE FROM anexos', []);
      await db.runAsync('DELETE FROM compras', []);
      for (const compra of compras) await inserirCompra(db, compra);
    }),
});
