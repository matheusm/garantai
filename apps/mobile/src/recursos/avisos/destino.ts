import type { NotificationResponse } from 'expo-notifications';
import { rotas } from '../../navegacao/rotas';

const ID_MAXIMO = 100;

/**
 * Tela que o aviso abre, ou `null` se o dado não for o que o app agenda. O aviso de garantia leva ao
 * lembrete; o de conserto, à tela de defeito, que mostra o prazo e as exceções.
 */
export function destinoDoAviso({ notification }: NotificationResponse) {
  const { tipo, produtoId } = notification.request.content.data ?? {};
  if (typeof produtoId !== 'string' || !produtoId.trim() || produtoId.length > ID_MAXIMO) {
    return null;
  }
  if (tipo === 'garantia') return rotas.lembrete(produtoId);
  if (tipo === 'conserto') return rotas.defeito(produtoId);
  return null;
}
