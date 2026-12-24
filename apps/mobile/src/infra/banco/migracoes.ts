import { ErroPorto } from '@app/core';
import type { Conexao } from './conexao';

/**
 * SQL de cada versão do banco, na ordem. Nunca edite uma versão já publicada: acrescente outra.
 * Os filhos são apagados de forma explícita; a chave estrangeira é só uma segunda proteção.
 */
export const MIGRACOES: readonly string[] = [
  `
  CREATE TABLE compras (
    id TEXT PRIMARY KEY NOT NULL,
    loja TEXT,
    cnpj_loja TEXT,
    data_compra TEXT NOT NULL,
    total_centavos INTEGER,
    chave_nota TEXT,
    url_nota TEXT,
    origem TEXT NOT NULL,
    criada_em TEXT NOT NULL,
    atualizada_em TEXT NOT NULL
  ) STRICT;
  CREATE INDEX compras_por_chave ON compras (chave_nota);

  CREATE TABLE produtos (
    id TEXT PRIMARY KEY NOT NULL,
    compra_id TEXT NOT NULL REFERENCES compras (id),
    ordem INTEGER NOT NULL,
    nome TEXT NOT NULL,
    quantidade REAL NOT NULL,
    valor_centavos INTEGER,
    numero_serie TEXT,
    testado_em TEXT,
    garantia_id TEXT,
    garantia_inicio TEXT,
    garantia_meses INTEGER,
    estendida_meses INTEGER,
    estendida_fim TEXT,
    conserto_pedido_em TEXT,
    conserto_entregue_em TEXT,
    conserto_prazo_dias INTEGER,
    conserto_resolvido_em TEXT,
    conserto_protocolo TEXT,
    conserto_defeito TEXT,
    CHECK ((garantia_id IS NULL) = (garantia_inicio IS NULL)),
    CHECK ((garantia_id IS NULL) = (garantia_meses IS NULL)),
    CHECK (estendida_meses IS NULL OR estendida_fim IS NULL)
  ) STRICT;
  CREATE INDEX produtos_por_compra ON produtos (compra_id, ordem);

  CREATE TABLE anexos (
    id TEXT PRIMARY KEY NOT NULL,
    compra_id TEXT NOT NULL REFERENCES compras (id),
    ordem INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    nome TEXT NOT NULL,
    mime TEXT NOT NULL,
    tamanho_bytes INTEGER NOT NULL,
    caminho TEXT NOT NULL,
    criado_em TEXT NOT NULL
  ) STRICT;
  CREATE INDEX anexos_por_compra ON anexos (compra_id, ordem);

  CREATE TABLE rascunho (
    unico INTEGER PRIMARY KEY NOT NULL CHECK (unico = 1),
    dados TEXT NOT NULL
  ) STRICT;

  CREATE TABLE avisos_registrados (id TEXT PRIMARY KEY NOT NULL) STRICT;
  `,
  // Aviso registrado antes desta versão fica como confirmado: não havia como saber.
  `
  ALTER TABLE avisos_registrados ADD COLUMN instante INTEGER;
  ALTER TABLE avisos_registrados ADD COLUMN entrega TEXT NOT NULL DEFAULT 'confirmada';
  `,
];

/** Leva o banco até a última versão. Cada passo entra inteiro, junto com o número da versão. */
export async function migrar(db: Conexao, migracoes: readonly string[] = MIGRACOES): Promise<void> {
  const linha = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const atual = linha?.user_version ?? 0;
  if (atual > migracoes.length) {
    throw new ErroPorto('nao-suportado', `Banco na versão ${atual}, mais nova que a deste app`);
  }
  for (const [indice, sql] of migracoes.entries()) {
    if (indice < atual) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${indice + 1}`);
    });
  }
}
