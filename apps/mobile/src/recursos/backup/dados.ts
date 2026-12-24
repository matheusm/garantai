/** Confere cada campo de `dados.json` antes de ele chegar perto do banco. */
import {
  falha,
  lerChave,
  MESES_MAXIMO,
  sucesso,
  type Anexo,
  type ChaveAcesso,
  type Compra,
  type Conserto,
  type Garantia,
  type GarantiaEstendida,
  type Produto,
  type Resultado,
} from '@app/core';
import { anexosDe, nomeDeAnexoValido } from './formato';
import {
  comFormato,
  data,
  instante,
  inteiro,
  lista,
  numero,
  objeto,
  ouNulo,
  texto,
  umDe,
  ValorInvalido,
  type Leitor,
} from './leitores';

const id = comFormato(/^\S{1,200}$/);
const centavos = ouNulo(inteiro(0));
const meses = inteiro(1, MESES_MAXIMO);
const textoOuNulo = ouNulo(texto());

const chave: Leitor<ChaveAcesso> = (valor) => {
  const lida = lerChave(texto()(valor));
  if (!lida.ok) throw new ValorInvalido('chave da nota inválida');
  return lida.valor.chave;
};

const estendida: Leitor<GarantiaEstendida> = (valor) => {
  const o = objeto(valor);
  return umDe(['meses', 'ate'])(o.tipo) === 'meses'
    ? { tipo: 'meses', meses: meses(o.meses) }
    : { tipo: 'ate', fim: data(o.fim) };
};

const garantia: Leitor<Garantia> = (valor) => {
  const o = objeto(valor);
  return {
    id: id(o.id),
    inicio: data(o.inicio),
    meses: meses(o.meses),
    estendida: ouNulo(estendida)(o.estendida),
  };
};

const conserto: Leitor<Conserto> = (valor) => {
  const o = objeto(valor);
  return {
    pedidoEm: data(o.pedidoEm),
    entregueEm: ouNulo(data)(o.entregueEm),
    prazoCombinadoDias: ouNulo(inteiro(0, 3650))(o.prazoCombinadoDias),
    resolvidoEm: ouNulo(data)(o.resolvidoEm),
    protocolo: textoOuNulo(o.protocolo),
    defeito: textoOuNulo(o.defeito),
  };
};

const produto: Leitor<Produto> = (valor) => {
  const o = objeto(valor);
  return {
    id: id(o.id),
    nome: texto()(o.nome),
    quantidade: numero(0)(o.quantidade),
    valorCentavos: centavos(o.valorCentavos),
    numeroSerie: textoOuNulo(o.numeroSerie),
    garantia: ouNulo(garantia)(o.garantia),
    conserto: ouNulo(conserto)(o.conserto),
    testadoEm: ouNulo(data)(o.testadoEm),
  };
};

const anexo: Leitor<Anexo> = (valor) => {
  const o = objeto(valor);
  const caminho = texto()(o.caminho);
  if (!nomeDeAnexoValido(caminho)) throw new ValorInvalido('caminho de anexo inválido');
  return {
    id: id(o.id),
    tipo: umDe(['foto', 'pdf', 'xml'])(o.tipo),
    nome: texto()(o.nome),
    mime: comFormato(/^[a-z]+\/[a-z0-9.+*-]+$/i)(o.mime),
    tamanhoBytes: inteiro(0)(o.tamanhoBytes),
    caminho,
    criadoEm: instante(o.criadoEm),
  };
};

const compra: Leitor<Compra> = (valor) => {
  const o = objeto(valor);
  return {
    id: id(o.id),
    loja: textoOuNulo(o.loja),
    cnpjLoja: textoOuNulo(o.cnpjLoja),
    dataCompra: data(o.dataCompra),
    totalCentavos: centavos(o.totalCentavos),
    chaveNota: ouNulo(chave)(o.chaveNota),
    urlNota: ouNulo(comFormato(/^https?:\/\/\S+$/i))(o.urlNota),
    origem: umDe(['codigo', 'provedor', 'foto', 'pdf', 'manual'])(o.origem),
    produtos: lista(produto)(o.produtos),
    anexos: lista(anexo)(o.anexos),
    criadaEm: instante(o.criadaEm),
    atualizadaEm: instante(o.atualizadaEm),
  };
};

function conferirRepetidos(valores: readonly string[]): void {
  if (new Set(valores).size !== valores.length) throw new ValorInvalido('valor repetido');
}

/** A primeira compra que o backup não aceita, para a tela dizer qual corrigir. */
export const compraRecusada = (compras: readonly Compra[]): Compra | null =>
  compras.find((atual) => !lerDados({ compras: [atual] }).ok) ?? null;

export function lerDados(valor: unknown): Resultado<readonly Compra[], 'dados-invalidos'> {
  try {
    const compras = lista(compra)(objeto(valor).compras);
    const produtos = compras.flatMap((c) => c.produtos);
    const anexos = anexosDe(compras);
    conferirRepetidos(compras.map((c) => c.id));
    conferirRepetidos(produtos.map((p) => p.id));
    conferirRepetidos(produtos.flatMap((p) => (p.garantia ? [p.garantia.id] : [])));
    conferirRepetidos(anexos.map((a) => a.id));
    conferirRepetidos(anexos.map((a) => a.caminho));
    return sucesso(compras);
  } catch (erro) {
    if (erro instanceof ValorInvalido) return falha('dados-invalidos');
    throw erro;
  }
}
