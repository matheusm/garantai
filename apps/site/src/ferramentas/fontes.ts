/** Fontes usadas pelas ferramentas. Endereços de docs/seo-plan.md, seção 5, lidos em 24/12/2026. */
export const FONTES = {
  cdc: {
    nome: 'Código de Defesa do Consumidor (Lei 8.078/1990)',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm',
  },
  codigoCivil: {
    nome: 'Código Civil, art. 132, sobre contagem de prazos',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm',
  },
  stj30: {
    nome: 'STJ: 30 dias corridos quando o mesmo defeito volta (REsp 1.684.132)',
    url: 'https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias-antigas/2018/2018-11-07_06-53_Sucessivas-manifestacoes-do-defeito-autorizam-consumidor-a-exigir-dinheiro-de-volta-em-30-dias-corridos.aspx',
  },
  stj2024: {
    nome: 'STJ: contagem e alternativas depois dos 30 dias (REsp 2.101.225)',
    url: 'https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2024/04032024-Consumidor-pode-exigir-medidas-reparatorias-apos-30-dias-do-prazo-para-conserto-do-produto-com-defeito.aspx',
  },
  stjReparo: {
    nome: 'STJ: produto consertado depois do prazo e usado por anos (REsp 2.103.427)',
    url: 'https://scon.stj.jus.br/jurisprudencia/externo/informativo/?acao=pesquisarumaedicao&livre=%270020E%27.cod.',
  },
  stjCelular: {
    nome: 'STJ: celular e produto essencial (REsp 2.226.610)',
    url: 'https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2026/03092026-Comprador-de-celular-defeituoso-nao-esta-dispensado-automaticamente-de-aguardar-prazo-legal-para-conserto.aspx',
  },
  tjdft: {
    nome: 'TJDFT: prazo legal depois da garantia contratual, com decisão do STJ',
    url: 'https://www.tjdft.jus.br/consultas/jurisprudencia/jurisprudencia-em-temas/cdc-na-visao-do-tjdft-1/decadencia-e-prescricao-no-cdc/decadencia-vicio-do-produto-ou-servico/inicio-do-prazo-decadencial-apos-o-encerramento-da-garantia-contratual',
  },
  consumidorGov: {
    nome: 'Ministério da Justiça: como reclamar no consumidor.gov.br',
    url: 'https://www.gov.br/mj/pt-br/assuntos/noticias/consumidor-gov-br-saiba-como-registrar-uma-reclamacao-pela-plataforma',
  },
  almg: {
    nome: 'Procon da Assembleia de Minas: garantia',
    url: 'https://www.almg.gov.br/servicos/procon/dicas/dica/Garantia/',
  },
  proconEs: {
    nome: 'Procon do Espírito Santo: ordem de serviço',
    url: 'https://procon.es.gov.br/o-produto-apresentou-defeito-dentro-do-prazo',
  },
  idecPrazos: {
    nome: 'Idec: prazos de garantia',
    url: 'https://idec.org.br/em-acao/em-foco/garantia-entenda-os-prazos-para-reclamar-de-produto-com-defeito',
  },
  idecDefeito: {
    nome: 'Idec: produto com defeito',
    url: 'https://idec.org.br/dicas-e-direitos/direito-do-consumidor-produto-com-defeito',
  },
} as const;

export type CodigoFonte = keyof typeof FONTES;
