/** Arquivo recebido pelo menu Compartilhar abre `/receber`. Endereço quebrado cai na tela inicial. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    return new URL(path).hostname === 'expo-sharing' ? '/receber' : path;
  } catch {
    return path.startsWith('/') ? path : '/';
  }
}
