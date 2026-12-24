import { useEffect, useState, type ReactNode } from 'react';

const ESPERA_MS = 300;

/** Só mostra o conteúdo depois de 300 ms, para a tela não piscar quando a leitura é rápida. */
export function DepoisDeUmTempo({ children }: { children: ReactNode }) {
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    const espera = setTimeout(() => setPassou(true), ESPERA_MS);
    return () => clearTimeout(espera);
  }, []);
  return passou ? children : null;
}
