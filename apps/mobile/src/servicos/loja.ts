/** Estado de tela para um dado que mora no banco. Avisa quem assina quando ele muda. */
export type EstadoLoja<T> =
  | { readonly estado: 'carregando' }
  | { readonly estado: 'pronto'; readonly valor: T }
  | { readonly estado: 'erro' };

export interface Loja<T> {
  assinar(ouvinte: () => void): () => void;
  ler(): EstadoLoja<T>;
  /** Mantém o valor atual enquanto lê. Se falhar, o estado vira "erro". */
  recarregar(): Promise<void>;
}

export function criarLoja<T>(buscar: () => Promise<T>): Loja<T> {
  let atual: EstadoLoja<T> = { estado: 'carregando' };
  let ultimaLeitura = 0;
  const ouvintes = new Set<() => void>();
  const mudar = (novo: EstadoLoja<T>) => {
    atual = novo;
    ouvintes.forEach((ouvinte) => ouvinte());
  };
  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    ler: () => atual,
    async recarregar() {
      const leitura = ++ultimaLeitura;
      const novo = await buscar().then(
        (valor): EstadoLoja<T> => ({ estado: 'pronto', valor }),
        (): EstadoLoja<T> => ({ estado: 'erro' }),
      );
      // Leituras podem terminar fora de ordem; só a mais nova vale.
      if (leitura === ultimaLeitura) mudar(novo);
    },
  };
}
