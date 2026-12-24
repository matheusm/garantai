/** Desenha a imagem social, o logo e os ícones do app a partir da marca e dos tokens. */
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
  const etiqueta = desenharSimbolo({
    lado: 480,
    ocupa: 1,
    etiqueta: cor.backgroundInverse,
    sinal: cor.backgroundHighlight,
  });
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
      { input: Buffer.from(etiqueta), left: 727, top: 75 },
    ])
    .withExif({ IFD0: { ImageDescription: textoDaSocial } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const png = (svg: string) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 });
const naTinta = {
  etiqueta: cor.backgroundHighlight,
  sinal: cor.backgroundInverse,
  fundo: cor.backgroundInverse,
};
const recortada = { etiqueta: cor.background };

export const favicon = (): string => `${desenharSimbolo({ lado: 32, ocupa: 0.84, ...naTinta })}\n`;

/** A App Store recusa ícone com transparência. */
const opaco = (lado: number) =>
  png(desenharSimbolo({ lado, ocupa: 0.66, ...naTinta }))
    .removeAlpha()
    .toBuffer();

export const desenharLogo = (): Promise<Buffer> => opaco(512);

/** Nome do arquivo em `apps/mobile/assets/` e como desenhar cada um. */
export const ICONES_DO_APP: Readonly<Record<string, () => Promise<Buffer>>> = {
  'icone.png': () => opaco(1024),
  // Android corta até um círculo de 66/108 do lado; a etiqueta inteira cabe nele.
  'icone-android.png': () =>
    png(
      desenharSimbolo({
        lado: 1024,
        ocupa: 0.48,
        etiqueta: cor.backgroundHighlight,
        sinal: cor.backgroundInverse,
      }),
    ).toBuffer(),
  'icone-android-monocromatico.png': () =>
    png(desenharSimbolo({ lado: 1024, ocupa: 0.48, ...recortada })).toBuffer(),
  'aviso-android.png': () =>
    png(desenharSimbolo({ lado: 96, ocupa: 0.84, ...recortada })).toBuffer(),
  'abertura.png': () =>
    png(
      desenharSimbolo({
        lado: 1024,
        ocupa: 0.8,
        etiqueta: cor.backgroundInverse,
        sinal: cor.backgroundHighlight,
      }),
    ).toBuffer(),
};
