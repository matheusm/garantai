import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { comporServicos } from '../composicao';
import { useAvisosDoApp } from '../recursos/avisos';
import { ServicosProvider, useServicos } from '../servicos';
import { cores } from '../tema';
import { FONTES } from '../tema/fontes';

/** Link ou aviso que abre outra tela mantém a lista embaixo: sempre há para onde voltar. */
export const unstable_settings = { anchor: 'index' };

void SplashScreen.preventAutoHideAsync();
const servicos = comporServicos();

export default function Layout() {
  const [prontas, erro] = useFonts(FONTES);
  // Sem a fonte, o app abre com a do sistema: melhor do que ficar preso na abertura.
  const podeAbrir = prontas || erro !== null;
  useEffect(() => {
    if (podeAbrir) void SplashScreen.hideAsync();
  }, [podeAbrir]);
  if (!podeAbrir) return null;

  return (
    <SafeAreaProvider>
      <ServicosProvider servicos={servicos}>
        <Navegacao />
      </ServicosProvider>
    </SafeAreaProvider>
  );
}

function Navegacao() {
  const { arrumarNaAbertura } = useServicos();
  useAvisosDoApp();
  // Falha aqui só deixa a sobra para a próxima abertura.
  useEffect(() => void arrumarNaAbertura().catch(() => undefined), [arrumarNaAbertura]);
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          title: '',
          headerShadowVisible: false,
          headerTintColor: cores.text,
          headerStyle: { backgroundColor: cores.background },
          headerBackTitle: 'Voltar',
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: cores.background },
        }}
      >
        {/* Sem barra do sistema: a primeira tela não volta, e as outras duas têm fundo próprio. */}
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="guardar/index" options={{ headerShown: false }} />
        <Stack.Screen name="lembrete/[produtoId]" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
