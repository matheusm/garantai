import type { CodigoErroProvedor, ErroProvedor } from '@app/core';

const MOTIVOS: Readonly<Record<CodigoErroProvedor, (provedor: string) => string>> = {
  'chave-recusada': (p) =>
    `A sua chave da ${p} não foi aceita. Confira se ela foi copiada inteira e se o lugar onde você a criou está certo.`,
  'sem-acesso': (p) =>
    `A chave não dá acesso a esta consulta. Na sua conta da ${p}, veja se a chave está ativa, se há saldo ou limite, e se falta aceitar plano ou termos.`,
  'sem-saldo': (p) => `A sua conta na ${p} está sem saldo para consultar.`,
  'limite-atingido': (p) => `Você chegou ao limite de consultas da ${p} por enquanto.`,
  'nota-nao-encontrada': (p) =>
    `A ${p} não encontrou esta nota. Se a compra é de hoje, ela pode ainda não ter sido registrada.`,
  'codigo-recusado': (p) =>
    `A ${p} recusou o código da nota. Compare as 44 posições com a sua nota.`,
  'nota-nao-aceita': (p) =>
    `Não dá para consultar esta nota com a ${p}: ela não lê este tipo de nota ou precisa do QR Code. Nada foi enviado.`,
  'estado-indisponivel': (p) => `A ${p} não consulta notas do estado desta loja.`,
  'sefaz-indisponivel': () => 'O site da Sefaz, que guarda as notas, não respondeu.',
  'provedor-indisponivel': (p) => `A ${p} está fora do ar ou com problema.`,
  'tempo-esgotado': (p) => `A ${p} demorou demais para responder.`,
  'sem-internet': () =>
    'A conexão falhou ou caiu no meio da consulta. O rascunho fica guardado, e você pode consultar depois nesta mesma tela.',
  'cancelada-pela-pessoa': () => 'Você cancelou a consulta.',
  'resposta-inesperada': (p) => `A ${p} respondeu de um jeito que o app não entendeu.`,
  desconhecido: () => 'Aconteceu um erro que o app não reconhece.',
};

/** Na NFParse, este erro só vem do RapidAPI, que não separa as duas causas. */
const SEM_ACESSO_NO_RAPIDAPI =
  'O RapidAPI recusou o pedido. A chave pode estar errada, ou falta assinar a API da NFParse na sua conta do RapidAPI, o que é preciso até no plano grátis.';

export const motivoDoErro = ({ codigo, provedor: id }: ErroProvedor, provedor: string): string =>
  id === 'nfparse' && codigo === 'sem-acesso' ? SEM_ACESSO_NO_RAPIDAPI : MOTIVOS[codigo](provedor);

/** Recusa feita no aparelho: sem código da empresa, foi o app que nem chegou a enviar. */
const nadaFoiEnviado = ({ foiCobrada, codigoOrigem }: ErroProvedor): boolean =>
  foiCobrada === false && codigoOrigem === null;

/** Só afirma cobrança quando o provedor informou. */
export function textoDaCobranca(erro: ErroProvedor, provedor: string): string | null {
  if (erro.provedor === 'sefaz') return null;
  if (erro.foiCobrada === true) return `A ${provedor} informou que cobrou esta consulta.`;
  // O motivo já diz que nada foi enviado.
  if (erro.codigo === 'nota-nao-aceita') return null;
  if (nadaFoiEnviado(erro)) return 'Nada foi enviado, então não houve cobrança.';
  if (erro.foiCobrada === false) return `Pelas regras da ${provedor}, este erro não é cobrado.`;
  return `Não sabemos se a ${provedor} cobrou esta consulta. Tentar de novo pode gerar outra cobrança.`;
}

const UNIDADES = [
  [86_400, 'dia'],
  [3600, 'hora'],
  [60, 'minuto'],
] as const;

export function textoDaEspera({ esperarSegundos }: ErroProvedor): string | null {
  if (esperarSegundos === null || esperarSegundos <= 0) return null;
  // A cota de um provedor pode levar semanas para voltar: usa a maior unidade que cabe.
  const [tamanho, nome] = UNIDADES.find(([s]) => esperarSegundos >= s) ?? [1, 'segundo'];
  const quantos = Math.ceil(esperarSegundos / tamanho);
  return `Espere ${quantos} ${nome}${quantos === 1 ? '' : 's'} antes de tentar de novo.`;
}

/** Problemas que só se resolvem na chave ou na conta do provedor. */
export const ehProblemaDeChave = ({ codigo }: ErroProvedor): boolean =>
  codigo === 'chave-recusada' || codigo === 'sem-acesso' || codigo === 'sem-saldo';

export const AVISO_INTEGRACAO = 'Integração ainda não testada com chave real.';
