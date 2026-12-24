import type { Compra } from '@app/core';
import {
  agendaEmMemoria,
  comprasEmMemoria,
  rascunhoEmMemoria,
  registroEmMemoria,
  relogioParado,
} from '@app/core/testes';
import { criarConsultaSefaz, criarProvedores } from '@app/providers';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { criarServicos, ServicosProvider, type Portos, type Servicos } from '../servicos';

/** 24/12/2026, meio-dia no horário local. */
export const AGORA = new Date(2026, 11, 24, 12);

const naoSimulado = (nome: string) => () => {
  throw new Error(`Passe "${nome}" em servicosFalsos({ ... })`);
};

/** Serviços em memória. Troque só o porto que o teste observa. */
export function servicosFalsos(
  mudancas: Partial<Portos> = {},
  compras: readonly Compra[] = [],
): Servicos {
  let n = 0;
  const rascunho = mudancas.rascunho ?? rascunhoEmMemoria();
  return criarServicos({
    compras: comprasEmMemoria(compras, rascunho),
    rascunho,
    registroAvisos: registroEmMemoria(),
    agenda: agendaEmMemoria(),
    anexos: {
      guardar: naoSimulado('anexos'),
      uri: (anexo) => `file:///teste/${anexo.caminho}`,
      existe: async () => true,
      lerBytes: naoSimulado('anexos'),
      gravarBytes: naoSimulado('anexos'),
      apagar: async () => undefined,
      soltar: async () => undefined,
      limparSobras: async () => undefined,
    },
    cofre: { ler: async () => null, guardar: async () => undefined, apagar: async () => undefined },
    provedores: criarProvedores({ http: { enviar: naoSimulado('provedores') } }),
    sefaz: criarConsultaSefaz({ http: { enviar: naoSimulado('sefaz') } }),
    relogio: relogioParado(AGORA),
    novoId: () => `novo-${++n}`,
    ...mudancas,
  });
}

const MEDIDAS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};

/** Desenha uma tela com serviços falsos e área segura de um iPhone de 390 × 844. */
export const desenhar = (tela: ReactElement, servicos: Servicos = servicosFalsos()) =>
  render(
    <SafeAreaProvider initialMetrics={MEDIDAS}>
      <ServicosProvider servicos={servicos}>{tela}</ServicosProvider>
    </SafeAreaProvider>,
  );
