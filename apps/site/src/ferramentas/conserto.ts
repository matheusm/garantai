import {
  calcularPrazoConserto,
  falha,
  formatarDataNumerica,
  sucesso,
  type ContagemConserto,
  type DataCivil,
  type PrazoConserto,
  type Resultado,
} from '@app/core';
import {
  contarDias,
  criarColetor,
  ERRO_PRAZO_COMBINADO,
  lerInteiro,
  type Erros,
  type Valores,
} from './campos';
import type { Linha, Visao } from './visao';

export const CAMPOS_CONSERTO = [
  'pedidoEm',
  'entregueEm',
  'repetido',
  'voltou',
  'resolvidoEm',
  'combinado',
  'prazoDias',
] as const;
export type CampoConserto = (typeof CAMPOS_CONSERTO)[number];

export const ALTERNATIVAS =
  'outro produto da mesma espécie, em perfeitas condições; o dinheiro de volta, corrigido, sem prejuízo de eventuais perdas e danos; ou o abatimento proporcional do preço';

function calcular(
  valores: Valores<CampoConserto>,
  hoje: DataCivil,
): Resultado<PrazoConserto, Erros<CampoConserto>> {
  const c = criarColetor(valores);
  const pedidoEm = c.data('pedidoEm', {
    seVazia: 'Informe a data da primeira reclamação.',
    ate: hoje,
  });
  const entregueEm = c.data('entregueEm', { ate: hoje });
  const resolvidoEm =
    valores.voltou === 'sim'
      ? c.data('resolvidoEm', { seVazia: 'Informe a data em que o aparelho voltou.', ate: hoje })
      : null;
  if (entregueEm !== null && resolvidoEm !== null && resolvidoEm < entregueEm) {
    c.anotar('resolvidoEm', 'A volta não pode ser antes da entrada na assistência.');
  }
  const prazoCombinadoDias = valores.combinado === 'sim' ? lerInteiro(valores.prazoDias) : null;

  const conta = calcularPrazoConserto(
    { pedidoEm: pedidoEm ?? hoje, entregueEm, resolvidoEm, prazoCombinadoDias },
    hoje,
  );
  // Sem a data do pedido, a comparação com as outras datas não diz nada.
  if (!conta.ok && (pedidoEm !== null || conta.erro === 'prazo-fora-da-faixa')) {
    switch (conta.erro) {
      case 'entrega-antes-do-pedido':
        c.anotar(
          'entregueEm',
          'A entrada na assistência ficou antes da reclamação. Se você só reclamou ao entregar, use essa data como a da reclamação.',
        );
        break;
      case 'solucao-antes-do-pedido':
        c.anotar('resolvidoEm', 'A volta não pode ser antes da reclamação.');
        break;
      case 'solucao-antes-da-entrega':
        // Já anotado acima, com a mesma regra.
        break;
      case 'prazo-fora-da-faixa':
        c.anotar('prazoDias', ERRO_PRAZO_COMBINADO);
        break;
      case 'data-no-futuro':
        c.anotar('pedidoEm', 'Essa data ainda não chegou.');
    }
  }
  if (c.temErro() || !conta.ok) return falha(c.erros);
  return conta;
}

function situacao(contagem: ContagemConserto, prazo: PrazoConserto): string {
  const dias = contarDias(prazo.prazoDias);
  const fim = formatarDataNumerica(contagem.completaEm);
  if (prazo.resolvido) {
    return contagem.estado === 'passou'
      ? `O aparelho voltou depois dos ${dias}, completados em ${fim}`
      : `O aparelho voltou dentro dos ${dias}, que iam até ${fim}`;
  }
  if (contagem.estado === 'passou') return `Os ${dias} se completaram em ${fim}`;
  if (contagem.estado === 'ultimo-dia') return `Os ${dias} se completam hoje, ${fim}`;
  return `Os ${dias} se completam em ${fim}`;
}

const linha = (contagem: ContagemConserto, prazo: PrazoConserto): Linha => ({
  rotulo:
    contagem.marco === 'reclamacao'
      ? 'Contando da reclamação'
      : 'Contando da entrada na assistência',
  destaque: `Dia ${contagem.dia}`,
  situacao: situacao(contagem, prazo),
  detalhe: `Início em ${formatarDataNumerica(contagem.inicio)}. Esse dia não entra na conta.`,
});

function proximoPasso({ contagens, resolvido }: PrazoConserto): string {
  const passaram = contagens.filter(({ estado }) => estado === 'passou').length;
  if (resolvido) {
    return passaram > 0
      ? 'Próximo passo: guarde a ordem de serviço com a data da volta. Leia abaixo a situação "Consertado depois do prazo", porque o conserto e o uso do aparelho podem mudar o que dá para pedir.'
      : 'Próximo passo: teste tudo e guarde a ordem de serviço. Se o mesmo defeito voltar, faça a conta de novo desde a primeira reclamação.';
  }
  if (passaram === 0) {
    return 'Próximo passo: guarde o protocolo e a ordem de serviço e peça a previsão por escrito.';
  }
  if (passaram < contagens.length) {
    return 'As duas contas dão respostas diferentes: em uma o prazo passou, na outra ainda não. A lei não detalha o dia inicial. Mande a cobrança por escrito com as duas datas e, na dúvida, consulte o Procon.';
  }
  return `Próximo passo: confira as situações abaixo antes de pedir. Quando o defeito não é resolvido no prazo, a lei prevê três alternativas, à escolha do consumidor: ${ALTERNATIVAS}.`;
}

const NOTA_REPETIDO: Readonly<Record<string, string>> = {
  mesmo:
    'O mesmo defeito voltou: use a data da primeira reclamação dele. Em um caso de defeito repetido, o STJ não aceitou parar nem recomeçar a conta a cada conserto.',
  outro:
    'Se é outro defeito, use a data em que você reclamou deste. A decisão do STJ citada aqui trata do mesmo defeito que volta, então confirme o seu caso com o Procon.',
};

export function montarConserto(
  valores: Valores<CampoConserto>,
  hoje: DataCivil,
): Resultado<Visao, Erros<CampoConserto>> {
  const conta = calcular(valores, hoje);
  if (!conta.ok) return conta;
  const prazo = conta.valor;
  const repetido = NOTA_REPETIDO[valores.repetido];
  return sucesso({
    linhas: prazo.contagens.map((contagem) => linha(contagem, prazo)),
    notas: [
      proximoPasso(prazo),
      ...(prazo.contagens.length > 1
        ? ['Você informou duas datas, então mostramos as duas contas.']
        : []),
      ...(prazo.combinado
        ? [
            `Usamos os ${contarDias(prazo.prazoDias)} que você informou. Confira se esse acordo está por escrito.`,
          ]
        : []),
      ...(repetido === undefined ? [] : [repetido]),
    ],
  });
}
