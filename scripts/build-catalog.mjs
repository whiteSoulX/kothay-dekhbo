// Builds public/data/catalog.json: full movies and natoks that official
// channels (data/channels.json) have uploaded to YouTube for free.
//
// Two modes:
//   - No key: reads each channel's public RSS feed (latest 15 uploads) and
//     checks every video can be embedded through YouTube's oEmbed endpoint.
//   - YOUTUBE_API_KEY set: uses the YouTube Data API to read many more
//     uploads, with real durations, embeddability and region blocks.
//
// Existing items are kept between runs and re-checked, so the catalogue
// grows over time even in no-key mode.
//
// Run: node scripts/build-catalog.mjs   (Node 18+, no dependencies)

import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const CHANNELS_FILE = new URL('data/channels.json', ROOT);
const OUT_FILE = new URL('public/data/catalog.json', ROOT);

const KEY = process.env.YOUTUBE_API_KEY || '';
const API_PAGES = Number(process.env.API_PAGES || 10); // 50 uploads per page
const MAX_ITEMS = 5000;
const RECHECK_AFTER_DAYS = 7;
const UA = 'KothayDekhboCatalog/1.0 (+https://github.com/whiteSoulX/kothay-dekhbo)';

const EXCLUDE =
  /(trailer|teaser|promo|\bclips?\b|scene|\bsongs?\b|গান|music video|lyric|#shorts|\bshorts?\b|behind the scenes?|\bbts\b|making of|interview|reaction|\blive\b|highlights|press conference|reels?\b|status video|funny video|best of)/i;
const MOVIE_WORDS = /(full\s*movie|full\s*film|ফুল\s*মুভি|পূর্ণদৈর্ঘ্য|bangla\s*movie|বাংলা\s*(সিনেমা|ছবি)|dubbed|ডাবিং)/i;
const NATOK_WORDS =
  /(natok|নাটক|drama|telefilm|টেলিফিল্ম|web\s*series|ওয়েব\s*সিরিজ|\bep(isode)?\.?\s*\d+|পর্ব|short\s*film)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, { json = false, tries = 3 } = {}) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      return { status: res.status, body: json ? (res.ok ? await res.json() : null) : await res.text() };
    } catch (err) {
      if (attempt === tries) return { status: 0, body: null, error: err.message };
      await sleep(800 * attempt);
    }
  }
}

async function pool(items, size, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return out;
}

const decode = (s) =>
  String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

function isoDurationToSeconds(iso) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '');
  if (!m) return null;
  return (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 3600 + Number(m[3] || 0) * 60 + Number(m[4] || 0);
}

// "Hawa | হাওয়া | Chanchal | Full Movie" -> { title: "Hawa", titleBn: "হাওয়া" }
const NOISE =
  /\b(watch|new|latest|bangla|bengali|full|hd|4k|movie|film|cinema|natok|drama|telefilm|eid|special|exclusive(?:ly)?|official|premiere|ep(?:isode)?\.?\s*\d+|\d{4})\b/gi;
const NOISE_BN = /(ফুল মুভি|বাংলা সিনেমা|বাংলা ছবি|নতুন নাটক|বাংলা নাটক|ঈদের নাটক|পর্ব\s*[০-৯\d]+)/g;

function cleanPart(part, channelName) {
  if (channelName && part.toLowerCase().includes(channelName.toLowerCase())) return '';
  return part
    .replace(/exclusive(ly)?\s+on\s+.*/i, '')
    .replace(NOISE_BN, '')
    .replace(NOISE, '')
    .replace(/[()[\],:!|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitTitle(raw, channelName) {
  const parts = raw
    .split(/\s*[|｜]\s*|\s+[-–]\s+/)
    .map((p) => cleanPart(p, channelName))
    .filter((p) => p.length >= 2);
  const hasBn = (p) => /[\u0980-\u09FF]/.test(p);
  // Titles are usually "Name | বাংলা নাম | cast…". The first part is the name;
  // the second is kept only when it's the Bangla spelling of a Latin name.
  const title = parts[0] || raw.split('|')[0].trim();
  const titleBn = parts[1] && !hasBn(title) && hasBn(parts[1]) ? parts[1] : null;
  const ep = /\bep(?:isode)?\.?\s*(\d{1,3})\b|পর্ব\s*([০-৯\d]{1,3})/i.exec(raw);
  const episode = ep ? Number(String(ep[1] || ep[2]).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))) : null;
  return { title: title.slice(0, 120), titleBn: titleBn ? titleBn.slice(0, 120) : null, episode };
}

// Decides whether a video belongs in the catalogue, and as what.
function classify(channel, rawTitle, seconds) {
  if (EXCLUDE.test(rawTitle)) return null;
  const looksMovie = MOVIE_WORDS.test(rawTitle);
  const looksNatok = NATOK_WORDS.test(rawTitle);
  if (seconds != null) {
    if (seconds < 18 * 60) return null; // clips, songs, shorts
    if (seconds >= 75 * 60 && (channel.kind === 'movie' || looksMovie)) return 'movie';
    if (seconds <= 4 * 3600) return looksMovie && seconds >= 60 * 60 ? 'movie' : 'natok';
    return null; // live streams and compilations
  }
  if (channel.kind === 'movie') return looksMovie ? 'movie' : null;
  if (looksMovie) return 'movie';
  return looksNatok ? 'natok' : null;
}

function makeItem(channel, v) {
  const kind = classify(channel, v.rawTitle, v.seconds);
  if (!kind) return null;
  const { title, titleBn, episode } = splitTitle(v.rawTitle, channel.name);
  return {
    id: v.id,
    kind,
    title,
    titleBn,
    episode,
    rawTitle: v.rawTitle.slice(0, 200),
    channelId: channel.id,
    channel: channel.name,
    published: v.published || null,
    seconds: v.seconds ?? null,
    views: v.views ?? null,
  };
}

// ---------- no-key mode ----------

async function fromRss(channel) {
  const { status, body } = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`);
  if (status !== 200 || !body) {
    console.warn(`  ${channel.name}: feed failed (${status})`);
    return [];
  }
  const entries = body.split('<entry>').slice(1);
  return entries
    .map((e) => {
      const id = (/<yt:videoId>([\w-]{11})<\/yt:videoId>/.exec(e) || [])[1];
      const rawTitle = decode((/<title>([\s\S]*?)<\/title>/.exec(e) || [])[1] || '');
      const published = (/<published>([^<]+)<\/published>/.exec(e) || [])[1];
      const views = Number((/<media:statistics views="(\d+)"/.exec(e) || [])[1]) || null;
      const isShort = /youtube\.com\/shorts\//.test(e);
      return id && !isShort ? { id, rawTitle, published, views, seconds: null } : null;
    })
    .filter(Boolean);
}

async function embeddable(id) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  const { status } = await get(url);
  if (status === 200) return true;
  if (status === 401 || status === 403 || status === 404 || status === 400) return false;
  return null; // unknown (network); keep previous state
}

// ---------- API mode ----------

const api = (path, params) =>
  get(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key: KEY })}`, { json: true });

async function fromApi(channel) {
  const playlistId = `UU${channel.id.slice(2)}`;
  const ids = [];
  let pageToken = '';
  for (let page = 0; page < API_PAGES; page++) {
    const { body } = await api('playlistItems', {
      part: 'contentDetails',
      playlistId,
      maxResults: '50',
      ...(pageToken ? { pageToken } : {}),
    });
    if (!body) break;
    for (const it of body.items || []) ids.push(it.contentDetails.videoId);
    pageToken = body.nextPageToken;
    if (!pageToken) break;
  }
  const videos = [];
  for (let i = 0; i < ids.length; i += 50) {
    const { body } = await api('videos', {
      part: 'snippet,contentDetails,status,statistics',
      id: ids.slice(i, i + 50).join(','),
    });
    for (const v of body?.items || []) {
      const region = v.contentDetails.regionRestriction || {};
      const blockedInBd = (region.blocked || []).includes('BD') || (region.allowed && !region.allowed.includes('BD'));
      if (!v.status.embeddable || v.status.privacyStatus !== 'public' || blockedInBd) continue;
      if (v.snippet.liveBroadcastContent && v.snippet.liveBroadcastContent !== 'none') continue;
      videos.push({
        id: v.id,
        rawTitle: v.snippet.title,
        published: v.snippet.publishedAt,
        seconds: isoDurationToSeconds(v.contentDetails.duration),
        views: Number(v.statistics?.viewCount) || null,
        checked: true,
      });
    }
  }
  return videos;
}

// ---------- main ----------

async function main() {
  const { channels } = JSON.parse(await readFile(CHANNELS_FILE, 'utf8'));
  let previous = { items: [] };
  try {
    previous = JSON.parse(await readFile(OUT_FILE, 'utf8'));
  } catch {
    /* first run */
  }
  const byId = new Map((previous.items || []).map((it) => [it.id, it]));
  const now = new Date().toISOString();
  const allowedChannels = new Set(channels.map((c) => c.id));
  const mode = KEY ? 'api' : 'rss';
  console.log(`Mode: ${mode}. Channels: ${channels.length}. Existing items: ${byId.size}`);

  for (const channel of channels) {
    const raw = KEY ? await fromApi(channel) : await fromRss(channel);
    let added = 0;
    for (const v of raw) {
      const item = makeItem(channel, v);
      if (!item) continue;
      const old = byId.get(item.id);
      byId.set(item.id, {
        ...old,
        ...item,
        seconds: item.seconds ?? old?.seconds ?? null,
        checkedAt: v.checked ? now : old?.checkedAt || null,
        firstSeen: old?.firstSeen || now,
      });
      if (!old) added++;
    }
    console.log(`  ${channel.name}: ${raw.length} uploads read, ${added} new`);
  }

  // Drop items from channels no longer on the list.
  for (const [id, it] of byId) if (!allowedChannels.has(it.channelId)) byId.delete(id);

  // Check embeddability for anything not checked in the last week.
  const stale = [...byId.values()].filter(
    (it) => !it.checkedAt || Date.now() - Date.parse(it.checkedAt) > RECHECK_AFTER_DAYS * 864e5,
  );
  console.log(`Checking ${stale.length} videos can still be embedded…`);
  await pool(stale, 8, async (it) => {
    const ok = await embeddable(it.id);
    if (ok === false) byId.delete(it.id);
    else if (ok === true) it.checkedAt = now;
  });

  const items = [...byId.values()]
    .filter((it) => it.checkedAt)
    .sort((a, b) => String(b.published).localeCompare(String(a.published)))
    .slice(0, MAX_ITEMS);

  const catalog = {
    updated: now,
    source: mode,
    channels: channels.map(({ id, name, owner, handle }) => ({ id, name, owner, handle })),
    items,
  };
  await writeFile(OUT_FILE, `${JSON.stringify(catalog)}\n`);
  const counts = items.reduce((acc, it) => ((acc[it.kind] = (acc[it.kind] || 0) + 1), acc), {});
  console.log(`Wrote ${items.length} items`, counts);
}

export { classify, splitTitle, main };

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) main().catch((err) => {
  console.error(err);
  process.exit(1);
});
