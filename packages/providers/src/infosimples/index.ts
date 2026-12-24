import type { DefinicaoProvedor } from '../contrato';
import { criarInfosimples } from './adaptador';

/** Fatos de docs/providers/infosimples.md, lidos em 24/12/2026. */
export const infosimples: DefinicaoProvedor = {
  descricao: {
    id: 'infosimples',
    nome: 'Infosimples',
    site: 'https://infosimples.com/',
    paginaDePrecos: 'https://infosimples.com/consultas/precos/',
    paginaDaChave: 'https://api.infosimples.com/administracao/tokens',
    modelos: ['nfce', 'nfe'],
    precisaDoQr: false,
    vias: [],
    avisoDeCusto:
      'Cobra um mínimo por mês enquanto houver saldo, mesmo sem consulta. Nota não encontrada também é cobrada.',
    avisoDePrivacidade:
      'O código da nota vai para a Infosimples, que pode processar dados nos Estados Unidos. A resposta pode trazer CPF e nome, que o app descarta.',
    avisoDeUso:
      'A Infosimples ainda não confirmou se aceita o uso da sua chave em um app de terceiro, como este.',
    avisoDeCobertura: 'Cupons (NFC-e) do ES e do DF não podem ser consultados por aqui.',
  },
  criar: criarInfosimples,
};
