import {
  preencherComNota,
  type ConsultaNota,
  type ErroProvedor,
  type IdFonte,
  type NotaConsultada,
  type Resultado,
} from '@app/core';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { useServicos } from '../../servicos';

export type Etapa =
  | { readonly tipo: 'confirmar'; readonly aviso: string | null }
  | { readonly tipo: 'consultando'; readonly provedor: IdFonte }
  | { readonly tipo: 'erro'; readonly erro: ErroProvedor }
  /** A nota já veio, e talvez tenha sido paga. Falta só gravar; não consulte de novo. */
  | { readonly tipo: 'nao-gravou'; readonly nota: NotaConsultada };

const CONFIRMAR: Etapa = { tipo: 'confirmar', aviso: null };

const erroSemExplicacao = (provedor: IdFonte): ErroProvedor => ({
  provedor,
  codigo: 'desconhecido',
  codigoOrigem: null,
  idDoPedido: null,
  podeRepetir: true,
  foiCobrada: null,
  esperarSegundos: null,
});

/** Uma consulta por toque. Nunca repete sozinha, e sair da tela cancela a que está em curso. */
export function useConsulta(consulta: ConsultaNota) {
  const { cofre, provedores, rascunho, sefaz } = useServicos();
  const [etapa, setEtapa] = useState<Etapa>(CONFIRMAR);
  const emCurso = useRef<AbortController | null>(null);

  const interromper = useCallback(() => {
    emCurso.current?.abort();
    emCurso.current = null;
  }, []);
  useEffect(() => interromper, [interromper]);

  const gravar = async (nota: NotaConsultada) => {
    try {
      const atual = await rascunho.ler();
      if (atual?.chaveNota !== consulta.nota.chave) {
        setEtapa({
          tipo: 'confirmar',
          aviso: 'A compra em andamento mudou durante a consulta. Os dados lidos não foram usados.',
        });
        return;
      }
      await rascunho.salvar(preencherComNota(atual, nota));
      router.dismissTo(rotas.conferirCompra);
    } catch {
      setEtapa({ tipo: 'nao-gravou', nota });
    }
  };

  const consultar = async (id: IdFonte) => {
    if (emCurso.current !== null) return;
    const controle = new AbortController();
    emCurso.current = controle;
    setEtapa({ tipo: 'consultando', provedor: id });
    AccessibilityInfo.announceForAccessibility('Consultando a nota');

    let resposta: Resultado<NotaConsultada, ErroProvedor> | 'sem-chave';
    try {
      if (id === 'sefaz') {
        resposta = await sefaz.consultar(consulta, { sinal: controle.signal });
      } else {
        const credencial = await cofre.ler(id);
        if (controle.signal.aborted) return;
        resposta =
          credencial === null
            ? 'sem-chave'
            : await provedores[id].consultar(consulta, credencial, { sinal: controle.signal });
      }
    } catch {
      resposta = { ok: false, erro: erroSemExplicacao(id) };
    }
    // Cancelada: a pessoa já está em outra etapa, e a resposta atrasada não pode tirá-la de lá.
    if (controle.signal.aborted) return;
    emCurso.current = null;

    if (resposta === 'sem-chave') {
      setEtapa({ tipo: 'confirmar', aviso: 'A chave deste provedor não está mais no aparelho.' });
    } else if (resposta.ok) {
      await gravar(resposta.valor);
    } else {
      setEtapa({ tipo: 'erro', erro: resposta.erro });
      AccessibilityInfo.announceForAccessibility('Não deu para consultar a nota');
    }
  };

  const cancelar = () => {
    interromper();
    setEtapa({
      tipo: 'confirmar',
      aviso:
        etapa.tipo === 'consultando' && etapa.provedor === 'sefaz'
          ? 'Consulta cancelada.'
          : 'Consulta cancelada. Se o pedido já tinha chegado ao provedor, ele pode ter cobrado.',
    });
  };

  return {
    etapa,
    consultar,
    cancelar,
    gravar,
    recomecar: () => setEtapa(CONFIRMAR),
  };
}
