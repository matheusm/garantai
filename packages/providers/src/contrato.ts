import type { IdProvedor, ProvedorNota, TipoNota } from '@app/core';
import type { ClienteHttp } from './http/cliente';

export interface ViaDeAcesso {
  readonly id: string;
  readonly nome: string;
  /** Quando a chave desta via é criada em outro site. */
  readonly paginaDaChave?: string;
}

/** O que a tela de provedores mostra. Preço não entra: muda, e quem informa é a página do provedor. */
export interface DescricaoProvedor {
  readonly id: IdProvedor;
  readonly nome: string;
  readonly site: string;
  readonly paginaDePrecos: string;
  /** Onde a pessoa cria a chave. */
  readonly paginaDaChave: string;
  /** Modelos que o adaptador sabe consultar. */
  readonly modelos: readonly TipoNota[];
  /** Só funciona com o endereço do QR Code; a chave de 44 posições não basta. */
  readonly precisaDoQr: boolean;
  /** Vazia quando só há um caminho. */
  readonly vias: readonly ViaDeAcesso[];
  /** O que pesa no bolso, em uma frase. */
  readonly avisoDeCusto: string;
  /** O que sai do aparelho e para onde vai. */
  readonly avisoDePrivacidade: string;
  /** O que a empresa confirmou, ou não, sobre usar a chave da pessoa em um app como este. */
  readonly avisoDeUso: string;
  /** Estados ou notas que podem falhar. */
  readonly avisoDeCobertura: string | null;
}

export interface DependenciasAdaptador {
  readonly http: ClienteHttp;
}

/** Cada pasta de provedor exporta uma `definicao` com este formato. */
export interface DefinicaoProvedor {
  readonly descricao: DescricaoProvedor;
  criar(dependencias: DependenciasAdaptador): ProvedorNota;
}
