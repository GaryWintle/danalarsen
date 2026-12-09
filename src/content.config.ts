import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { load } from 'js-yaml'

const news = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/news' }),
  schema: z.object({
    newsImage: z.string().optional(),
    newsHeadline: z.string(),
    newsSource: z.string(),
    newsDate: z.string(),
    href: z.string(),
  }),
})

const columns = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/columns' }),
  schema: z.object({
    headline: z.string(),
    source: z.string(),
    date: z.string(),
    href: z.string(),
  }),
})

// About-page career timeline. One YAML file holding an ordered list (the CMS
// edits it as a drag-to-reorder list). Each era's anchor id is generated from
// its title, so editors never manage ids.
const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const eras = defineCollection({
  loader: file('src/content/about/eras.yaml', {
    parser: (text) => {
      const { eras = [] } = (load(text) ?? {}) as {
        eras?: Record<string, unknown>[]
      }
      const seen = new Map<string, number>()
      return eras.map((era, order) => {
        const base = slugify(String(era.title ?? '')) || `era-${order + 1}`
        const count = seen.get(base) ?? 0
        seen.set(base, count + 1)
        const id = count ? `${base}-${count + 1}` : base
        return { ...era, id, order }
      })
    },
  }),
  schema: ({ image }) =>
    z
      .object({
        order: z.number(),
        title: z.string(),
        label: z.string().optional(),
        years: z.coerce.string(),
        ghost: z.coerce.string().optional(),
        image: image().optional(),
        imageAlt: z.string().optional(),
        body: z.string(),
      })
      // Alt text is required whenever there is a photo
      .refine((era) => !era.image || !!era.imageAlt?.trim(), {
        message: 'Each era photo needs a description (imageAlt)',
        path: ['imageAlt'],
      }),
})

export const collections = { news, columns, eras }
