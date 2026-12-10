// Shared TMDB proxy logic, used by the Vercel function (api/tmdb.js)
// and the local dev server (server.js).
//
// The browser never sees your TMDB credentials. It calls
//   /api/tmdb?path=search/movie&query=hawa
// and this module forwards only whitelisted paths and parameters.

import { mockResponse } from './mock.js';

const TMDB_BASE = 'https://api.themoviedb.org/3/';

// Only these TMDB endpoints can be reached through the proxy.
const PATH_RULES = [
  { re: /^search\/movie$/, cache: 60 * 60 },
  { re: /^trending\/movie\/(day|week)$/, cache: 6 * 60 * 60 },
  { re: /^discover\/movie$/, cache: 6 * 60 * 60 },
  { re: /^movie\/\d{1,9}$/, cache: 12 * 60 * 60 },
  { re: /^movie\/\d{1,9}\/watch\/providers$/, cache: 12 * 60 * 60 },
];

const ALLOWED_PARAMS = new Set([
  'query',
  'page',
  'language',
  'region',
  'year',
  'primary_release_year',
  'sort_by',
  'with_original_language',
  'with_origin_country',
  'vote_count.gte',
  'with_genres',
  'primary_release_date.lte',
  'append_to_response',
]);

const ALLOWED_APPEND = new Set(['videos', 'watch/providers', 'release_dates', 'credits']);

export const isDemo = (env) => env.MOCK === '1' || (!env.TMDB_READ_TOKEN && !env.TMDB_API_KEY);

export class ProxyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cleanParams(searchParams) {
  const out = new URLSearchParams();
  for (const [key, raw] of searchParams) {
    if (key === 'path' || !ALLOWED_PARAMS.has(key)) continue;
    const value = String(raw).slice(0, 200);
    if (key === 'append_to_response') {
      const parts = value.split(',').filter((p) => ALLOWED_APPEND.has(p));
      if (parts.length) out.set(key, parts.join(','));
      continue;
    }
    if (key === 'page' && !/^\d{1,3}$/.test(value)) continue;
    out.set(key, value);
  }
  out.set('include_adult', 'false');
  return out;
}

/**
 * @param {URLSearchParams} searchParams incoming query string (must include `path`)
 * @param {Record<string,string|undefined>} env process.env
 * @returns {Promise<{status:number, body:string, cacheSeconds:number}>}
 */
export async function proxyTmdb(searchParams, env) {
  const path = (searchParams.get('path') || '').replace(/^\/+/, '');
  const rule = PATH_RULES.find((r) => r.re.test(path));
  if (!rule) throw new ProxyError(400, 'This path is not allowed.');

  const params = cleanParams(searchParams);

  // Demo data when asked for, or when no TMDB key is configured yet,
  // so a fresh deploy works before the key is added.
  if (isDemo(env)) {
    const data = mockResponse(path, params);
    return { status: 200, body: JSON.stringify(data), cacheSeconds: 0 };
  }

  const headers = { accept: 'application/json' };
  if (env.TMDB_READ_TOKEN) {
    headers.authorization = `Bearer ${env.TMDB_READ_TOKEN}`;
  } else {
    params.set('api_key', env.TMDB_API_KEY);
  }

  const url = `${TMDB_BASE}${path}?${params.toString()}`;
  let res;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ProxyError(504, 'TMDB did not respond in time.');
  }
  const body = await res.text();
  if (!res.ok) {
    // Pass through 404 (unknown movie id); hide other upstream details.
    const status = res.status === 404 ? 404 : 502;
    throw new ProxyError(status, status === 404 ? 'Movie not found.' : 'TMDB returned an error.');
  }
  return { status: 200, body, cacheSeconds: rule.cache };
}
