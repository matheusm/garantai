import { IDS_PROVEDORES, type Credencial, type IdProvedor } from '@app/core';
import { useCallback, useEffect, useState } from 'react';
import { useServicos } from '../../servicos';

/** O que a tela pode saber de uma chave guardada. O segredo não fica no estado da tela. */
export interface ChaveGuardada {
  /** Quatro últimos caracteres, ou `null` se a chave for curta demais para mostrar uma parte. */
  readonly final: string | null;
  readonly via: string | null;
}

const TAMANHO_MINIMO_PARA_MOSTRAR = 16;

export const resumirChave = ({ segredo, via }: Credencial): ChaveGuardada => ({
  final: segredo.length >= TAMANHO_MINIMO_PARA_MOSTRAR ? segredo.slice(-4) : null,
  via,
});

export type Chaves = Readonly<Record<IdProvedor, ChaveGuardada | null>>;
export type EstadoChaves =
  | { readonly estado: 'carregando' }
  | { readonly estado: 'erro' }
  | { readonly estado: 'pronto'; readonly chaves: Chaves };

export function useChaves() {
  const { cofre } = useServicos();
  const [estado, setEstado] = useState<EstadoChaves>({ estado: 'carregando' });

  const ler = useCallback(async (): Promise<EstadoChaves> => {
    try {
      const pares = await Promise.all(
        IDS_PROVEDORES.map(async (id) => {
          const credencial = await cofre.ler(id);
          return [id, credencial && resumirChave(credencial)] as const;
        }),
      );
      return { estado: 'pronto', chaves: Object.fromEntries(pares) as Chaves };
    } catch {
      return { estado: 'erro' };
    }
  }, [cofre]);

  useEffect(() => {
    void ler().then(setEstado);
  }, [ler]);

  return { estado, recarregar: async () => setEstado(await ler()) };
}
