// @ts-check
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

// https://astro.build/config
export default defineConfig({
  // Canonical host is the apex domain — it's what Google has indexed for
  // years (the old WordPress site) and Cloudflare already 301s www → apex.
  site: 'https://danalarsen.com',
  // One URL per page, no slash: build about.html (served at /about) rather
  // than about/index.html (which Netlify 301s /about → /about/). Keeps
  // canonicals, sitemap entries and internal links identical.
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      // Form success pages are noindex — keep them out of the sitemap too
      filter: (page) => !page.includes('/thanks'),
    }),
  ],
  vite: {
    build: {
      // Never inline scripts/styles into the HTML — the CSP (Layout.astro)
      // is 'self'-only, so inlined scripts would be blocked
      assetsInlineLimit: 0,
    },
    server: {
      allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.io'],
    },
  },
})
