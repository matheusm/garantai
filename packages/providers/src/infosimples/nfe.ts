import { paraCentavos, type AlertaNota } from '@app/core';
import { campo, texto } from '../comum/leitura';
import {
  ehHomologacao,
  lerProdutos,
  primeiraData,
  primeiroCnpj,
  primeiroTexto,
  type ItemBruto,
  type RespostaLida,
  type TotalLido,
} from './nota';
import { lerDinheiro, lerQuantidade } from './valores';

/** Lê o item da nota completa e o da resumida, que usam nomes diferentes. */
const lerItem = (produto: unknown): ItemBruto => ({
  nome: texto(campo(produto, 'descricao')),
  quantidade: lerQuantidade(
    primeiroTexto(campo(produto, 'quantidade_comercial'), campo(produto, 'quantidade')),
    campo(produto, 'qtd'),
  ),
  unitario: lerDinheiro(
    primeiroTexto(campo(produto, 'valor_unitario_comercial'), campo(produto, 'valor_unidade')),
  ),
  total: lerDinheiro(
    primeiroTexto(campo(produto, 'valor'), campo(produto, 'valor_produto')),
    campo(produto, 'normalizado_valor'),
  ),
});

function lerTotal(dados: unknown, resumida: unknown): TotalLido {
  const leituras = [
    lerDinheiro(campo(dados, 'nfe', 'valor_total'), campo(dados, 'nfe', 'normalizado_valor_total')),
    lerDinheiro(campo(resumida, 'valor_total'), campo(resumida, 'normalizado_valor_total')),
    lerDinheiro(
      campo(dados, 'totais', 'valor_nfe'),
      campo(dados, 'totais', 'normalizado_valor_nfe'),
    ),
  ];
  // Na resumida, os campos da completa podem vir vazios ou com zero.
  const escolhida =
    leituras.find(({ opcoes }) => (opcoes[0] ?? 0) > 0) ??
    leituras.find(({ opcoes }) => opcoes.length > 0);
  return {
    centavos: paraCentavos(escolhida?.opcoes[0]),
    conferir: escolhida?.duvidosa ?? false,
  };
}

/** A fonte só mostra "AUTORIZADA". Qualquer outro texto vira alerta. */
function lerSituacao(situacao: string | null): AlertaNota | null {
  if (situacao === null) return 'situacao-nao-confirmada';
  if (/cancel/i.test(situacao)) return 'cancelada';
  return /^(uso )?autorizad[ao]\b/i.test(situacao) ? null : 'situacao-irregular';
}

/**
 * `data[0]` de `sefaz/nfe`. O formato de `resumida` nesta rota é inferência: a documentação só o
 * mostra na consulta da Receita Federal. Por isso cada dado é procurado nos dois lugares.
 */
export function lerNfe(dados: unknown): RespostaLida {
  const nfe = campo(dados, 'nfe');
  const resumida = campo(dados, 'resumida');
  const daCompleta = lerProdutos(campo(dados, 'produtos'), lerItem);
  const itens =
    daCompleta.length > 0 ? daCompleta : lerProdutos(campo(resumida, 'produtos'), lerItem);
  const emitentes = [campo(dados, 'emitente'), campo(resumida, 'emitente'), campo(nfe, 'emitente')];
  return {
    chaves: [
      campo(dados, 'normalizado_chave_acesso') ?? campo(dados, 'chave_acesso'),
      campo(resumida, 'nfe', 'normalizado_chave_acesso'),
    ],
    nota: {
      loja: primeiroTexto(
        ...emitentes.flatMap((e) => [campo(e, 'nome_fantasia'), campo(e, 'nome')]),
      ),
      cnpj: primeiroCnpj(
        ...emitentes.flatMap((e) => [campo(e, 'normalizado_cnpj'), campo(e, 'cnpj')]),
      ),
      dataEmissao: primeiraData(campo(nfe, 'data_emissao'), campo(resumida, 'nfe', 'data_emissao')),
      total: lerTotal(dados, resumida),
      itens,
      situacao: lerSituacao(
        primeiroTexto(campo(nfe, 'situacao'), campo(resumida, 'nfe', 'situacao')),
      ),
      ficticia: ehHomologacao(campo(nfe, 'situacao_ambiente')),
      resumida:
        String(campo(dados, 'nfe_completa')) === 'false' ||
        (daCompleta.length === 0 && itens.length > 0),
    },
  };
}
