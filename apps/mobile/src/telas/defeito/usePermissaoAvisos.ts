import type { PermissaoAvisos } from '@app/core';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useServicos } from '../../servicos';

export interface AvisosDoAparelho {
  /** `null` enquanto não se sabe; nesse caso a tela não afirma nada. */
  readonly permissao: PermissaoAvisos | null;
  readonly falhou: boolean;
  /** Pede a permissão ou, se ela já foi negada, abre os ajustes do sistema. */
  readonly ligar: () => void;
}

export function usePermissaoAvisos(): AvisosDoAparelho {
  const { agenda, sincronizarAvisos } = useServicos();
  const [permissao, setPermissao] = useState<PermissaoAvisos | null>(null);
  const [falhou, setFalhou] = useState(false);

  const ler = useCallback(
    () =>
      agenda.permissao().then(
        (atual) => {
          setPermissao(atual);
          return atual;
        },
        () => null,
      ),
    [agenda],
  );
  useEffect(() => {
    void ler();
    // A pessoa pode ter ligado os avisos nos ajustes do sistema e voltado.
    const volta = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') return;
      void ler().then((atual) =>
        atual === 'concedida' ? sincronizarAvisos().catch(() => undefined) : undefined,
      );
    });
    return () => volta.remove();
  }, [ler, sincronizarAvisos]);

  const ligar = async (): Promise<void> => {
    setFalhou(false);
    try {
      if (permissao === 'negada') {
        await Linking.openSettings();
        return;
      }
      const nova = await agenda.pedirPermissao();
      setPermissao(nova);
      if (nova === 'concedida') await sincronizarAvisos();
    } catch {
      setFalhou(true);
    }
  };
  return { permissao, falhou, ligar: () => void ligar() };
}
