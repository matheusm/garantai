import { paraCentavos, type AlertaNota } from '@app/core';
import { campo, texto } from '../comum/leitura';
import {
  ehHomologacao,
  lerProdutos,
  primeiraData,
  primeiroCnpj,
  type ItemBruto,
  type RespostaLida,
  type TotalLido,
} from './nota';
import { lerDinheiro, lerQuantidade } from './valores';

function lerCancelada(valor: unknown): AlertaNota | null {
  if (String(valor) === 'true') return 'cancelada';
  return String(valor) === 'false' ? null : 'situacao-nao-confirmada';
}

const lerItem = (produto: unknown): ItemBruto => ({
  nome: texto(campo(produto, 'nome')),
  quantidade: lerQuantidade(campo(produto, 'quantidade'), campo(produto, 'normalizado_quantidade')),
  unitario: lerDinheiro(
    campo(produto, 'valor_unitario'),
    campo(produto, 'normalizado_valor_unitario'),
  ),
  // O nome do campo muda entre estados.
  total: lerDinheiro(
    campo(produto, 'valor_total_produto') ?? campo(produto, 'valor_total_do_produto'),
    campo(produto, 'normalizado_valor_total_produto') ??
      campo(produto, 'normalizado_valor_total_do_produto'),
  ),
});

/** O que foi pago. Sem esse campo, ou com zero suspeito, usa o total menos o desconto. */
function lerTotal(dados: unknown): TotalLido {
  const dinheiro = (nome: string) =>
    lerDinheiro(campo(dados, nome), campo(dados, `normalizado_${nome}`));
  const pago = dinheiro('valor_a_pagar');
  const bruto = dinheiro('valor_total');
  const desconto = dinheiro('valor_desconto');
  const [valorPago] = pago.opcoes;
  const [valorBruto] = bruto.opcoes;
  const liquido = valorBruto === undefined ? null : valorBruto - (desconto.opcoes[0] ?? 0);

  if (valorPago !== undefined && (valorPago > 0 || liquido === null || liquido <= 0)) {
    return { centavos: paraCentavos(valorPago), conferir: pago.duvidosa };
  }
  return {
    centavos: paraCentavos(liquido),
    conferir: valorPago === 0 || bruto.duvidosa || desconto.duvidosa,
  };
}

/** `data[0]` de `sefaz/nfce`. Não lê `consumidor`, que traz CPF e nome. */
export function lerNfce(dados: unknown): RespostaLida {
  const informacoes = campo(dados, 'informacoes_nota');
  return {
    chaves: [campo(informacoes, 'chave_acesso')],
    nota: {
      loja: texto(campo(dados, 'emitente', 'nome_razao_social')),
      cnpj: primeiroCnpj(campo(dados, 'emitente', 'cnpj')),
      dataEmissao: primeiraData(campo(informacoes, 'data_emissao')),
      total: lerTotal(dados),
      itens: lerProdutos(campo(dados, 'produtos'), lerItem),
      situacao: lerCancelada(campo(dados, 'cancelada')),
      ficticia: ehHomologacao(campo(informacoes, 'ambiente')),
      resumida: false,
    },
  };
}
