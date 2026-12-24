import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useServicos } from '../../servicos';
import { destinoDoAviso } from './destino';

/** O layout inteiro depende deste arquivo: falha do módulo de avisos não pode derrubar o app. */
function semDerrubar<T>(acao: () => T): T | null {
  try {
    return acao();
  } catch {
    return null;
  }
}

function useToqueNoAviso(): void {
  // O `router` global ainda não funciona neste ponto, quando o toque é o que abre o app.
  const router = useRouter();
  const { registroAvisos } = useServicos();
  const ultimoToque = useRef<string | null>(null);
  useEffect(() => {
    const abrir = (resposta: Notifications.NotificationResponse) => {
      const { request, date } = resposta.notification;
      // O toque que abre o app pode chegar duas vezes: guardado e pelo ouvinte.
      const toque = `${request.identifier}@${date}`;
      // O sistema guarda o último toque; sem apagar, ele abriria a tela de novo mais tarde.
      semDerrubar(() => Notifications.clearLastNotificationResponse());
      if (toque === ultimoToque.current) return;
      ultimoToque.current = toque;
      // Quem tocou viu. O aviso já saiu da bandeja, e o sistema não saberia dizer.
      registroAvisos
        .registrar(new Map([[request.identifier, { instante: null, entrega: 'confirmada' }]]))
        .catch(() => undefined);
      const destino = destinoDoAviso(resposta);
      if (destino !== null) router.navigate(destino);
    };
    const assinatura = semDerrubar(() =>
      Notifications.addNotificationResponseReceivedListener(abrir),
    );
    const inicial = semDerrubar(() => Notifications.getLastNotificationResponse());
    if (inicial) abrir(inicial);
    return () => void semDerrubar(() => assinatura?.remove());
  }, [router, registroAvisos]);
}

/**
 * Chamado uma vez, no layout. Refaz os avisos ao abrir o app e ao voltar à frente, e abre a tela
 * certa quando a pessoa toca em um deles.
 */
export function useAvisosDoApp(): void {
  const { sincronizarAvisos } = useServicos();
  // Antes de refazer os avisos: o toque que abriu o app conta como aviso visto.
  useToqueNoAviso();
  useEffect(() => {
    const rodar = () => void sincronizarAvisos().catch(() => undefined);
    rodar();
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') rodar();
    });
    return () => assinatura.remove();
  }, [sincronizarAvisos]);
}
