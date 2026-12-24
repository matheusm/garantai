import {
  falha,
  lerChave,
  sucesso,
  type Credencial,
  type ErroProvedor,
  type OpcoesConsulta,
  type ProvedorNota,
  type Resultado,
} from '@app/core';
import { erroDoHttp } from '../comum/erros';
import { campo } from '../comum/leitura';
import type { DefinicaoProvedor, DependenciasAdaptador } from '../contrato';
import type { ClienteHttp, PedidoHttp, RespostaHttp } from '../http/cliente';
import { erroDaResposta } from './erros';
import { decimal, falhar, type LeituraNota } from './leituraNota';
import { lerRespostaNfce } from './nfce';
import { lerRespostaNfe } from './nfe';

const API = 'https://api.fiscalapi.com.br/api';

/** A API encerra em 95 s. Desistir antes pode deixar a pessoa sem a nota e com a cobrança. */
const LIMITE_CONSULTA_MS = 110_000;
const LIMITE_SALDO_MS = 30_000;

/** Só a chave de homologação começa assim, e ela só devolve dados inventados. */
const PREFIXO_DE_TESTE = 'fapi_test_';

const ROTAS = {
  nfce: { caminho: 'consultar-nfce', ler: lerRespostaNfce },
  nfe: { caminho: 'consultar-nfe-xml-sem-certificado', ler: lerRespostaNfe },
} as const;

type Pedido = Pick<PedidoHttp, 'metodo' | 'corpo' | 'tempoLimiteMs'> & { readonly caminho: string };

/** Envia uma vez só. Resposta fora da faixa 2xx já volta traduzida como erro. */
async function chamar(
  http: ClienteHttp,
  { segredo }: Credencial,
  { caminho, ...pedido }: Pedido,
  { sinal }: OpcoesConsulta,
): Promise<Resultado<RespostaHttp, ErroProvedor>> {
  const chave = segredo.trim();
  // Caractere que não cabe em cabeçalho faria o envio falhar e parecer falta de internet.
  if (!/^[\x21-\x7e]+$/.test(chave)) return falhar('chave-recusada', null, false);
  const resposta = await http.enviar({
    ...pedido,
    url: `${API}/${caminho}`,
    cabecalhos: { 'X-API-Key': chave },
    ...(sinal && { sinal }),
  });
  if (!resposta.ok) return falha(erroDoHttp('fiscalapi', resposta.erro));
  const { status } = resposta.valor;
  return status >= 200 && status < 300 ? resposta : falha(erroDaResposta(resposta.valor));
}

const ehFicticia = (credencial: Credencial, resposta: RespostaHttp): boolean =>
  credencial.segredo.trim().startsWith(PREFIXO_DE_TESTE) ||
  resposta.cabecalho('X-FiscalAPI-Ambiente')?.trim().toLowerCase() === 'homologacao';

/**
 * Adaptador escrito só com a documentação de docs/providers/fiscalapi.md. Nenhuma consulta com chave
 * foi feita, nem de homologação.
 */
function criar({ http }: DependenciasAdaptador): ProvedorNota {
  return {
    id: 'fiscalapi',

    async consultar(consulta, credencial, opcoes = {}): Promise<LeituraNota> {
      const nota = lerChave(consulta.nota.chave);
      if (!nota.ok) return falhar('nota-nao-aceita', null, false);
      const { chave, tipo } = nota.valor;
      if (tipo !== 'nfce' && tipo !== 'nfe') {
        return falhar('nota-nao-aceita', null, false);
      }
      const rota = ROTAS[tipo];
      const resposta = await chamar(
        http,
        credencial,
        {
          metodo: 'POST',
          caminho: rota.caminho,
          // Qualquer campo a mais pode dar 422: as fontes da empresa divergem sobre `xml_montado`.
          corpo: { tipo: 'json', valor: { chave } },
          tempoLimiteMs: LIMITE_CONSULTA_MS,
        },
        opcoes,
      );
      if (!resposta.ok) return resposta;
      return rota.ler(resposta.valor.json, chave, ehFicticia(credencial, resposta.valor));
    },

    /** O saldo não gasta crédito e responde mesmo zerado: aqui só importa se a chave foi aceita. */
    async testarCredencial(credencial, opcoes = {}) {
      const resposta = await chamar(
        http,
        credencial,
        { metodo: 'GET', caminho: 'saldo', tempoLimiteMs: LIMITE_SALDO_MS },
        opcoes,
      );
      if (!resposta.ok) return falha({ ...resposta.erro, foiCobrada: false });
      if (decimal(campo(resposta.valor.json, 'consultas_restantes')) === null) {
        return falhar('resposta-inesperada', 'sem-saldo-na-resposta', false);
      }
      return sucesso(null);
    },
  };
}

/** Fatos de docs/providers/fiscalapi.md, lidos em 24/12/2026. */
export const fiscalapi: DefinicaoProvedor = {
  descricao: {
    id: 'fiscalapi',
    nome: 'FiscalAPI',
    site: 'https://fiscalapi.com.br/',
    paginaDePrecos: 'https://fiscalapi.com.br/precos/',
    paginaDaChave: 'https://docs.fiscalapi.com.br/docs/getting-started/authentication',
    modelos: ['nfce', 'nfe'],
    precisaDoQr: false,
    vias: [],
    avisoDeCusto:
      'Consultar pela API pede um plano pago. Consultar de novo a mesma nota cobra de novo, e uma NF-e não encontrada também é cobrada na primeira consulta.',
    avisoDePrivacidade:
      'O código da nota vai para a FiscalAPI, que registra a consulta. O cupom (NFC-e) fica até 180 dias em um armazenamento compartilhado entre os clientes dela, com o CPF mascarado. Na NF-e, ela guarda o arquivo da nota e envia o código também para a MeuDanfe.',
    avisoDeUso:
      'A FiscalAPI ainda não confirmou se aceita o uso da sua chave em um app de terceiro, como este.',
    avisoDeCobertura: null,
  },
  criar,
};
