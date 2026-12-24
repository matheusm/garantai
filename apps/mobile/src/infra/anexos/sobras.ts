/** Limpeza do que ninguém mais usa: anexos sem dono e cópias temporárias de nota, que têm dado da pessoa. */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Pastas temporárias em que os módulos do Expo e o próprio app deixam cópias de nota. Os nomes dos
 * módulos vêm do código deles; confira ao trocar de SDK.
 */
const PASTAS_TEMPORARIAS = [
  'DocumentPicker',
  'DocumentScanner',
  'ImagePicker',
  'Print',
  'backup',
  'copias',
];

/** Outro app pode ainda estar lendo o arquivo que acabou de ser compartilhado. */
const FOLGA_MS = 60 * 60_000;

export function descartar(arquivo: File | Directory): void {
  try {
    if (arquivo.exists) arquivo.delete();
  } catch {
    // Sobra em disco não muda o resultado para a pessoa. A próxima abertura tenta de novo.
  }
}

/** Só o que está dentro da pasta temporária do app: o original da pessoa nunca é apagado. */
export function soltarCopia(uri: string): void {
  const raiz = Paths.cache.uri.replace(/\/*$/, '/');
  if (uri.startsWith(raiz) && !uri.includes('/../')) descartar(new File(uri));
}

/** `desta` são os caminhos gravados depois de abrir o app, que ainda podem não ter dono. */
export function limparAnexosSemDono(
  pasta: Directory,
  citados: ReadonlySet<string>,
  desta: ReadonlySet<string>,
): void {
  if (!pasta.exists) return;
  for (const item of pasta.list()) {
    const caminho = `${pasta.name}/${item.name}`;
    if (!citados.has(caminho) && !desta.has(caminho)) descartar(item);
  }
}

/**
 * No iPhone, o seletor de arquivos deixa uma cópia em `tmp/<identificador>-Inbox`, fora do cache, e o
 * sistema só a apaga quando quer.
 */
function entradasDoIphone(): readonly Directory[] {
  const [raiz, resto] = Paths.cache.uri.split('/Library/Caches');
  if (Platform.OS !== 'ios' || resto === undefined) return [];
  const temporaria = new Directory(`${raiz}/tmp`);
  if (!temporaria.exists) return [];
  return temporaria
    .list()
    .filter((item) => item instanceof Directory)
    .filter(({ name }) => name.endsWith('-Inbox'));
}

export function limparTemporarios(agora: number): void {
  const doCache = PASTAS_TEMPORARIAS.map((nome) => new Directory(Paths.cache, nome));
  for (const pasta of [...doCache, ...entradasDoIphone()]) {
    if (!pasta.exists) continue;
    for (const item of pasta.list()) {
      const recente = item instanceof File && (item.lastModified ?? 0) > agora - FOLGA_MS;
      if (!recente) descartar(item);
    }
  }
}
