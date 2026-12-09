// Local development server with zero dependencies.
//   npm run dev     -> uses TMDB_READ_TOKEN / TMDB_API_KEY from .env
//   npm run demo    -> fictional demo data, no key needed
// It also works as a production server on any VPS (Node 18+).

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proxyTmdb, ProxyError, isDemo } from './lib/tmdb.js';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

// Minimal .env loader (KEY=value lines), so no dotenv dependency is needed.
const envFile = fileURLToPath(new URL('./.env', import.meta.url));
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/api/tmdb') {
    try {
      const { body } = await proxyTmdb(url.searchParams, process.env);
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        ...(isDemo(process.env) ? { 'x-demo-data': '1' } : {}),
      });
      return res.end(body);
    } catch (err) {
      const status = err instanceof ProxyError ? err.status : 500;
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: err.message }));
    }
  }

  let filePath = normalize(join(ROOT, decodeURIComponent(url.pathname)));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = join(filePath, 'index.html');
  } catch {
    filePath = join(ROOT, 'index.html'); // single-page fallback
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { 'content-type': TYPES[extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  const mode = isDemo(process.env) ? 'demo data (no TMDB key set)' : 'live TMDB data';
  console.log(`Kothay Dekhbo running at http://localhost:${PORT} (${mode})`);
});
