/**
 * JSON-LD permitido pelo plano de SEO: WebSite, Organization, BreadcrumbList e Article.
 * Não use FAQPage, HowTo, SoftwareApplication nem avaliação. Motivos em docs/seo-plan.md, seção 6.
 */
import { marca, urlDoSite } from '@app/marca';
import { PAGINAS, type Pagina } from './paginas';

export type DadoEstruturado = Readonly<Record<string, unknown>>;

export const urlAbsoluta = (caminho: string): string => new URL(caminho, urlDoSite).href;

export const dadosDoSite = (): DadoEstruturado => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: marca.nome,
  url: urlAbsoluta('/'),
  inLanguage: 'pt-BR',
});

export const dadosDoProjeto = (logo?: string): DadoEstruturado => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: marca.nome,
  url: urlAbsoluta('/'),
  ...(logo !== undefined && { logo: urlAbsoluta(logo) }),
  ...(marca.repositorio !== null && { sameAs: [marca.repositorio] }),
});

export const dadosDaTrilha = (pagina: Pagina): DadoEstruturado => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [PAGINAS.inicio, pagina].map(({ rotulo, caminho }, indice) => ({
    '@type': 'ListItem',
    position: indice + 1,
    name: rotulo,
    item: urlAbsoluta(caminho),
  })),
});

export interface DatasDoArtigo {
  readonly publicadoEm: Date;
  readonly revisadoEm: Date;
}

export const dadosDoArtigo = (
  pagina: Pagina,
  datas: DatasDoArtigo,
  imagem?: string,
): DadoEstruturado => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: pagina.h1,
  description: pagina.descricao,
  inLanguage: 'pt-BR',
  mainEntityOfPage: urlAbsoluta(pagina.caminho),
  author: { '@type': 'Organization', name: marca.nome, url: urlAbsoluta(PAGINAS.sobre.caminho) },
  datePublished: datas.publicadoEm.toISOString(),
  dateModified: datas.revisadoEm.toISOString(),
  ...(imagem !== undefined && { image: [urlAbsoluta(imagem)] }),
});

/** `<` escapado: um texto com "</script>" não pode fechar a marcação. */
export const serializar = (dado: DadoEstruturado): string =>
  JSON.stringify(dado).replace(/</g, '\\u003c');
