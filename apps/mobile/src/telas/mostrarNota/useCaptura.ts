import {
  ehErroPorto,
  lerCodigo,
  novoRascunho,
  preencherComCodigo,
  type ArquivoRecebido,
  type CodigoLido,
  type Compra,
  type Id,
  type Rascunho,
} from '@app/core';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking } from 'react-native';
import { rotas } from '../../navegacao/rotas';
import { escolherNota, fotografarNota } from '../../recursos/arquivos';
import {
  explicarErro,
  explicarRecusa,
  guardarComoRascunho,
  rascunhoEmAberto,
  rotaDoRascunho,
  trocarRascunho,
  type MensagemDeErro,
} from '../../recursos/arquivos/captura';
import { useRascunho, useServicos } from '../../servicos';
import { dicaDaCamera } from './textos';

export type Trabalho = 'foto' | 'arquivo' | 'codigo' | 'manual';

export type Painel =
  | { readonly tipo: 'em-aberto'; readonly rascunho: Rascunho }
  | { readonly tipo: 'ja-guardada'; readonly codigo: CodigoLido; readonly compra: Compra }
  | { readonly tipo: 'parte-recusada'; readonly nomes: string[]; readonly rascunho: Rascunho }
  | {
      readonly tipo: 'erro';
      readonly mensagem: MensagemDeErro;
      readonly acao: string;
      readonly repetir: () => void;
    };

/** Dá um respiro para a câmera sair da tela antes de o sistema abrir a dele. */
const soltarCamera = () => new Promise<void>((pronto) => setTimeout(pronto, 0));

const ERRO_AO_ABRIR: Readonly<Record<'foto' | 'arquivo', MensagemDeErro>> = {
  foto: {
    titulo: 'Não deu para abrir a câmera',
    texto: 'Tente de novo ou escolha um arquivo que já está no aparelho.',
  },
  arquivo: {
    titulo: 'Não deu para abrir seus arquivos',
    texto: 'Tente de novo ou preencha à mão.',
  },
};

export function useCaptura() {
  const servicos = useServicos();
  const salvo = useRascunho();
  const [aviso, setAviso] = useState<Painel | null>(null);
  const [dica, setDica] = useState<string | null>(null);
  const [trabalho, setTrabalho] = useState<Trabalho | null>(null);
  /** Rascunho que a pessoa aceitou perder. Ele só é apagado quando o novo estiver pronto. */
  const [aceita, setAceita] = useState<Id | null>(null);
  const trabalhando = useRef(false);

  const aberto = salvo.estado === 'pronto' ? rascunhoEmAberto(salvo.valor) : null;
  const painel: Painel | null =
    aviso ??
    (aberto !== null && aberto.id !== aceita ? { tipo: 'em-aberto', rascunho: aberto } : null);

  /** Um trabalho por vez, para dois toques não criarem dois rascunhos. */
  async function executar(
    nome: Trabalho,
    acao: () => Promise<void>,
    repetir: () => void,
  ): Promise<void> {
    if (trabalhando.current) return;
    trabalhando.current = true;
    setTrabalho(nome);
    setAviso(null);
    setDica(null);
    try {
      await acao();
    } catch (erro) {
      setAviso({ tipo: 'erro', mensagem: explicarErro(erro), acao: 'Tentar de novo', repetir });
    } finally {
      trabalhando.current = false;
      setTrabalho(null);
    }
  }

  const seguir = async (rascunho: Rascunho) =>
    router.push(await rotaDoRascunho(servicos, rascunho));

  function usarCodigo(codigo: CodigoLido, mesmoGuardada = false): void {
    const acao = async () => {
      if (!mesmoGuardada) {
        const compra = await servicos.compras.buscarPorChave(codigo.nota.chave);
        if (compra !== null) {
          setAviso({ tipo: 'ja-guardada', codigo, compra });
          return;
        }
      }
      const vazio = novoRascunho(servicos.novoId(), 'codigo', servicos.relogio.agora());
      const novo = preencherComCodigo(vazio, codigo);
      if (await trocarRascunho(servicos, novo, aceita)) await seguir(novo);
    };
    void executar('codigo', acao, () => usarCodigo(codigo, mesmoGuardada));
  }

  function lerDaCamera(texto: string): boolean {
    const codigo = lerCodigo(texto);
    if (codigo.ok) usarCodigo(codigo.valor);
    else setDica(dicaDaCamera(codigo.erro));
    return codigo.ok;
  }

  async function guardar(arquivos: readonly ArquivoRecebido[]): Promise<void> {
    const resultado = await guardarComoRascunho(servicos, arquivos, aceita);
    if (resultado.situacao === 'falta-escolher') return;
    if (resultado.situacao === 'todos-recusados') {
      const mensagem = explicarRecusa(resultado.recusados);
      setAviso({ tipo: 'erro', mensagem, acao: 'Escolher outro', repetir: escolherArquivo });
    } else if (resultado.recusados.length > 0) {
      const { recusados: nomes, rascunho } = resultado;
      // A pessoa acabou de criar este rascunho: não faz sentido perguntar por ele.
      setAviso({ tipo: 'parte-recusada', nomes, rascunho });
    } else await seguir(resultado.rascunho);
  }

  function capturar(
    nome: 'foto' | 'arquivo',
    abrir: () => Promise<readonly ArquivoRecebido[]>,
  ): void {
    const deNovo = () => capturar(nome, abrir);
    const acao = async () => {
      let arquivos: readonly ArquivoRecebido[];
      try {
        await soltarCamera();
        arquivos = await abrir();
      } catch (erro) {
        const negada = ehErroPorto(erro) && erro.codigo === 'permissao-negada';
        setAviso({
          tipo: 'erro',
          mensagem: negada
            ? {
                titulo: 'A câmera está desligada para este app',
                texto: 'Ligue a câmera nos ajustes ou escolha um arquivo.',
              }
            : ERRO_AO_ABRIR[nome],
          acao: negada ? 'Abrir ajustes' : 'Tentar de novo',
          repetir: negada ? () => void Linking.openSettings() : deNovo,
        });
        return;
      }
      if (arquivos.length > 0) await guardar(arquivos);
    };
    void executar(nome, acao, deNovo);
  }

  const fotografar = () => capturar('foto', fotografarNota);
  function escolherArquivo(): void {
    capturar('arquivo', escolherNota);
  }

  function preencherAMao(): void {
    const acao = async () => {
      const atual = rascunhoEmAberto(await servicos.rascunho.ler());
      // Com uma compra em aberto, preencher à mão é continuar nela: nada se perde.
      if (atual === null || atual.id === aceita) {
        const novo = novoRascunho(servicos.novoId(), 'manual', servicos.relogio.agora());
        if (!(await trocarRascunho(servicos, novo, aceita))) return;
      }
      router.push(rotas.preencherAMao);
    };
    void executar('manual', acao, preencherAMao);
  }

  return {
    painel,
    dica,
    trabalho,
    /** Falso enquanto não se sabe se já há uma compra em aberto. */
    pronto: salvo.estado !== 'carregando',
    lerDaCamera,
    usarCodigo,
    fotografar,
    escolherArquivo,
    preencherAMao,
    continuar: (rascunho: Rascunho) => {
      const deNovo = () => void executar('codigo', () => seguir(rascunho), deNovo);
      deNovo();
    },
    comecarOutra: (id: Id) => setAceita(id),
    verCompra: ({ produtos }: Compra) => {
      setAviso(null);
      router.push(produtos[0] === undefined ? rotas.compras : rotas.produto(produtos[0].id));
    },
    fecharAviso: () => setAviso(null),
  };
}

export type Captura = ReturnType<typeof useCaptura>;
