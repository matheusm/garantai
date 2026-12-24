/** Ferramenta e páginas relacionadas de cada guia. Ligações de docs/seo-plan.md, seção 2. */
import { PAGINAS, type Pagina } from '../../lib/paginas';

export interface ApoioDoGuia {
  readonly ferramenta: Pagina;
  /** Diz para que a ferramenta serve naquele momento. */
  readonly convite: string;
  readonly relacionadas: readonly Pagina[];
}

const { calculadora, conserto, mensagem, semNota, notaPerdida, garantiaNegada } = PAGINAS;
const { depoisDaGarantia, comoAcionar, tiposDeGarantia, inicio } = PAGINAS;

const APOIOS: ReadonlyMap<Pagina, ApoioDoGuia> = new Map<Pagina, ApoioDoGuia>([
  [
    semNota,
    {
      ferramenta: mensagem,
      convite: 'Monte o pedido de conserto e diga quais comprovantes você tem.',
      relacionadas: [notaPerdida, garantiaNegada, comoAcionar],
    },
  ],
  [
    notaPerdida,
    {
      ferramenta: mensagem,
      convite: 'Monte o pedido de segunda via para enviar à loja.',
      relacionadas: [semNota, comoAcionar, inicio],
    },
  ],
  [
    garantiaNegada,
    {
      ferramenta: mensagem,
      convite: 'Monte o pedido do motivo da recusa e do laudo por escrito.',
      relacionadas: [depoisDaGarantia, conserto, comoAcionar],
    },
  ],
  [
    depoisDaGarantia,
    {
      ferramenta: calculadora,
      convite: 'Confira as datas de cada garantia antes de concluir que o prazo acabou.',
      relacionadas: [garantiaNegada, mensagem, tiposDeGarantia],
    },
  ],
  [
    comoAcionar,
    {
      ferramenta: mensagem,
      convite: 'Monte o pedido de conserto para a loja, a assistência ou o fabricante.',
      relacionadas: [conserto, semNota, garantiaNegada, calculadora, tiposDeGarantia],
    },
  ],
  [
    tiposDeGarantia,
    {
      ferramenta: calculadora,
      convite: 'Veja a data final de cada garantia, em linhas separadas.',
      relacionadas: [depoisDaGarantia, comoAcionar],
    },
  ],
]);

export function apoioDoGuia(pagina: Pagina): ApoioDoGuia {
  const apoio = APOIOS.get(pagina);
  if (!apoio)
    throw new Error(`Falta o apoio do guia ${pagina.caminho} em componentes/guia/apoio.ts`);
  return apoio;
}
