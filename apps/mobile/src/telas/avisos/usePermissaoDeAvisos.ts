import type { PermissaoAvisos } from '@app/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useServicos } from '../../servicos';

export type EstadoAvisos =
  | { readonly tipo: 'carregando' }
  | { readonly tipo: 'erro' }
  | {
      readonly tipo: 'pronto';
      readonly permissao: PermissaoAvisos;
      /** A permissão existe, mas o sistema recusou o agendamento. */
      readonly falhouAoAgendar: boolean;
    };

/** Lê a permissão ao abrir e ao voltar dos ajustes do sistema. Se ela existe, refaz os avisos. */
export function usePermissaoDeAvisos() {
  const { agenda, sincronizarAvisos } = useServicos();
  const [estado, setEstado] = useState<EstadoAvisos>({ tipo: 'carregando' });
  const ultima = useRef(0);

  const atualizar = useCallback(
    async (buscar: () => Promise<PermissaoAvisos>): Promise<void> => {
      const leitura = ++ultima.current;
      let novo: EstadoAvisos;
      try {
        const permissao = await buscar();
        const falhouAoAgendar =
          permissao === 'concedida' &&
          (await sincronizarAvisos().then(
            () => false,
            () => true,
          ));
        novo = { tipo: 'pronto', permissao, falhouAoAgendar };
      } catch {
        novo = { tipo: 'erro' };
      }
      // Pedir a permissão tira o app da frente e dispara outra leitura; só a mais nova vale.
      if (leitura === ultima.current) setEstado(novo);
    },
    [sincronizarAvisos],
  );

  const ler = useCallback(() => atualizar(() => agenda.permissao()), [agenda, atualizar]);
  const pedir = useCallback(() => atualizar(() => agenda.pedirPermissao()), [agenda, atualizar]);

  useEffect(() => {
    void ler();
    const assinatura = AppState.addEventListener('change', (novo) => {
      if (novo === 'active') void ler();
    });
    return () => assinatura.remove();
  }, [ler]);

  return { estado, ler, pedir };
}
