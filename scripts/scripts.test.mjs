import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { conferirArquivo } from './check-arch.mjs';
import { acharLongos, contarLinhas } from './check-lines.mjs';

const falha = (arquivo, texto) => conferirArquivo(arquivo, texto).length > 0;

test('core não importa framework, nem Node, nem outro pacote', () => {
  const core = 'packages/core/src/a.ts';
  for (const modulo of ['react', 'expo-sqlite', 'node:fs', 'astro', '@app/providers', 'zod']) {
    assert.ok(falha(core, `import x from '${modulo}';`), modulo);
    assert.ok(falha(core, `export * from '${modulo}';`), modulo);
    assert.ok(falha(core, `const x = await import('${modulo}');`), modulo);
    assert.ok(falha(core, `const x = require('${modulo}');`), modulo);
  }
  assert.ok(falha(core, `import x from '../../marca/src';`));
  assert.ok(!falha(core, `import x from './b';\n// import y from 'react';`));
  assert.ok(!falha('packages/core/src/a.test.ts', `import { it } from 'vitest';`));
  assert.ok(falha('packages/core/src/a.test.ts', `import x from 'react';`));
});

test('providers só conhece o core pela entrada', () => {
  const arquivo = 'packages/providers/src/a.ts';
  assert.ok(!falha(arquivo, `import x from '@app/core';`));
  assert.ok(falha(arquivo, `import x from '@app/core/testes';`));
  assert.ok(falha(arquivo, `import x from 'expo';`));
});

test('camadas do app apontam para dentro', () => {
  const tela = 'apps/mobile/src/telas/produto/index.tsx';
  assert.ok(falha(tela, `import x from '../../infra/sqlite';`));
  assert.ok(falha(tela, `import x from '../defeito/lista';`));
  assert.ok(falha(tela, `import x from 'expo-sqlite';`));
  assert.ok(!falha(tela, `import x from './lista';\nimport y from '../../componentes';`));
  assert.ok(falha('apps/mobile/src/componentes/a.tsx', `import x from '../servicos';`));
  assert.ok(falha('apps/mobile/src/servicos/a.ts', `import x from '../infra/banco';`));
  assert.ok(falha('apps/mobile/src/navegacao/a.ts', `import x from '../servicos';`));
  assert.ok(falha(tela, `import x from '../../testes/servicosFalsos';`));
  assert.ok(
    !falha(
      'apps/mobile/src/telas/produto/a.test.tsx',
      `import x from '../../testes/servicosFalsos';`,
    ),
  );
  assert.ok(falha('apps/mobile/src/infra/a.ts', `import x from '../telas/produto';`));
  assert.ok(falha('apps/mobile/src/app/index.tsx', `import x from '../composicao';`));
  assert.ok(!falha('apps/mobile/src/app/_layout.tsx', `import x from '../composicao';`));
});

test('site não importa app nem provedores, inclusive em .astro', () => {
  const pagina = 'apps/site/src/pages/a.astro';
  assert.ok(falha(pagina, `---\nimport x from '@app/providers';\n---\n<p />`));
  assert.ok(falha(pagina, `---\n---\n<script>import x from '@app/mobile';</script>`));
  assert.ok(!falha(pagina, `---\nimport { marca } from '@app/marca';\n---\n<p />`));
});

test('conta linhas e ignora pastas geradas', (t) => {
  assert.equal(contarLinhas(''), 0);
  assert.equal(contarLinhas('a\nb\n'), 2);
  assert.equal(contarLinhas('a\nb'), 2);

  const raiz = mkdtempSync(join(tmpdir(), 'linhas-'));
  t.after(() => rmSync(raiz, { recursive: true }));
  mkdirSync(join(raiz, 'node_modules'));
  writeFileSync(join(raiz, 'no-limite.ts'), 'x\n'.repeat(350));
  writeFileSync(join(raiz, 'longo.ts'), 'x\n'.repeat(351));
  writeFileSync(join(raiz, 'node_modules', 'longo.js'), 'x\n'.repeat(900));
  assert.deepEqual(acharLongos(raiz), [{ arquivo: 'longo.ts', linhas: 351 }]);
});
