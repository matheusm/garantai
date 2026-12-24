import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Guias em `src/content/guias/<endereço>.md`. Título, descrição e H1 ficam em `lib/paginas.ts`.
 * O build falha se faltar resumo, fonte ou data.
 */
const guias = defineCollection({
  loader: glob({ base: './src/content/guias', pattern: '*.md' }),
  schema: z
    .object({
      /** Resposta em até três frases, mostrada antes de tudo. */
      resumo: z.string().min(40).max(400),
      publicadoEm: z.coerce.date(),
      /** Só muda com alteração relevante no texto. */
      revisadoEm: z.coerce.date(),
      fontes: z
        .array(
          z.object({
            nome: z.string().min(3),
            url: z.url({ protocol: /^https$/ }),
            consultadaEm: z.coerce.date(),
          }),
        )
        .min(1),
    })
    .refine(({ publicadoEm, revisadoEm }) => revisadoEm >= publicadoEm, {
      message: 'revisadoEm não pode vir antes de publicadoEm',
    }),
});

export const collections = { guias };
