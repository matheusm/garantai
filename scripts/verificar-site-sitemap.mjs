/** Confere o sitemap: endereços, páginas que faltam e data de revisão. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { lerUrl, PAGINA_404, resolver, unicos } from './verificar-site-enderecos.mjs';

const lerEntradas = (xml, tag) =>
  parse(xml)
    .querySelectorAll(tag)
    .map((no) => ({
      endereco: no.querySelector('loc')?.text.trim() ?? '',
      lastmod: no.querySelector('lastmod')?.text.trim(),
    }));

/** Data de revisão que a página declara no JSON-LD, se houver. O JSON ilegível já vira outra falha. */
function dataDeRevisao(pagina) {
  for (const script of pagina.raiz.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const { dateModified } = JSON.parse(script.rawText);
      if (dateModified) return dateModified;
    } catch {
      continue;
    }
  }
  return undefined;
}

function conferirLastmod(lastmod, revisao) {
  if (!revisao) return lastmod ? `lastmod ${lastmod} sem data de revisão na página` : null;
  if (!lastmod) return 'lastmod ausente';
  return Date.parse(lastmod) === Date.parse(revisao)
    ? null
    : `lastmod ${lastmod} diferente da revisão ${revisao}`;
}

/** Endereços de página do sitemap, com a data. Falha de leitura entra em `falhas`. */
function lerSitemap(site, falhas) {
  const indice = 'sitemap-index.xml';
  if (!site.arquivos.has(indice)) {
    falhas.push(`${indice}: ausente`);
    return [];
  }
  const ler = (arquivo, tag) => lerEntradas(readFileSync(join(site.pasta, arquivo), 'utf8'), tag);
  return ler(indice, 'sitemap').flatMap(({ endereco }) => {
    const url = lerUrl(endereco);
    const { arquivo, erro } =
      url?.origin === site.origem ? resolver(site, url) : { erro: 'fora do site' };
    if (!erro) return ler(arquivo, 'url');
    falhas.push(`${indice}: "${endereco}": ${erro}`);
    return [];
  });
}

export function conferirSitemap(paginas, site) {
  const falhas = [];
  const entradas = lerSitemap(site, falhas);
  const enderecos = entradas.map(({ endereco }) => endereco);
  const datas = new Map(entradas.map(({ endereco, lastmod }) => [endereco, lastmod]));
  const porArquivo = new Map(paginas.map((pagina) => [pagina.arquivo, pagina]));
  if (enderecos.length !== new Set(enderecos).size) falhas.push('sitemap: endereço repetido');
  for (const endereco of unicos(enderecos)) {
    const url = lerUrl(endereco);
    const pagina = url?.origin === site.origem && porArquivo.get(resolver(site, url).arquivo);
    if (!pagina) falhas.push(`sitemap: "${endereco}" não existe no site`);
    else if (pagina.canonicas[0] !== endereco) {
      falhas.push(`sitemap: "${endereco}" diferente da canônica "${pagina.canonicas[0] ?? ''}"`);
    } else {
      const erro = conferirLastmod(datas.get(endereco), dataDeRevisao(pagina));
      if (erro) falhas.push(`sitemap: "${endereco}": ${erro}`);
    }
  }
  const noSitemap = new Set(enderecos);
  for (const { arquivo, url } of paginas) {
    if (arquivo !== PAGINA_404 && !noSitemap.has(url.href))
      falhas.push(`${arquivo}: fora do sitemap`);
  }
  return falhas;
}
