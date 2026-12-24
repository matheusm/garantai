import { marca } from '@app/marca';
import { PAGINAS } from './paginas';

export interface ImagemSocial {
  /** Arquivo de 1200 x 630 em `public/`. */
  readonly caminho: string;
  readonly alt: string;
}

/** Imagem de compartilhamento de quem não tem uma própria. Para refazer: componentes/inicio/imagens/gerar.ts. */
export const IMAGEM_PADRAO: ImagemSocial = {
  caminho: '/social.png',
  alt: `${marca.nome}: ${PAGINAS.inicio.h1}`,
};

/** Logo quadrado de 512 px em `public/`, para os dados da Organization. */
export const LOGO = '/logo.png';
