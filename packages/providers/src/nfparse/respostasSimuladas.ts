/**
 * Respostas SIMULADAS. Nenhuma nota foi consultada com chave real.
 *
 * O formato segue os exemplos públicos registrados em docs/providers/nfparse.md (24/12/2026). Loja,
 * CNPJ, chave da nota e chaves de API são fictícios. O corpo dos erros não é documentado.
 */
import { lerChave, type ConsultaNota } from '@app/core';

/** Chaves fictícias, as mesmas dos testes do core. */
export const NFCE = '35261199999999000191650010000000011000000017';
export const NFE = '35261199999999000191550010000000011000000014';
export const OUTRA_NFCE = '35261199999999000272650010000000011000000010';

export const SEGREDO_DIRETO = 'nfp_ficticia';
export const SEGREDO_RAPIDAPI = 'rapidapi-ficticia';
export const direta = { segredo: SEGREDO_DIRETO, via: 'direta' };
export const rapidapi = { segredo: SEGREDO_RAPIDAPI, via: 'rapidapi' };

/** Porta e `%7C` como nos endereços reais, para provar que nada é normalizado. */
export const urlDe = (chave: string): string =>
  `https://nfce.exemplo.gov.br:444/nfce-web/consultarNFCe?p=${chave}%7C3%7C1`;

export function consultaDe(chave: string, urlQr: string | null = urlDe(chave)): ConsultaNota {
  const nota = lerChave(chave);
  if (!nota.ok) throw new Error(`Chave de teste inválida: ${nota.erro}`);
  return { nota: nota.valor, urlQr };
}

export const invoice = {
  access_key: NFCE,
  store_name: 'EXEMPLO COMERCIO LTDA',
  store_fantasy: 'Loja Exemplo',
  store_cnpj: '99999999000191',
  store_address: 'Rua Exemplo, 1',
  total_amount: 214.87,
  total_items: 2,
  issued_at: '2026-11-05T23:22:00-03:00',
  state: 'Pernambuco',
  uf: '26',
  raw_url: urlDe(NFCE),
};

/** Os dois itens do exemplo da página do produto. 2,346 x 19,90 - 5,00 daria 41,69. */
export const items = [
  {
    name: 'Arroz Branco',
    ean: '7896006716113',
    qty: 5,
    unit: 'kg',
    unit_price: 4.98,
    total_price: 24.9,
  },
  {
    name: 'Frango Peito',
    qty: 2.346,
    unit: 'kg',
    unit_price: 19.9,
    discount: 5.0,
    total_price: 41.68,
  },
];

/** Item no formato da captura de tela, sem `total_price`. */
export const itemSemLiquido = {
  n: 1,
  name: 'Banana Pacovan Kg',
  ean: null,
  qty: 1.28,
  unit: 'kg',
  unit_price: 6.99,
  gross_total: 8.95,
  discount: 0,
};

export const sucessoSimulado = { ok: true, uf: '26', invoice, items };
