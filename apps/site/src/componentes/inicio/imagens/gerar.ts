/**
 * Grava as imagens da marca. Rode depois de mudar nome, cor ou o H1 da página inicial:
 *
 *   pnpm --filter @app/site imagens
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { desenharLogo, desenharSocial, favicon, ICONES_DO_APP } from './desenhar.ts';

const publico = new URL('../../../../public/', import.meta.url);
const doApp = new URL('../../../../../mobile/assets/', import.meta.url);

await mkdir(doApp, { recursive: true });
await writeFile(new URL('social.png', publico), await desenharSocial());
await writeFile(new URL('logo.png', publico), await desenharLogo());
await writeFile(new URL('favicon.svg', publico), favicon());
for (const [nome, desenhar] of Object.entries(ICONES_DO_APP)) {
  await writeFile(new URL(nome, doApp), await desenhar());
}
