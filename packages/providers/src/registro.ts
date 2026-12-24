import { IDS_PROVEDORES, type IdProvedor, type ProvedorNota } from '@app/core';
import type { DefinicaoProvedor, DependenciasAdaptador, DescricaoProvedor } from './contrato';
import { fiscalapi } from './fiscalapi';
import { infosimples } from './infosimples';
import { nfparse } from './nfparse';

const DEFINICOES: Readonly<Record<IdProvedor, DefinicaoProvedor>> = {
  infosimples,
  fiscalapi,
  nfparse,
};

export const DESCRICOES_PROVEDORES: readonly DescricaoProvedor[] = IDS_PROVEDORES.map(
  (id) => DEFINICOES[id].descricao,
);

export type RegistroProvedores = Readonly<Record<IdProvedor, ProvedorNota>>;

export const criarProvedores = (dependencias: DependenciasAdaptador): RegistroProvedores => ({
  infosimples: infosimples.criar(dependencias),
  fiscalapi: fiscalapi.criar(dependencias),
  nfparse: nfparse.criar(dependencias),
});
