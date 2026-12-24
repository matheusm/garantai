/**
 * Respostas SIMULADAS. Nenhuma nota foi consultada com chave real.
 *
 * Os formatos e valores foram copiados dos exemplos fictícios que a Infosimples publica, registrados
 * em docs/providers/infosimples.md (24/12/2026). Mudamos só a chave de acesso, o CNPJ e a data, que
 * na fonte são "1111..." e não passam na conferência do app.
 */
import { lerChave, type ConsultaNota } from '@app/core';

/** Chaves fictícias, as mesmas dos testes do core. */
export const NFCE = '35261199999999000191650010000000011000000017';
export const NFE = '35261199999999000191550010000000011000000014';
export const OUTRA_NFCE = '35261199999999000272650010000000011000000010';

export const TOKEN = 'token-ficticio';
export const credencial = { segredo: TOKEN, via: null };

/** Acha o dígito verificador das 43 primeiras posições. */
export function comDigito(base: string): string {
  for (let digito = 0; digito <= 9; digito++) {
    if (lerChave(base + String(digito)).ok) return base + String(digito);
  }
  throw new Error('Chave de teste inválida');
}

export function consultaDe(chave: string): ConsultaNota {
  const nota = lerChave(chave);
  if (!nota.ok) throw new Error(`Chave de teste inválida: ${nota.erro}`);
  return { nota: nota.valor, urlQr: 'https://www.exemplo.com/qrcode?p=endereco-do-qr' };
}

export const comData = (dados: unknown, servico = 'sefaz/nfce') => ({
  code: 200,
  code_message: 'A requisição foi processada com sucesso.',
  errors: [],
  header: { api_version: 'v2', service: servico, billable: true, price: '0.2' },
  data_count: 1,
  data: [dados],
  site_receipts: [],
});

export const produtoNfce = {
  codigo: '111',
  nome: 'Exemplo de Nome',
  quantidade: '2',
  unidade: 'UN',
  valor_unitario: '23',
  valor_total_produto: '46,00',
  normalizado_quantidade: 2.0,
  normalizado_valor_unitario: 23.0,
  normalizado_valor_total_produto: 46.0,
};

export const nfce = {
  cancelada: false,
  consumidor: { cpf: 'CPF-FICTICIO-DO-CONSUMIDOR', nome: 'Consumidor de Exemplo' },
  emitente: {
    cnpj: '99.999.999/0001-91',
    endereco: 'Avenida Paulista, 807. São Paulo. SP. Brasil.',
    nome_razao_social: 'Exemplo de Nome',
  },
  formas_pagamento: [
    { forma_pagamento: 'Cartão de Crédito', valor_pago: '37,50', normalizado_valor_pago: 37.5 },
    { forma_pagamento: 'Troco', valor_pago: 'NaN', normalizado_valor_pago: 0.0 },
  ],
  informacoes_nota: {
    ambiente: 'Produção',
    chave_acesso: '3526 1199 9999 9900 0191 6500 1000 0000 0110 0000 0017',
    data_autorizacao: '05/11/2026 às 11:11:11-03:00',
    data_emissao: '2026-11-05',
    hora_emissao: '23:11:11',
  },
  normalizado_valor_a_pagar: 37.5,
  normalizado_valor_desconto: 8.5,
  normalizado_valor_total: 46.0,
  produtos: [produtoNfce],
  valor_a_pagar: '37,50',
  valor_desconto: '8,50',
  valor_total: '46,00',
  site_receipt: 'https://www.exemplo.com/exemplo-de-url',
};

export const nfe = {
  chave_acesso: '3526 1199 9999 9900 0191 5500 1000 0000 0110 0000 0014',
  destinatario: { nome: 'Consumidor de Exemplo', cpf: 'CPF-FICTICIO-DO-CONSUMIDOR' },
  emitente: {
    nome: 'Nome de Exemplo',
    nome_fantasia: 'Fantasia de Exemplo',
    cnpj: '99.999.999/0001-91',
    normalizado_cnpj: '99999999000191',
  },
  nfe: {
    modelo: '55',
    data_emissao: '05/11/2026 23:11:11-03:00',
    valor_total: '8.774,00',
    normalizado_valor_total: 8774.0,
    situacao: 'AUTORIZADA',
    situacao_ambiente: 'produção',
  },
  nfe_completa: true,
  normalizado_chave_acesso: NFE,
  produtos: [
    {
      num: '1',
      descricao: 'Exemplo de texto',
      qtd: 1.0,
      unidade: 'UN',
      valor: '8.774,00',
      normalizado_valor: 8774.0,
      quantidade_comercial: '1,1111',
      valor_unitario_comercial: '8.774,0000000000',
    },
  ],
  resumida: {},
};

/** O conteúdo de `resumida` vem da página da consulta Receita Federal / NFE. */
export const nfeResumida = {
  nfe: { situacao: 'AUTORIZADA', normalizado_valor_total: 0.0 },
  emitente: { nome: '', nome_fantasia: '', normalizado_cnpj: '' },
  nfe_completa: false,
  produtos: [],
  resumida: {
    nfe: { data_emissao: '05/11/2026 11:11:11-03:00', normalizado_chave_acesso: NFE },
    emitente: { nome: 'Nome de Exemplo', normalizado_cnpj: '99999999000191' },
    produtos: [
      {
        num: '1',
        descricao: 'Exemplo de texto',
        quantidade: '1.1',
        unidade_comercial: 'PC',
        valor_unidade: '',
        valor_produto: '808,72',
      },
    ],
    valor_total: '402,72',
  },
};

/** Este corpo é de uma resposta real a um pedido sem token, sem IP nem assinatura. HTTP 200. */
export const semToken = {
  code: 601,
  code_message: 'Não foi possível se autenticar com o token informado.',
  errors: [],
  header: { api_version: 'v2', service: null, parameters: null, billable: false, price: '0.0' },
  data_count: 0,
  data: [],
  site_receipts: [],
};

export const conta = {
  code: 200,
  code_message: 'A requisição foi processada com sucesso.',
  data: [{ name: 'Exemplo de nome', cnpj: '00000000000000', balance: 111.11, min_bill: 100 }],
};
