import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { marca, tokens } from '@app/marca';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { IMAGEM_PADRAO, LOGO } from '../../../lib/imagens';
import { favicon, ICONES_DO_APP, SOCIAL, textoDaSocial } from './desenhar';
import { desenharSimbolo } from './simbolo';

const publico = (caminho: string) => new URL(`../../../../public${caminho}`, import.meta.url);
const doApp = (nome: string) => new URL(`../../../../../mobile/assets/${nome}`, import.meta.url);
const abrir = async (endereco: URL) => sharp(await readFile(endereco));

/** Se falhar: node apps/site/src/componentes/inicio/imagens/gerar.ts */
describe('imagem social', () => {
  it('tem 1200 x 630 e o nome e o H1 atuais', async () => {
    const dados = await (await abrir(publico(IMAGEM_PADRAO.caminho))).metadata();
    expect(dados).toMatchObject({ width: SOCIAL.largura, height: SOCIAL.altura, format: 'png' });
    expect(dados.exif?.toString('utf8')).toContain(textoDaSocial);
    expect(IMAGEM_PADRAO.alt).toContain(marca.nome);
  });
});

describe('símbolo', () => {
  it('favicon.svg está igual ao desenho', () => {
    expect(readFileSync(publico('/favicon.svg'), 'utf8')).toBe(favicon());
  });

  it('só pinta o fundo quando ele é pedido', () => {
    const base = { lado: 96, ocupa: 0.8, cor: tokens.color.semantic.text };
    const fundo = tokens.color.semantic.backgroundHighlight;
    expect(desenharSimbolo(base)).not.toContain('M0 0h96v96H0z');
    expect(desenharSimbolo({ ...base, fundo })).toContain(`fill="${fundo}" d="M0 0h96v96H0z"`);
  });

  it.each([
    ['logo do site', publico(LOGO), 512],
    ['ícone do app', doApp('icone.png'), 1024],
  ])('%s é quadrado e sem transparência', async (_, endereco, lado) => {
    const dados = await (await abrir(endereco)).metadata();
    expect(dados).toMatchObject({ width: lado, height: lado, hasAlpha: false });
  });

  it.each(Object.entries(ICONES_DO_APP))('%s está igual ao desenho', async (nome, desenhar) => {
    const pixels = (imagem: Buffer) => sharp(imagem).ensureAlpha().raw().toBuffer();
    const [gravado, novo] = await Promise.all([
      readFile(doApp(nome)).then(pixels),
      desenhar().then(pixels),
    ]);
    // Compara a média da diferença: a suavização das bordas pode variar entre sistemas.
    const soma = gravado.reduce((total, valor, i) => total + Math.abs(valor - (novo[i] ?? 0)), 0);
    expect(gravado).toHaveLength(novo.length);
    expect(soma / gravado.length).toBeLessThan(0.5);
  });

  it('ícone do Android cabe no círculo que o sistema nunca corta', async () => {
    const { data, info } = await (
      await abrir(doApp('icone-android.png'))
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const centro = info.width / 2;
    const raioSeguro = (info.width * 33) / 108;
    let maior = 0;
    for (let i = 0; i < info.width * info.height; i += 1) {
      if ((data[i * info.channels + 3] ?? 0) === 0) continue;
      const x = (i % info.width) - centro;
      const y = Math.floor(i / info.width) - centro;
      maior = Math.max(maior, Math.hypot(x, y));
    }
    expect(maior).toBeGreaterThan(0);
    expect(maior).toBeLessThanOrEqual(raioSeguro);
  });
});
