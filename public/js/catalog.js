// Free-to-watch catalogue: full movies and natoks uploaded by their owners'
// official YouTube channels. Built by scripts/build-catalog.mjs.

let loading = null;

export function loadCatalog() {
  if (!loading) {
    loading = fetch('/data/catalog.json')
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .catch(() => ({ items: [] }))
      .then((data) => {
        const items = (data.items || []).map((it) => ({ ...it, _hay: normalize(`${it.rawTitle} ${it.titleBn || ''} ${it.channel}`) }));
        return { ...data, items, byId: new Map(items.map((it) => [it.id, it])) };
      });
  }
  return loading;
}

export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// All query words must appear. Title matches rank above cast/channel matches.
export function searchCatalog(catalog, query, limit = 24) {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(' ');
  const scored = [];
  for (const it of catalog.items) {
    if (!words.every((w) => it._hay.includes(w))) continue;
    const title = normalize(`${it.title} ${it.titleBn || ''}`);
    let score = 0;
    if (title === q) score += 100;
    else if (title.startsWith(q)) score += 50;
    else if (words.every((w) => title.includes(w))) score += 25;
    if (it.kind === 'movie') score += 5;
    score += Math.log10((it.views || 0) + 1);
    scored.push([score, it]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, it]) => it);
}

// Finds an official free upload of a TMDB movie by exact title.
export function findMovie(catalog, movie) {
  const names = [movie.title, movie.original_title].map(normalize).filter((n) => n.length >= 3);
  if (!names.length) return null;
  const year = Number((movie.release_date || '').slice(0, 4)) || null;
  const matches = catalog.items.filter(
    (it) =>
      it.kind === 'movie' &&
      (it.names || [it.title, it.titleBn]).filter(Boolean).some((n) => names.includes(normalize(n))),
  );
  if (!matches.length) return null;
  // Prefer an upload whose title mentions the release year, then the most watched.
  return (
    (year && matches.find((it) => it.rawTitle.includes(String(year)))) ||
    matches.sort((a, b) => (b.views || 0) - (a.views || 0))[0]
  );
}

export function byKind(catalog, kind, limit = 18, lang = null) {
  return catalog.items.filter((it) => it.kind === kind && (!lang || (it.lang || 'bn') === lang)).slice(0, limit);
}

export function fromChannel(catalog, channelId, exceptId, limit = 12) {
  return catalog.items.filter((it) => it.channelId === channelId && it.id !== exceptId).slice(0, limit);
}

export function formatDuration(seconds) {
  if (!seconds) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}
