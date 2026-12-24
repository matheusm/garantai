import {
  dataCivil,
  lerCodigo,
  novoRascunho,
  preencherComCodigo,
  type ItemRascunho,
  type Rascunho,
} from '@app/core';
import { AGORA } from '../../../testes/servicosFalsos';

const item = (nome: string, valorCentavos: number | null): ItemRascunho => ({
  nome,
  quantidade: 1,
  valorCentavos,
  escolhido: false,
  prazo: null,
});

/** Nota fictícia de três itens, como o provedor devolveria. */
export const rascunhoDaNota = (mudancas: Partial<Rascunho> = {}): Rascunho => ({
  ...novoRascunho('rascunho-1', 'provedor', AGORA),
  loja: 'Loja de teste',
  dataCompra: dataCivil('2026-12-19'),
  itens: [item('Notebook', 349_900), item('Mouse sem fio', 8990), item('Mochila', null)],
  ...mudancas,
});

/** Módulo 11 da chave, para montar uma chave que não é de ninguém. */
function chaveFicticia(modelo: '55' | '65'): string {
  const semDigito = `35261200000000000000${modelo}001000000001100000001`;
  const soma = [...semDigito]
    .reverse()
    .reduce((total, algarismo, i) => total + Number(algarismo) * (2 + (i % 8)), 0);
  const resto = soma % 11;
  return `${semDigito}${resto < 2 ? 0 : 11 - resto}`;
}

/** Código lido da câmera, ainda sem consulta: só a chave. */
export function rascunhoDoCodigo(mudancas: Partial<Rascunho> = {}): Rascunho {
  const lido = lerCodigo(chaveFicticia('65'));
  if (!lido.ok) throw new Error(`Chave de teste inválida: ${lido.erro}`);
  return {
    ...preencherComCodigo(novoRascunho('rascunho-1', 'codigo', AGORA), lido.valor),
    ...mudancas,
  };
}
