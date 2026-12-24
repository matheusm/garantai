import { marca } from '@app/marca';
import { normalizarChave, type ErroCodigo } from '@app/core';

export const TAMANHO_DA_CHAVE = 44;

export const APOIO = `Lemos o QR code do cupom e o código de barras da nota. Comprou online? Compartilhe o PDF com o ${marca.nome}.`;

/** A câmera leu alguma coisa que não serve. Ela continua procurando. */
export const dicaDaCamera = (erro: ErroCodigo): string =>
  erro === 'link-sem-chave'
    ? 'Este QR code abre um site, mas não traz o código da nota. Procure outro ou digite a chave.'
    : 'Este código não é de uma nota. Procure o QR code do cupom ou o código de barras com 44 posições.';

/** A pessoa digitou ou colou a chave. */
export function erroDaChave(erro: ErroCodigo, texto: string): string {
  switch (erro) {
    case 'vazia':
      return 'Digite a chave que está na nota.';
    case 'tamanho':
      return `A chave tem ${TAMANHO_DA_CHAVE} letras e números. Aqui há ${normalizarChave(texto).length}.`;
    case 'formato':
      return 'Há uma letra ou um sinal fora do lugar. Compare cada grupo com a nota.';
    case 'estado':
      return 'Os dois primeiros números não são de nenhum estado. Compare com a nota.';
    case 'mes':
      return 'O quinto e o sexto números formam um mês que não existe. Compare com a nota.';
    case 'digito-verificador':
      return 'Um dos caracteres está trocado. Compare cada grupo com a nota.';
    case 'link-sem-chave':
      return 'Este endereço não traz a chave da nota. Digite as 44 posições.';
  }
}
