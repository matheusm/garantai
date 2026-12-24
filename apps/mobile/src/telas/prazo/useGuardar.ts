import {
  guardarRascunhoComoCompra,
  inicioDaGarantia,
  situacaoDaGarantia,
  type Rascunho,
} from '@app/core';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { rotas } from '../../navegacao/rotas';
import { textoDosErros, type EdicaoRascunho } from '../../recursos/cadastro';
import { useCompras, useHoje, useServicos } from '../../servicos';
import { usePermissaoAvisos } from './usePermissaoAvisos';

const NAO_GUARDOU = 'Não deu para guardar. Seus dados continuam aqui.';

/** Grava a compra e abre o produto. Na primeira garantia, explica os avisos antes de pedir. */
export function useGuardar(edicao: EdicaoRascunho, aoGuardar: (rascunho: Rascunho | null) => void) {
  const servicos = useServicos();
  const compras = useCompras();
  const hoje = useHoje();
  const avisos = usePermissaoAvisos();
  const [ocupado, setOcupado] = useState(false);
  const [explicando, setExplicando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const emCurso = useRef(false);

  const primeiraGarantia =
    compras.estado === 'pronto' &&
    !compras.valor.some(({ produtos }) => produtos.some(({ garantia }) => garantia !== null));

  /** Só vale pedir se algum prazo escolhido ainda vai render aviso. */
  const temAvisoPelaFrente = (): boolean => {
    const { rascunho } = edicao;
    if (rascunho.estado !== 'pronto' || rascunho.valor === null) return false;
    const inicio = inicioDaGarantia(rascunho.valor);
    return rascunho.valor.itens.some(
      ({ escolhido, prazo }) =>
        escolhido &&
        prazo !== null &&
        inicio !== null &&
        situacaoDaGarantia({ inicio, ...prazo }, hoje).estado !== 'vencida',
    );
  };

  const guardar = async (pedirAntes: boolean) => {
    if (emCurso.current) return;
    emCurso.current = true;
    setExplicando(false);
    setOcupado(true);
    setFalha(null);
    try {
      if (pedirAntes) await avisos.pedir();
      if (!(await edicao.concluir())) throw new Error('rascunho não gravado');
      aoGuardar(await servicos.rascunho.ler());
      const guardada = await guardarRascunhoComoCompra(servicos);
      if (guardada.ok) {
        const { produtos } = guardada.valor;
        const [unico] = produtos;
        router.dismissTo(rotas.compras);
        if (produtos.length === 1 && unico) router.push(rotas.produto(unico.id));
        return;
      }
      aoGuardar(null);
      setFalha(textoDosErros(guardada.erro) ?? NAO_GUARDOU);
    } catch {
      aoGuardar(null);
      setFalha(NAO_GUARDOU);
    }
    emCurso.current = false;
    setOcupado(false);
  };

  return {
    avisos,
    ocupado,
    explicando,
    falha,
    primeiraGarantia,
    tentar: async () => {
      if (avisos.permissao === 'nao-pedida' && primeiraGarantia && temAvisoPelaFrente()) {
        setExplicando(true);
      } else {
        await guardar(false);
      }
    },
    permitirEGuardar: () => guardar(true),
    guardarSemPedir: () => guardar(false),
    desistir: () => setExplicando(false),
  };
}
