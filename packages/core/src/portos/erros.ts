export type CodigoErroPorto =
  | 'armazenamento-falhou'
  | 'sem-espaco'
  | 'nao-encontrado'
  /** Formato não aceito, arquivo vazio ou conteúdo que não combina com o tipo. */
  | 'arquivo-invalido'
  /** Passa de `LIMITE_ANEXO_BYTES`. */
  | 'arquivo-grande'
  | 'arquivo-ausente'
  | 'permissao-negada'
  | 'nao-suportado';

/**
 * Único erro que um porto pode lançar. A mensagem é técnica: não vai para a tela e não pode conter
 * chave de provedor, chave da nota nem dado pessoal.
 */
export class ErroPorto extends Error {
  override readonly name = 'ErroPorto';
  readonly codigo: CodigoErroPorto;

  constructor(codigo: CodigoErroPorto, mensagem: string, opcoes?: { readonly cause?: unknown }) {
    super(mensagem, opcoes);
    this.codigo = codigo;
  }
}

export const ehErroPorto = (erro: unknown): erro is ErroPorto => erro instanceof ErroPorto;
