/** Página no formato real da Sefaz/AL, com loja, nota e pessoa inventadas. */
import { lerChave, type ConsultaNota } from '@app/core';

function chaveFicticia(uf: string, modelo: string, numero: string): string {
  const semDigito = `${uf}261200000000000191${modelo}001${numero}100000001`;
  const soma = [...semDigito]
    .reverse()
    .reduce((total, algarismo, i) => total + Number(algarismo) * (2 + (i % 8)), 0);
  const resto = soma % 11;
  return `${semDigito}${resto < 2 ? 0 : 11 - resto}`;
}

export const CHAVE = chaveFicticia('27', '65', '000000001');
export const OUTRA_CHAVE = chaveFicticia('27', '65', '000000002');
export const CHAVE_NFE = chaveFicticia('27', '55', '000000001');
export const CHAVE_SP = chaveFicticia('35', '65', '000000001');
export const URL_QR = `http://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp?p=${CHAVE}|2|1|2|ABCDEF`;

export function consultaDe(chave: string, urlQr: string | null = null): ConsultaNota {
  const nota = lerChave(chave);
  if (!nota.ok) throw new Error(`Chave de teste inválida: ${nota.erro}`);
  return { nota: nota.valor, urlQr };
}

export const linha = (nome: string, qtd: string, unitario: string, total: string): string =>
  `<tr id="Item + 1"> <td valign="top"><span class="txtTit">${nome}</span><span class="RCod"> (C&oacute;digo: 123 ) </span> <br> <span class="Rqtd"><strong>Qtde.:</strong>${qtd}</span><span class="RUN"><strong>UN: </strong>UN</span><span class="RvlUnit"><strong>Vl. Unit.:</strong> &nbsp; ${unitario}</span></td><td class="txtTit noWrap" valign="top" align="right"> Vl. Total <br> <span class="valor">${total}</span></td> </tr>`;

export const CPF_FICTICIO = '000.000.001-91';

export const pagina = ({
  linhas = linha('CAF&Eacute; &amp; CIA 500G', '2', '10,5', '21,00') +
    linha('LIQUIDIFICADOR', '1', '1.299,9', '1.299,90'),
  chave = CHAVE,
  avisos = '',
  protocolo = '<strong>Protocolo de Autoriza&ccedil;&atilde;o: </strong>1234 19/12/2026 10:00:00',
  ambiente = 'Produ&ccedil;&atilde;o',
} = {}): string => `<html><body><div id="Corpo"><div id="conteudo"> <div id="avisos">${avisos}</div>
<div class="txtCenter"> <div class="txtTopo" id="u20">LOJA DE TESTE</div> <div class="text"> CNPJ: 00.000.000/0001-91</div> </div>
<table data-filter="true" id="tabResult" cellspacing="0"> ${linhas} </table>
<div class="txtRight" id="totalNota"> <div id="linhaTotal"> <label>Qtd. total de itens:</label><span class="totalNumb">2</span> </div>
<div class="linhaShade" id="linhaTotal"> <label>Valor a pagar R$:</label><span class="totalNumb txtMax">1.320,90</span> </div>
<div id="linhaTotal"> <label class="tx">Troco </label><span class="totalNumb">NaN</span> </div> </div> </div>
<div class="txtCenter" id="infos"> <h4>Informa&ccedil;&otilde;es gerais da Nota</h4> <ul><li> <strong>EMISS&Atilde;O NORMAL</strong> <strong>N&uacute;mero: </strong>1<strong> Emiss&atilde;o: </strong>19/12/2026 10:00:00 - Via Consumidor <br> ${protocolo}<br> <strong> Ambiente de ${ambiente} - Vers&atilde;o XML: 4.00 </strong></li></ul>
<h4>Chave de acesso</h4> <ul><li> <span class="chave">${chave.replace(/(.{4})(?=.)/g, '$1 ')}</span> </li></ul>
<h4>Consumidor</h4> <ul><li> <strong>CPF: ${CPF_FICTICIO}</strong> <strong>Nome: PESSOA INVENTADA</strong> </li></ul> </div></div></body></html>`;

/** Os erros vêm com status 200 e o formulário de consulta de novo. */
export const paginaDeErro = (mensagem: string): string =>
  `<html><body><div id="CaixaMensagemErro">&nbsp;&nbsp;${mensagem}</div><form action="consultarNFCe.htm"></form></body></html>`;
