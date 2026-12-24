/** As duas vias de acesso. As chaves de uma não servem na outra. */
import type { Credencial } from '@app/core';

const HOST_RAPIDAPI = 'nfparse-nf-e-parser-api.p.rapidapi.com';

interface Via {
  readonly url: string;
  cabecalhos(segredo: string): Readonly<Record<string, string>>;
}

export type IdVia = 'direta' | 'rapidapi';

const VIAS: Readonly<Record<IdVia, Via>> = {
  direta: {
    url: 'https://nfparse.com.br/api/parse',
    cabecalhos: (segredo) => ({ Authorization: `Bearer ${segredo}` }),
  },
  rapidapi: {
    // Montada com o host e a rota do anúncio. Não verificada com chave real.
    url: `https://${HOST_RAPIDAPI}/api/parse`,
    cabecalhos: (segredo) => ({ 'X-RapidAPI-Key': segredo, 'X-RapidAPI-Host': HOST_RAPIDAPI }),
  },
};

export interface Acesso {
  readonly via: IdVia;
  readonly url: string;
  readonly cabecalhos: Readonly<Record<string, string>>;
}

const ehVia = (via: string | null): via is IdVia => via === 'direta' || via === 'rapidapi';

/**
 * `null` se a chave ou a via não serve. Via ausente ou desconhecida não é adivinhada, nem pelo
 * prefixo `nfp_`: a chave iria para a empresa errada.
 */
export function montarAcesso({ segredo, via }: Credencial): Acesso | null {
  if (!ehVia(via)) return null;
  const chave = segredo.trim();
  // Espaço, quebra de linha ou acento no cabeçalho derruba o fetch e pareceria falta de internet.
  if (!/^[\x21-\x7e]+$/.test(chave)) return null;
  return { via, url: VIAS[via].url, cabecalhos: VIAS[via].cabecalhos(chave) };
}
