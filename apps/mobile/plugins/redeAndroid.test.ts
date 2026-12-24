import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { semRepeticao } from './redeAndroid';

const AQUI = 'app/src/main/java/com/helloworld/MainApplication.kt';

/** O arquivo que o `expo prebuild` usa de verdade, direto do pacote instalado. */
const doModelo = (): string => {
  const pacote = join(require.resolve('expo/package.json'), '../template.tgz');
  return execFileSync('tar', ['-xzOf', pacote, `package/android/${AQUI}`], { encoding: 'utf8' });
};

it('desliga a repetição do OkHttp antes de o React Native carregar', () => {
  const codigo = semRepeticao(doModelo());
  const posicao = (trecho: string) => {
    expect(codigo.split(trecho)).toHaveLength(2);
    return codigo.indexOf(trecho);
  };
  expect(posicao('setOkHttpClientFactory {')).toBeGreaterThan(posicao('super.onCreate()'));
  expect(posicao('.retryOnConnectionFailure(false)')).toBeLessThan(
    posicao('loadReactNative(this)'),
  );
  // Rodar o prebuild de novo não duplica.
  expect(semRepeticao(codigo)).toBe(codigo);
});

it('para o prebuild se o modelo do Expo mudar', () => {
  expect(() => semRepeticao('class MainApplication')).toThrow(/Atualize o plugin/);
});
