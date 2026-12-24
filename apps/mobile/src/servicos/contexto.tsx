import {
  acharProduto,
  momentoLocal,
  type Compra,
  type DataCivil,
  type Id,
  type Produto,
  type Rascunho,
} from '@app/core';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import type { EstadoLoja, Loja } from './loja';
import type { Servicos } from './servicos';

const Contexto = createContext<Servicos | null>(null);

export function ServicosProvider({
  servicos,
  children,
}: {
  servicos: Servicos;
  children: ReactNode;
}) {
  useEffect(() => {
    void servicos.lojaCompras.recarregar();
    void servicos.lojaRascunho.recarregar();
  }, [servicos]);
  return <Contexto.Provider value={servicos}>{children}</Contexto.Provider>;
}

export function useServicos(): Servicos {
  const servicos = useContext(Contexto);
  if (servicos === null) throw new Error('useServicos precisa de ServicosProvider');
  return servicos;
}

const useLoja = <T,>(loja: Loja<T>): EstadoLoja<T> => useSyncExternalStore(loja.assinar, loja.ler);

export const useCompras = (): EstadoLoja<readonly Compra[]> => useLoja(useServicos().lojaCompras);

export const useRascunho = (): EstadoLoja<Rascunho | null> => useLoja(useServicos().lojaRascunho);

/** `valor` é `null` quando o produto não existe mais. */
export function useProduto(id: Id): EstadoLoja<{ compra: Compra; produto: Produto } | null> {
  const compras = useCompras();
  return compras.estado === 'pronto'
    ? { estado: 'pronto', valor: acharProduto(compras.valor, id) }
    : compras;
}

function assinarRelogio(ouvinte: () => void): () => void {
  const estado = AppState.addEventListener('change', ouvinte);
  const minuto = setInterval(ouvinte, 60_000);
  return () => {
    estado.remove();
    clearInterval(minuto);
  };
}

/** Dia de hoje no aparelho. Muda sozinho à meia-noite e quando o app volta à frente. */
export function useHoje(): DataCivil {
  const { relogio } = useServicos();
  const lerHoje = useCallback(() => momentoLocal(relogio.agora()).data, [relogio]);
  return useSyncExternalStore(assinarRelogio, lerHoje);
}
