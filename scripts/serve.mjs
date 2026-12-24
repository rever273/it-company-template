// Serves dist/ the way a production host does: compression, caching and a real 404.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
};
const compressible = new Set(['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt', '.webmanifest']);

export async function serve({ dir = 'dist', port = 4400 } = {}) {
  const root = resolve(dir);
  const cache = new Map();

  async function load(file) {
    if (cache.has(file)) return cache.get(file);
    const ext = extname(file);
    let body = await readFile(file);
    const headers = { 'Content-Type': types[ext] ?? 'application/octet-stream' };
    if (compressible.has(ext)) {
      body = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } });
      headers['Content-Encoding'] = 'br';
    }
    headers['Cache-Control'] = file.includes('_astro')
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, must-revalidate';
    const entry = { body, headers };
    cache.set(file, entry);
    return entry;
  }

  const server = createServer(async (req, res) => {
    let status = 200;
    let file;
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      file = normalize(join(root, path));
      if (!file.startsWith(root)) throw new Error('outside root');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      await stat(file);
    } catch {
      status = 404;
      file = join(root, '404.html');
    }
    try {
      const { body, headers } = await load(file);
      res.writeHead(status, headers).end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(port, ok));
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 4400);
  await serve({ dir: process.argv[3] ?? 'dist', port });
  console.log(`http://localhost:${port}/`);
}
