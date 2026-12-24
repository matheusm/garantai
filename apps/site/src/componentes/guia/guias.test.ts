import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGINAS, paginaDoGuia, type Pagina } from '../../lib/paginas';
import { apoioDoGuia } from './apoio';
import { dataDaConsulta, dataDaRevisao } from './datas';
import { PROVEDORES } from './provedores';

const PASTA = new URL('../../content/guias/', import.meta.url);
const paginas: readonly Pagina[] = Object.values(PAGINAS);
const caminhos = new Set(paginas.map(({ caminho }) => caminho));

const guias = readdirSync(PASTA)
  .filter((nome) => nome.endsWith('.md'))
  .map((nome) => {
    const [, frente = '', corpo = ''] = readFileSync(new URL(nome, PASTA), 'utf8').split(
      /^---$/m,
      3,
    );
    return { id: nome.replace(/\.md$/, ''), frente, corpo };
  });

const achar = (texto: string, padrao: RegExp): string[] =>
  [...texto.matchAll(padrao)].map(([, achado]) => achado ?? '');

/** Trechos do plano (seções 3.2 e 4) que prometem resultado ou autoridade que não existe. */
const PROIBIDO =
  /você tem direito|é obrigad[ao] a devolver|causa ganha|dinheiro garantido|nunca saem|foi revisado|81,43/i;

it('há um arquivo para cada guia do plano', () => {
  const doPlano = paginas.filter(({ tipo }) => tipo === 'guia').map((p) => p.caminho);
  expect(guias.map(({ id }) => paginaDoGuia(id).caminho).sort()).toEqual([...doPlano].sort());
});

describe.each(guias)('$id', ({ id, frente, corpo }) => {
  const fontes = achar(frente, /^ {4}url: (\S+)$/gm);
  const definicoes = new Map(
    [...corpo.matchAll(/^\[([^\]]+)\]: (\S+)$/gm)].map(([, nome, url]) => [nome ?? '', url ?? '']),
  );
  const texto = corpo.replace(/^\[[^\]]+\]: .*$/gm, '');
  const internos = achar(corpo, /\]\((\/[^)]*)\)/g);

  it('cita no texto as mesmas fontes que lista no fim', () => {
    expect(new Set(definicoes.values())).toEqual(new Set(fontes));
    expect(new Set(achar(corpo, /\]\[([^\]]+)\]/g))).toEqual(new Set(definicoes.keys()));
    expect(corpo).not.toMatch(/\]\(https?:/);
  });

  it('põe a fonte na mesma seção de cada afirmação da lei, do STJ, do Procon ou do Idec', () => {
    const secoes = texto
      .split(/^## /m)
      .filter((s) => /A lei diz|decidiu neste caso|orienta|\bart\. \d/.test(s));
    for (const secao of secoes) expect(secao).toMatch(/\]\[[^\]]+\]/);
  });

  it('tem dois ou mais links internos, todos para páginas que existem', () => {
    expect(new Set(internos).size).toBeGreaterThanOrEqual(2);
    for (const link of internos) expect(caminhos).toContain(link);
    expect(internos).not.toContain(`/${id}/`);
  });

  it('não promete resultado nem usa outro H1', () => {
    expect(frente + corpo).not.toMatch(PROIBIDO);
    expect(corpo).not.toMatch(/^# /m);
  });

  it('responde em até três frases', () => {
    const [resumo = ''] = achar(frente, /^resumo: '(.*)'$/gm);
    expect(resumo.match(/[.?!](?=\s|$)/g)?.length).toBeLessThanOrEqual(3);
  });

  it('aponta para uma ferramenta e não repete páginas relacionadas', () => {
    const pagina = paginaDoGuia(id);
    const { ferramenta, relacionadas } = apoioDoGuia(pagina);
    expect(ferramenta.tipo).toBe('ferramenta');
    expect(relacionadas.length).toBeGreaterThanOrEqual(2);
    const todas = [pagina, ferramenta, ...relacionadas];
    expect(new Set(todas).size).toBe(todas.length);
  });
});

it('recusa página sem apoio cadastrado', () => {
  expect(() => apoioDoGuia(PAGINAS.sobre)).toThrow('/sobre/');
});

it('mostra o dia certo, com ou sem hora', () => {
  expect(dataDaRevisao(new Date('2026-12-25T01:30:00Z'))).toBe('24 de dezembro de 2026');
  expect(dataDaRevisao(new Date('2026-12-24T12:00:00-03:00'))).toBe('24 de dezembro de 2026');
  expect(dataDaConsulta(new Date('2026-12-24'))).toBe('24/12/2026');
});

it('cada provedor diz custo, dados enviados e link oficial', () => {
  expect(PROVEDORES.map(({ nome }) => nome)).toEqual(['Infosimples', 'FiscalAPI', 'NFParse']);
  for (const { recebe, custo, links } of PROVEDORES) {
    expect(recebe).toContain('da nota');
    expect(custo).toContain('ainda não confirmou');
    expect(links.length).toBeGreaterThan(0);
    for (const { url } of links) expect(url).toMatch(/^https:/);
  }
});
