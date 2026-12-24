import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { escolherArquivos } from '../../recursos/arquivos';
import {
  compartilharBackup,
  compraRecusada,
  criarArquivoDeBackup,
  lerArquivoDeBackup,
  MIME_ZIP,
  restaurarBackup,
  salvarBackupNaPasta,
  type BackupAberto,
  type ErroBackup,
} from '../../recursos/backup';
import { useServicos } from '../../servicos';
import {
  ERROS_AO_CRIAR,
  ERROS_AO_LER,
  motivoDaFalha,
  NADA_MUDOU,
  textoCompras,
  textoContagem,
  textoDaCompraRecusada,
} from './textos';

/** Alguns gerenciadores de arquivo não informam o tipo certo. O conteúdo é conferido depois. */
const TIPOS_DE_ZIP = [MIME_ZIP, 'application/x-zip-compressed', 'application/octet-stream'];

export type Tarefa = 'compartilhando' | 'salvando' | 'lendo' | 'restaurando';
export interface Recado {
  readonly texto: string;
  readonly erro: boolean;
}

export function useBackup() {
  const servicos = useServicos();
  const [tarefa, setTarefa] = useState<Tarefa | null>(null);
  const [recado, setRecado] = useState<Recado | null>(null);
  /** Fica ligado para o caminho "só os dados" não sumir a cada toque. */
  const [passouDoLimite, setPassouDoLimite] = useState(false);
  const [aberto, setAberto] = useState<BackupAberto | null>(null);

  const avisar = (texto: string, erro = false) => {
    setRecado({ texto, erro });
    AccessibilityInfo.announceForAccessibility(texto);
  };
  const executar = async (nome: Tarefa, falhou: string, acao: () => Promise<void>) => {
    setTarefa(nome);
    setRecado(null);
    try {
      await acao();
    } catch (erro) {
      avisar(motivoDaFalha(erro, falhou), true);
    } finally {
      setTarefa(null);
    }
  };

  const explicarRecusa = async (erro: ErroBackup) => {
    setPassouDoLimite(erro === 'grande-demais');
    const recusada =
      erro === 'dados-invalidos' ? compraRecusada(await servicos.compras.listar()) : null;
    const motivo = recusada ? textoDaCompraRecusada(recusada) : ERROS_AO_CRIAR[erro];
    avisar(motivo ?? 'Não deu para exportar.', true);
  };

  const exportar = (nome: 'compartilhando' | 'salvando', soDados = false) =>
    executar(nome, 'Não deu para exportar. Suas compras continuam aqui.', async () => {
      const criado = await criarArquivoDeBackup(servicos, { soDados });
      if (!criado.ok) {
        await explicarRecusa(criado.erro);
        return;
      }
      const { uri, contagem, ausentes, deixados } = criado.valor;
      if (nome === 'compartilhando') await compartilharBackup(uri);
      else if (!(await salvarBackupNaPasta(uri))) return;
      const feito =
        nome === 'compartilhando'
          ? `Backup criado com ${textoContagem(contagem)}. O app não sabe se você concluiu o envio: confira o destino.`
          : `Backup salvo na pasta com ${textoContagem(contagem)}.`;
      const faltou =
        ausentes === 1
          ? ' 1 arquivo não foi encontrado e ficou de fora.'
          : ` ${ausentes} arquivos não foram encontrados e ficaram de fora.`;
      const fora =
        deixados === 1
          ? ' 1 arquivo da nota ficou de fora deste backup.'
          : ` ${deixados} arquivos de notas ficaram de fora deste backup.`;
      avisar(feito + (ausentes === 0 ? '' : faltou) + (deixados === 0 ? '' : fora));
    });

  const escolher = () =>
    executar('lendo', `Não deu para abrir este arquivo. ${NADA_MUDOU}`, async () => {
      const [arquivo] = await escolherArquivos({ tipos: TIPOS_DE_ZIP, varios: false });
      if (arquivo === undefined) return;
      const lido = await lerArquivoDeBackup(arquivo);
      if (lido.ok) setAberto(lido.valor);
      else avisar(`${ERROS_AO_LER[lido.erro]} ${NADA_MUDOU}`, true);
    });

  const restaurar = (backup: BackupAberto) =>
    executar(
      'restaurando',
      'Não deu para restaurar. Suas compras continuam como estavam.',
      async () => {
        await restaurarBackup(servicos, backup);
        setAberto(null);
        avisar(`Pronto: ${textoCompras(backup.compras.length)} do backup neste aparelho.`);
      },
    );

  const desistir = () => {
    setAberto(null);
    setRecado(null);
  };

  return { tarefa, recado, passouDoLimite, aberto, exportar, escolher, restaurar, desistir };
}
