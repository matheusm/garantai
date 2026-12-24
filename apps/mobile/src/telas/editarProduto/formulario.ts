import {
  formatarReais,
  limparTexto,
  mesesValidos,
  MESES_MAXIMO,
  paraCentavos,
  somarMeses,
  trocarProduto,
  type Compra,
  type DataCivil,
  type Garantia,
  type GarantiaEstendida,
  type Id,
  type Produto,
} from '@app/core';

/** O que está escrito nos campos. Só vira compra depois de passar por `errosDoFormulario`. */
export interface Formulario {
  readonly nome: string;
  readonly numeroSerie: string;
  readonly valor: string;
  readonly loja: string;
  readonly dataCompra: DataCivil | null;
  readonly meses: string;
  readonly inicio: DataCivil | null;
  /** Data final escrita na apólice, ou meses a mais. Meses em branco: sem garantia estendida. */
  readonly estendida:
    | { readonly tipo: 'meses'; readonly meses: string }
    | { readonly tipo: 'ate'; readonly fim: DataCivil | null };
  /** O início acompanha a data da compra até a pessoa mudar um deles à parte. */
  readonly inicioSegueCompra: boolean;
}

export type CampoDoFormulario = 'nome' | 'valor' | 'dataCompra' | 'meses' | 'inicio' | 'estendida';
export type ErrosDoFormulario = Partial<Record<CampoDoFormulario, string>>;

export function abrirFormulario(compra: Compra, produto: Produto): Formulario {
  const { garantia } = produto;
  const inicio = garantia?.inicio ?? compra.dataCompra;
  const estendida = garantia?.estendida ?? null;
  return {
    nome: produto.nome,
    numeroSerie: produto.numeroSerie ?? '',
    valor: produto.valorCentavos === null ? '' : formatarReais(produto.valorCentavos),
    loja: compra.loja ?? '',
    dataCompra: compra.dataCompra,
    meses: garantia ? String(garantia.meses) : '',
    inicio,
    estendida:
      estendida?.tipo === 'ate'
        ? estendida
        : { tipo: 'meses', meses: estendida ? String(estendida.meses) : '' },
    inicioSegueCompra: inicio === compra.dataCompra,
  };
}

/** Data incompleta não mexe no início: ele só muda quando a nova data existe. */
export const mudarDataCompra = (atual: Formulario, dataCompra: DataCivil | null): Formulario => ({
  ...atual,
  dataCompra,
  inicio: atual.inicioSegueCompra && dataCompra !== null ? dataCompra : atual.inicio,
});

const lerMeses = (texto: string): number =>
  /^\d+$/.test(texto.trim()) ? Number(texto.trim()) : Number.NaN;

const ERRO_MESES = `Use um número inteiro de meses, de 1 a ${MESES_MAXIMO}.`;

export function errosDoFormulario(form: Formulario, hoje: DataCivil): ErrosDoFormulario {
  const erros: ErrosDoFormulario = {};
  if (limparTexto(form.nome) === null) erros.nome = 'Escreva o nome do produto.';
  if (form.valor.trim() !== '' && paraCentavos(form.valor) === null) {
    erros.valor = 'Escreva o valor assim: 2.899,00.';
  }
  if (form.dataCompra === null) erros.dataCompra = 'Escreva a data da compra.';
  else if (form.dataCompra > hoje) erros.dataCompra = 'Essa data ainda não chegou.';

  if (form.meses.trim() === '') {
    if (form.estendida.tipo === 'ate' || form.estendida.meses.trim() !== '') {
      erros.meses = 'Preencha a garantia do fabricante ou tire a estendida.';
    }
    return erros;
  }
  if (!mesesValidos(lerMeses(form.meses))) erros.meses = ERRO_MESES;
  if (form.inicio === null) erros.inicio = 'Escreva quando a garantia começou.';
  else if (form.dataCompra !== null && form.inicio < form.dataCompra) {
    erros.inicio = 'O início não pode ser antes da compra.';
  } else if (form.inicio > somarMeses(hoje, MESES_MAXIMO)) erros.inicio = 'Confira o ano.';

  const { estendida } = form;
  if (estendida.tipo === 'ate') {
    if (estendida.fim === null) erros.estendida = 'Escreva a data final ou tire a estendida.';
    else if (form.inicio !== null && estendida.fim < form.inicio) {
      erros.estendida = 'A data final não pode ser antes do início.';
    }
  } else if (estendida.meses.trim() !== '' && !mesesValidos(lerMeses(estendida.meses))) {
    erros.estendida = ERRO_MESES;
  }
  return erros;
}

function lerEstendida({ estendida }: Formulario): GarantiaEstendida | null {
  if (estendida.tipo === 'ate') {
    return estendida.fim === null ? null : { tipo: 'ate', fim: estendida.fim };
  }
  return estendida.meses.trim() === '' ? null : { tipo: 'meses', meses: lerMeses(estendida.meses) };
}

function lerGarantia(form: Formulario, atual: Garantia | null, novoId: () => Id): Garantia | null {
  if (form.meses.trim() === '' || form.inicio === null) return null;
  return {
    id: atual?.id ?? novoId(),
    inicio: form.inicio,
    meses: lerMeses(form.meses),
    estendida: lerEstendida(form),
  };
}

/** Loja e data valem para a compra toda; o resto, só para este produto. Confira os erros antes. */
export function aplicarFormulario(
  form: Formulario,
  { compra, produto }: { readonly compra: Compra; readonly produto: Produto },
  { agora, novoId }: { readonly agora: Date; readonly novoId: () => Id },
): Compra {
  const dataCompra = form.dataCompra ?? compra.dataCompra;
  const valorCentavos = form.valor.trim() === '' ? null : paraCentavos(form.valor);
  // Com um produto só e total igual ao valor dele, corrigir um sem o outro deixaria a conta errada.
  const totalAcompanha =
    compra.produtos.length === 1 && compra.totalCentavos === produto.valorCentavos;
  const trocada = trocarProduto(
    compra,
    {
      ...produto,
      nome: limparTexto(form.nome) ?? produto.nome,
      numeroSerie: limparTexto(form.numeroSerie),
      valorCentavos,
      garantia: lerGarantia(form, produto.garantia, novoId),
    },
    agora,
  );
  return {
    ...trocada,
    loja: limparTexto(form.loja),
    dataCompra,
    totalCentavos: totalAcompanha ? valorCentavos : compra.totalCentavos,
    produtos: trocada.produtos.map((outro) =>
      outro.id !== produto.id && outro.garantia?.inicio === compra.dataCompra
        ? { ...outro, garantia: { ...outro.garantia, inicio: dataCompra } }
        : outro,
    ),
  };
}
