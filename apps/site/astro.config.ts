import { urlDoSite } from '@app/marca';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import { comRevisao, lerRevisoes } from './src/lib/sitemap';

const revisoes = lerRevisoes();

export default defineConfig({
  site: urlDoSite,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({ serialize: (item) => comRevisao(item, revisoes) })],
  // O realce de código usa estilo em atributo, que a CSP bloqueia. O site não mostra código.
  markdown: { syntaxHighlight: false },
  // A fonte sai do próprio site, sem chamada a terceiros.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Archivo',
      cssVariable: '--fonte-archivo',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '100 900',
            style: 'normal',
            src: ['@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2'],
          },
        ],
      },
    },
  ],
  security: {
    // `connect-src 'none'` garante no navegador o que a página promete: nada do que a pessoa digita
    // sai daqui. Estilo em atributo (`style="..."`) é bloqueado; use classe.
    csp: {
      directives: [
        "default-src 'self'",
        "connect-src 'none'",
        "img-src 'self' data:",
        "font-src 'self'",
        "form-action 'none'",
        "base-uri 'none'",
        "object-src 'none'",
      ],
    },
  },
});
