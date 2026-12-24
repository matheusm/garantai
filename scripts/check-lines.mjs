import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { listarCodigo } from './arquivos.mjs';

export const LIMITE = 350;

export function contarLinhas(texto) {
  if (texto === '') return 0;
  return texto.split('\n').length - (texto.endsWith('\n') ? 1 : 0);
}

export function acharLongos(raiz) {
  return listarCodigo(raiz)
    .map((arquivo) => ({
      arquivo,
      linhas: contarLinhas(readFileSync(join(raiz, arquivo), 'utf8')),
    }))
    .filter(({ linhas }) => linhas > LIMITE);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const longos = acharLongos(process.cwd());
  for (const { arquivo, linhas } of longos) {
    console.error(`${arquivo}: ${linhas} linhas (limite ${LIMITE})`);
  }
  if (longos.length > 0) process.exitCode = 1;
  else console.log(`check:lines: nenhum arquivo passa de ${LIMITE} linhas`);
}
