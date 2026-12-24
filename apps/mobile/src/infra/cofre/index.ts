import {
  ErroPorto,
  IDS_PROVEDORES,
  type CofreChaves,
  type Credencial,
  type IdProvedor,
} from '@app/core';
import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

const nomeNoCofre = (provedor: IdProvedor): string => `provedor.${provedor}`;

const MARCA_DE_INSTALACAO = 'instalacao';

/**
 * No iOS, a chave continua no aparelho depois de desinstalar o app; a pasta de documentos, não. Sem
 * a marca na pasta, a instalação é nova e as chaves antigas saem. A marca vem por último: se ela não
 * puder ser gravada, nada é guardado, em vez de sumir na próxima abertura.
 */
async function limparInstalacaoNova(): Promise<void> {
  const marca = new File(Paths.document, MARCA_DE_INSTALACAO);
  if (marca.exists) return;
  for (const provedor of IDS_PROVEDORES) await SecureStore.deleteItemAsync(nomeNoCofre(provedor));
  marca.create({ intermediates: true, overwrite: true });
}

function decodificar(texto: string): Credencial | null {
  try {
    const dados: unknown = JSON.parse(texto);
    if (typeof dados !== 'object' || dados === null) return null;
    if (!('segredo' in dados) || typeof dados.segredo !== 'string') return null;
    const via = 'via' in dados && typeof dados.via === 'string' ? dados.via : null;
    return { segredo: dados.segredo, via };
  } catch {
    return null;
  }
}

export function criarCofreChaves(): CofreChaves {
  let preparo: Promise<void> | null = null;
  const preparar = (): Promise<void> => {
    preparo ??= limparInstalacaoNova().catch((erro: unknown) => {
      preparo = null;
      throw erro;
    });
    return preparo;
  };

  /** O erro original não segue adiante: ele pode trazer pedaço do valor guardado. */
  const usar = async <T>(nome: string, tarefa: () => Promise<T>): Promise<T> => {
    try {
      await preparar();
      return await tarefa();
    } catch {
      throw new ErroPorto('armazenamento-falhou', `cofre.${nome}`);
    }
  };

  // Limpa já na abertura do app. Se falhar agora, a primeira chamada tenta de novo.
  void preparar().catch(() => undefined);

  return {
    ler: (provedor) =>
      usar('ler', async () => {
        const texto = await SecureStore.getItemAsync(nomeNoCofre(provedor));
        return texto === null ? null : decodificar(texto);
      }),
    guardar: (provedor, { segredo, via }) =>
      usar('guardar', () =>
        SecureStore.setItemAsync(nomeNoCofre(provedor), JSON.stringify({ segredo, via }), {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
      ),
    apagar: (provedor) => usar('apagar', () => SecureStore.deleteItemAsync(nomeNoCofre(provedor))),
  };
}
