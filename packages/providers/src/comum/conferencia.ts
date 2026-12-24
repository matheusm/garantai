/** Confere a resposta com o que está escrito na chave pedida. Vale para os três provedores. */
import { lerChave, partesDaData, type NotaConsultada } from '@app/core';

/**
 * Nem toda resposta repete a chave da nota. Mas a chave traz o CNPJ de quem emitiu e o mês da emissão:
 * se um deles não bate, os dados podem ser de outra nota. Só avisa, sem descartar, porque a consulta
 * pode ter sido paga. Campo ausente não prova nada.
 */
export function conferirComChave(nota: NotaConsultada, pedida: string): NotaConsultada {
  const chave = lerChave(pedida);
  if (!chave.ok) return nota;
  const { documentoEmitente, ano, mes } = chave.valor;
  const data = nota.dataEmissao === null ? null : partesDaData(nota.dataEmissao);
  const divergente =
    (nota.cnpj !== null && nota.cnpj !== documentoEmitente) ||
    (data !== null && (data.ano !== ano || data.mes !== mes));
  return divergente ? { ...nota, alertas: ['dados-divergentes', ...nota.alertas] } : nota;
}
