import {
  falha,
  lerChave,
  sucesso,
  type Credencial,
  type ErroProvedor,
  type OpcoesConsulta,
  type ProvedorNota,
  type Resultado,
  type SiglaUf,
  type TipoNota,
} from '@app/core';
import { conferirComChave } from '../comum/conferencia';
import { criarErro, erroDoHttp } from '../comum/erros';
import { campo, lista, objeto } from '../comum/leitura';
import type { DependenciasAdaptador } from '../contrato';
import { erroDeFormato, erroDoCodigo, lerCodigoResposta } from './codigos';
import { lerNfce } from './nfce';
import { lerNfe } from './nfe';
import { ehDeOutraNota, montarNota, type RespostaLida } from './nota';

const CONSULTAS = 'https://api.infosimples.com/api/v2/consultas/';
const CONTA = 'https://api.infosimples.com/api/admin/account';

/** A API aceita de 15 a 600 s. Há relato de nota que leva minutos. */
const TEMPO_DA_CONSULTA_S = 300;
/** O aparelho espera um pouco mais que a API, para receber o erro 605 em vez de desistir antes. */
const FOLGA_S = 30;
const TEMPO_DA_CONTA_S = 30;

interface Rota {
  readonly servico: string;
  /** Também é o nome do parâmetro que leva a chave da nota. */
  readonly parametro: 'nfce' | 'nfe';
  /** Estados que exigem login GOV.BR, que o app não pede. Conferido em 24/12/2026. */
  readonly semAcesso: readonly SiglaUf[];
  ler(dados: unknown): RespostaLida;
}

const ROTAS: Readonly<Partial<Record<TipoNota, Rota>>> = {
  nfce: { servico: 'sefaz/nfce', parametro: 'nfce', semAcesso: ['ES', 'DF'], ler: lerNfce },
  // A documentação da NF-e não pede login em nenhum estado.
  nfe: { servico: 'sefaz/nfe', parametro: 'nfe', semAcesso: [], ler: lerNfe },
};

/** Recusa feita no aparelho: nada saiu para a rede. */
const recusar = (codigo: ErroProvedor['codigo']) =>
  falha(criarErro('infosimples', codigo, { podeRepetir: false, foiCobrada: false }));

export function criarInfosimples({ http }: DependenciasAdaptador): ProvedorNota {
  /** Devolve o corpo só se `code` for 200. O token vai no corpo, nunca no endereço. */
  async function pedir(
    url: string,
    campos: Readonly<Record<string, string>>,
    segundos: number,
    { sinal }: OpcoesConsulta,
  ): Promise<Resultado<unknown, ErroProvedor>> {
    const resposta = await http.enviar({
      metodo: 'POST',
      url,
      corpo: { tipo: 'formulario', campos },
      tempoLimiteMs: segundos * 1000,
      ...(sinal && { sinal }),
    });
    if (!resposta.ok) return falha(erroDoHttp('infosimples', resposta.erro));
    const { json, status } = resposta.valor;
    return lerCodigoResposta(json) === '200' ? sucesso(json) : falha(erroDoCodigo(json, status));
  }

  const tokenDe = (credencial: Credencial): string => credencial.segredo.trim();

  return {
    id: 'infosimples',

    async consultar(consulta, credencial, opcoes = {}) {
      // Confere de novo: chave inválida ou de outro modelo pode ser cobrada.
      const nota = lerChave(consulta.nota.chave);
      const rota = nota.ok ? ROTAS[nota.valor.tipo] : undefined;
      if (!nota.ok || !rota) return recusar('nota-nao-aceita');
      const { chave, uf } = nota.valor;
      if (rota.semAcesso.includes(uf)) return recusar('estado-indisponivel');
      const token = tokenDe(credencial);
      if (token === '') return recusar('chave-recusada');

      const resposta = await pedir(
        CONSULTAS + rota.servico,
        {
          token,
          [rota.parametro]: chave,
          timeout: String(TEMPO_DA_CONSULTA_S),
          // Sem isto, a API gera um link com a nota, que fica no ar por 7 dias.
          ignore_site_receipt: '1',
        },
        TEMPO_DA_CONSULTA_S + FOLGA_S,
        opcoes,
      );
      if (!resposta.ok) return resposta;

      const dados = objeto(lista(campo(resposta.valor, 'data'))?.[0]);
      if (dados === null) return falha(erroDeFormato(resposta.valor));
      const lida = rota.ler(dados);
      const montada = ehDeOutraNota(lida.chaves, chave) ? null : montarNota(lida.nota);
      return montada
        ? sucesso(conferirComChave(montada, chave))
        : falha(erroDeFormato(resposta.valor));
    },

    /**
     * Lê os dados da conta, que a documentação diz não ter custo, e descarta a resposta, que traz
     * nome e documento do titular. A tabela da fonte diz GET e o exemplo usa POST. Aqui só vale
     * POST, porque com GET o token iria no endereço. Não verificado com token real.
     */
    async testarCredencial(credencial, opcoes = {}) {
      const token = tokenDe(credencial);
      if (token === '') return recusar('chave-recusada');
      const resposta = await pedir(CONTA, { token }, TEMPO_DA_CONTA_S, opcoes);
      return resposta.ok ? sucesso(null) : falha({ ...resposta.erro, foiCobrada: false });
    },
  };
}
