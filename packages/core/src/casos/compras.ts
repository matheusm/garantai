import { falha, sucesso, type Resultado } from '../comum/resultado';
import type { Compra } from '../compras/compra';
import { compraDoRascunho, type ErroRascunho } from '../compras/rascunho';
import type { Id } from '../garantia/garantia';
import type { ArmazemAnexos, GeradorDeId, Relogio } from '../portos/dispositivo';
import type { RepositorioCompras, RepositorioRascunho } from '../portos/repositorio';

/** Grava a compra e apaga o rascunho de uma vez. Se a gravação falhar, o rascunho continua lá. */
export async function guardarRascunhoComoCompra(portos: {
  readonly compras: RepositorioCompras;
  readonly rascunho: RepositorioRascunho;
  readonly relogio: Relogio;
  readonly novoId: GeradorDeId;
}): Promise<Resultado<Compra, readonly (ErroRascunho | 'sem-rascunho')[]>> {
  const rascunho = await portos.rascunho.ler();
  if (rascunho === null) return falha(['sem-rascunho']);
  const compra = compraDoRascunho(rascunho, {
    agora: portos.relogio.agora(),
    novoId: portos.novoId,
  });
  if (!compra.ok) return compra;
  await portos.compras.guardarDoRascunho(compra.valor);
  return sucesso(compra.valor);
}

const caminhosDasCompras = (compras: readonly Compra[]): ReadonlySet<string> =>
  new Set(compras.flatMap(({ anexos }) => anexos.map(({ caminho }) => caminho)));

/** Desiste do rascunho e apaga os arquivos que só ele usava. O que uma compra cita fica. */
export async function descartarRascunho(portos: {
  readonly compras: RepositorioCompras;
  readonly rascunho: RepositorioRascunho;
  readonly anexos: ArmazemAnexos;
}): Promise<void> {
  const rascunho = await portos.rascunho.ler();
  if (rascunho === null) return;
  const daCompra = caminhosDasCompras(await portos.compras.listar());
  await portos.rascunho.apagar();
  const soltos = rascunho.anexos.filter(({ caminho }) => !daCompra.has(caminho));
  await Promise.allSettled(soltos.map((anexo) => portos.anexos.apagar(anexo)));
}

/**
 * Rode uma vez, ao abrir o app. Rascunho que já virou compra sai sem levar os arquivos, e o que
 * ninguém cita é apagado. Se o banco não puder ser lido, falha antes de apagar qualquer coisa.
 */
export async function arrumarNaAbertura(portos: {
  readonly compras: RepositorioCompras;
  readonly rascunho: RepositorioRascunho;
  readonly anexos: ArmazemAnexos;
}): Promise<void> {
  const rascunho = await portos.rascunho.ler();
  const compras = await portos.compras.listar();
  const jaVirouCompra = rascunho !== null && compras.some(({ id }) => id === rascunho.id);
  if (jaVirouCompra) await portos.rascunho.apagar();
  const citados = new Set(caminhosDasCompras(compras));
  if (!jaVirouCompra) rascunho?.anexos.forEach(({ caminho }) => citados.add(caminho));
  await portos.anexos.limparSobras(citados);
}

/** Apaga a compra e depois os arquivos. Arquivo que não sair vira sobra, não compra quebrada. */
export async function apagarCompra(
  portos: { readonly compras: RepositorioCompras; readonly anexos: ArmazemAnexos },
  id: Id,
): Promise<void> {
  const compra = await portos.compras.buscar(id);
  if (compra === null) return;
  await portos.compras.apagar(id);
  await Promise.allSettled(compra.anexos.map((anexo) => portos.anexos.apagar(anexo)));
}
