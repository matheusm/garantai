/**
 * As 12 páginas do site, com título, descrição e H1. Fonte única para o HTML, os links internos e a
 * trilha. Textos de docs/seo-plan.md, seção 2. Página nova só entra pelas regras da seção 1 do plano.
 */
export interface Pagina {
  /** Começa e termina com barra. */
  readonly caminho: string;
  readonly tipo: 'inicio' | 'ferramenta' | 'guia' | 'institucional';
  /** Até 60 caracteres, sem o nome do site. */
  readonly titulo: string;
  readonly descricao: string;
  readonly h1: string;
  /** Texto curto para menu, trilha e links. */
  readonly rotulo: string;
}

export const PAGINAS = {
  inicio: {
    caminho: '/',
    tipo: 'inicio',
    titulo: 'Guarde notas e garantias no celular, de graça',
    descricao:
      'App grátis e de código aberto para guardar notas de compra e garantias no próprio celular. Sem conta. Avisos antes do fim do prazo.',
    h1: 'Deu defeito? Ache a nota e acione a garantia.',
    rotulo: 'Início',
  },
  calculadora: {
    caminho: '/calculadora-de-garantia/',
    tipo: 'ferramenta',
    titulo: 'Calculadora de garantia: veja quando o prazo termina',
    descricao:
      'Informe a data de entrega e o prazo do fabricante e veja as datas da garantia legal, da contratual e da estendida. Grátis e sem cadastro.',
    h1: 'Calculadora de fim da garantia',
    rotulo: 'Calculadora de garantia',
  },
  conserto: {
    caminho: '/conserto-mais-de-30-dias/',
    tipo: 'ferramenta',
    titulo: 'Conserto passou de 30 dias? Conte o prazo e veja o que fazer',
    descricao:
      'Conte os dias de conserto na garantia, veja o que o CDC prevê após 30 dias e conheça as exceções. Grátis e sem cadastro.',
    h1: 'Contador do prazo de conserto',
    rotulo: 'Prazo de conserto',
  },
  mensagem: {
    caminho: '/mensagem-para-acionar-garantia/',
    tipo: 'ferramenta',
    titulo: 'Mensagem para acionar a garantia: modelo pronto e grátis',
    descricao:
      'Preencha os dados do produto e copie uma mensagem para a loja, o fabricante ou a assistência. O texto é montado no seu navegador.',
    h1: 'Gerador de mensagem para acionar a garantia',
    rotulo: 'Mensagem pronta',
  },
  semNota: {
    caminho: '/garantia-sem-nota-fiscal/',
    tipo: 'guia',
    titulo: 'Garantia sem nota fiscal: o que pode comprovar a compra',
    descricao:
      'Sem a nota? Veja que outros comprovantes reunir, o que orientam os órgãos de defesa do consumidor e como pedir o conserto.',
    h1: 'Deu defeito e estou sem a nota fiscal',
    rotulo: 'Garantia sem nota fiscal',
  },
  notaPerdida: {
    caminho: '/perdi-a-nota-fiscal/',
    tipo: 'guia',
    titulo: 'Perdi a nota fiscal: como conseguir a segunda via',
    descricao:
      'Passos para recuperar a nota: conta da loja, e-mail, código de 44 números, consulta no estado e pedido à loja.',
    h1: 'Como recuperar uma nota fiscal perdida ou apagada',
    rotulo: 'Perdi a nota fiscal',
  },
  garantiaNegada: {
    caminho: '/garantia-negada/',
    tipo: 'guia',
    titulo: 'Garantia negada por mau uso ou prazo: o que fazer',
    descricao:
      'A empresa recusou o conserto? Veja como pedir a recusa por escrito, que provas reunir e onde reclamar de graça.',
    h1: 'Negaram a garantia. E agora?',
    rotulo: 'Garantia negada',
  },
  depoisDaGarantia: {
    caminho: '/defeito-depois-da-garantia/',
    tipo: 'guia',
    titulo: 'Defeito depois da garantia: ainda dá para reclamar?',
    descricao:
      'Entenda o que é defeito oculto, o que o STJ já decidiu sobre a vida útil do produto e quais provas ajudam no seu caso.',
    h1: 'O aparelho quebrou depois da garantia',
    rotulo: 'Defeito depois da garantia',
  },
  comoAcionar: {
    caminho: '/como-acionar-a-garantia/',
    tipo: 'guia',
    titulo: 'Como acionar a garantia de um produto, passo a passo',
    descricao:
      'Quem procurar, o que levar, o que pedir por escrito e onde reclamar se não resolver. Vale para loja física, site e marketplace.',
    h1: 'Como acionar a garantia, passo a passo',
    rotulo: 'Como acionar a garantia',
  },
  tiposDeGarantia: {
    caminho: '/garantia-legal-contratual-e-estendida/',
    tipo: 'guia',
    titulo: 'Garantia legal, do fabricante e estendida: as diferenças',
    descricao:
      'Compare as três garantias: quem oferece, quando começa, quanto dura e como desistir da garantia estendida.',
    h1: 'Garantia legal, contratual e estendida',
    rotulo: 'Tipos de garantia',
  },
  sobre: {
    caminho: '/sobre/',
    tipo: 'institucional',
    titulo: 'Quem faz este projeto e como conferimos as informações',
    descricao:
      'Projeto aberto e gratuito. Veja como escolhemos as fontes, quando revisamos os textos e como avisar sobre um erro.',
    h1: 'Sobre o projeto',
    rotulo: 'Sobre',
  },
  privacidade: {
    caminho: '/privacidade/',
    tipo: 'institucional',
    titulo: 'Privacidade: o que fica no aparelho e o que sai dele',
    descricao:
      'Sem conta e sem anúncio. Entenda o que fica no celular e o que pode sair dele: cópia do sistema, consulta de nota e dados técnicos no Android.',
    h1: 'Política de privacidade',
    rotulo: 'Privacidade',
  },
} as const satisfies Readonly<Record<string, Pagina>>;

/** Acha a página de um guia pelo nome do arquivo em `src/content/guias/`. */
export function paginaDoGuia(id: string): Pagina {
  const pagina = Object.values(PAGINAS).find(
    ({ caminho, tipo }) => tipo === 'guia' && caminho === `/${id}/`,
  );
  if (!pagina) throw new Error(`O guia "${id}" não está em src/lib/paginas.ts`);
  return pagina;
}
