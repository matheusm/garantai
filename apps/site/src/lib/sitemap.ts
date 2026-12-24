/**
 * Data de cada guia no sitemap: a mesma `revisadoEm` que aparece na página. As outras páginas não
 * guardam data própria e saem sem `lastmod`; a data do build diria que tudo mudou a cada publicação.
 */
import { readdirSync, readFileSync } from 'node:fs';

/** Lê os arquivos direto: a configuração do Astro roda antes das coleções de conteúdo. */
export function lerRevisoes(
  pasta: URL = new URL('../content/guias/', import.meta.url),
): ReadonlyMap<string, string> {
  return new Map(
    readdirSync(pasta)
      .filter((nome) => nome.endsWith('.md'))
      .map((nome) => {
        const [, data = ''] =
          /^revisadoEm: (.+)$/m.exec(readFileSync(new URL(nome, pasta), 'utf8')) ?? [];
        return [`/${nome.replace(/\.md$/, '')}/`, new Date(data).toISOString()];
      }),
  );
}

export function comRevisao<T extends { url: string }>(
  item: T,
  revisoes: ReadonlyMap<string, string>,
): T & { lastmod?: string } {
  const lastmod = revisoes.get(new URL(item.url).pathname);
  return lastmod === undefined ? item : { ...item, lastmod };
}
