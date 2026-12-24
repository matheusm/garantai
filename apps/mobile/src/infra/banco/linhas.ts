/** Tradução entre as linhas do banco e os tipos do core. */
import type {
  Anexo,
  ChaveAcesso,
  Compra,
  DataCivil,
  Garantia,
  GarantiaEstendida,
  OrigemCompra,
  Produto,
  TipoAnexo,
} from '@app/core';

export type LinhaCompra = {
  id: string;
  loja: string | null;
  cnpj_loja: string | null;
  data_compra: DataCivil;
  total_centavos: number | null;
  chave_nota: ChaveAcesso | null;
  url_nota: string | null;
  origem: OrigemCompra;
  criada_em: string;
  atualizada_em: string;
};

export type LinhaProduto = {
  id: string;
  compra_id: string;
  ordem: number;
  nome: string;
  quantidade: number;
  valor_centavos: number | null;
  numero_serie: string | null;
  testado_em: DataCivil | null;
  garantia_id: string | null;
  garantia_inicio: DataCivil | null;
  garantia_meses: number | null;
  estendida_meses: number | null;
  estendida_fim: DataCivil | null;
  conserto_pedido_em: DataCivil | null;
  conserto_entregue_em: DataCivil | null;
  conserto_prazo_dias: number | null;
  conserto_resolvido_em: DataCivil | null;
  conserto_protocolo: string | null;
  conserto_defeito: string | null;
};

export type LinhaAnexo = {
  id: string;
  compra_id: string;
  ordem: number;
  tipo: TipoAnexo;
  nome: string;
  mime: string;
  tamanho_bytes: number;
  caminho: string;
  criado_em: string;
};

export const linhaDaCompra = (compra: Compra): LinhaCompra => ({
  id: compra.id,
  loja: compra.loja,
  cnpj_loja: compra.cnpjLoja,
  data_compra: compra.dataCompra,
  total_centavos: compra.totalCentavos,
  chave_nota: compra.chaveNota,
  url_nota: compra.urlNota,
  origem: compra.origem,
  criada_em: compra.criadaEm,
  atualizada_em: compra.atualizadaEm,
});

export function linhaDoProduto(produto: Produto, compraId: string, ordem: number): LinhaProduto {
  const { garantia, conserto } = produto;
  const estendida = garantia?.estendida ?? null;
  return {
    id: produto.id,
    compra_id: compraId,
    ordem,
    nome: produto.nome,
    quantidade: produto.quantidade,
    valor_centavos: produto.valorCentavos,
    numero_serie: produto.numeroSerie,
    testado_em: produto.testadoEm,
    garantia_id: garantia?.id ?? null,
    garantia_inicio: garantia?.inicio ?? null,
    garantia_meses: garantia?.meses ?? null,
    estendida_meses: estendida?.tipo === 'meses' ? estendida.meses : null,
    estendida_fim: estendida?.tipo === 'ate' ? estendida.fim : null,
    conserto_pedido_em: conserto?.pedidoEm ?? null,
    conserto_entregue_em: conserto?.entregueEm ?? null,
    conserto_prazo_dias: conserto?.prazoCombinadoDias ?? null,
    conserto_resolvido_em: conserto?.resolvidoEm ?? null,
    conserto_protocolo: conserto?.protocolo ?? null,
    conserto_defeito: conserto?.defeito ?? null,
  };
}

export const linhaDoAnexo = (anexo: Anexo, compraId: string, ordem: number): LinhaAnexo => ({
  id: anexo.id,
  compra_id: compraId,
  ordem,
  tipo: anexo.tipo,
  nome: anexo.nome,
  mime: anexo.mime,
  tamanho_bytes: anexo.tamanhoBytes,
  caminho: anexo.caminho,
  criado_em: anexo.criadoEm,
});

function estendidaDaLinha(linha: LinhaProduto): GarantiaEstendida | null {
  if (linha.estendida_meses !== null) return { tipo: 'meses', meses: linha.estendida_meses };
  if (linha.estendida_fim !== null) return { tipo: 'ate', fim: linha.estendida_fim };
  return null;
}

function garantiaDaLinha(linha: LinhaProduto): Garantia | null {
  const { garantia_id: id, garantia_inicio: inicio, garantia_meses: meses } = linha;
  if (id === null || inicio === null || meses === null) return null;
  return { id, inicio, meses, estendida: estendidaDaLinha(linha) };
}

const produtoDaLinha = (linha: LinhaProduto): Produto => ({
  id: linha.id,
  nome: linha.nome,
  quantidade: linha.quantidade,
  valorCentavos: linha.valor_centavos,
  numeroSerie: linha.numero_serie,
  garantia: garantiaDaLinha(linha),
  conserto:
    linha.conserto_pedido_em === null
      ? null
      : {
          pedidoEm: linha.conserto_pedido_em,
          entregueEm: linha.conserto_entregue_em,
          prazoCombinadoDias: linha.conserto_prazo_dias,
          resolvidoEm: linha.conserto_resolvido_em,
          protocolo: linha.conserto_protocolo,
          defeito: linha.conserto_defeito,
        },
  testadoEm: linha.testado_em,
});

const anexoDaLinha = (linha: LinhaAnexo): Anexo => ({
  id: linha.id,
  tipo: linha.tipo,
  nome: linha.nome,
  mime: linha.mime,
  tamanhoBytes: linha.tamanho_bytes,
  caminho: linha.caminho,
  criadoEm: linha.criado_em,
});

export const compraDasLinhas = (
  linha: LinhaCompra,
  produtos: readonly LinhaProduto[],
  anexos: readonly LinhaAnexo[],
): Compra => ({
  id: linha.id,
  loja: linha.loja,
  cnpjLoja: linha.cnpj_loja,
  dataCompra: linha.data_compra,
  totalCentavos: linha.total_centavos,
  chaveNota: linha.chave_nota,
  urlNota: linha.url_nota,
  origem: linha.origem,
  produtos: produtos.map(produtoDaLinha),
  anexos: anexos.map(anexoDaLinha),
  criadaEm: linha.criada_em,
  atualizadaEm: linha.atualizada_em,
});
