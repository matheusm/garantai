import type { CodigoErroProvedor, IdProvedor, TipoNota } from '@app/core';
import type { DescricaoProvedor } from '@app/providers';

export const NAO_TESTADA = 'Integração ainda não testada com chave real.';

const NOMES_DOS_MODELOS: Readonly<Partial<Record<TipoNota, string>>> = {
  nfce: 'NFC-e (cupom com QR Code)',
  nfe: 'NF-e (comum em compras pela internet)',
  'cfe-sat': 'CF-e SAT',
};

export function textoDasNotas(provedor: DescricaoProvedor): string {
  const { modelos, precisaDoQr, avisoDeCobertura } = provedor;
  const nomes = modelos.flatMap((modelo) => NOMES_DOS_MODELOS[modelo] ?? []).join(' e ');
  return [
    `${nomes}.`,
    precisaDoQr ? 'Precisa do QR Code: só o código de 44 posições não basta.' : null,
    avisoDeCobertura,
  ]
    .filter((parte) => parte !== null)
    .join(' ');
}

const PREFIXO_DA_NFPARSE = 'nfp_';

/** Só avisa: o formato das chaves pode mudar, e quem sabe onde criou a sua é a pessoa. */
export function avisoDaVia(id: IdProvedor, segredo: string, via: string | null): string | null {
  if (id !== 'nfparse' || segredo === '' || via === null) return null;
  const pareceDireta = segredo.startsWith(PREFIXO_DA_NFPARSE);
  if (pareceDireta && via === 'rapidapi') {
    return 'Esta chave parece criada direto na NFParse. Confira a opção acima.';
  }
  return !pareceDireta && via === 'direta'
    ? 'Esta chave não parece criada direto na NFParse. Confira a opção acima.'
    : null;
}

export const ERROS_DO_TESTE: Readonly<Record<CodigoErroProvedor, string>> = {
  'chave-recusada': 'O provedor não aceitou a chave. Confira se ela foi copiada inteira.',
  'sem-acesso': 'O provedor reconheceu o pedido, mas a conta não tem acesso a este serviço.',
  'sem-saldo': 'A conta está sem saldo.',
  'limite-atingido': 'A conta atingiu o limite de uso. Tente mais tarde.',
  'nota-nao-encontrada': 'O provedor respondeu de um jeito inesperado. A chave não foi confirmada.',
  'codigo-recusado': 'O provedor respondeu de um jeito inesperado. A chave não foi confirmada.',
  'nota-nao-aceita': 'O provedor respondeu de um jeito inesperado. A chave não foi confirmada.',
  'estado-indisponivel': 'O serviço está indisponível agora. A chave não foi confirmada.',
  'sefaz-indisponivel': 'O serviço está indisponível agora. A chave não foi confirmada.',
  'provedor-indisponivel': 'O provedor está indisponível agora. A chave não foi confirmada.',
  'tempo-esgotado': 'O provedor demorou demais. A chave não foi confirmada.',
  'sem-internet': 'Não deu para falar com o provedor. Confira a internet e tente de novo.',
  'cancelada-pela-pessoa': 'Teste cancelado.',
  'resposta-inesperada': 'O provedor respondeu de um jeito inesperado. A chave não foi confirmada.',
  desconhecido: 'O provedor recusou o teste sem dizer o motivo. A chave não foi confirmada.',
};
