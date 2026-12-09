// Vercel serverless function: GET /api/tmdb?path=<tmdb path>&<params>
import { proxyTmdb, ProxyError, isDemo } from '../lib/tmdb.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('allow', 'GET');
    return res.status(405).json({ error: 'Use GET.' });
  }
  const url = new URL(req.url, 'http://localhost');
  try {
    const { body, cacheSeconds } = await proxyTmdb(url.searchParams, process.env);
    res.setHeader('content-type', 'application/json; charset=utf-8');
    if (isDemo(process.env)) res.setHeader('x-demo-data', '1');
    // Cache at Vercel's edge so repeat searches don't hit TMDB again.
    res.setHeader(
      'cache-control',
      cacheSeconds ? `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400` : 'no-store',
    );
    return res.status(200).send(body);
  } catch (err) {
    const status = err instanceof ProxyError ? err.status : 500;
    return res.status(status).json({ error: err instanceof ProxyError ? err.message : 'Unexpected server error.' });
  }
}
