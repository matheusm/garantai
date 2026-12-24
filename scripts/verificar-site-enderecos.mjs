/** Endereços do site gerado. Usado por verificar-site.mjs e verificar-site-sitemap.mjs. */
export const PAGINA_404 = '404.html';

export const unicos = (lista) => [...new Set(lista)];

/** Arquivo que responde pelo endereço, ou o motivo de não haver um. */
export function resolver(site, url) {
  let caminho;
  try {
    caminho = decodeURIComponent(url.pathname).slice(1);
  } catch {
    return { erro: 'endereço mal formado' };
  }
  const arquivo = caminho === '' || caminho.endsWith('/') ? `${caminho}index.html` : caminho;
  if (site.arquivos.has(arquivo)) return { arquivo };
  return {
    erro: site.arquivos.has(`${caminho}/index.html`) ? 'falta a barra final' : 'não existe',
  };
}

export function lerUrl(endereco, base) {
  try {
    return new URL(endereco, base);
  } catch {
    return null;
  }
}
