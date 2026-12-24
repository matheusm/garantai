import { ehErroPorto, LIMITE_ANEXO_MB, type Anexo, type Compra } from '@app/core';
import { useEffect, useState } from 'react';
import { escolherNota } from '../../recursos/arquivos';
import { abrirArquivo, compartilharArquivo } from '../../recursos/compartilhar';
import {
  compartilharResumo,
  salvarNoAparelho,
  tirarAnexo,
  trocarAnexo,
  uriParaSair,
} from '../../recursos/nota';
import { useServicos } from '../../servicos';

export type AcaoDaNota = 'compartilhar' | 'salvar' | 'escolher' | 'juntar' | 'tirar';

export interface NotaAberta {
  readonly uri: string | null;
  readonly ausente: boolean;
  /** Ação em andamento. Enquanto houver uma, as outras esperam. */
  readonly ocupada: AcaoDaNota | null;
  readonly erro: string | null;
  readonly aviso: string | null;
  marcarAusente(): void;
  abrir(): void;
  compartilhar(): void;
  salvar(): void;
  /** Troca este arquivo ou junta o primeiro. */
  escolher(): void;
  /** Guarda mais um arquivo na mesma compra. */
  juntar(): void;
  tirar(): void;
}

/** O que dá para fazer com um arquivo da compra. Use `key` com o id do anexo ao trocar de arquivo. */
export function useNota(compra: Compra, anexo: Anexo | null): NotaAberta {
  const servicos = useServicos();
  const { anexos } = servicos;
  const [ausente, setAusente] = useState(false);
  const [ocupada, setOcupada] = useState<AcaoDaNota | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const uri = anexo && anexos.uri(anexo);

  useEffect(() => {
    if (anexo === null) return;
    let atual = true;
    anexos.existe(anexo).then(
      (existe) => {
        if (atual) setAusente(!existe);
      },
      () => {
        if (atual) setAusente(true);
      },
    );
    return () => {
      atual = false;
    };
  }, [anexos, anexo]);

  const fazer = async (acao: AcaoDaNota | null, trabalho: () => Promise<void>, falhou: string) => {
    if (ocupada !== null) return;
    setOcupada(acao);
    setErro(null);
    setAviso(null);
    try {
      await trabalho();
    } catch (motivo) {
      if (ehErroPorto(motivo) && motivo.codigo === 'arquivo-ausente') setAusente(true);
      else if (ehErroPorto(motivo) && motivo.codigo === 'nao-suportado') {
        setErro('Este aparelho não oferece compartilhamento.');
      } else if (ehErroPorto(motivo) && motivo.codigo === 'arquivo-invalido') {
        setErro('Não conseguimos usar este arquivo. Escolha uma foto ou um PDF.');
      } else if (ehErroPorto(motivo) && motivo.codigo === 'arquivo-grande') {
        setErro(`Este arquivo passa de ${LIMITE_ANEXO_MB} MB. Escolha outro menor.`);
      } else setErro(falhou);
    } finally {
      setOcupada(null);
    }
  };

  const guardarEscolhido = (acao: 'escolher' | 'juntar', antigo: Anexo | null) => {
    const guardar = async () => {
      const [arquivo] = await escolherNota({ varios: false });
      if (arquivo) await trocarAnexo(servicos, compra, antigo, arquivo);
    };
    void fazer(acao, guardar, 'Não deu para guardar o arquivo. Tente de novo.');
  };

  return {
    uri,
    ausente,
    ocupada,
    erro,
    aviso,
    marcarAusente: () => setAusente(true),
    abrir: () => {
      if (anexo === null || uri === null) return;
      const abrir = async () => abrirArquivo(await uriParaSair(compra, anexo, uri), anexo.mime);
      void fazer(null, abrir, 'Não deu para abrir o arquivo.');
    },
    compartilhar: () =>
      void fazer(
        'compartilhar',
        async () =>
          anexo === null || uri === null || ausente
            ? compartilharResumo(compra)
            : compartilharArquivo(await uriParaSair(compra, anexo, uri), anexo.mime),
        'Não deu para compartilhar. Tente de novo.',
      ),
    salvar: () => {
      if (anexo === null || uri === null) return;
      const salvar = async () => {
        if (await salvarNoAparelho(compra, anexo, uri))
          setAviso('Arquivo salvo na pasta escolhida.');
      };
      void fazer('salvar', salvar, 'Não deu para salvar o arquivo. Tente de novo.');
    },
    escolher: () => guardarEscolhido('escolher', anexo),
    juntar: () => guardarEscolhido('juntar', null),
    tirar: () => {
      if (anexo === null) return;
      const tirar = () => tirarAnexo(servicos, compra, anexo);
      void fazer('tirar', tirar, 'Não deu para tirar o arquivo. Tente de novo.');
    },
  };
}
