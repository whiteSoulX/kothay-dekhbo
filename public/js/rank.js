// Decides the best legal place to watch a movie in Bangladesh.
//
// 1. "Confirmed" offers come from JustWatch's Bangladesh data (via TMDB).
//    Free and ad-supported offers rank above subscriptions, then rentals.
// 2. When a film has no Bangladesh data, we suggest platforms to search,
//    ranked by how well they fit the film (Bangla from Bangladesh, Kolkata
//    Bangla, Indian, international) and then by cost, free first.
// 3. When JustWatch has Bangladesh data, platforms it tracks (Netflix, Prime
//    Video and so on) are only shown if listed. Local platforms it doesn't
//    track are still suggested.
// 4. If India has data and Bangladesh doesn't, those platforms are pushed up,
//    since many share a catalogue across the region.

import { PLATFORMS, platformFor } from './platforms.js';

const TYPE_ORDER = ['free', 'ads', 'flatrate', 'rent', 'buy'];
const TYPE_RANK = { free: 0, ads: 0, flatrate: 2, rent: 3, buy: 4 };
const COST_RANK = { free: 0, freemium: 1, subscription: 2, rent: 3 };
const INDIAN_LANGS = new Set(['hi', 'ta', 'te', 'ml', 'kn', 'mr', 'pa', 'gu', 'ur']);

export function audienceOf(movie) {
  const countries = [
    ...(movie.production_countries || []).map((c) => c.iso_3166_1),
    ...(movie.origin_country || []),
  ];
  if (movie.original_language === 'bn') {
    return countries.includes('IN') && !countries.includes('BD') ? 'bn-in' : 'bn-bd';
  }
  if (INDIAN_LANGS.has(movie.original_language)) return 'in';
  return 'global';
}

// Flattens one region's JustWatch data into a list of offers, best type per platform.
function offersIn(regionData) {
  const byKey = new Map();
  for (const type of TYPE_ORDER) {
    for (const prov of regionData?.[type] || []) {
      const platform = platformFor(prov.provider_name);
      const key = platform ? platform.id : `tmdb-${prov.provider_id}`;
      if (!byKey.has(key)) byKey.set(key, { platform, providerName: prov.provider_name, type });
    }
  }
  return [...byKey.values()];
}

// 0 = best fit. Platforms that don't list this audience get 5.
function fit(platform, audience) {
  const i = platform.audience.indexOf(audience);
  return i === -1 ? 5 : i;
}

export function rankOptions(movie, providers = {}) {
  const audience = audienceOf(movie);
  const bd = providers.BD;
  const india = providers.IN;

  const confirmed = bd
    ? offersIn(bd).sort(
        (a, b) =>
          TYPE_RANK[a.type] - TYPE_RANK[b.type] ||
          (a.platform ? fit(a.platform, audience) : 5) - (b.platform ? fit(b.platform, audience) : 5),
      )
    : [];
  const confirmedIds = new Set(confirmed.map((o) => o.platform?.id).filter(Boolean));

  const indiaHints = !bd && india ? offersIn(india).filter((o) => TYPE_RANK[o.type] <= 2) : [];
  const hintedIds = new Set(indiaHints.map((o) => o.platform?.id).filter(Boolean));

  const suggestions = PLATFORMS.filter((p) => !confirmedIds.has(p.id))
    // JustWatch already tracks these in Bangladesh; if it has data and didn't list them, they don't have it.
    .filter((p) => !(bd && p.trackedByJustWatch))
    .map((platform) => {
      const hinted = hintedIds.has(platform.id);
      const f = fit(platform, audience);
      if (f === 5 && !hinted) return null; // not a fit for this film
      const score = f * 2 + COST_RANK[platform.cost] - (hinted ? 6 : 0);
      return { platform, hinted, score };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score);

  // An international film with no streaming data in any country is probably
  // not streaming anywhere, so we don't name a "best" guess for it.
  const noDataAnywhere = Object.keys(providers).length === 0;
  let best = null;
  if (confirmed.length) best = { ...confirmed[0], confirmed: true };
  else if (suggestions.length && !(noDataAnywhere && audience === 'global')) best = { ...suggestions[0], confirmed: false };

  return {
    audience,
    hasBangladeshData: Boolean(bd),
    best,
    freeConfirmed: confirmed.filter((offer) => offer.type === 'free' || offer.type === 'ads'),
    confirmed: best?.confirmed ? confirmed.slice(1) : confirmed,
    suggestions: best && !best.confirmed ? suggestions.slice(1) : suggestions,
    indiaHints,
  };
}
