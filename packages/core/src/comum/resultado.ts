/** Falha esperada volta como valor. Exceção fica para defeito de programação e para os portos. */
export type Resultado<T, E> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly erro: E };

export const sucesso = <T>(valor: T): { readonly ok: true; readonly valor: T } => ({
  ok: true,
  valor,
});

export const falha = <E>(erro: E): { readonly ok: false; readonly erro: E } => ({
  ok: false,
  erro,
});
