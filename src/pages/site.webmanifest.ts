import type { APIRoute } from 'astro';
import { site } from '@/data/site';
import { url } from '@/lib/url';

export const GET: APIRoute = () =>
  Response.json({
    name: `${site.name}: ${site.tagline}`,
    short_name: site.name,
    description: site.description,
    lang: 'en-AU',
    start_url: url('/'),
    scope: url('/'),
    display: 'browser',
    background_color: '#0b1412',
    theme_color: '#0b1412',
    icons: [
      { src: url('/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: url('/icon-512.png'), sizes: '512x512', type: 'image/png' },
      { src: url('/favicon.svg'), sizes: 'any', type: 'image/svg+xml' },
    ],
  });
