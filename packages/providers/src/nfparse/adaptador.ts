import {
  falha,
  lerCodigo,
  sucesso,
  type ConsultaNota,
  type ErroProvedor,
  type NotaConsultada,
  type ProvedorNota,
  type Resultado,
  type TipoNota,
} from '@app/core';
import { conferirComChave } from '../comum/conferencia';
import { erroDoHttp } from '../comum/erros';
import { campo, lista, objeto } from '../comum/leitura';
import type { DependenciasAdaptador } from '../contrato';
import { montarAcesso } from './acesso';
import { erroAntesDaRede, erroDoCorpo, erroDoStatus } from './erros';
import { ehDeOutraNota, montarNota } from './nota';

/** A empresa declara limite de 20 s. A folga deixa chegar o erro dela. */
const TEMPO_LIMITE_MS = 30_000;

const MODELOS: readonly TipoNota[] = ['nfce', 'nfe'];

/**
 * Endereço que pode ser enviado, igual ao do QR: porta e codificação fazem parte dele. A empresa não
 * documenta consulta só pela chave, então sem endereço não há o que enviar.
 */
function enderecoAceito({ nota, urlQr }: ConsultaNota): string | null {
  if (urlQr === null || !MODELOS.includes(nota.tipo)) return null;
  const lido = lerCodigo(urlQr);
  // `urlQr` nulo na leitura: o texto é só a chave, não um endereço.
  if (!lido.ok || lido.valor.urlQr === null) return null;
  // Um QR falso levaria a empresa a abrir qualquer endereço, inclusive da rede de alguém. Os
  // endereços de consulta em produção de todos os estados são `.gov.br` (conferido em 24/12/2026 em
  // github.com/nfephp-org/sped-nfe), então não há exceção.
  if (!lido.valor.siteOficial) return null;
  return lido.valor.nota.chave === nota.chave ? urlQr : null;
}

/** Vale para as duas vias, porque as fontes divergem sobre o status dos erros. */
function lerCorpo(json: unknown, chave: string): Resultado<NotaConsultada, ErroProvedor> {
  const ok = campo(json, 'ok');
  // O motivo só vem em texto livre, que não decide nada aqui.
  if (ok === false) return falha(erroDoCorpo('provedor-indisponivel', 'ok=false'));
  const invoice = objeto(campo(json, 'invoice'));
  const items = lista(campo(json, 'items'));
  if (ok !== true || invoice === null || items === null) {
    return falha(erroDoCorpo('resposta-inesperada'));
  }
  if (ehDeOutraNota(invoice, chave)) return falha(erroDoCorpo('resposta-inesperada'));
  const nota = montarNota(invoice, items);
  if (nota) return sucesso(conferirComChave(nota, chave));
  // Lista vazia sem dados da loja é o mesmo caso do HTTP 422.
  return falha(
    items.length === 0 ? erroDoCorpo('nota-nao-encontrada') : erroDoCorpo('resposta-inesperada'),
  );
}

/** Sem `testarCredencial`: não há rota documentada que confira a chave sem gastar consulta. */
export const criarNfparse = ({ http }: DependenciasAdaptador): ProvedorNota => ({
  id: 'nfparse',

  async consultar(consulta, credencial, { sinal } = {}) {
    const url = enderecoAceito(consulta);
    if (url === null) return falha(erroAntesDaRede('nota-nao-aceita'));
    const acesso = montarAcesso(credencial);
    if (acesso === null) return falha(erroAntesDaRede('chave-recusada'));

    const resposta = await http.enviar({
      metodo: 'POST',
      url: acesso.url,
      cabecalhos: acesso.cabecalhos,
      corpo: { tipo: 'json', valor: { url } },
      tempoLimiteMs: TEMPO_LIMITE_MS,
      ...(sinal && { sinal }),
    });
    if (!resposta.ok) return falha(erroDoHttp('nfparse', resposta.erro));
    const { status, json } = resposta.valor;
    if (status < 200 || status > 299) return falha(erroDoStatus(resposta.valor, acesso.via));
    return lerCorpo(json, consulta.nota.chave);
  },
});
