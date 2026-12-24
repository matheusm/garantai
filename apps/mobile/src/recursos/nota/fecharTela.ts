import { router } from 'expo-router';
import { rotas } from '../../navegacao/rotas';

/** Volta. Se o app abriu direto nesta tela, vai para a lista. */
export function fecharTela(): void {
  if (router.canGoBack()) router.back();
  else router.replace(rotas.compras);
}
