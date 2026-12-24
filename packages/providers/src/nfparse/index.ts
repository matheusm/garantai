import type { DefinicaoProvedor } from '../contrato';
import { criarNfparse } from './adaptador';

/** Fatos de docs/providers/nfparse.md, lidos em 24/12/2026. */
export const nfparse: DefinicaoProvedor = {
  descricao: {
    id: 'nfparse',
    nome: 'NFParse',
    site: 'https://nfparse.com.br/',
    paginaDePrecos: 'https://nfparse.com.br/',
    paginaDaChave: 'https://nfparse.com.br/signup',
    modelos: ['nfce', 'nfe'],
    precisaDoQr: true,
    vias: [
      { id: 'direta', nome: 'Direto na NFParse' },
      {
        id: 'rapidapi',
        nome: 'Pelo RapidAPI',
        paginaDaChave: 'https://rapidapi.com/shoc90/api/nfparse-nf-e-parser-api',
      },
    ],
    avisoDeCusto:
      'Tem um plano grátis com limite por mês. Uma consulta com erro pode descontar do limite.',
    avisoDePrivacidade:
      'O endereço do QR Code da nota vai para a NFParse e, se você usar essa via, também para o RapidAPI. Em alguns cupons, esse endereço traz o CPF informado na compra. Não achamos política de privacidade nem termos de uso no site da NFParse.',
    avisoDeUso:
      'A NFParse ainda não confirmou se aceita o uso da sua chave em um app de terceiro, como este.',
    avisoDeCobertura: 'Notas de SP, RJ e SC podem falhar.',
  },
  criar: criarNfparse,
};
