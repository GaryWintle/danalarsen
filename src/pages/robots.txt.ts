import type { APIRoute } from 'astro'

// Generated from `site` in astro.config.mjs so the sitemap URL can never
// drift from the canonical host again.
export const GET: APIRoute = ({ site }) => {
  const sitemapURL = new URL('sitemap-index.xml', site)
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${sitemapURL.href}\n`,
  )
}
