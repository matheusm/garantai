/**
 * Confere o site já gerado. Uso: `node scripts/verificar-site.mjs [pasta]`, depois de `pnpm build:site`.
 * Não abre link externo nem mede Lighthouse. As metas estão em docs/seo-plan.md, seções 7 e 8.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { parse } from 'node-html-parser';
import { lerUrl, PAGINA_404, resolver, unicos } from './verificar-site-enderecos.mjs';
import { conferirSitemap } from './verificar-site-sitemap.mjs';

const TITULO_MAXIMO = 60;
/** Bytes de JavaScript inicial, comprimido. Tipo de página fora desta lista usa o limite geral. */
const JS_POR_TIPO = { guia: 0 };
const JS_GERAL = 30 * 1024;

const TIPOS_PROIBIDOS = new Set(['FAQPage', 'Review', 'AggregateRating', 'Rating']);
const CAMPOS_PROIBIDOS = new Set(['aggregateRating', 'review', 'reviews', 'reviewRating']);

const ENDERECOS = [
  // A canônica tem conferência própria.
  ['[href]:not([rel="canonical"])', 'href'],
  ['[src]', 'src'],
  ['[poster]', 'poster'],
];

/** Caminhos relativos à pasta, com "/". */
const listarArquivos = (pasta) =>
  readdirSync(pasta, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => relative(pasta, join(entrada.parentPath, entrada.name)))
    .map((caminho) => caminho.split(sep).join('/'))
    .sort();

/** "sobre/index.html" vira "/sobre/"; "404.html" vira "/404.html". */
const caminhoPublico = (arquivo) => `/${arquivo.replace(/(^|\/)index\.html$/, '$1')}`;

function exigirUm(rotulo, valores) {
  if (valores.length === 0 || valores.every((valor) => !valor)) return [`${rotulo} ausente`];
  return valores.length > 1 ? [`${rotulo} repetido na página (${valores.length})`] : [];
}

function lerPagina(pasta, arquivo, origem) {
  const raiz = parse(readFileSync(join(pasta, arquivo), 'utf8'));
  const textos = (seletor) => raiz.querySelectorAll(seletor).map((no) => no.text.trim());
  const atributos = (seletor, nome) =>
    raiz.querySelectorAll(seletor).map((no) => no.getAttribute(nome)?.trim() ?? '');
  const robos = atributos('meta[name="robots"], meta[name="googlebot"]', 'content').join(',');
  return {
    arquivo,
    raiz,
    url: new URL(caminhoPublico(arquivo), origem),
    // Um <title> dentro de <svg> é o nome do desenho, não o da página.
    titulos: textos('head title'),
    descricoes: atributos('meta[name="description"]', 'content'),
    canonicas: atributos('link[rel="canonical"]', 'href'),
    h1s: textos('h1'),
    imagens: atributos('meta[property="og:image"]', 'content'),
    noindex: /\b(noindex|none)\b/i.test(robos),
  };
}

function conferirCabecalho(pagina, provisorio) {
  const eh404 = pagina.arquivo === PAGINA_404;
  const titulo = pagina.titulos[0] ?? '';
  const tamanho = [...titulo].length;
  const falhas = [
    ...exigirUm('título', pagina.titulos),
    ...exigirUm('descrição', pagina.descricoes),
    ...exigirUm('H1', pagina.h1s),
  ];
  if (tamanho > TITULO_MAXIMO) {
    falhas.push(`título com ${tamanho} caracteres (limite ${TITULO_MAXIMO}): "${titulo}"`);
  }
  if (!eh404) {
    falhas.push(...exigirUm('canônica', pagina.canonicas));
    const [canonica] = pagina.canonicas;
    if (canonica && canonica !== pagina.url.href) {
      falhas.push(`canônica "${canonica}" diferente do endereço "${pagina.url.href}"`);
    }
  }
  if (pagina.noindex && !provisorio && !eh404) falhas.push('noindex fora da fase provisória');
  if (!pagina.noindex && provisorio) falhas.push('sem noindex na fase provisória');
  if (!pagina.noindex && eh404) falhas.push('página 404 sem noindex');
  return falhas;
}

function conferirImagemSocial(pagina, site) {
  if (!pagina.imagens.some(Boolean)) return ['imagem social ausente'];
  return pagina.imagens.flatMap((endereco) => {
    const url = lerUrl(endereco);
    if (!url) return [`imagem social sem endereço completo: "${endereco}"`];
    if (url.origin !== site.origem) return [`imagem social fora do site: "${endereco}"`];
    const { erro } = resolver(site, url);
    return erro ? [`imagem social "${endereco}": ${erro}`] : [];
  });
}

function listarEnderecos(raiz) {
  const simples = ENDERECOS.flatMap(([seletor, nome]) =>
    raiz.querySelectorAll(seletor).map((no) => no.getAttribute(nome) ?? ''),
  );
  const conjuntos = raiz
    .querySelectorAll('[srcset]')
    .flatMap((no) => (no.getAttribute('srcset') ?? '').split(/,\s+/))
    .map((parte) => parte.trim().split(/\s+/)[0] ?? '');
  return unicos([...simples, ...conjuntos]);
}

function conferirLinks(pagina, site) {
  return listarEnderecos(pagina.raiz).flatMap((endereco) => {
    if (endereco.trim() === '') return ['link vazio'];
    const url = lerUrl(endereco, pagina.url);
    if (!url) return [`link "${endereco}": endereço mal formado`];
    if (!/^https?:$/.test(url.protocol) || url.host !== new URL(site.origem).host) return [];
    if (url.origin !== site.origem) return [`link "${endereco}": use ${site.origem}`];
    const { arquivo, erro } = resolver(site, url);
    if (erro) return [`link "${endereco}": ${erro}`];
    const ancora = url.hash.slice(1);
    // "#" e "#top" levam ao topo em qualquer página.
    if (ancora === '' || ancora === 'top' || !arquivo.endsWith('.html')) return [];
    return site.ancoras(arquivo).has(ancora) ? [] : [`link "${endereco}": âncora não existe`];
  });
}

function acharProibidos(dado) {
  if (Array.isArray(dado)) return dado.flatMap(acharProibidos);
  if (dado === null || typeof dado !== 'object') return [];
  const tipos = [dado['@type']].flat().filter((tipo) => typeof tipo === 'string');
  return [
    ...tipos
      .map((tipo) => tipo.replace(/^.*[/#:]/, ''))
      .filter((tipo) => TIPOS_PROIBIDOS.has(tipo)),
    ...Object.keys(dado).filter((campo) => CAMPOS_PROIBIDOS.has(campo)),
    ...Object.values(dado).flatMap(acharProibidos),
  ];
}

function conferirMarcacao(pagina) {
  const falhas = [];
  const comEstilo = pagina.raiz.querySelectorAll('[style]');
  if (comEstilo.length > 0) {
    const nomes = unicos(comEstilo.map((no) => `<${no.rawTagName}>`)).join(', ');
    falhas.push(`style em atributo, que a CSP bloqueia: ${nomes}`);
  }
  for (const script of pagina.raiz.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const proibidos = unicos(acharProibidos(JSON.parse(script.rawText)));
      if (proibidos.length > 0) falhas.push(`JSON-LD proibido: ${proibidos.join(', ')}`);
    } catch {
      falhas.push('JSON-LD ilegível');
    }
  }
  return falhas;
}

/** Módulos que o navegador baixa logo de início. `import()` fica de fora, por ser sob demanda. */
const importacoes = (codigo) =>
  [...codigo.matchAll(/(?:\bfrom|\bimport)\s*["']([^"']+)["']/g)].map(([, modulo]) => modulo);

export function medirJavaScript(pagina, site) {
  const visitados = new Set();
  let bytes = 0;
  const somar = (codigo, base) => {
    bytes += gzipSync(codigo).length;
    for (const modulo of importacoes(codigo)) baixar(modulo, base);
  };
  const baixar = (endereco, base) => {
    const url = lerUrl(endereco, base);
    if (!url || url.origin !== site.origem) return;
    const { arquivo } = resolver(site, url);
    if (!arquivo || visitados.has(arquivo)) return;
    visitados.add(arquivo);
    somar(readFileSync(join(site.pasta, arquivo), 'utf8'), url);
  };
  for (const script of pagina.raiz.querySelectorAll('script')) {
    const tipo = script.getAttribute('type') ?? '';
    const src = script.getAttribute('src');
    if (tipo !== '' && tipo !== 'module' && !tipo.includes('javascript')) continue;
    if (src) baixar(src, pagina.url);
    else if (script.rawText.trim() !== '') somar(script.rawText, pagina.url);
  }
  for (const link of pagina.raiz.querySelectorAll('link[rel="modulepreload"]')) {
    baixar(link.getAttribute('href') ?? '', pagina.url);
  }
  return bytes;
}

function conferirJavaScript(pagina, site, tipos) {
  const limite = JS_POR_TIPO[tipos.get(pagina.url.pathname)] ?? JS_GERAL;
  const bytes = medirJavaScript(pagina, site);
  return bytes > limite ? [`JavaScript inicial com ${bytes} bytes (limite ${limite})`] : [];
}

function acharRepetidos(paginas, rotulo, ler) {
  const porValor = Map.groupBy(
    paginas.filter((pagina) => ler(pagina)),
    ler,
  );
  return [...porValor].flatMap(([valor, iguais]) =>
    iguais.length > 1
      ? [`${iguais.map(({ arquivo }) => arquivo).join(', ')}: ${rotulo} igual: "${valor}"`]
      : [],
  );
}

/**
 * @param {{ pasta: string, origem: string, provisorio: boolean,
 *   planejadas: readonly { caminho: string, tipo: string }[] }} opcoes
 * @returns {{ falhas: string[], total: number }}
 */
export function verificarSite({ pasta, origem, provisorio, planejadas }) {
  if (!existsSync(pasta) || !statSync(pasta).isDirectory()) {
    return { falhas: [`${pasta} não existe. Rode "pnpm build:site" antes.`], total: 0 };
  }
  const arquivos = new Set(listarArquivos(pasta));
  const paginas = [...arquivos]
    .filter((arquivo) => arquivo.endsWith('.html'))
    .map((arquivo) => lerPagina(pasta, arquivo, origem));
  const ids = new Map(
    paginas.map(({ arquivo, raiz }) => [
      arquivo,
      new Set(raiz.querySelectorAll('[id]').map((no) => no.getAttribute('id'))),
    ]),
  );
  const site = { pasta, origem, arquivos, ancoras: (arquivo) => ids.get(arquivo) ?? new Set() };
  const tipos = new Map(planejadas.map(({ caminho, tipo }) => [caminho, tipo]));
  const caminhos = new Set(paginas.map(({ url }) => url.pathname));

  const porPagina = paginas.flatMap((pagina) =>
    [
      ...conferirCabecalho(pagina, provisorio),
      ...conferirImagemSocial(pagina, site),
      ...conferirLinks(pagina, site),
      ...conferirMarcacao(pagina),
      ...conferirJavaScript(pagina, site, tipos),
    ].map((falha) => `${pagina.arquivo}: ${falha}`),
  );
  const falhas = [
    ...[...tipos.keys()].filter((c) => !caminhos.has(c)).map((c) => `${c}: página não foi gerada`),
    ...porPagina,
    ...acharRepetidos(paginas, 'título', ({ titulos }) => titulos[0]),
    ...acharRepetidos(paginas, 'descrição', ({ descricoes }) => descricoes[0]),
    ...acharRepetidos(paginas, 'canônica', ({ canonicas }) => canonicas[0]),
    ...acharRepetidos(paginas, 'H1', ({ h1s }) => h1s[0]),
    ...conferirSitemap(paginas, site),
  ];
  return { falhas, total: paginas.length };
}

async function principal() {
  const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
  const { default: marca } = await import('../packages/marca/src/marca.json', {
    with: { type: 'json' },
  });
  // O Node lê este TypeScript direto: o arquivo só tem tipos e dados, sem importação.
  const { PAGINAS } = await import('../apps/site/src/lib/paginas.ts');
  const { falhas, total } = verificarSite({
    pasta: process.argv[2] ?? join(raiz, 'apps/site/dist'),
    origem: `https://${marca.dominio}`,
    provisorio: marca.provisorio,
    planejadas: Object.values(PAGINAS),
  });
  for (const falha of falhas) console.error(falha);
  if (falhas.length > 0) {
    console.error(`check:site: ${falhas.length} falha(s) em ${total} página(s)`);
    process.exitCode = 1;
  } else {
    const fase = marca.provisorio ? 'fase provisória, tudo com noindex' : 'pronto para indexar';
    console.log(`check:site: ${total} páginas sem falha (${fase})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
