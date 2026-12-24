import type { Linha, Visao } from './visao';

/** Sempre por `textContent`: o que a pessoa digita nunca vira HTML. */
function criar(tag: string, classe: string, texto?: string): HTMLElement {
  const elemento = document.createElement(tag);
  elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

/** Mesma marcação de Resultado.astro. Se mudar uma, mude a outra. */
function criarLinha({ rotulo, destaque, situacao, detalhe }: Linha): HTMLElement {
  const linha = criar('div', 'resultado-linha');
  linha.append(
    criar('p', 'resultado-rotulo', rotulo),
    criar('p', 'resultado-destaque', destaque),
    criar('p', 'resultado-situacao', situacao),
    criar('p', 'resultado-detalhe', detalhe),
  );
  return linha;
}

export function mostrarResultado(regiao: HTMLElement, visao: Visao): void {
  const faixa = criar('div', 'resultado-faixa');
  faixa.append(...visao.linhas.map(criarLinha));
  const notas = criar('div', 'resultado-notas');
  notas.append(...visao.notas.map((nota) => criar('p', 'resultado-nota', nota)));
  regiao.replaceChildren(faixa, notas);
  regiao.scrollIntoView({ block: 'nearest' });
}

export const limparResultado = (regiao: HTMLElement): void => regiao.replaceChildren();
