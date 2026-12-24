import type { IdProvedor } from '@app/core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useServicos } from '../../servicos';
import { ERROS_DO_TESTE } from './textos';

export type Acao = 'guardando' | 'testando' | 'apagando';
export interface Recado {
  readonly texto: string;
  readonly erro: boolean;
}

/** Guardar, testar e apagar a chave de um provedor. Nada aqui roda sem um toque da pessoa. */
export function useAcoesDaChave(id: IdProvedor, aoMudar: () => Promise<void>) {
  const { cofre, provedores } = useServicos();
  const [acao, setAcao] = useState<Acao | null>(null);
  const [recado, setRecado] = useState<Recado | null>(null);
  const cancelamento = useRef<AbortController | null>(null);
  useEffect(() => () => cancelamento.current?.abort(), []);

  const avisar = (texto: string, erro = false) => {
    setRecado({ texto, erro });
    AccessibilityInfo.announceForAccessibility(texto);
  };
  const executar = async (nome: Acao, falhou: string, tarefa: () => Promise<void>) => {
    setAcao(nome);
    setRecado(null);
    try {
      await tarefa();
    } catch {
      // O erro original pode citar a chave, então só o texto pronto vai para a tela.
      avisar(falhou, true);
    } finally {
      setAcao(null);
    }
  };

  const guardar = async (segredo: string, via: string | null): Promise<boolean> => {
    let guardou = false;
    await executar('guardando', 'Não deu para guardar a chave. Tente de novo.', async () => {
      await cofre.guardar(id, { segredo, via });
      guardou = true;
      await aoMudar();
      avisar('Chave guardada neste aparelho. Ela ainda não foi testada.');
    });
    return guardou;
  };

  const apagar = () =>
    executar('apagando', 'Não deu para apagar a chave. Tente de novo.', async () => {
      await cofre.apagar(id);
      await aoMudar();
      avisar('Chave apagada deste aparelho.');
    });

  const provedor = provedores[id];
  const testar = () =>
    executar('testando', 'Não deu para testar a chave. Tente de novo.', async () => {
      const credencial = await cofre.ler(id);
      if (credencial === null) {
        await aoMudar();
        avisar('Não há chave guardada para testar.', true);
        return;
      }
      const controle = new AbortController();
      cancelamento.current = controle;
      const resposta = await provedor.testarCredencial?.(credencial, { sinal: controle.signal });
      if (resposta === undefined || controle.signal.aborted) return;
      if (resposta.ok) avisar('O provedor aceitou a chave.');
      else avisar(ERROS_DO_TESTE[resposta.erro.codigo], true);
    });

  return {
    acao,
    recado,
    guardar,
    apagar,
    testar,
    podeTestar: provedor.testarCredencial !== undefined,
  };
}
