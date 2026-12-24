/** Formulário do conserto: texto digitado de um lado, `Conserto` conferido do outro. */
import {
  calcularPrazoConserto,
  falha,
  formatarDataNumerica,
  lerData,
  limparTexto,
  PRAZO_COMBINADO_MAXIMO,
  PRAZO_COMBINADO_MINIMO,
  sucesso,
  type Conserto,
  type DataCivil,
  type ErroConserto,
  type Resultado,
} from '@app/core';

export type CampoRegistro = keyof Conserto;
export type FormularioRegistro = Readonly<Record<CampoRegistro, string>>;
export type ErrosRegistro = Readonly<Partial<Record<CampoRegistro, string>>>;

export const TEXTO_DO_ERRO: Readonly<Record<ErroConserto, string>> = {
  'data-no-futuro': 'Essa data ainda não chegou. Confira o dia.',
  'entrega-antes-do-pedido':
    'A entrega está antes do pedido. Se você entregou o aparelho primeiro, use essa data como data do pedido.',
  'solucao-antes-do-pedido': 'A solução não pode ser antes do pedido.',
  'solucao-antes-da-entrega': 'A solução não pode ser antes da entrega na assistência.',
  'prazo-fora-da-faixa': `O prazo combinado precisa ter de ${PRAZO_COMBINADO_MINIMO} a ${PRAZO_COMBINADO_MAXIMO} dias.`,
};

const CAMPO_DO_ERRO: Readonly<Record<Exclude<ErroConserto, 'data-no-futuro'>, CampoRegistro>> = {
  'entrega-antes-do-pedido': 'entregueEm',
  'solucao-antes-do-pedido': 'resolvidoEm',
  'solucao-antes-da-entrega': 'resolvidoEm',
  'prazo-fora-da-faixa': 'prazoCombinadoDias',
};

const CAMPOS_DE_DATA = ['pedidoEm', 'entregueEm', 'resolvidoEm'] as const;

const dataEmTexto = (data: DataCivil | null | undefined): string =>
  data ? formatarDataNumerica(data) : '';

export const formularioDe = (conserto: Conserto | null): FormularioRegistro => ({
  pedidoEm: dataEmTexto(conserto?.pedidoEm),
  entregueEm: dataEmTexto(conserto?.entregueEm),
  prazoCombinadoDias: conserto?.prazoCombinadoDias?.toString() ?? '',
  resolvidoEm: dataEmTexto(conserto?.resolvidoEm),
  protocolo: conserto?.protocolo ?? '',
  defeito: conserto?.defeito ?? '',
});

export const formularioMudou = (a: FormularioRegistro, b: FormularioRegistro): boolean =>
  (Object.keys(a) as CampoRegistro[]).some((campo) => a[campo] !== b[campo]);

/** Data pela metade é erro, não campo vazio: senão ela sumiria sem a pessoa perceber. */
export function lerRegistro(
  formulario: FormularioRegistro,
  hoje: DataCivil,
  dataCompra: DataCivil,
): Resultado<Conserto, ErrosRegistro> {
  const erros: Partial<Record<CampoRegistro, string>> = {};
  const datas = { pedidoEm: null, entregueEm: null, resolvidoEm: null } as Record<
    (typeof CAMPOS_DE_DATA)[number],
    DataCivil | null
  >;
  for (const campo of CAMPOS_DE_DATA) {
    const texto = formulario[campo].trim();
    const data = texto.length === 10 ? lerData(texto) : null;
    datas[campo] = data;
    if (texto !== '' && data === null)
      erros[campo] = 'Escreva uma data que existe: dia, mês e ano.';
    else if (data !== null && data > hoje) erros[campo] = TEXTO_DO_ERRO['data-no-futuro'];
  }
  if (formulario.pedidoEm.trim() === '') erros.pedidoEm = 'Escreva a data do pedido.';
  else if (datas.pedidoEm !== null && datas.pedidoEm < dataCompra) {
    erros.pedidoEm = `O pedido não pode ser antes da compra, em ${formatarDataNumerica(dataCompra)}.`;
  }

  const prazo = formulario.prazoCombinadoDias.trim();
  const prazoCombinadoDias = prazo === '' ? null : /^\d+$/.test(prazo) ? Number(prazo) : NaN;
  const { pedidoEm, entregueEm, resolvidoEm } = datas;
  if (pedidoEm === null || Object.keys(erros).length > 0) return falha(erros);

  const conserto: Conserto = {
    pedidoEm,
    entregueEm,
    prazoCombinadoDias,
    resolvidoEm,
    protocolo: limparTexto(formulario.protocolo),
    defeito: limparTexto(formulario.defeito),
  };
  const conta = calcularPrazoConserto(conserto, hoje);
  if (!conta.ok) {
    const campo = conta.erro === 'data-no-futuro' ? 'pedidoEm' : CAMPO_DO_ERRO[conta.erro];
    return falha({ [campo]: TEXTO_DO_ERRO[conta.erro] });
  }
  return sucesso(conserto);
}
