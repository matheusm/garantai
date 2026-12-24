import type { ArquivoRecebido, Rascunho } from '@app/core';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { rotas } from '../../navegacao/rotas';
import {
  explicarErro,
  guardarComoRascunho,
  juntarAoRascunho,
  rascunhoEmAberto,
  rotaDoRascunho,
  type ArquivosGuardados,
  type MensagemDeErro,
} from '../../recursos/arquivos/captura';
import { useArquivosRecebidos } from '../../recursos/arquivos/recebidos';
import { useServicos } from '../../servicos';

type Etapa =
  | { readonly tipo: 'guardando' }
  | { readonly tipo: 'escolher'; readonly aberto: Rascunho }
  /** `rascunho` é `null` quando nenhum arquivo entrou. */
  | { readonly tipo: 'recusados'; readonly nomes: string[]; readonly rascunho: Rascunho | null }
  | { readonly tipo: 'erro'; readonly mensagem: MensagemDeErro; readonly repetir: () => void };

export type EstadoDoRecebimento =
  Etapa | { readonly tipo: 'vazio' } | { readonly tipo: 'ilegivel' };

/** O arquivo compartilhado só é limpo depois de copiado, ou quando a pessoa desiste dele. */
export function useRecebimento() {
  const servicos = useServicos();
  const recebidos = useArquivosRecebidos();
  const [etapa, setEtapa] = useState<Etapa | null>(null);
  const naTela = useRef(true);
  const jaComecou = useRef<readonly ArquivoRecebido[] | null>(null);
  const trabalhando = useRef(false);
  const { limpar } = recebidos;
  const lista = recebidos.estado === 'pronto' ? recebidos.recebidos : null;

  const abrir = useCallback(
    async (rascunho: Rascunho) => {
      const rota = await rotaDoRascunho(servicos, rascunho);
      if (naTela.current) router.replace(rota);
    },
    [servicos],
  );

  const executar = useCallback(async function executar(
    acao: () => Promise<Etapa | null>,
  ): Promise<void> {
    if (trabalhando.current) return;
    trabalhando.current = true;
    setEtapa({ tipo: 'guardando' });
    try {
      const proxima = await acao();
      if (proxima !== null) setEtapa(proxima);
    } catch (erro) {
      setEtapa({ tipo: 'erro', mensagem: explicarErro(erro), repetir: () => void executar(acao) });
    } finally {
      trabalhando.current = false;
    }
  }, []);

  const concluir = useCallback(
    async (resultado: ArquivosGuardados, semArquivo: number): Promise<Etapa | null> => {
      if (resultado.situacao === 'falta-escolher') {
        const aberto = rascunhoEmAberto(await servicos.rascunho.ler());
        // A compra em aberto mudou enquanto a pergunta estava na tela.
        if (aberto === null) throw new Error('rascunho mudou');
        return { tipo: 'escolher', aberto };
      }
      const nomes = [
        ...resultado.recusados,
        ...(semArquivo > 0 ? ['Texto ou endereço compartilhado'] : []),
      ];
      const rascunho = resultado.situacao === 'guardados' ? resultado.rascunho : null;
      if (rascunho !== null) limpar();
      if (rascunho === null || nomes.length > 0) return { tipo: 'recusados', nomes, rascunho };
      await abrir(rascunho);
      return null;
    },
    [abrir, limpar, servicos],
  );

  useEffect(() => {
    naTela.current = true;
    return () => {
      naTela.current = false;
    };
  }, []);

  useEffect(() => {
    // O mesmo arquivo não pode ser guardado duas vezes se a tela redesenhar.
    if (lista === null || jaComecou.current === lista.arquivos) return;
    jaComecou.current = lista.arquivos;
    void executar(async () =>
      concluir(await guardarComoRascunho(servicos, lista.arquivos, null), lista.semArquivo),
    );
  }, [concluir, executar, lista, servicos]);

  const responder = (
    guardar: (arquivos: readonly ArquivoRecebido[]) => Promise<ArquivosGuardados>,
  ) => {
    if (lista === null) return;
    void executar(async () => concluir(await guardar(lista.arquivos), lista.semArquivo));
  };

  const estado = (): EstadoDoRecebimento => {
    if (etapa !== null) return etapa;
    if (recebidos.estado === 'erro') return { tipo: 'ilegivel' };
    return { tipo: recebidos.estado === 'vazio' ? 'vazio' : 'guardando' };
  };

  return {
    estado: estado(),
    juntar: (aberto: Rascunho) =>
      responder((arquivos) => juntarAoRascunho(servicos, arquivos, aberto.id)),
    trocar: (aberto: Rascunho) =>
      responder((arquivos) => guardarComoRascunho(servicos, arquivos, aberto.id)),
    continuar: (rascunho: Rascunho) =>
      void executar(async () => {
        await abrir(rascunho);
        return null;
      }),
    escolherOutro: () => {
      limpar();
      router.replace(rotas.mostrarNota);
    },
    desistir: () => {
      limpar();
      router.replace(rotas.compras);
    },
  };
}
