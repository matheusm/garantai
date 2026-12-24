/** Desenha a imagem social, a faixa do README, o logo e os ícones do app a partir da marca e dos tokens. */
import { createRequire } from 'node:module';
import marca from '@app/marca/marca.json' with { type: 'json' };
import tokens from '@app/marca/tokens.json' with { type: 'json' };
import sharp from 'sharp';
import { PAGINAS } from '../../../lib/paginas.ts';
import { desenharSimbolo } from './simbolo.ts';

// Sem isto o macOS ignora o arquivo da fonte e usa outra. Vale só antes do primeiro texto.
process.env['PANGOCAIRO_BACKEND'] = 'fontconfig';

const cor = tokens.color.semantic;
const doApp = createRequire(new URL('../../../../../mobile/package.json', import.meta.url));

/** A biblioteca de texto não lê o woff2 variável do site; o app já traz a mesma fonte em TTF. */
const FONTE = {
  familia: 'Archivo ExtraBold',
  arquivo: doApp.resolve('@expo-google-fonts/archivo/800ExtraBold/Archivo_800ExtraBold.ttf'),
};

export const SOCIAL = { largura: 1200, altura: 630 } as const;

/** Vai no EXIF, que só aceita ASCII, para o teste saber se a imagem ficou velha. */
export const textoDaSocial = `${marca.nome} | ${PAGINAS.inicio.h1}`
  .normalize('NFD')
  .replace(/\p{M}/gu, '');

interface Texto {
  readonly conteudo: string;
  readonly tamanho: number;
  readonly altura: number;
  readonly espacamentoEm: number;
  readonly largura: number;
}

const escapar = (texto: string): string =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function renderizarTexto(texto: Texto, familia: string) {
  // O Pango mede o espaço entre letras em 1/1024 de ponto; com 72 dpi, 1 ponto é 1 px.
  const espaco = Math.round(texto.espacamentoEm * texto.tamanho * 1024);
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${cor.textOnHighlight}" letter_spacing="${espaco}" line_height="${texto.altura}">${escapar(texto.conteudo)}</span>`,
      font: `${familia} ${texto.tamanho}`,
      fontfile: FONTE.arquivo,
      width: texto.largura,
      wrap: 'word',
      dpi: 72,
      rgba: true,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, info };
}

/** Falha se o sistema trocar a fonte, em vez de gravar a imagem com outra letra. */
async function escrever(texto: Texto) {
  const certo = await renderizarTexto(texto, FONTE.familia);
  const trocado = await renderizarTexto(texto, 'FonteQueNaoExiste');
  if (certo.data.equals(trocado.data)) throw new Error('A fonte Archivo não foi carregada');
  return certo;
}

export async function desenharSocial(): Promise<Buffer> {
  const margem = tokens.space.semantic.siteInline;
  const nome = await escrever({
    conteudo: marca.nome,
    tamanho: 44,
    altura: 1,
    espacamentoEm: tokens.typography.site.wordmark.letterSpacingEm,
    largura: 660,
  });
  const titulo = await escrever({
    conteudo: PAGINAS.inicio.h1,
    tamanho: 80,
    altura: 0.92,
    espacamentoEm: tokens.typography.site.display.letterSpacingEm,
    largura: 655,
  });
  const simbolo = desenharSimbolo({ lado: 413, ocupa: 1, cor: cor.textOnHighlight });
  return sharp({
    create: {
      width: SOCIAL.largura,
      height: SOCIAL.altura,
      channels: 3,
      background: cor.backgroundHighlight,
    },
  })
    .composite([
      { input: nome.data, left: margem, top: margem },
      { input: titulo.data, left: margem, top: SOCIAL.altura - margem - titulo.info.height },
      { input: Buffer.from(simbolo), left: 727, top: 44 },
    ])
    .withExif({ IFD0: { ImageDescription: textoDaSocial } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Símbolo e nome lado a lado, na proporção do desenho original. É a faixa do README. */
export const MARCA = { largura: 1200, altura: 400 } as const;

export async function desenharMarca(): Promise<Buffer> {
  const lado = 232;
  const espaco = 36;
  const nome = await escrever({
    conteudo: marca.nome,
    tamanho: 168,
    altura: 1,
    espacamentoEm: -0.02,
    largura: 900,
  });
  const inicio = Math.round((MARCA.largura - lado - espaco - nome.info.width) / 2);
  const simbolo = desenharSimbolo({ lado, ocupa: 1, cor: cor.textOnHighlight });
  return sharp({
    create: {
      width: MARCA.largura,
      height: MARCA.altura,
      channels: 3,
      background: cor.backgroundHighlight,
    },
  })
    .composite([
      { input: Buffer.from(simbolo), left: inicio, top: (MARCA.altura - lado) / 2 },
      {
        input: nome.data,
        left: inicio + lado + espaco,
        top: Math.round((MARCA.altura - nome.info.height) / 2),
      },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const png = (svg: string) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 });
const noAmarelo = { cor: cor.textOnHighlight, fundo: cor.backgroundHighlight };

export const favicon = (): string =>
  `${desenharSimbolo({ lado: 32, ocupa: 0.84, ...noAmarelo })}\n`;

/** A App Store recusa ícone com transparência. */
const opaco = (lado: number) =>
  png(desenharSimbolo({ lado, ocupa: 0.73, ...noAmarelo }))
    .removeAlpha()
    .toBuffer();

/** Sem fundo: o sistema ou a tela de abertura pinta o que está atrás. */
const solto = (lado: number, ocupa: number, tinta: string) =>
  png(desenharSimbolo({ lado, ocupa, cor: tinta })).toBuffer();

export const desenharLogo = (): Promise<Buffer> => opaco(512);

/** Nome do arquivo em `apps/mobile/assets/` e como desenhar cada um. */
export const ICONES_DO_APP: Readonly<Record<string, () => Promise<Buffer>>> = {
  'icone.png': () => opaco(1024),
  // Android corta até um círculo de 66/108 do lado; o símbolo inteiro cabe nele.
  'icone-android.png': () => solto(1024, 0.5, cor.textOnHighlight),
  'icone-android-monocromatico.png': () => solto(1024, 0.5, cor.background),
  'aviso-android.png': () => solto(96, 0.92, cor.background),
  'abertura.png': () => solto(1024, 0.92, cor.textOnHighlight),
};
