import type { GeradorDeId, Relogio } from '@app/core';
import type { Buscar } from '@app/providers';
import { randomUUID } from 'expo-crypto';
import { fetch } from 'expo/fetch';

export const relogioDoAparelho: Relogio = { agora: () => new Date() };
export const novoId: GeradorDeId = () => randomUUID();
export const buscarNaRede: Buscar = (url, opcoes) => fetch(url, opcoes);
