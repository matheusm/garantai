import {
  DEFEITO_OCULTO,
  formatarDataLonga,
  formatarDiaMes,
  type SituacaoGarantia,
} from '@app/core';

export interface TextosDoLembrete {
  readonly frase: string;
  readonly numero: number | null;
  readonly complemento: string;
  readonly subtitulo: string;
  readonly orientacao: string;
}

const PERGUNTAS_GELADEIRA = 'A porta fecha bem? Faz barulho estranho? O freezer congela por igual?';
const PERGUNTAS = 'Liga normalmente? Faz barulho estranho? Todas as funções respondem?';

export function textosDoLembrete(
  nome: string,
  situacao: SituacaoGarantia | null,
): TextosDoLembrete {
  const teste = {
    subtitulo: 'Teste antes que acabe',
    orientacao: /geladeira|refrigerador/i.test(nome) ? PERGUNTAS_GELADEIRA : PERGUNTAS,
  };
  if (situacao === null) {
    return {
      ...teste,
      frase: nome,
      numero: null,
      complemento: 'Sem garantia cadastrada',
      subtitulo: 'Teste seu produto',
    };
  }
  const { estado, diasRestantes, fim } = situacao;
  if (estado === 'vencida') {
    return {
      frase: `A garantia de ${nome} acabou em ${formatarDataLonga(fim)}`,
      numero: null,
      complemento: 'Garantia vencida',
      subtitulo: 'Achou um defeito?',
      orientacao: `O prazo que você cadastrou acabou. Ainda pode valer a pena falar com a loja ou o fabricante. ${DEFEITO_OCULTO}`,
    };
  }
  if (estado === 'ultimo-dia') {
    return {
      ...teste,
      frase: `A garantia de ${nome} acaba hoje`,
      numero: null,
      complemento: `Último dia, ${formatarDiaMes(fim)}`,
    };
  }
  return {
    ...teste,
    frase: `A garantia de ${nome} acaba em`,
    numero: diasRestantes,
    complemento: `${diasRestantes === 1 ? 'dia' : 'dias'}, em ${formatarDiaMes(fim)}`,
  };
}
