import {
  calcularGarantias,
  diasEntre,
  errosDaCalculadora,
  falha,
  formatarDataNumerica,
  MESES_MAXIMO,
  planejarAvisosGarantia,
  sucesso,
  type DataCivil,
  type EntradaCalculadora,
  type MomentoLocal,
  type Resultado,
} from '@app/core';
import { marca } from '@app/marca';
import { appPublicado } from '../componentes/inicio/acoes';
import {
  criarColetor,
  lerInteiro,
  listarDatas,
  textoDaSituacao,
  type Erros,
  type Valores,
} from './campos';
import type { Linha, Visao } from './visao';

export const CAMPOS_CALCULADORA = [
  'entrega',
  'bem',
  'meses',
  'inicioFabricante',
  'inicioEstendida',
  'fimEstendida',
] as const;
export type CampoCalculadora = (typeof CAMPOS_CALCULADORA)[number];

function lerEntrada(
  valores: Valores<CampoCalculadora>,
  hoje: DataCivil,
): Resultado<EntradaCalculadora, Erros<CampoCalculadora>> {
  const c = criarColetor(valores);
  const entrega = c.data('entrega', { seVazia: 'Informe a data em que o produto foi entregue.' });
  const inicioFabricante = c.data('inicioFabricante');
  const inicioEstendida = c.data('inicioEstendida');
  const fimEstendida = c.data('fimEstendida');

  const temMeses = valores.meses.trim() !== '';
  if (!temMeses && inicioFabricante !== null) {
    c.anotar('meses', 'Informe também o prazo em meses, ou apague a data de início.');
  }
  if (inicioEstendida !== null && valores.fimEstendida.trim() === '') {
    c.anotar('fimEstendida', 'Informe também o fim que está na apólice.');
  }
  if (fimEstendida !== null && valores.inicioEstendida.trim() === '') {
    c.anotar('inicioEstendida', 'Informe também o início que está na apólice.');
  }

  const base = entrega ?? hoje;
  const entrada: EntradaCalculadora = {
    entrega: base,
    bem: valores.bem === 'nao-duravel' ? 'nao-duravel' : 'duravel',
    fabricante: temMeses
      ? { inicio: inicioFabricante ?? base, meses: lerInteiro(valores.meses) }
      : null,
    estendida:
      inicioEstendida !== null && fimEstendida !== null
        ? { inicio: inicioEstendida, fim: fimEstendida }
        : null,
    hoje,
  };
  for (const erro of errosDaCalculadora(entrada)) {
    if (erro === 'meses-invalidos') {
      c.anotar('meses', `Escreva só o número de meses, de 1 a ${MESES_MAXIMO}.`);
    } else {
      c.anotar('fimEstendida', 'O fim não pode vir antes do início.');
    }
  }
  return c.temErro() ? falha(c.erros) : sucesso(entrada);
}

function notaDosAvisos(
  entrada: EntradaCalculadora,
  agora: MomentoLocal,
  publicado: boolean,
): string | null {
  const { fabricante, estendida } = entrada;
  if (fabricante === null) return null;
  const garantia = {
    id: 'site',
    inicio: fabricante.inicio,
    meses: fabricante.meses,
    estendida: estendida && ({ tipo: 'ate', fim: estendida.fim } as const),
  };
  const avisos = planejarAvisosGarantia('site', garantia, agora, new Set());
  const [primeiro] = avisos;
  if (primeiro === undefined) return null;
  const datas = avisos.flatMap(({ quando }) => (quando === 'agora' ? [] : [quando.data]));
  const partes = [
    ...(datas.length < avisos.length ? ['um assim que você guardar a compra'] : []),
    ...(datas.length > 0 ? [listarDatas(datas)] : []),
  ];
  const inicio = publicado ? 'Avisos no app' : 'O app ainda está em construção. Avisos previstos';
  return `${inicio} para ${formatarDataNumerica(primeiro.fim)}: ${partes.join('; depois, em ')}. O site não envia avisos.`;
}

function montarLinhas(entrada: EntradaCalculadora): readonly Linha[] {
  const { entrega, fabricante, estendida, hoje } = entrada;
  const r = calcularGarantias(entrada);
  const linhas: Linha[] = [
    {
      rotulo: 'Garantia legal, para defeito aparente',
      destaque: formatarDataNumerica(r.legal.fim),
      situacao: textoDaSituacao(r.legal),
      detalhe: `${diasEntre(entrega, r.legal.fim)} dias depois da entrega, em ${formatarDataNumerica(entrega)}. CDC, art. 26.`,
    },
  ];
  if (fabricante !== null && r.fabricante !== null) {
    const meses = fabricante.meses === 1 ? '1 mês' : `${fabricante.meses} meses`;
    linhas.push({
      rotulo: 'Garantia do fabricante',
      destaque: formatarDataNumerica(r.fabricante.fim),
      situacao: textoDaSituacao(r.fabricante),
      detalhe: `${meses} a partir de ${formatarDataNumerica(fabricante.inicio)}, com o prazo que você leu no termo.`,
    });
  }
  if (estendida !== null && r.estendida !== null) {
    linhas.push({
      rotulo: 'Garantia estendida',
      destaque: formatarDataNumerica(r.estendida.fim),
      situacao:
        estendida.inicio > hoje
          ? `Começa em ${formatarDataNumerica(estendida.inicio)}`
          : textoDaSituacao(r.estendida),
      detalhe: `De ${formatarDataNumerica(estendida.inicio)} a ${formatarDataNumerica(estendida.fim)}, como você copiou da apólice.`,
    });
  }
  return linhas;
}

export function montarCalculadora(
  valores: Valores<CampoCalculadora>,
  agora: MomentoLocal,
  publicado = appPublicado(marca),
): Resultado<Visao, Erros<CampoCalculadora>> {
  const lida = lerEntrada(valores, agora.data);
  if (!lida.ok) return lida;
  const entrada = lida.valor;
  const possivel = calcularGarantias(entrada).possivelLegalDepoisDoFabricante;
  const avisos = notaDosAvisos(entrada, agora, publicado);
  const notas = [
    ...(entrada.entrega > agora.data
      ? ['A data de entrega que você informou ainda não chegou.']
      : []),
    ...(entrada.fabricante === null
      ? ['Sem o prazo do termo do fabricante, a conta não mostra a garantia dele.']
      : []),
    ...(possivel === null
      ? []
      : [
          `Possibilidade, não data garantida: se o prazo legal só começar quando a garantia do fabricante acabar, ele iria até ${formatarDataNumerica(possivel)}. A lei não explica essa conta, mas há decisões do STJ e do TJDFT nesse sentido.`,
        ]),
    'A conta não considera feriado nem fim de semana. Não deixe para o último dia.',
    ...(avisos === null ? [] : [avisos]),
  ];
  return sucesso({ linhas: montarLinhas(entrada), notas });
}
