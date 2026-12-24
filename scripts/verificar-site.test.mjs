import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { verificarSite } from './verificar-site.mjs';

const ORIGEM = 'https://exemplo.invalid';
const PLANEJADAS = [
  { caminho: '/', tipo: 'inicio' },
  { caminho: '/guia/', tipo: 'guia' },
  { caminho: '/conta/', tipo: 'ferramenta' },
];

const html = ({ caminho, nome, cabeca = '', corpo = '', robos = 'noindex' }) =>
  `<!doctype html><html lang="pt-BR"><head><title>${nome}</title>
<meta name="description" content="Sobre ${nome}">
<link rel="canonical" href="${ORIGEM}${caminho}">
${robos && `<meta name="robots" content="${robos}">`}
<meta property="og:image" content="${ORIGEM}/social.png">${cabeca}</head>
<body><h1 id="topo">${nome}</h1><a href="/">Início</a>${corpo}</body></html>`;

/** Como no site real, a 404 não tem canônica. */
const pagina404 = (robos) =>
  html({ caminho: '/404/', nome: 'Não achamos', robos }).replace(/<link rel="canonical"[^>]*>/, '');

/** Um caminho, ou um par de caminho e `lastmod`. */
const urlset = (...caminhos) =>
  `<urlset>${caminhos
    .map((item) => [item].flat())
    .map(
      ([c, data]) =>
        `<url><loc>${ORIGEM}${c}</loc>${data ? `<lastmod>${data}</lastmod>` : ''}</url>`,
    )
    .join('')}</urlset>`;

const siteBom = (robos) => ({
  'index.html': html({ caminho: '/', nome: 'Início', robos }),
  'guia/index.html': html({ caminho: '/guia/', nome: 'Guia', robos }),
  'conta/index.html': html({ caminho: '/conta/', nome: 'Conta', robos }),
  '404.html': pagina404('noindex'),
  'social.png': 'imagem',
  'sitemap-index.xml': `<sitemapindex><sitemap><loc>${ORIGEM}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
  'sitemap-0.xml': urlset('/', '/guia/', '/conta/'),
});

/** Arquivo com valor `null` não é gravado. */
function verificar(mudancas = {}, { provisorio = true, robos } = {}) {
  const pasta = mkdtempSync(join(tmpdir(), 'verificar-site-'));
  try {
    for (const [nome, texto] of Object.entries({ ...siteBom(robos), ...mudancas })) {
      if (texto === null) continue;
      mkdirSync(dirname(join(pasta, nome)), { recursive: true });
      writeFileSync(join(pasta, nome), texto);
    }
    return verificarSite({ pasta, origem: ORIGEM, provisorio, planejadas: PLANEJADAS }).falhas;
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

const guia = (mudancas) => ({
  'guia/index.html': html({ caminho: '/guia/', nome: 'Guia', ...mudancas }),
});

/** Uma falha só, para um teste não passar por causa de outro erro. */
function falhaUnica(falhas, esperado) {
  assert.equal(falhas.length, 1, falhas.join('\n'));
  assert.match(falhas[0], esperado);
}

test('site correto passa nas duas fases', () => {
  assert.deepEqual(verificar(), []);
  assert.deepEqual(verificar({}, { provisorio: false, robos: '' }), []);
});

test('pasta ausente vira explicação, não exceção', () => {
  const { falhas } = verificarSite({
    pasta: join(tmpdir(), 'pasta-que-nao-existe'),
    origem: ORIGEM,
    provisorio: true,
    planejadas: [],
  });
  falhaUnica(falhas, /pnpm build:site/);
});

test('link interno quebrado, sem barra, sem âncora ou em http', () => {
  const casos = [
    ['<a href="/sumiu/">x</a>', /"\/sumiu\/": não existe/],
    ['<a href="/conta">x</a>', /falta a barra final/],
    ['<a href="/conta/#nada">x</a>', /âncora não existe/],
    ['<a href="#nada">x</a>', /âncora não existe/],
    ['<img src="/foto.png" alt="">', /"\/foto.png": não existe/],
    ['<img srcset="/social.png 1x, /grande.png 2x" alt="">', /"\/grande.png": não existe/],
    ['<a href="http://exemplo.invalid/conta/">x</a>', /use https/],
    ['<a href="/%E0%A4%A/">x</a>', /mal formado/],
    ['<a href="">x</a>', /link vazio/],
  ];
  for (const [corpo, esperado] of casos) falhaUnica(verificar(guia({ corpo })), esperado);
});

test('link válido, externo ou de e-mail não é falha', () => {
  const corpo = `<a href="/conta/#topo">a</a><a href="../conta/">b</a><a href="#top">c</a>
<a href="https://outro.invalid/x">d</a><a href="mailto:a@exemplo.invalid">e</a>
<a href="${ORIGEM}/conta/?a=1">f</a>`;
  assert.deepEqual(verificar(guia({ corpo })), []);
});

test('título, descrição, canônica e H1 ausentes', () => {
  const inteiro = html({ caminho: '/guia/', nome: 'Guia' });
  const sem = (trecho) => verificar({ 'guia/index.html': inteiro.replace(trecho, '') });
  falhaUnica(sem('<title>Guia</title>'), /título ausente/);
  falhaUnica(sem('Sobre Guia'), /descrição ausente/);
  falhaUnica(sem('<h1 id="topo">Guia</h1>'), /H1 ausente/);
  const semCanonica = sem(`<link rel="canonical" href="${ORIGEM}/guia/">`);
  assert.ok(semCanonica.some((falha) => /canônica ausente/.test(falha)));
});

test('repetição na mesma página e entre páginas', () => {
  falhaUnica(verificar(guia({ corpo: '<h1>Outro</h1>' })), /H1 repetido na página/);
  falhaUnica(verificar(guia({ cabeca: '<title>Outro</title>' })), /título repetido na página/);
  const falhas = verificar(guia({ nome: 'Conta' }));
  for (const rotulo of ['título', 'descrição', 'H1']) {
    assert.ok(
      falhas.some((falha) => falha.includes(`${rotulo} igual`)),
      rotulo,
    );
  }
  assert.equal(falhas.length, 3);
});

test('título: 60 caracteres passam, 61 não, e <title> de desenho não conta', () => {
  assert.deepEqual(verificar(guia({ nome: 'ã'.repeat(60) })), []);
  falhaUnica(verificar(guia({ nome: 'ã'.repeat(61) })), /61 caracteres/);
  assert.deepEqual(verificar(guia({ corpo: '<svg><title>Desenho</title></svg>' })), []);
});

test('canônica de outra página aparece também no sitemap', () => {
  const falhas = verificar(guia({ caminho: '/conta/' }));
  assert.ok(falhas.some((falha) => /diferente do endereço/.test(falha)));
  assert.ok(falhas.some((falha) => /diferente da canônica/.test(falha)));
  assert.ok(falhas.some((falha) => /canônica igual/.test(falha)));
});

test('sitemap ausente, com página inexistente ou incompleto', () => {
  falhaUnica(
    verificar({ 'sitemap-0.xml': urlset('/', '/guia/', '/conta/', '/x/') }),
    /"https:\/\/exemplo.invalid\/x\/" não existe/,
  );
  falhaUnica(verificar({ 'sitemap-0.xml': urlset('/', '/conta/') }), /guia.*fora do sitemap/);
  assert.match(verificar({ 'sitemap-index.xml': null })[0], /sitemap-index.xml: ausente/);
  assert.match(verificar({ 'sitemap-0.xml': null })[0], /sitemap-0.xml": não existe/);
});

test('lastmod do sitemap é a data de revisão da página', () => {
  const cabeca =
    '<script type="application/ld+json">{"@type":"Article","dateModified":"2026-12-24T15:00:00.000Z"}</script>';
  const comData = (...item) =>
    verificar({ ...guia({ cabeca }), 'sitemap-0.xml': urlset('/', item, '/conta/') });
  assert.deepEqual(comData('/guia/', '2026-12-24T12:00:00-03:00'), []);
  falhaUnica(comData('/guia/'), /guia\/": lastmod ausente/);
  falhaUnica(comData('/guia/', '2027-01-02'), /guia\/": lastmod 2027-01-02 diferente/);
  falhaUnica(
    verificar({ 'sitemap-0.xml': urlset('/', '/guia/', ['/conta/', '2027-01-02']) }),
    /conta\/": lastmod 2027-01-02 sem data de revisão na página/,
  );
});

test('página planejada que não saiu no build', () => {
  const falhas = verificar({ 'guia/index.html': null });
  assert.ok(falhas.includes('/guia/: página não foi gerada'));
});

test('imagem social ausente, inexistente ou de outro site', () => {
  const trocar = (de, para) =>
    verificar({
      'guia/index.html': html({ caminho: '/guia/', nome: 'Guia' }).replace(de, para),
    });
  falhaUnica(trocar('og:image', 'og:nada'), /imagem social ausente/);
  falhaUnica(trocar('/social.png', '/outra.png'), /imagem social.*não existe/);
  falhaUnica(trocar(`${ORIGEM}/social.png`, 'https://outro.invalid/a.png'), /fora do site/);
  falhaUnica(trocar(`${ORIGEM}/social.png`, '/social.png'), /sem endereço completo/);
});

test('style em atributo', () => {
  falhaUnica(verificar(guia({ corpo: '<p style="color:red">x</p>' })), /style em atributo.*<p>/);
});

test('JSON-LD de FAQ ou avaliação, mesmo aninhado, e JSON quebrado', () => {
  const comDado = (dado) =>
    verificar(guia({ cabeca: `<script type="application/ld+json">${dado}</script>` }));
  falhaUnica(comDado('{"@type":"FAQPage"}'), /FAQPage/);
  falhaUnica(comDado('{"@graph":[{"@type":["WebPage","https://schema.org/FAQPage"]}]}'), /FAQPage/);
  falhaUnica(comDado('{"@type":"Thing","aggregateRating":{"ratingValue":5}}'), /aggregateRating/);
  falhaUnica(comDado('{"@type":'), /ilegível/);
  assert.deepEqual(comDado('{"@type":"Article","headline":"Review"}'), []);
});

/** Texto que o gzip não consegue encolher para perto de zero. */
const codigoGrande = (bytes) => {
  let semente = 1;
  const proximo = () => (semente = (semente * 48271) % 2147483647);
  const letras = Array.from({ length: bytes }, () => String.fromCharCode(48 + (proximo() % 75)));
  return `/*${letras.join('').replaceAll('/', '')}*/`;
};

test('JavaScript: guia tem limite zero e ferramenta soma o que importa', () => {
  const modulo = '<script type="module" src="/a.js"></script>';
  falhaUnica(verificar({ ...guia({ corpo: modulo }), 'a.js': 'x()' }), /limite 0/);
  falhaUnica(verificar(guia({ corpo: '<script>x()</script>' })), /limite 0/);

  const conta = {
    'conta/index.html': html({ caminho: '/conta/', nome: 'Conta', corpo: modulo }),
  };
  assert.deepEqual(verificar({ ...conta, 'a.js': 'import"./b.js";', 'b.js': 'x()' }), []);
  const grande = codigoGrande(60_000);
  falhaUnica(
    verificar({ ...conta, 'a.js': 'import{x}from"./b.js";', 'b.js': `import"./a.js";${grande}` }),
    /conta\/index.html: JavaScript inicial.*limite 30720/,
  );
  assert.deepEqual(verificar({ ...conta, 'a.js': 'import("./b.js")', 'b.js': grande }), []);
});

test('noindex segue a fase do projeto', () => {
  const publicado = { provisorio: false, robos: '' };
  falhaUnica(verificar(guia({}), publicado), /noindex fora da fase provisória/);
  falhaUnica(verificar(guia({ robos: 'none' }), publicado), /noindex fora/);
  falhaUnica(verificar(guia({ robos: '' })), /sem noindex na fase provisória/);
  falhaUnica(verificar({ '404.html': pagina404('') }, publicado), /404 sem noindex/);
});

test('README usa o nome que está em packages/marca', () => {
  const raiz = join(import.meta.dirname, '..');
  const ler = (caminho) => readFileSync(join(raiz, caminho), 'utf8');
  const { nome } = JSON.parse(ler('packages/marca/src/marca.json'));
  assert.equal(ler('README.md').split('\n')[0], `# ${nome}`);
});
