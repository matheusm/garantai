import { ehErroPorto, formatarDataCurta, type Compra } from '@app/core';
import { LIMITE_TOTAL_MB, type Contagem, type ErroBackup } from '../../recursos/backup';

const quantos = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`;

export const textoCompras = (n: number): string => quantos(n, 'compra', 'compras');

/** "3 compras, 5 produtos e 2 arquivos" */
export const textoContagem = ({ compras, produtos, anexos }: Contagem): string =>
  `${textoCompras(compras)}, ${quantos(produtos, 'produto', 'produtos')} e ${quantos(anexos, 'arquivo', 'arquivos')}`;

export const ERROS_AO_CRIAR: Readonly<Partial<Record<ErroBackup, string>>> = {
  vazio: 'Ainda não há compras para exportar.',
  'grande-demais': `Seus arquivos passam de ${LIMITE_TOTAL_MB} MB, e o app não consegue juntar tudo em um backup. Suas compras continuam aqui. Você ainda pode exportar só os dados e guardar as fotos e os PDFs à parte, pela tela de cada produto.`,
  'dados-invalidos':
    'Uma das compras tem um dado que o backup não aceita. Nada foi exportado e suas compras continuam aqui.',
};

/** Diz qual compra corrigir. Sem isso, a pessoa teria de abrir uma por uma. */
export function textoDaCompraRecusada({ dataCompra, produtos }: Compra): string {
  const nome = produtos[0]?.nome.slice(0, 60);
  const qual = nome
    ? `${nome}, de ${formatarDataCurta(dataCompra)}`
    : formatarDataCurta(dataCompra);
  return `Esta compra tem um dado que o backup não aceita: ${qual}. Confira nome, loja, número de série e o registro do conserto. Nada foi exportado e suas compras continuam aqui.`;
}

const MB = 1024 * 1024;

/** Quanto já foi usado, antes de o limite impedir a exportação. */
export function textoDoTamanho(bytes: number): string {
  const usado = bytes < MB ? 'menos de 1 MB' : `${Math.ceil(bytes / MB)} MB`;
  return `Suas fotos e seus PDFs ocupam ${usado}. Um backup completo leva até ${LIMITE_TOTAL_MB} MB.`;
}

export const ERROS_AO_LER: Readonly<Record<ErroBackup, string>> = {
  'nao-e-backup': 'Este arquivo não é um backup deste app.',
  'versao-nova': 'Este backup foi feito em uma versão mais nova. Atualize o app e tente de novo.',
  'grande-demais': `Este backup passa de ${LIMITE_TOTAL_MB} MB, o limite do app.`,
  'nome-invalido': 'Este arquivo tem conteúdo que o app não reconhece e foi recusado.',
  corrompido: 'Este backup está incompleto ou foi alterado.',
  'dados-invalidos': 'Este backup tem dados que o app não consegue ler.',
  vazio: 'Este backup não tem nenhuma compra.',
};

export const NADA_MUDOU = 'Nada mudou neste aparelho.';

export function motivoDaFalha(erro: unknown, padrao: string): string {
  if (ehErroPorto(erro) && erro.codigo === 'sem-espaco')
    return 'Falta espaço neste aparelho. Suas compras continuam como estavam.';
  if (ehErroPorto(erro) && erro.codigo === 'nao-suportado') {
    return 'Este aparelho não oferece o menu de compartilhar.';
  }
  return padrao;
}
