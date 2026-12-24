/**
 * Confere a direção das dependências. As regras estão explicadas em docs/ARCHITECTURE.md.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { listarCodigo } from './arquivos.mjs';

/** Pacotes externos que cada pacote interno pode usar em produção. `null` quer dizer qualquer um. */
const PACOTES = {
  'packages/marca/': [],
  'packages/core/': [],
  'packages/providers/': ['@app/core', 'fast-xml-parser'],
  'apps/mobile/': null,
  'apps/site/': null,
};
const PROIBIDOS = {
  'apps/site/': [/^@app\/(?!core$|marca(\/|$))/, /^expo/, /^react-native/],
  'apps/mobile/': [/^astro/, /^@app\/core\/testes$/],
};
const SO_EM_TESTE = [/^vitest$/, /^node:/, /^@app\/core\/testes$/];

const SRC = 'apps/mobile/src/';
/** De onde (pasta em apps/mobile/src) para onde não pode importar. */
const CAMADAS_MOBILE = [
  { de: 'app/', proibido: ['infra/', 'composicao/'], exceto: ['app/_layout.tsx'] },
  { de: 'telas/', proibido: ['infra/', 'composicao/', 'app/'] },
  { de: 'recursos/', proibido: ['infra/', 'composicao/', 'app/', 'telas/'] },
  {
    de: 'componentes/',
    proibido: ['infra/', 'composicao/', 'app/', 'telas/', 'recursos/', 'servicos/'],
  },
  { de: 'servicos/', proibido: ['infra/', 'composicao/', 'app/', 'telas/', 'recursos/'] },
  {
    de: 'navegacao/',
    proibido: ['infra/', 'composicao/', 'app/', 'telas/', 'recursos/', 'servicos/'],
  },
  { de: 'tema/', proibido: ['infra/', 'composicao/', 'app/', 'telas/', 'recursos/', 'servicos/'] },
  { de: 'infra/', proibido: ['composicao/', 'app/', 'telas/', 'recursos/', 'componentes/'] },
];
const NATIVOS_SO_NA_INFRA =
  /^expo-(sqlite|secure-store|notifications|file-system|camera|image-picker|document-picker|sharing|print|clipboard|crypto)$/;

const ehTeste = (arquivo) => /\.test\.[jt]sx?$|\/(testes|__mocks__)\//.test(arquivo);

export function listarImportacoes(arquivo, texto) {
  const codigo = arquivo.endsWith('.astro') ? extrairDoAstro(texto) : texto;
  return ts.preProcessFile(codigo, true, true).importedFiles.map(({ fileName }) => fileName);
}

function extrairDoAstro(texto) {
  const frente = /^\s*---\r?\n([\s\S]*?)\r?\n---/.exec(texto)?.[1] ?? '';
  const scripts = [...texto.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(([, s]) => s);
  return [frente, ...scripts].join('\n');
}

const nomeDoPacote = (modulo) =>
  modulo
    .split('/')
    .slice(0, modulo.startsWith('@') ? 2 : 1)
    .join('/');

export function conferirArquivo(arquivo, texto) {
  if (arquivo.endsWith('.css') || arquivo.endsWith('.sql') || arquivo.endsWith('.sh')) return [];
  const pacote = Object.keys(PACOTES).find((prefixo) => arquivo.startsWith(prefixo));
  if (!pacote) return [];
  const teste = ehTeste(arquivo);
  return listarImportacoes(arquivo, texto).flatMap((modulo) => {
    const erro = modulo.startsWith('.')
      ? conferirRelativo(arquivo, pacote, normalize(join(dirname(arquivo), modulo)))
      : conferirExterno(arquivo, pacote, modulo, teste);
    return erro ? [`${arquivo}: "${modulo}" ${erro}`] : [];
  });
}

function conferirRelativo(arquivo, pacote, destino) {
  if (!destino.startsWith(pacote)) return `sai do pacote ${pacote}`;
  if (!arquivo.startsWith(SRC) || !destino.startsWith(SRC)) return null;
  if (!ehTeste(arquivo) && ehTeste(`${destino}/`)) return 'é só para teste';
  return conferirCamadas(arquivo.slice(SRC.length), destino.slice(SRC.length));
}

function conferirCamadas(origem, destino) {
  const camada = CAMADAS_MOBILE.find(({ de }) => origem.startsWith(de));
  if (!camada || camada.exceto?.includes(origem)) return null;
  const alvo = `${destino}/`;
  const proibida = camada.proibido.find((pasta) => alvo.startsWith(pasta));
  if (proibida) return `não pode ir de ${camada.de} para ${proibida}`;
  if (camada.de === 'telas/' && alvo.startsWith('telas/')) {
    const tela = (caminho) => caminho.split('/')[1];
    if (tela(origem) !== tela(alvo)) return 'liga uma tela a outra; mova para recursos/';
  }
  return null;
}

function conferirExterno(arquivo, pacote, modulo, teste) {
  if (teste && SO_EM_TESTE.some((regra) => regra.test(modulo))) return null;
  if (PROIBIDOS[pacote]?.some((regra) => regra.test(modulo))) return 'não é permitido aqui';
  const permitidos = PACOTES[pacote];
  if (permitidos && !permitidos.includes(nomeDoPacote(modulo))) {
    return `não é permitido em ${pacote}`;
  }
  if (permitidos?.includes(modulo) === false) return 'importa por dentro do pacote; use a entrada';
  const camadaPura = /^(telas|componentes|tema)\//.test(arquivo.slice(SRC.length));
  if (arquivo.startsWith(SRC) && camadaPura && !teste && NATIVOS_SO_NA_INFRA.test(modulo)) {
    return 'só pode ser usado em infra/, recursos/ ou composicao/';
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raiz = process.cwd();
  const erros = listarCodigo(raiz).flatMap((arquivo) =>
    conferirArquivo(arquivo, readFileSync(join(raiz, arquivo), 'utf8')),
  );
  for (const erro of erros) console.error(erro);
  if (erros.length > 0) process.exitCode = 1;
  else console.log('check:arch: dependências na direção certa');
}
