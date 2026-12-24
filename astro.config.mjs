import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Vercel exposes the production host at build time. On other hosts set
// SITE_URL, and SITE_BASE when the site lives under a subpath.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site =
  process.env.SITE_URL ??
  (vercelHost ? `https://${vercelHost}` : 'http://localhost:4321');

export default defineConfig({
  site,
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  // Without modern targets the minifier folds `animation-timeline` into the
  // `animation` shorthand, and browsers then drop the whole rule.
  vite: { build: { cssTarget: ['chrome120', 'safari17.2', 'firefox121'] } },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/archivo-latin.woff2'],
            weight: '100 900',
            stretch: '62% 125%',
            style: 'normal',
            display: 'swap',
          },
        ],
      },
    },
  ],
});
