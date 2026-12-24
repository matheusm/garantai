import { marca } from '@app/marca';
import { describe, expect, it } from 'vitest';
import { dadosDaTrilha, dadosDoArtigo, dadosDoProjeto, serializar } from './dadosEstruturados';
import { PAGINAS, paginaDoGuia, type Pagina } from './paginas';
import { gerarTokensCss } from './tokensCss';

const paginas: readonly Pagina[] = Object.values(PAGINAS);

describe('páginas', () => {
  it.each(paginas)('$caminho segue as regras de SEO', ({ caminho, titulo, descricao, h1 }) => {
    expect(caminho).toMatch(/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?$/);
    expect(titulo.length).toBeLessThanOrEqual(60);
    expect(titulo).not.toContain(marca.nome);
    expect(descricao.length).toBeGreaterThan(70);
    expect(h1).not.toBe('');
  });

  it('não repete endereço, título, descrição nem H1, e fica em 12', () => {
    expect(paginas).toHaveLength(12);
    for (const campo of ['caminho', 'titulo', 'descricao', 'h1'] as const) {
      expect(new Set(paginas.map((p) => p[campo])).size).toBe(paginas.length);
    }
  });

  it('liga guia ao arquivo e recusa guia fora do plano', () => {
    expect(paginaDoGuia('garantia-negada')).toBe(PAGINAS.garantiaNegada);
    expect(() => paginaDoGuia('calculadora-de-garantia')).toThrow();
    expect(() => paginaDoGuia('samsung')).toThrow();
  });
});

describe('dados estruturados', () => {
  it('monta trilha e artigo com endereços absolutos', () => {
    expect(dadosDaTrilha(PAGINAS.sobre)).toMatchObject({
      itemListElement: [
        { position: 1, item: `https://${marca.dominio}/` },
        { position: 2, item: `https://${marca.dominio}/sobre/` },
      ],
    });
    const data = new Date('2026-12-24T12:00:00Z');
    expect(
      dadosDoArtigo(PAGINAS.garantiaNegada, { publicadoEm: data, revisadoEm: data }),
    ).toMatchObject({ datePublished: '2026-12-24T12:00:00.000Z' });
  });

  it('não inventa repositório nem logo', () => {
    if (marca.repositorio === null) expect(dadosDoProjeto()).not.toHaveProperty('sameAs');
    expect(dadosDoProjeto()).not.toHaveProperty('logo');
  });

  it('não deixa o texto fechar a marcação', () => {
    expect(serializar({ a: '</script>' })).toBe('{"a":"\\u003c/script>"}');
  });
});

it('tokens.css está igual aos tokens de design', async () => {
  await expect(gerarTokensCss()).toMatchFileSnapshot('../estilos/tokens.css');
});
