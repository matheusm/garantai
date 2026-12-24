import type { PermissaoAvisos } from '@app/core';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useServicos } from '../../servicos';

export interface PermissaoDosAvisos {
  /** `null` enquanto o sistema não respondeu ou se ele não souber dizer. */
  readonly permissao: PermissaoAvisos | null;
  /** Pede ao sistema uma vez. Falha não impede de guardar a compra. */
  pedir(): Promise<PermissaoAvisos | null>;
  /** Pede ou, se o sistema já recusou, abre os ajustes do aparelho. */
  ligar(): Promise<void>;
}

export function usePermissaoAvisos(): PermissaoDosAvisos {
  const { agenda, sincronizarAvisos } = useServicos();
  const [permissao, setPermissao] = useState<PermissaoAvisos | null>(null);

  useEffect(() => {
    let montada = true;
    const ler = () => {
      agenda.permissao().then(
        (lida) => montada && setPermissao(lida),
        () => undefined,
      );
    };
    ler();
    // A pessoa pode ligar os avisos nos ajustes do sistema e voltar.
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') ler();
    });
    return () => {
      montada = false;
      assinatura.remove();
    };
  }, [agenda]);

  const pedir = useCallback(async () => {
    const resposta = await agenda.pedirPermissao().catch(() => null);
    if (resposta !== null) setPermissao(resposta);
    return resposta;
  }, [agenda]);

  const ligar = useCallback(async () => {
    if ((await pedir()) === 'concedida') {
      // As compras que já existiam também passam a ter aviso.
      await sincronizarAvisos().catch(() => undefined);
    } else {
      await Linking.openSettings().catch(() => undefined);
    }
  }, [pedir, sincronizarAvisos]);

  return { permissao, pedir, ligar };
}
