/** Resposta de `POST /api/consultar-nfce`. */
import { lerData, paraCentavos, sucesso, type AlertaNota, type ItemNota } from '@app/core';
import { conferirComChave } from '../comum/conferencia';
import { campo, lista, objeto, texto } from '../comum/leitura';
import {
  cnpj,
  decimal,
  falhar,
  faltaDado,
  houveCobranca,
  outraChave,
  quantidade,
  semDados,
  statusDesconhecido,
  type LeituraNota,
} from './leituraNota';

function lerItem(valor: unknown): ItemNota | null {
  const nome = texto(campo(valor, 'descricao'));
  if (nome === null) return null;
  return {
    nome,
    quantidade: quantidade(campo(valor, 'quantidade')),
    valorUnitarioCentavos: paraCentavos(decimal(campo(valor, 'valor_unitario'))),
    totalCentavos: paraCentavos(decimal(campo(valor, 'valor_total'))),
  };
}

function lerNota(resposta: unknown, chave: string, ficticia: boolean): LeituraNota {
  const cobrada = houveCobranca(resposta);
  const situacao = texto(campo(resposta, 'situacao', 'codigo'));
  // A documentação põe nota denegada em `nao_encontrado`. Se vier como `ok`, vale o mesmo.
  if (situacao === 'denegada' || situacao === 'nao_existe') {
    return falhar('nota-nao-encontrada', situacao, cobrada);
  }

  const nota = objeto(campo(resposta, 'nota'));
  if (nota === null) return falhar('resposta-inesperada', 'sem-nota', cobrada);
  if (outraChave(campo(resposta, 'chave'), chave) || outraChave(nota['chave'], chave)) {
    return falhar('resposta-inesperada', 'chave-diferente', cobrada);
  }

  const brutos = lista(nota['itens']) ?? [];
  const itens = brutos.map(lerItem).filter((item) => item !== null);
  const lida = {
    loja: texto(campo(nota, 'emitente', 'razao_social')),
    cnpj: cnpj(campo(nota, 'emitente', 'cnpj')),
    dataEmissao: lerData(texto(nota['emissao'])),
    totalCentavos: paraCentavos(decimal(nota['valor_total'])),
    itens,
  };
  if (semDados(lida)) return falhar('resposta-inesperada', 'nota-vazia', cobrada);

  const cancelada =
    situacao === 'cancelada' || texto(campo(resposta, 'situacao', 'cancelada_em')) !== null;
  const alertas: AlertaNota[] = [];
  if (cancelada) alertas.push('cancelada');
  // "desconhecida", ausente ou nova não quer dizer autorizada.
  else if (situacao !== 'autorizada') alertas.push('situacao-nao-confirmada');
  if (ficticia) alertas.push('ficticia');
  if (faltaDado(lida, itens, brutos.length)) alertas.push('incompleta');
  return sucesso(conferirComChave({ provedor: 'fiscalapi', ...lida, alertas }, chave));
}

/**
 * HTTP 200 não quer dizer que a nota veio: quem decide é `status`. Só a nota encontrada é cobrada,
 * segundo a documentação, mas `creditos_cobrados` vale mais quando vem na resposta.
 */
export function lerRespostaNfce(resposta: unknown, chave: string, ficticia: boolean): LeituraNota {
  const naoCobrada = houveCobranca(resposta) ?? false;
  switch (texto(campo(resposta, 'status'))) {
    case 'ok':
      return lerNota(resposta, chave, ficticia);
    case 'nao_encontrado':
      return falhar('nota-nao-encontrada', 'nao_encontrado', naoCobrada);
    case 'uf_indisponivel':
      return falhar('estado-indisponivel', 'uf_indisponivel', naoCobrada);
    case 'erro':
      return falhar('sefaz-indisponivel', 'erro', naoCobrada);
    case null:
      return falhar('resposta-inesperada', 'sem-status', houveCobranca(resposta));
    default:
      return statusDesconhecido(houveCobranca(resposta));
  }
}
