/** Exemplos do HTML. Saem das mesmas contas da ferramenta, com um "hoje" fixo escrito na página. */
import { dataCivil, type Resultado } from '@app/core';
import { montarCalculadora } from './calculadora';
import { montarConserto } from './conserto';
import { montarMensagemPronta, type CampoMensagem } from './mensagem';

/** Exemplo errado derruba o build. */
function exigir<T, E>(resultado: Resultado<T, E>): T {
  if (!resultado.ok) throw new Error(`Exemplo inválido: ${JSON.stringify(resultado.erro)}`);
  return resultado.valor;
}

export const exemploCalculadora = exigir(
  montarCalculadora(
    {
      entrega: '10/03/2026',
      bem: 'duravel',
      meses: '12',
      inicioFabricante: '',
      inicioEstendida: '11/03/2027',
      fimEstendida: '10/03/2028',
    },
    { data: dataCivil('2026-12-24'), minutos: 12 * 60 },
  ),
);

export const exemploConserto = exigir(
  montarConserto(
    {
      pedidoEm: '02/11/2026',
      entregueEm: '10/11/2026',
      repetido: 'nao',
      voltou: 'nao',
      resolvidoEm: '',
      combinado: 'nao',
      prazoDias: '',
    },
    dataCivil('2026-12-05'),
  ),
);

const VAZIOS: Readonly<Record<CampoMensagem, string>> = {
  modelo: '',
  destinatario: '',
  produto: 'uma geladeira',
  modeloProduto: '',
  numeroSerie: '',
  dataCompra: '',
  dataEntrega: '',
  dataDefeito: '',
  defeito: '',
  dataReclamacao: '',
  combinado: '',
  prazoDias: '',
  dataRecusa: '',
  protocolo: '',
  pedido: '',
  comprovante: '',
  provaDaCompra: '',
};

const exemplo = (campos: Partial<Record<CampoMensagem, string>>): string =>
  exigir(montarMensagemPronta({ ...VAZIOS, ...campos }, dataCivil('2026-12-24'))).texto;

export const exemplosMensagem = [
  {
    titulo: 'Pedir o conserto',
    texto: exemplo({
      modelo: 'pedir-conserto',
      dataCompra: '10/03/2026',
      dataEntrega: '14/03/2026',
      dataDefeito: '20/12/2026',
      defeito: 'a parte de baixo não gela',
      comprovante: 'nota fiscal',
    }),
  },
  {
    titulo: 'Cobrar conserto atrasado',
    texto: exemplo({
      modelo: 'conserto-atrasado',
      produto: 'minha geladeira',
      dataReclamacao: '02/11/2026',
      pedido: 'troca',
    }),
  },
  {
    titulo: 'Contestar garantia negada',
    texto: exemplo({
      modelo: 'garantia-negada',
      produto: 'minha geladeira',
      dataRecusa: '18/12/2026',
    }),
  },
  {
    titulo: 'Pedir segunda via da nota',
    texto: exemplo({
      modelo: 'segunda-via',
      dataCompra: '10/03/2026',
      provaDaCompra: 'a fatura do cartão',
    }),
  },
] as const;
