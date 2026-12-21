/**
 * servir-dist.mjs — sirve dist/ en local como lo hará Netlify, para revisar la web generada.
 *   npm run servir   →   http://localhost:5530
 * /portafolio → portafolio.html · /en → en.html · lo que no existe → 404.html (con estado 404).
 * Solo para pruebas en este ordenador.
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.env.PORT) || 5530;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json',
};

const isFile = async (p) => (await stat(p).catch(() => null))?.isFile() ?? false;

http
  .createServer(async (req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/+$/, '') || '/';
    const safe = path.normalize(url).replace(/^(\.\.[/\\])+/, '');
    const candidates = url === '/' ? ['index.html'] : [safe, `${safe}.html`];
    for (const c of candidates) {
      const file = path.join(DIST, c);
      if (file.startsWith(DIST) && (await isFile(file))) {
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
        return createReadStream(file).pipe(res);
      }
    }
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    createReadStream(path.join(DIST, '404.html')).pipe(res);
  })
  .listen(PORT, () => console.log(`[servir-dist] http://localhost:${PORT}`));
