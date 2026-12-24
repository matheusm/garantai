import type { AlertaNota, ErroRascunho } from '@app/core';

export const TEXTO_DO_ALERTA: Readonly<Record<AlertaNota, string>> = {
  cancelada: 'Esta nota aparece como cancelada. Fale com a loja antes de contar com ela.',
  'situacao-irregular':
    'Esta nota não aparece como autorizada. Fale com a loja antes de contar com ela.',
  'situacao-nao-confirmada':
    'O provedor não informou se esta nota está autorizada ou se foi cancelada.',
  ficticia: 'Esta nota é de um ambiente de teste. Confira se é mesmo a nota da sua compra.',
  'conferir-valores': 'Os valores lidos não batem entre si. Compare com a sua nota.',
  'dados-divergentes':
    'A loja ou a data desta resposta não bate com o código da sua nota. Podem ser dados de outra compra: confira tudo.',
  incompleta: 'A nota veio com dados faltando. Complete o que estiver em branco.',
};

const TEXTO_DO_ERRO: Readonly<Record<ErroRascunho | 'sem-rascunho', string>> = {
  'falta-data': 'Preencha a data da compra.',
  'data-no-futuro': 'A data da compra está no futuro. Confira.',
  'entrega-invalida': 'O dia da entrega precisa ficar entre a compra e hoje. Confira.',
  'falta-produto': 'Escolha um produto para continuar.',
  'produto-sem-nome': 'Preencha o nome do produto.',
  'meses-invalidos': 'Confira os meses de garantia.',
  'sem-rascunho': 'Não achamos a compra que você estava preenchendo.',
};

/** Um problema por vez: o primeiro já diz o que fazer. `null` quando está tudo certo. */
export function textoDosErros(erros: readonly (ErroRascunho | 'sem-rascunho')[]): string | null {
  const [primeiro] = erros;
  return primeiro === undefined ? null : TEXTO_DO_ERRO[primeiro];
}
