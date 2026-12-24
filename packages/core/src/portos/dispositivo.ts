import type { AvisoPlanejado } from '../avisos/planejar';
import type { TextoAviso } from '../avisos/texto';
import type { Anexo } from '../compras/compra';
import type { Id } from '../garantia/garantia';
import type { Credencial, IdProvedor } from './provedorNota';

/** Arquivo que a pessoa escolheu, fotografou ou compartilhou, ainda em pasta temporária. */
export interface ArquivoRecebido {
  readonly uri: string;
  readonly nome: string;
  readonly mime: string | null;
  readonly tamanhoBytes: number | null;
}

export interface ArmazemAnexos {
  /** Confere tipo e tamanho e copia para a pasta do app. Recusa com `arquivo-invalido` ou `arquivo-grande`. */
  guardar(arquivo: ArquivoRecebido): Promise<Anexo>;
  /** Endereço absoluto para mostrar ou compartilhar. Não guarde esse valor. */
  uri(anexo: Anexo): string;
  existe(anexo: Anexo): Promise<boolean>;
  lerBytes(anexo: Anexo): Promise<Uint8Array>;
  /** Recria o arquivo de um anexo conhecido. Usado na restauração de backup. */
  gravarBytes(anexo: Anexo, bytes: Uint8Array): Promise<void>;
  /** Apagar o que não existe não é erro. */
  apagar(anexo: Anexo): Promise<void>;
  /** Apaga a cópia temporária que o app já guardou. Arquivo de fora da pasta temporária fica. */
  soltar(arquivo: ArquivoRecebido): Promise<void>;
  /**
   * Apaga o que sobrou de antes desta abertura: anexo fora de `citados` (caminhos) e cópia temporária
   * antiga. O que foi gravado depois de abrir o app não entra, para não atingir cópia em andamento.
   */
  limparSobras(citados: ReadonlySet<string>): Promise<void>;
}

export type PermissaoAvisos = 'concedida' | 'negada' | 'nao-pedida';

export interface NotificacaoLocal extends AvisoPlanejado, TextoAviso {}

/** O que o sistema ainda vai mostrar. */
export interface AvisoPendente {
  /** Mostra se o nome do produto mudou. */
  readonly titulo: string;
  /** Milissegundos desde 1970. Mostra se o fuso do aparelho mudou. `null` quando não se sabe. */
  readonly instante: number | null;
}

export interface AgendaNotificacoes {
  permissao(): Promise<PermissaoAvisos>;
  pedirPermissao(): Promise<PermissaoAvisos>;
  /** Avisos ainda pendentes no sistema, por id. */
  agendados(): Promise<ReadonlyMap<string, AvisoPendente>>;
  /** Um aviso pendente com o mesmo id é substituído. */
  agendar(notificacao: NotificacaoLocal): Promise<void>;
  cancelar(id: string): Promise<void>;
  /**
   * Dos avisos que venceram e saíram da fila (id e instante previsto), quais o sistema mostrou. Sem
   * certeza, deixe de fora: o Android tira da fila, sem mostrar, o que venceu com o aparelho desligado.
   */
  mostrados(vencidos: ReadonlyMap<string, number>): Promise<ReadonlySet<string>>;
}

/** Armazenamento seguro do sistema. A credencial nunca vai para banco, backup, log ou erro. */
export interface CofreChaves {
  ler(provedor: IdProvedor): Promise<Credencial | null>;
  guardar(provedor: IdProvedor, credencial: Credencial): Promise<void>;
  apagar(provedor: IdProvedor): Promise<void>;
}

export interface Relogio {
  agora(): Date;
}

export type GeradorDeId = () => Id;
