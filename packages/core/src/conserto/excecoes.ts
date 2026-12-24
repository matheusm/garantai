export interface ExcecaoConserto {
  readonly codigo:
    | 'prazo-combinado'
    | 'troca-de-pecas'
    | 'produto-essencial'
    | 'celular'
    | 'consertado-depois'
    | 'sem-produto-igual';
  readonly titulo: string;
  readonly texto: string;
  readonly base: string;
}

/** Mostre todas junto do resultado, não só no rodapé. Resumo de docs/seo-plan.md, seção 3.2. */
export const EXCECOES_CONSERTO: readonly ExcecaoConserto[] = [
  {
    codigo: 'prazo-combinado',
    titulo: 'Prazo combinado',
    texto:
      'O prazo pode ser combinado entre 7 e 180 dias. Em contrato de adesão, a lei pede cláusula separada e concordância expressa do consumidor.',
    base: 'CDC, art. 18, § 2º',
  },
  {
    codigo: 'troca-de-pecas',
    titulo: 'Troca de peças que prejudica o produto',
    texto:
      'Se a troca comprometer a qualidade ou as características, ou diminuir o valor do produto, a lei prevê as alternativas sem esperar o prazo.',
    base: 'CDC, art. 18, § 3º',
  },
  {
    codigo: 'produto-essencial',
    titulo: 'Produto essencial',
    texto:
      'A lei também dispensa a espera para produto essencial, mas não traz uma lista. O Idec cita geladeira e fogão como exemplos.',
    base: 'CDC, art. 18, § 3º; Idec',
  },
  {
    codigo: 'celular',
    titulo: 'Celular',
    texto:
      'Celular não é automaticamente essencial. A Terceira Turma do STJ decidiu, por maioria, que depende do caso.',
    base: 'STJ, REsp 2.226.610',
  },
  {
    codigo: 'consertado-depois',
    titulo: 'Consertado depois do prazo',
    texto:
      'Se o aparelho voltou consertado e foi usado por muito tempo, o STJ já negou a devolução do dinheiro em um caso assim.',
    base: 'STJ, REsp 2.103.427',
  },
  {
    codigo: 'sem-produto-igual',
    titulo: 'Sem produto igual para a troca',
    texto:
      'Pode haver troca por outro de espécie, marca ou modelo diferente, com acerto da diferença de preço.',
    base: 'CDC, art. 18, § 4º',
  },
];

/** Mostre quando o prazo cadastrado acabou. O prazo legal pode ainda não ter começado. */
export const DEFEITO_OCULTO =
  'Se o defeito estava escondido e só apareceu agora, a lei conta o prazo a partir de quando ele fica evidente (CDC, art. 26, § 3º): 90 dias para produto durável. Reclame logo e por escrito.';

/** Mostre junto do registro do conserto: apagar a primeira data mudaria a conta. */
export const DEFEITO_QUE_VOLTA =
  'Se o mesmo defeito voltar, apague a data da solução e mantenha a data da primeira reclamação. Em um caso assim, o STJ não aceitou recomeçar a conta (REsp 1.684.132).';

export const AVISO_JURIDICO =
  'Informação geral, não consultoria jurídica. O resultado depende do seu caso, dos documentos e do contrato. Em caso de dúvida, procure o Procon, a Defensoria Pública ou um advogado.';
