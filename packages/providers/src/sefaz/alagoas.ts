import type { EstadoSefaz } from './index';

const SITE = 'https://nfce.sefaz.al.gov.br';

/**
 * Só este site e esta página. O texto entre o começo e o fim é comparado inteiro, então
 * `nfce.sefaz.al.gov.br@outro.site` não passa.
 */
const ENDERECO_DO_QR =
  /^https?:\/\/nfce\.sefaz\.al\.gov\.br(?::\d+)?\/QRCode\/consultarNFCe\.jsp\?([^#\s]+)$/i;

export const alagoas: EstadoSefaz = {
  nome: 'Sefaz de Alagoas',
  pedidoDoQr(urlQr) {
    const consulta = ENDERECO_DO_QR.exec(urlQr.trim())?.[1];
    // O site recusa `http` com 403, e há cupom impresso assim. O "|" cru não é aceito por todo cliente.
    return consulta === undefined
      ? null
      : {
          metodo: 'GET',
          url: `${SITE}/QRCode/consultarNFCe.jsp?${consulta.replaceAll('|', '%7C')}`,
        };
  },
  pedidoDaChave: (chave) => ({
    metodo: 'POST',
    url: `${SITE}/consultarNFCe.htm`,
    corpo: { tipo: 'formulario', campos: { tipoAmbiente: '1', chaveAcesso: chave } },
  }),
};
