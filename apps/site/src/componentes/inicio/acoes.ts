import type { Marca } from '@app/marca';

export interface Acao {
  readonly rotulo: string;
  readonly href: string;
}

type Enderecos = Pick<Marca, 'repositorio' | 'lojaIos' | 'lojaAndroid'>;

export const appPublicado = ({ lojaIos, lojaAndroid }: Enderecos): boolean =>
  lojaIos !== null || lojaAndroid !== null;

/** Lojas quando existirem; antes disso, o código. Sem endereço, nenhum botão. */
export function acoesDoApp({ repositorio, lojaIos, lojaAndroid }: Enderecos): readonly Acao[] {
  const lojas = [
    { rotulo: 'Baixar na App Store', href: lojaIos },
    { rotulo: 'Baixar no Google Play', href: lojaAndroid },
  ].flatMap(({ rotulo, href }) => (href === null ? [] : [{ rotulo, href }]));
  if (lojas.length > 0) return lojas;
  return repositorio === null ? [] : [{ rotulo: 'Ver o código no GitHub', href: repositorio }];
}
