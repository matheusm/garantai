import type { Rascunho } from '@app/core';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useRascunho, useServicos, type EstadoLoja } from '../../servicos';

export type SituacaoGravacao = 'salvo' | 'salvando' | 'erro';

export interface EdicaoRascunho {
  /** Já com o que a pessoa acabou de digitar, mesmo antes de a gravação terminar. */
  readonly rascunho: EstadoLoja<Rascunho | null>;
  /** "salvo" só depois que a gravação no aparelho termina. */
  readonly situacao: SituacaoGravacao;
  /** Muda na hora e grava em seguida. Sem rascunho no banco, `criar` fornece o ponto de partida. */
  mudar(transformar: (atual: Rascunho) => Rascunho, criar?: () => Rascunho): void;
  /** Espera a gravação em curso e tenta de novo a que falhou. Falso se algo ficou sem gravar. */
  concluir(): Promise<boolean>;
}

export function useEdicaoRascunho(): EdicaoRascunho {
  const servicos = useServicos();
  const banco = useRascunho();
  const [local, setLocal] = useState<Rascunho | null>(null);
  const [situacao, setSituacao] = useState<SituacaoGravacao>('salvo');
  const pendente = useRef<Rascunho | null>(null);
  const gravacao = useRef<Promise<boolean> | null>(null);

  /** Uma gravação por vez. Se a pessoa digitar no meio, só a versão mais nova é gravada depois. */
  const gravar = useCallback((): Promise<boolean> => {
    const rodar = async (): Promise<boolean> => {
      try {
        while (pendente.current !== null) {
          const alvo = pendente.current;
          await servicos.rascunho.salvar(alvo);
          if (pendente.current === alvo) pendente.current = null;
        }
        setLocal(null);
        setSituacao('salvo');
        return true;
      } catch {
        setSituacao('erro');
        return false;
      } finally {
        gravacao.current = null;
      }
    };
    setSituacao('salvando');
    gravacao.current ??= rodar();
    return gravacao.current;
  }, [servicos]);

  const mudar = useCallback<EdicaoRascunho['mudar']>(
    (transformar, criar) => {
      const lido = servicos.lojaRascunho.ler();
      const guardado = lido.estado === 'pronto' ? lido.valor : null;
      // Outra tela pode ter trocado o rascunho; o que sobrou do antigo não vale mais.
      const trocado = guardado !== null && pendente.current?.id !== guardado.id;
      const base = (trocado ? guardado : pendente.current) ?? guardado ?? criar?.() ?? null;
      if (base === null) return;
      const novo = {
        ...transformar(base),
        atualizadoEm: servicos.relogio.agora().toISOString(),
      };
      pendente.current = novo;
      setLocal(novo);
      void gravar();
    },
    [gravar, servicos],
  );

  const concluir = useCallback(async (): Promise<boolean> => {
    if (gravacao.current !== null && (await gravacao.current)) return true;
    return pendente.current === null ? true : gravar();
  }, [gravar]);

  return useMemo(
    () => ({
      rascunho: local === null ? banco : { estado: 'pronto', valor: local },
      situacao,
      mudar,
      concluir,
    }),
    [banco, concluir, local, mudar, situacao],
  );
}
