import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import type { ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Texto } from '../../../componentes';
import { rotas } from '../../../navegacao/rotas';
import { ServicosProvider, type Servicos } from '../../../servicos';

const MEDIDAS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};

const nomeDoArquivo = (rota: string) => (rota === '/guardar' ? 'guardar/index' : rota.slice(1));

/** Abre uma tela de cadastro com navegação de verdade. As outras rotas só mostram o endereço. */
export async function abrirTela(rota: string, tela: ComponentType, servicos: Servicos) {
  const vazias = [
    rotas.mostrarNota,
    rotas.consultarNota,
    rotas.conferirCompra,
    rotas.preencherAMao,
    rotas.prazo,
    rotas.provedores,
  ].map((r) => [nomeDoArquivo(r), () => <Texto>{`tela ${r}`}</Texto>]);
  return renderRouter(
    {
      ...Object.fromEntries(vazias),
      index: () => <Texto>tela /</Texto>,
      'produto/[produtoId]/index': () => <Texto>tela produto</Texto>,
      [nomeDoArquivo(rota.split('?')[0] ?? rota)]: tela,
      _layout: {
        unstable_settings: { anchor: 'index' },
        default: () => (
          <SafeAreaProvider initialMetrics={MEDIDAS}>
            <ServicosProvider servicos={servicos}>
              <Stack />
            </ServicosProvider>
          </SafeAreaProvider>
        ),
      },
    },
    { initialUrl: rota },
  );
}
