import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const PASTAS_IGNORADAS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.expo',
  '.astro',
]);
/** Gerado por ferramenta ou cópia literal do export de design. */
const CAMINHOS_IGNORADOS = ['docs/', 'apps/mobile/ios/', 'apps/mobile/android/'];
const EXTENSOES = /\.(?:[cm]?[jt]sx?|astro|css|sql|sh)$/;
const GERADOS = new Set(['expo-env.d.ts']);

/** Caminhos relativos à raiz, com "/", de todo código escrito à mão. */
export function listarCodigo(raiz) {
  return readdirSync(raiz, { recursive: false, withFileTypes: true }).flatMap((entrada) =>
    percorrer(raiz, join(raiz, entrada.name), entrada),
  );
}

function percorrer(raiz, caminho, entrada) {
  const relativo = relative(raiz, caminho).split(sep).join('/');
  if (entrada.isDirectory()) {
    if (PASTAS_IGNORADAS.has(entrada.name)) return [];
    if (CAMINHOS_IGNORADOS.includes(`${relativo}/`)) return [];
    return readdirSync(caminho, { withFileTypes: true }).flatMap((filho) =>
      percorrer(raiz, join(caminho, filho.name), filho),
    );
  }
  return entrada.isFile() && EXTENSOES.test(entrada.name) && !GERADOS.has(entrada.name)
    ? [relativo]
    : [];
}
