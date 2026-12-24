/**
 * O que cada provedor recebe e cobra. Resumo de docs/providers/, com as páginas públicas abertas em
 * 24/12/2026. O app mostra as mesmas informações em packages/providers: mudou lá, muda aqui.
 */
export interface LinkOficial {
  readonly rotulo: string;
  readonly url: string;
}

export interface ProvedorExplicado {
  readonly nome: string;
  readonly recebe: string;
  readonly guarda: string;
  readonly custo: string;
  readonly links: readonly LinkOficial[];
}

export const SITUACAO = 'Integração ainda não testada com chave real.';

export const PROVEDORES: readonly ProvedorExplicado[] = [
  {
    nome: 'Infosimples',
    recebe:
      'A sua chave de acesso ao serviço e o código de 44 posições da nota. A resposta pode trazer CPF e nome de quem comprou, que o app descarta.',
    guarda:
      'A política da empresa diz que dados pessoais trocados com clientes são removidos após 7 dias corridos, com exceções legais, e que pode haver processamento nos Estados Unidos.',
    custo:
      'Tem franquia mínima de R$ 100 por mês enquanto houver saldo, mesmo sem consulta. A empresa ainda não confirmou se aceita o uso da sua chave em um app de terceiro, como este.',
    links: [
      { rotulo: 'Preços da Infosimples', url: 'https://infosimples.com/consultas/precos/' },
      {
        rotulo: 'Política de privacidade da Infosimples (PDF)',
        url: 'https://storage.googleapis.com/infosimples-termos/2026-08-21/politica-de-privacidade-e-protecao-de-dados-pessoais.pdf',
      },
    ],
  },
  {
    nome: 'FiscalAPI',
    recebe: 'A sua chave de acesso ao serviço e o código de 44 posições da nota.',
    guarda:
      'A empresa registra cada consulta com a conta, o código da nota, a data e o resultado. A nota de consumidor lida fica 180 dias em um armazenamento cifrado, compartilhado entre os clientes dela, com o CPF mascarado. Na nota comum em compras pela internet (NF-e), ela guarda também o arquivo da nota e envia o código para outra empresa, a MeuDanfe.',
    custo:
      'Consultar notas reais exige plano pago, a partir de R$ 50 por mês. A empresa ainda não confirmou se aceita o uso da sua chave em um app de terceiro, como este.',
    links: [
      { rotulo: 'Preços da FiscalAPI', url: 'https://fiscalapi.com.br/precos/' },
      {
        rotulo: 'Política de privacidade da FiscalAPI',
        url: 'https://fiscalapi.com.br/privacidade/',
      },
    ],
  },
  {
    nome: 'NFParse',
    recebe:
      'A sua chave de acesso ao serviço e o endereço completo do QR Code da nota, que pode incluir a data e o valor. Em alguns cupons, esse endereço traz o CPF informado na compra. O app só envia endereço de site do governo. Se você escolher a via do RapidAPI, essa empresa também recebe os dois.',
    guarda:
      'O site diz que nenhum dado da nota fica guardado nos servidores. Não achamos política de privacidade nem termos de uso no site da NFParse.',
    custo:
      'Tem um plano grátis com limite de consultas por mês e planos pagos. A empresa ainda não confirmou se aceita o uso da sua chave em um app de terceiro, como este.',
    links: [{ rotulo: 'Site e preços da NFParse', url: 'https://nfparse.com.br/' }],
  },
];
