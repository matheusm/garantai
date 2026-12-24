/**
 * Só para testes. RESPOSTAS SIMULADAS: a NFC-e e o saldo foram copiados da documentação da FiscalAPI
 * em 24/12/2026, com dados fictícios de homologação. O XML foi escrito aqui, com o leiaute de
 * memória. Nada foi capturado de uma chamada real com chave.
 */
import { lerChave, type ConsultaNota, type Credencial } from '@app/core';
import { criarClienteHttp, type Buscar } from '../http/cliente';
import { fiscalapi } from './index';

export const CHAVE_NFCE = '35261199999999000191650010000000011000000017';
export const CHAVE_NFE = '35261199999999000191550010000000011000000014';
/** Valor inventado, só com o formato documentado. */
export const CREDENCIAL: Credencial = { segredo: 'fapi_exemplo', via: null };

export function consulta(chave: string): ConsultaNota {
  const nota = lerChave(chave);
  if (!nota.ok) throw new Error(nota.erro);
  return { nota: nota.valor, urlQr: null };
}

/** Passa pelo cliente HTTP de verdade; só a rede é falsa. */
export function preparar(corpo: unknown, status = 200, headers: Record<string, string> = {}) {
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const chamadas: Parameters<Buscar>[] = [];
  const buscar: Buscar = async (...pedido) => {
    chamadas.push(pedido);
    return new Response(texto, { status, headers });
  };
  return { chamadas, provedor: fiscalapi.criar({ http: criarClienteHttp(buscar) }) };
}

export const NOTA_NFCE = {
  chave: CHAVE_NFCE,
  numero: '1',
  serie: '1',
  emissao: '2026-11-15T10:00:00-03:00',
  emitente: {
    cnpj: '99999999000191',
    razao_social: 'EMPRESA DE HOMOLOGACAO 0191 LTDA',
    inscricao_estadual: '109214267482',
    endereco: 'RUA DE HOMOLOGACAO, 100',
    municipio: 'SAO PAULO',
    uf: 'SP',
  },
  consumidor: null,
  itens: [
    {
      codigo: 'HOMOLOG-1',
      descricao: 'PRODUTO DE HOMOLOGACAO 1',
      quantidade: 1.0,
      unidade: 'UN',
      valor_unitario: 25.9,
      valor_total: 25.9,
    },
  ],
  valor_total: 25.9,
  desconto: null,
  valor_pago: 25.9,
  troco: 0.0,
  tributos_aproximados: null,
  pagamentos: [{ forma: 'Dinheiro', valor: 25.9 }],
};

export const SITUACAO = {
  codigo: 'autorizada',
  protocolo: '135265500286899',
  autorizada_em: '2026-11-15T10:00:05-03:00',
  cancelada_em: null as string | null,
  conferida_em: '2026-11-15T10:00:50-03:00',
};

export const respostaNfce = (mudancas: Readonly<Record<string, unknown>> = {}) => ({
  request_id: '550e8400-e29b-41d4-a716-446655440000',
  chave: CHAVE_NFCE,
  status: 'ok',
  mensagem: '',
  creditos_cobrados: 0,
  situacao: SITUACAO,
  nota: NOTA_NFCE,
  xml: null,
  tipo_xml: null,
  ...mudancas,
});

export const respostaNfe = (
  resultado: Readonly<Record<string, unknown>> = {},
  creditos: number | null = 3,
) => ({
  request_id: '550e8400-e29b-41d4-a716-446655440000',
  total: 1,
  com_dado: 1,
  creditos_cobrados: creditos,
  resultados: [
    {
      chave: CHAVE_NFE,
      status: 'ok',
      mensagem: 'Nota encontrada.',
      xml: xmlNfe(),
      assinado: false,
      tipo_xml: 'leitura',
      ...resultado,
    },
  ],
});

export const DET = `<det nItem="1"><prod><cProd>1</cProd><xProd>CAFETEIRA &amp; FILTRO 110V</xProd>
  <qCom>1.0000</qCom><vUnCom>459.9000000000</vUnCom><vProd>459.90</vProd></prod></det>`;

export const EMIT = '<emit><CNPJ>99999999000191</CNPJ><xNome>LOJA FICTICIA LTDA</xNome></emit>';

export const infNfe = (det = DET, emit = EMIT, ambiente = '1') => `
  <infNFe versao="4.00"><ide><tpAmb>${ambiente}</tpAmb><dhEmi>2026-11-15T22:30:00-03:00</dhEmi></ide>
  ${emit}${det}<total><ICMSTot><vProd>459.90</vProd><vNF>449.90</vNF></ICMSTot></total></infNFe>`;

export const xmlNfe = (dentro = infNfe()) =>
  `<?xml version="1.0" encoding="UTF-8"?><nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe"><NFe>${dentro}</NFe></nfeProc>`;
