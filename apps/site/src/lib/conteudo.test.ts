/** Informações que não podem sumir dos textos públicos. */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const RAIZ = new URL('../../../../', import.meta.url);
const ler = (caminho: string): string =>
  readFileSync(new URL(caminho, RAIZ), 'utf8').replace(/\s+/g, ' ');

const estilos = () =>
  readdirSync(new URL('apps/site/src/', RAIZ), { recursive: true, encoding: 'utf8' })
    .filter((nome) => /\.(?:astro|css)$/.test(nome))
    .map((nome) => ({
      nome,
      linhas: readFileSync(new URL(`apps/site/src/${nome}`, RAIZ), 'utf8').split('\n'),
    }));

it.each(['apps/site/src/pages/privacidade.astro', 'README.md', 'docs/ARCHITECTURE.md'])(
  '%s conta que o ML Kit envia dados técnicos ao Google no Android',
  (caminho) => {
    expect(ler(caminho)).toMatch(/Android.*ML Kit.*Google/);
    expect(ler(caminho)).toContain('dados técnicos');
  },
);

it('o site e o app contam para onde vai a nota e o que o endereço pode trazer', () => {
  for (const caminho of [
    'apps/site/src/componentes/guia/provedores.ts',
    'packages/providers/src/fiscalapi/index.ts',
  ]) {
    expect(ler(caminho)).toContain('a MeuDanfe');
  }
  for (const caminho of [
    'apps/site/src/componentes/guia/provedores.ts',
    'packages/providers/src/nfparse/index.ts',
  ]) {
    expect(ler(caminho)).toContain('esse endereço traz o CPF informado na compra');
  }
});

it.each([
  'apps/site/src/content/guias/defeito-depois-da-garantia.md',
  'apps/site/src/content/guias/garantia-legal-contratual-e-estendida.md',
  'apps/site/src/pages/calculadora-de-garantia.astro',
])('%s cita a decisão do STJ sobre o prazo legal durante a garantia contratual', (caminho) => {
  expect(ler(caminho)).toMatch(/STJ.*AgInt no REsp 2\.016\.080/);
});

it('garantia negada diz de quem é a prova no caso do STJ e mantém a ressalva', () => {
  const guia = ler('apps/site/src/content/guias/garantia-negada.md');
  expect(guia).toContain('cabe ao fornecedor provar a natureza do defeito');
  expect(guia).toContain('pode terminar diferente');
});

/** As duas lojas exigem um canal de contato na política de privacidade. */
it('a página de privacidade diz onde perguntar', () => {
  const pagina = ler('apps/site/src/pages/privacidade.astro');
  expect(pagina).toMatch(/<h2>Dúvida sobre privacidade<\/h2>[\s\S]*marca\.repositorio\}\/issues/);
});

it('o contador mostra a fonte da conta desde a reclamação', () => {
  const pagina = ler('apps/site/src/pages/conserto-mais-de-30-dias.astro');
  expect(pagina).toMatch(/<Fonte codigo="idecPrazos">Idec<\/Fonte>/);
  expect(pagina).toMatch(/<Fontes codigos=\{\[[^\]]*'idecPrazos'/);
});

/** Com a letra ampliada, as colunas em px cortariam palavras. Em `em`, o layout de celular volta. */
it('os pontos de quebra acompanham a letra, fora o que mede o telefone desenhado', () => {
  const pontos = estilos().flatMap(({ nome, linhas }) =>
    linhas
      .filter((linha) => /@media.*width: \d+px/.test(linha))
      .map((linha) => `${nome}: ${linha.trim()}`),
  );
  expect(pontos).toEqual(['componentes/inicio/Telefone.astro: @media (max-width: 367px) {']);
});

/** Quem aumenta a letra padrão do navegador só vê diferença se o texto estiver em rem. */
it('nenhum tamanho de texto fixo em px, fora o telefone desenhado', () => {
  const fixos = estilos()
    .filter(({ nome }) => !nome.endsWith('Telefone.astro'))
    .flatMap(({ nome, linhas }) =>
      linhas
        .filter((linha) => /(?:font(?:-size)?|line-height|--texto-[\w-]+):.*\dpx/.test(linha))
        .map((linha) => `${nome}: ${linha.trim()}`),
    );
  expect(fixos).toEqual([]);
});
