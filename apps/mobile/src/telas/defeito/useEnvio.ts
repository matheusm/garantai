import type { Anexo, Compra } from '@app/core';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Alert, Platform } from 'react-native';
import {
  abrirEnvio,
  abrirEnvioDoArquivo,
  tentarCopiar,
  type ResultadoEnvio,
  type SituacaoEnvio,
} from '../../recursos/defeito';
import { uriParaSair } from '../../recursos/nota';
import { useServicos } from '../../servicos';
import { ordenarAnexos } from './textos';

export interface Recado {
  readonly texto: string;
  readonly erro: boolean;
}

const COPIADA = 'Mensagem copiada.';
const NAO_COPIOU = 'Não deu para copiar a mensagem.';
const VAZIA: Recado = { texto: 'A mensagem está vazia. Escreva algo antes.', erro: true };
const SEM_ARQUIVO: Recado = {
  texto: 'Não achamos esse arquivo da nota neste aparelho. Toque de novo para enviar sem ele.',
  erro: true,
};

const FALHAS: Readonly<Record<Exclude<SituacaoEnvio, 'aberto' | 'desistiu'>, string>> = {
  'nao-suportado': 'Este aparelho não oferece o compartilhamento.',
  falhou: 'Não deu para abrir o envio.',
};

function recadoDoEnvio({ situacao, mensagemCopiada }: ResultadoEnvio): Recado {
  if (situacao === 'aberto') {
    return mensagemCopiada
      ? { texto: `${COPIADA} Se ela não aparecer na conversa, cole.`, erro: false }
      : { texto: `${NAO_COPIOU} Confira se ela apareceu na conversa.`, erro: true };
  }
  if (situacao === 'desistiu') {
    return { texto: mensagemCopiada ? COPIADA : NAO_COPIOU, erro: !mensagemCopiada };
  }
  return { texto: `${FALHAS[situacao]} ${mensagemCopiada ? COPIADA : NAO_COPIOU}`, erro: true };
}

const confirmarColar = (copiada: boolean): Promise<boolean> =>
  new Promise((resolver) => {
    Alert.alert(
      copiada ? COPIADA : NAO_COPIOU,
      copiada
        ? 'O sistema leva só o arquivo da nota. Depois de escolher a conversa, cole a mensagem.'
        : 'O sistema leva só o arquivo da nota. Você vai precisar escrever a mensagem.',
      [
        { text: 'Agora não', style: 'cancel', onPress: () => resolver(false) },
        { text: 'Continuar', onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) },
    );
  });

export interface Envio {
  /** Só os arquivos que ainda existem, na ordem de preferência. */
  readonly arquivos: readonly Anexo[];
  readonly recado: Recado | null;
  readonly ocupado: boolean;
  readonly enviar: (mensagem: string) => void;
  readonly enviarArquivo: (anexo: Anexo) => void;
  readonly copiar: (mensagem: string) => void;
}

export function useEnvio(compra: Compra): Envio {
  const { anexos } = compra;
  const armazem = useServicos().anexos;
  const [ausentes, setAusentes] = useState<ReadonlySet<string>>(new Set());
  const [recado, setRecado] = useState<Recado | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Na dúvida, o arquivo conta como presente: o envio confere de novo antes de abrir.
  const existe = useCallback((anexo: Anexo) => armazem.existe(anexo).catch(() => true), [armazem]);
  useEffect(() => {
    let ativo = true;
    void Promise.all(anexos.map(async (a) => ((await existe(a)) ? [] : [a.id]))).then((ids) => {
      if (ativo) setAusentes(new Set(ids.flat()));
    });
    return () => {
      ativo = false;
    };
  }, [anexos, existe]);
  const arquivos = useMemo(
    () => ordenarAnexos(anexos).filter(({ id }) => !ausentes.has(id)),
    [anexos, ausentes],
  );

  const executar = async (acao: () => Promise<Recado | null>): Promise<void> => {
    setOcupado(true);
    setRecado(null);
    const novo = await acao().catch((): Recado => ({ texto: FALHAS.falhou, erro: true }));
    setRecado(novo);
    setOcupado(false);
    // No Android, a região viva do texto já anuncia.
    if (novo !== null && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(novo.texto);
    }
  };
  const sumiu = async (anexo: Anexo): Promise<boolean> => {
    if (await existe(anexo)) return false;
    setAusentes((atuais) => new Set(atuais).add(anexo.id));
    return true;
  };

  const paraEnviar = async (anexo: Anexo) => ({
    uri: await uriParaSair(compra, anexo, armazem.uri(anexo)),
    mime: anexo.mime,
  });

  return {
    arquivos,
    recado,
    ocupado,
    enviar: (mensagem) =>
      void executar(async () => {
        if (mensagem.trim() === '') return VAZIA;
        const anexo = arquivos[0];
        if (anexo && (await sumiu(anexo))) return SEM_ARQUIVO;
        const arquivo = anexo ? await paraEnviar(anexo) : null;
        return recadoDoEnvio(await abrirEnvio({ mensagem, arquivo, confirmarColar }));
      }),
    enviarArquivo: (anexo) =>
      void executar(async () => {
        if (await sumiu(anexo)) {
          return { texto: 'Não achamos esse arquivo da nota neste aparelho.', erro: true };
        }
        const situacao = await abrirEnvioDoArquivo(await paraEnviar(anexo));
        if (situacao === 'aberto' || situacao === 'desistiu') return null;
        return { texto: FALHAS[situacao], erro: true };
      }),
    copiar: (mensagem) =>
      void executar(async () => {
        if (mensagem.trim() === '') return VAZIA;
        const copiou = await tentarCopiar(mensagem);
        return { texto: copiou ? COPIADA : NAO_COPIOU, erro: !copiou };
      }),
  };
}
