/** Resposta de `POST /api/consultar-nfe-xml-sem-certificado`. */
import { sucesso, type AlertaNota } from '@app/core';
import { conferirComChave } from '../comum/conferencia';
import { campo, lista, texto } from '../comum/leitura';
import {
  falhar,
  faltaDado,
  houveCobranca,
  outraChave,
  semDados,
  statusDesconhecido,
  type LeituraNota,
} from './leituraNota';
import { lerXmlNfe } from './xml';

/** O XML não informa se a nota foi cancelada depois: a situação fica sempre por confirmar. */
function lerNota(
  resultado: unknown,
  chave: string,
  ficticia: boolean,
  cobrada: boolean | null,
): LeituraNota {
  if (outraChave(campo(resultado, 'chave'), chave)) {
    return falhar('resposta-inesperada', 'chave-diferente', cobrada);
  }
  const xml = campo(resultado, 'xml');
  if (typeof xml !== 'string') return falhar('resposta-inesperada', 'sem-xml', cobrada);
  const dados = lerXmlNfe(xml);
  if (dados === null) return falhar('resposta-inesperada', 'xml-ilegivel', cobrada);
  const { totalDeItens, homologacao, chave: chaveDoXml, ...lida } = dados;
  if (outraChave(chaveDoXml, chave)) {
    return falhar('resposta-inesperada', 'chave-diferente', cobrada);
  }
  if (semDados(lida)) return falhar('resposta-inesperada', 'nota-vazia', cobrada);

  const alertas: AlertaNota[] = ['situacao-nao-confirmada'];
  if (ficticia || homologacao) alertas.push('ficticia');
  if (faltaDado(lida, lida.itens, totalDeItens)) alertas.push('incompleta');
  return sucesso(conferirComChave({ provedor: 'fiscalapi', ...lida, alertas }, chave));
}

/**
 * Diferente da NFC-e, a primeira consulta de uma NF-e não encontrada é cobrada. Repetida logo
 * depois, não é. Por isso, sem `creditos_cobrados`, a resposta é "não sei".
 */
export function lerRespostaNfe(resposta: unknown, chave: string, ficticia: boolean): LeituraNota {
  const cobrada = houveCobranca(resposta);
  const resultado = lista(campo(resposta, 'resultados'))?.[0];
  switch (texto(campo(resultado, 'status'))) {
    case 'ok':
      return lerNota(resultado, chave, ficticia, cobrada);
    case 'nao_encontrado':
      return falhar('nota-nao-encontrada', 'nao_encontrado', cobrada);
    case 'erro':
      return falhar('sefaz-indisponivel', 'erro', cobrada ?? false);
    case null:
      return falhar('resposta-inesperada', 'sem-status', cobrada);
    default:
      return statusDesconhecido(cobrada);
  }
}
