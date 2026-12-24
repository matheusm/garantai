/**
 * Desliga a repetição automática do OkHttp, que atende o `fetch` no Android. Quando uma conexão
 * reaproveitada cai, ele envia o mesmo POST de novo sem avisar, e cada consulta pode ser cobrada.
 *
 * Não verificado em aparelho: o teste confere o código gerado, não a compilação nem a rede.
 */
import { withMainApplication } from 'expo/config-plugins';
import type { ExpoConfig } from 'expo/config';

const PROVEDOR = 'com.facebook.react.modules.network.OkHttpClientProvider';
const ANCORA = /^([ \t]*)super\.onCreate\(\)[ \t]*$/m;

const fabrica = (recuo: string): string =>
  [
    '// Uma consulta pode ser cobrada: o aparelho nunca a repete por conta própria.',
    `${PROVEDOR}.setOkHttpClientFactory {`,
    `  ${PROVEDOR}.createClientBuilder(this)`,
    '    .retryOnConnectionFailure(false)',
    '    .build()',
    '}',
  ]
    .map((linha) => recuo + linha)
    .join('\n');

/** Precisa vir antes de `loadReactNative`: o primeiro pedido já cria o cliente. */
export function semRepeticao(codigo: string): string {
  if (codigo.includes('retryOnConnectionFailure(false)')) return codigo;
  if (!ANCORA.test(codigo)) {
    // Seguir em silêncio deixaria a cobrança em dobro voltar numa atualização do Expo.
    throw new Error('redeAndroid: MainApplication sem "super.onCreate()". Atualize o plugin.');
  }
  return codigo.replace(ANCORA, (linha, recuo: string) => `${linha}\n${fabrica(recuo)}`);
}

export default function redeAndroid(config: ExpoConfig): ExpoConfig {
  return withMainApplication(config, (mod) => {
    if (mod.modResults.language !== 'kt') {
      throw new Error('redeAndroid: esperava MainApplication em Kotlin.');
    }
    mod.modResults.contents = semRepeticao(mod.modResults.contents);
    return mod;
  });
}
