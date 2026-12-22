import { t, num, getLang, setLang, languageName } from './i18n.js';
import { rankOptions } from './rank.js';
import { searchUrl, streamingUrl, STREAMING_SITE } from './platforms.js';
import { loadCatalog, searchCatalog, findMovie, byKind, fromChannel, formatDuration } from './catalog.js';
import { REGIONS, GENRES, HOME_REGIONS, regionById, discoverParams } from './sections.js';
import { loadDirectory, renderDirectory, matchDirectory } from './directory.js';
import { savedList, isSaved, toggleSaved, recentList, addRecent, clearRecent, toggleSource, savedTheme, saveTheme } from './store.js';

const IMG = 'https://image.tmdb.org/t/p/';
const YT_THUMB = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const YT_ID = /^[\w-]{11}$/;
const DETAIL = { append_to_response: 'videos,watch/providers,credits', language: 'en-US' };
const $ = (sel, root = document) => root.querySelector(sel);

const view = $('#view');
const hero = $('#hero');
const form = $('#search-form');
const input = $('#q');
const cache = new Map();

let renderToken = 0;
let typingTimer = 0;
let appNavigations = 0;
let toastTimer = 0;
let lastMovie = null;
let currentVideo = null;
let dirTimer = 0;

// ---------- helpers ----------

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const yearOf = (m) => (m.release_date || '').slice(0, 4);

function hash(str) {
  let h = 0;
  for (const ch of String(str)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

function listJoin(items) {
  try {
    return new Intl.ListFormat(getLang(), { type: 'conjunction' }).format(items);
  } catch {
    return items.join(', ');
  }
}

async function api(path, params = {}) {
  const qs = new URLSearchParams({ path, ...params }).toString();
  if (cache.has(qs)) return cache.get(qs);
  const request = fetch(`/api/tmdb?${qs}`).then(async (res) => {
    if (res.headers.get('x-demo-data') === '1') showDemoBanner();
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  });
  cache.set(qs, request);
  request.catch(() => cache.delete(qs));
  return request;
}

// ---------- routing ----------

function currentRoute() {
  const url = new URL(location.href);
  const movie = url.pathname.match(/^\/movie\/(\d{1,9})/);
  if (movie) return { name: 'movie', id: movie[1] };
  const watch = url.pathname.match(/^\/watch\/([\w-]{11})/);
  if (watch) return { name: 'watch', id: watch[1] };
  if (url.pathname === '/free') {
    return { name: 'free', filter: url.searchParams.get('filter'), q: url.searchParams.get('q') || '' };
  }
  const channel = url.pathname.match(/^\/channel\/(UC[\w-]{22})/);
  if (channel) return { name: 'channel', id: channel[1] };
  if (url.pathname === '/saved') return { name: 'saved' };
  if (url.pathname === '/browse') {
    return {
      name: 'browse',
      region: url.searchParams.get('region') || 'world',
      genre: Number(url.searchParams.get('genre')) || null,
    };
  }
  const q = (url.searchParams.get('q') || '').trim();
  if (q) return { name: 'search', q, freeOnly: url.searchParams.get('free') === '1' };
  return { name: 'home' };
}

function go(href, { replace = false } = {}) {
  if (href !== location.pathname + location.search) {
    if (replace) history.replaceState({ app: true }, '', href);
    else {
      history.pushState({ app: true }, '', href);
      appNavigations += 1;
    }
  }
  render();
  if (!replace) window.scrollTo(0, 0);
}

async function render() {
  const token = ++renderToken;
  const route = currentRoute();
  document.body.dataset.view = route.name;
  hero.classList.toggle('hero--compact', route.name !== 'home');
  if (document.activeElement !== input) input.value = route.name === 'search' ? route.q : '';

  try {
    if (route.name === 'home') await renderHome(token);
    else if (route.name === 'search') await renderSearch(route.q, token, route.freeOnly);
    else if (route.name === 'free') await renderFree(route, token);
    else if (route.name === 'channel') await renderChannel(route.id, token);
    else if (route.name === 'saved') await renderSaved(token);
    else if (route.name === 'watch') await renderWatch(route.id, token);
    else if (route.name === 'browse') await renderBrowse(route, token);
    else await renderMovie(route.id, token);
  } catch (err) {
    if (token === renderToken) renderError(err);
  }
}

const isStale = (token) => token !== renderToken;

// ---------- pieces ----------

function poster(m, size) {
  if (m.poster_path) {
    return `<span class="poster"><img src="${IMG}${size}${esc(m.poster_path)}" alt="" loading="lazy" decoding="async" width="342" height="513"></span>`;
  }
  return `<span class="poster poster--blank poster--v${hash(m.title) % 6}" aria-hidden="true"><span>${esc(m.title)}</span></span>`;
}

function card(m) {
  const year = yearOf(m);
  return `<li><a class="card" href="/movie/${m.id}" data-nav data-movie="${m.id}">
    ${poster(m, 'w342')}
    <span class="card-title">${esc(m.title)}</span>
    <span class="card-meta">${year ? `<span>${num(year)}</span>` : ''}<span>${esc(languageName(m.original_language))}</span></span>
    <span class="card-people"></span>
  </a></li>`;
}

// ---------- cast and crew ----------

function people(credits) {
  const crew = credits?.crew || [];
  const unique = (list) => [...new Set(list)];
  const directors = unique(crew.filter((c) => c.job === 'Director').map((c) => c.name));
  const writers = unique(
    crew
      .filter((c) => c.department === 'Writing' && ['Screenplay', 'Writer', 'Story', 'Novel', 'Author', 'Characters', 'Original Story'].includes(c.job))
      .map((c) => c.name),
  );
  const cast = (credits?.cast || []).slice().sort((a, b) => a.order - b.order);
  return { directors, writers, cast };
}

// Fills in director and stars on poster cards as they scroll into view.
const peopleCache = new Map();
let peopleQueue = Promise.resolve();
const cardObserver =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            cardObserver.unobserve(entry.target);
            fillPeople(entry.target);
          }
        },
        { rootMargin: '200px' },
      )
    : null;

function fillPeople(cardEl) {
  const id = cardEl.dataset.movie;
  const slot = cardEl.querySelector('.card-people');
  if (!id || !slot) return;
  if (!peopleCache.has(id)) {
    // One request at a time keeps the API calls gentle on slow connections.
    peopleCache.set(id, (peopleQueue = peopleQueue.then(() => api(`movie/${id}`, DETAIL)).catch(() => null)));
  }
  peopleCache.get(id).then((m) => {
    if (!m || !slot.isConnected) return;
    const { directors, cast } = people(m.credits);
    const stars = cast.slice(0, 2).map((c) => c.name);
    const parts = [];
    if (directors.length) parts.push(t('dirShort', { names: directors.slice(0, 1).join('') }));
    if (stars.length) parts.push(stars.join(', '));
    slot.textContent = parts.join('. ');
  });
}

function watchCards() {
  if (!cardObserver) return;
  for (const el of view.querySelectorAll('.card[data-movie]')) cardObserver.observe(el);
}

const skeletons = (n) => Array.from({ length: n }, () => '<li><span class="card card--skeleton"><span class="poster"></span></span></li>').join('');

function rail(id, title, items, moreHref = '') {
  if (items && !items.length) return '';
  return `<section class="rail" aria-labelledby="rail-${id}">
    <div class="rail-head">
      <h2 class="section-title" id="rail-${id}">${esc(title)}</h2>
      ${moreHref ? `<a class="rail-more" href="${moreHref}" data-nav>${esc(t('seeAll'))}</a>` : ''}
    </div>
    <ol class="rail-list"${items ? '' : ' aria-busy="true"'}>${items ? items.slice(0, 18).map(card).join('') : skeletons(8)}</ol>
  </section>`;
}

function videoCard(it) {
  const label = it.episode ? t('episodeOf', { title: it.title, n: num(it.episode) }) : it.title;
  return `<li><a class="vcard" href="/watch/${esc(it.id)}" data-nav>
    <span class="thumb"><img src="${YT_THUMB(esc(it.id))}" alt="" loading="lazy" decoding="async" width="480" height="360">${
      it.seconds ? `<span class="duration">${esc(num(formatDuration(it.seconds)))}</span>` : ''
    }</span>
    <span class="vcard-title"${it.titleBn ? '' : /[\u0980-\u09FF]/.test(label) ? ' lang="bn"' : ''}>${esc(label)}</span>
    <span class="vcard-meta">${esc(it.channel)}</span>
  </a></li>`;
}

function videoRail(id, title, items, note = '') {
  if (!items || !items.length) return '';
  return `<section class="rail rail--video" aria-labelledby="rail-${id}">
    <h2 class="section-title" id="rail-${id}">${esc(title)}</h2>
    ${note ? `<p class="rail-note">${esc(note)}</p>` : ''}
    <ol class="rail-list">${items.map(videoCard).join('')}</ol>
  </section>`;
}

function watchTicket(it) {
  return `<div class="ticket ticket--watch">
    <div class="ticket-main">
      <p class="ticket-kicker">${esc(t('watchHereKicker'))}</p>
      <p class="ticket-platform">${esc(t('watchHereName'))}</p>
      <p class="ticket-note">${esc(t('watchHereNote', { channel: it.channel }))}</p>
      <a class="ticket-cta" href="/watch/${esc(it.id)}" data-nav>${esc(t('playNow'))}</a>
    </div>
    <div class="ticket-stub"><span class="ticket-cost">${esc(t('cost.free'))}</span></div>
  </div>`;
}

function linkFor(offer, title) {
  if (offer.platform) return searchUrl(offer.platform, title);
  return `https://www.google.com/search?q=${encodeURIComponent(`${offer.providerName} ${title}`)}`;
}

function ticket(best, title) {
  if (!best) return `<div class="ticket-empty"><p>${esc(t('noOptions'))}</p></div>`;
  const name = best.platform ? best.platform.name : best.providerName;
  const cost = best.confirmed ? best.type : best.platform.cost;
  const detail = best.platform ? best.platform.note[getLang()] : '';
  return `<div class="ticket${best.confirmed ? ' ticket--confirmed' : ' ticket--guess'}">
    <div class="ticket-main">
      <p class="ticket-kicker">${esc(t(best.confirmed ? 'bestConfirmed' : 'bestGuess'))}</p>
      <p class="ticket-platform">${esc(name)}</p>
      <p class="ticket-note">${esc(t(best.confirmed ? 'confirmedNote' : 'guessNote'))}</p>
      ${detail ? `<p class="ticket-detail">${esc(detail)}</p>` : ''}
      <a class="ticket-cta" href="${esc(linkFor(best, title))}" target="_blank" rel="noopener noreferrer">${esc(t('findOn', { name }))}</a>
    </div>
    <div class="ticket-stub"><span class="ticket-cost">${esc(t(`cost.${cost}`))}</span></div>
  </div>`;
}

function optionRow(offer, title, cost) {
  const name = offer.platform ? offer.platform.name : offer.providerName;
  const note = offer.platform ? offer.platform.note[getLang()] : '';
  return `<li class="option">
    <div class="option-head">
      <span class="option-name">${esc(name)}</span>
      <span class="cost cost--${esc(cost)}">${esc(t(`cost.${cost}`))}</span>
    </div>
    ${note ? `<p class="option-note">${esc(note)}</p>` : ''}
    <a class="option-link" href="${esc(linkFor(offer, title))}" target="_blank" rel="noopener noreferrer">${esc(t('findOn', { name }))}</a>
  </li>`;
}

function freeOptionRow(offer, title, movieId) {
  const name = offer.platform ? offer.platform.name : offer.providerName;
  const watchPage = `https://www.themoviedb.org/movie/${encodeURIComponent(movieId)}/watch?locale=BD`;
  const href = !offer.platform || offer.platform.id === 'youtube' ? watchPage : searchUrl(offer.platform, title);
  return `<li class="option">
    <div class="option-head">
      <span class="option-name">${esc(name)}</span>
      <span class="cost cost--${esc(offer.type)}">${esc(t(`cost.${offer.type}`))}</span>
    </div>
    <p class="option-note">${esc(t('freeOfferConfirmed'))}</p>
    <a class="option-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t('findOn', { name }))}</a>
  </li>`;
}

function freeOptionsPanel(movieId, title, offers, freeHere, hasAlternatives) {
  const officialUpload = freeHere
    ? `<li class="option">
        <div class="option-head">
          <span class="option-name">${esc(t('watchHereName'))} · ${esc(freeHere.channel)}</span>
          <span class="cost cost--free">${esc(t('cost.free'))}</span>
        </div>
        <p class="option-note">${esc(t('officialUpload', { channel: freeHere.channel }))}</p>
        <a class="option-link" href="/watch/${esc(freeHere.id)}" data-nav>${esc(t('playNow'))}</a>
      </li>`
    : '';
  const listedOffers = offers.map((offer) => freeOptionRow(offer, title, movieId)).join('');
  const empty = !freeHere && !offers.length
    ? `<p class="free-watch-empty">${esc(t('noConfirmedFreeOptions'))}${
        hasAlternatives ? ` <a href="#movie-free-alternatives">${esc(t('seeFreeAlternatives'))}</a>` : ''
      }</p>`
    : '';
  return `<section class="free-watch-panel" id="free-options-${esc(movieId)}" aria-labelledby="free-options-heading-${esc(movieId)}" hidden>
    <h2 class="section-title" id="free-options-heading-${esc(movieId)}">${esc(t('freeOptionsHeading'))}</h2>
    <p class="free-watch-note">${esc(t('freeOptionsNote'))}</p>
    ${officialUpload || listedOffers ? `<ul class="option-list">${officialUpload}${listedOffers}</ul>` : empty}
  </section>`;
}

function options(ranked, title) {
  let html = '';
  if (ranked.indiaHints.length) {
    const names = ranked.indiaHints.map((o) => (o.platform ? o.platform.name : o.providerName));
    html += `<p class="india-hint">${esc(t('indiaHint', { list: listJoin(names) }))}</p>`;
  }
  if (ranked.confirmed.length) {
    html += `<section class="options">
      <h2 class="section-title">${esc(t('availableHeading'))}</h2>
      <ul class="option-list">${ranked.confirmed.map((o) => optionRow(o, title, o.type)).join('')}</ul>
    </section>`;
  }
  if (ranked.suggestions.length) {
    const top = ranked.suggestions.slice(0, 4);
    const more = ranked.suggestions.slice(4);
    html += `<section class="options">
      <h2 class="section-title">${esc(t(ranked.hasBangladeshData ? 'checkHeading' : ranked.best ? 'checkHeadingNoData' : 'whereToLook'))}</h2>
      <ul class="option-list">${top.map((s) => optionRow(s, title, s.platform.cost)).join('')}</ul>
      ${
        more.length
          ? `<details class="more"><summary>${esc(t('morePlatforms', { n: num(more.length) }))}</summary>
              <ul class="option-list">${more.map((s) => optionRow(s, title, s.platform.cost)).join('')}</ul>
            </details>`
          : ''
      }
    </section>`;
  }
  return html;
}

function pickTrailer(videos = []) {
  const yt = videos.filter((v) => v.site === 'YouTube' && /^[\w-]{6,20}$/.test(v.key));
  return (
    yt.find((v) => v.type === 'Trailer' && v.official) ||
    yt.find((v) => v.type === 'Trailer') ||
    yt.find((v) => v.type === 'Teaser') ||
    null
  );
}

// ---------- views ----------

function savedRail() {
  const saved = savedList();
  if (!saved.length) return '';
  const items = saved.slice(0, 18).map((s) =>
    s.type === 'video'
      ? `<li><a class="vcard" href="/watch/${esc(s.id)}" data-nav><span class="thumb"><img src="${YT_THUMB(esc(s.id))}" alt="" loading="lazy" width="480" height="360"></span><span class="vcard-title">${esc(s.title)}</span><span class="vcard-meta">${esc(s.sub || '')}</span></a></li>`
      : card({ id: s.id, title: s.title, poster_path: s.image || null, release_date: s.sub || '', original_language: s.lang || '' }),
  );
  return `<section class="rail rail--video" aria-labelledby="rail-saved">
    <div class="rail-head"><h2 class="section-title" id="rail-saved">${esc(t('myList'))}</h2><a class="rail-more" href="/saved" data-nav>${esc(t('seeAll'))}</a></div>
    <ol class="rail-list">${items.join('')}</ol>
  </section>`;
}

// A TBCPL-style shortcut row on the home page into the free directory.
async function directoryStrip() {
  const dir = await loadDirectory();
  if (!dir.entries.length) return '';
  const lang = getLang();
  const chips = dir.categories
    .map((c) => {
      const n = dir.entries.filter((e) => e.categories.includes(c.id)).length;
      return `<li><a class="chip" href="/free#cat-${esc(c.id)}" data-nav>${esc(c[lang])} <span class="count">${esc(num(n))}</span></a></li>`;
    })
    .join('');
  return `<section class="rail dir-strip" aria-labelledby="rail-dir">
    <div class="rail-head"><h2 class="section-title" id="rail-dir">${esc(t('freeTitle'))}</h2><a class="rail-more" href="/free" data-nav>${esc(t('seeAll'))}</a></div>
    <p class="rail-note">${esc(t('dirStripNote', { n: num(dir.entries.length) }))}</p>
    <ul class="chips">${chips}</ul>
  </section>`;
}

function saveButton(item) {
  const on = isSaved(item.key);
  return `<button type="button" class="btn-secondary btn-save${on ? ' is-on' : ''}" aria-pressed="${on}" data-save='${esc(JSON.stringify(item))}'>${esc(t(on ? 'savedLabel' : 'saveLabel'))}</button>`;
}

async function renderFree(route, token, keepFocus = false) {
  document.title = `${t('freeTitle')} | ${t('pageTitle')}`;
  const [dir, catalog] = await Promise.all([loadDirectory(), loadCatalog()]);
  if (isStale(token)) return;
  renderDirectory(view, dir, { filter: route.filter, query: route.q, catalogCount: catalog.items.length });
  if (keepFocus) {
    const box = view.querySelector('#dir-q');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  } else if (location.hash) {
    view.querySelector(location.hash)?.scrollIntoView();
  }
}

async function renderChannel(id, token) {
  const catalog = await loadCatalog();
  if (isStale(token)) return;
  const info = (catalog.channels || []).find((c) => c.id === id);
  const items = catalog.items.filter((it) => it.channelId === id);
  if (!info) {
    view.innerHTML = `<div class="error"><p>${esc(t('videoNotFound'))}</p><a class="btn-secondary" href="/free" data-nav>${esc(t('freeTitle'))}</a></div>`;
    return;
  }
  document.title = `${info.name} | ${t('pageTitle')}`;
  view.innerHTML = `<section class="results">
    <p class="movie-back"><a href="/free" data-nav>${esc(t('backToFree'))}</a></p>
    <h2 class="browse-title">${esc(info.name)}</h2>
    <p class="intro">${esc(t('channelIntro', { owner: info.owner || info.name, n: num(items.length) }))}</p>
    ${items.length ? `<ol class="vgrid">${items.map(videoCard).join('')}</ol>` : `<p class="empty">${esc(t('channelEmpty'))}</p>`}
    <p><a class="btn-secondary" href="https://www.youtube.com/channel/${esc(id)}" target="_blank" rel="noopener noreferrer">${esc(t('openYouTube'))}</a></p>
  </section>`;
}

async function renderSaved(token) {
  document.title = `${t('myList')} | ${t('pageTitle')}`;
  const catalog = await loadCatalog();
  if (isStale(token)) return;
  const saved = savedList();
  const videos = saved.filter((s) => s.type === 'video');
  const movies = saved.filter((s) => s.type === 'movie');
  const recent = recentList().map((r) => catalog.byId.get(r.id)).filter(Boolean);
  view.innerHTML = `<section class="results">
    <h2 class="browse-title">${esc(t('myList'))}</h2>
    <p class="intro">${esc(t('myListNote'))}</p>
    ${!saved.length && !recent.length ? `<p class="empty">${esc(t('myListEmpty'))}</p>` : ''}
    ${videos.length ? `<h3 class="results-sub">${esc(t('savedVideos'))}</h3><ol class="vgrid">${videos.map((s) => catalog.byId.get(s.id)).filter(Boolean).map(videoCard).join('')}</ol>` : ''}
    ${movies.length ? `<h3 class="results-sub">${esc(t('savedMovies'))}</h3><ol class="grid">${movies.map((s) => card({ id: s.id, title: s.title, poster_path: s.image || null, release_date: s.sub || '', original_language: s.lang || '' })).join('')}</ol>` : ''}
    ${recent.length ? `<div class="rail-head"><h3 class="results-sub">${esc(t('continueWatching'))}</h3><button type="button" class="btn-link" data-clear-recent>${esc(t('clearHistory'))}</button></div><ol class="vgrid">${recent.map(videoCard).join('')}</ol>` : ''}
  </section>`;
  watchCards();
}

// When a film isn't free anywhere, suggest free films people can play now.
function freeAlternatives(catalog, m) {
  const lang = m.original_language;
  const isAnime = lang === 'ja' && (m.genres || []).some((g) => g.id === 16 || /animation/i.test(g.name));
  let pool;
  if (isAnime) pool = byKind(catalog, 'anime', 40);
  else if (lang === 'bn') pool = byKind(catalog, 'movie', 40, 'bn');
  else if (['hi', 'te', 'ta', 'ml', 'kn'].includes(lang)) pool = byKind(catalog, 'movie', 40, 'hi');
  else pool = catalog.items.filter((it) => it.kind === 'movie');
  return pool
    .slice()
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 12);
}

async function renderHome(token) {
  document.title = t('pageTitle');
  view.innerHTML = rail('trending', t('trending'), null) + rail('bangla', t('popularBangla'), null);
  const [catalog, trending, bangla] = await Promise.allSettled([
    loadCatalog(),
    api('trending/movie/week', { language: 'en-US' }),
    api('discover/movie', { with_original_language: 'bn', sort_by: 'popularity.desc', language: 'en-US' }),
  ]);
  if (isStale(token)) return;
  const cat = catalog.value || { items: [] };
  const recent = recentList().filter((r) => cat.byId?.has(r.id)).map((r) => cat.byId.get(r.id));
  const free =
    videoRail('recent', t('continueWatching'), recent.slice(0, 12)) +
    savedRail() +
    videoRail('free-movies', t('freeMovies'), byKind(cat, 'movie', 18, 'bn'), t('freeNote')) +
    videoRail('free-natoks', t('freeNatoks'), byKind(cat, 'natok', 18, 'bn')) +
    videoRail('free-hindi', t('freeHindi'), byKind(cat, 'movie', 18, 'hi')) +
    videoRail('free-anime', t('freeAnime'), byKind(cat, 'anime', 18)) +
    (await directoryStrip());
  if (!free && trending.status === 'rejected' && bangla.status === 'rejected') throw trending.reason;
  const regionRails = HOME_REGIONS.filter((id) => id !== 'bangla').map((id) => regionRailShell(regionById(id))).join('');
  view.innerHTML =
    free +
    rail('trending', t('trending'), trending.value?.results || []) +
    rail('bangla', t('popularBangla'), bangla.value?.results || [], '/browse?region=bangla') +
    regionRails;
  watchCards();
  loadRegionRails(token);
}

function regionRailShell(region) {
  const label = region.label[getLang()];
  return `<section class="rail" data-region="${region.id}" aria-labelledby="rail-${region.id}">
    <div class="rail-head">
      <h2 class="section-title" id="rail-${region.id}">${esc(label)}</h2>
      <a class="rail-more" href="/browse?region=${region.id}" data-nav>${esc(t('seeAll'))}</a>
    </div>
    <ol class="rail-list" aria-busy="true">${skeletons(8)}</ol>
  </section>`;
}

// Region rows load as they come into view, so the first screen stays fast.
function loadRegionRails(token) {
  const shells = [...view.querySelectorAll('.rail[data-region]')];
  const load = async (el) => {
    const region = regionById(el.dataset.region);
    try {
      const data = await api('discover/movie', discoverParams(region));
      if (isStale(token) || !el.isConnected) return;
      const items = (data.results || []).filter((m) => m.poster_path || data.results.length < 6).slice(0, 18);
      if (!items.length) return el.remove();
      const list = el.querySelector('.rail-list');
      list.innerHTML = items.map(card).join('');
      list.removeAttribute('aria-busy');
      for (const c of list.querySelectorAll('.card[data-movie]')) cardObserver?.observe(c);
    } catch {
      el.remove();
    }
  };
  if (!('IntersectionObserver' in window)) return shells.forEach(load);
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        load(e.target);
      }
    },
    { rootMargin: '400px' },
  );
  shells.forEach((el) => io.observe(el));
}

async function renderBrowse(route, token) {
  const region = regionById(route.region);
  const genre = GENRES.find((g) => g.id === route.genre) || null;
  const lang = getLang();
  const heading = genre ? t('browseHeadingGenre', { region: region.label[lang], genre: genre[lang] }) : region.label[lang];
  document.title = `${heading} | ${t('pageTitle')}`;
  const chip = (href, label, active) =>
    `<li><a class="chip${active ? ' is-active' : ''}" href="${href}" data-nav${active ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`;
  const regionChips = REGIONS.map((r) =>
    chip(`/browse?region=${r.id}${genre ? `&genre=${genre.id}` : ''}`, r.label[lang], r.id === region.id),
  ).join('');
  const genreChips =
    chip(`/browse?region=${region.id}`, t('allGenres'), !genre) +
    GENRES.map((g) => chip(`/browse?region=${region.id}&genre=${g.id}`, g[lang], genre && g.id === genre.id)).join('');
  view.innerHTML = `<section class="browse">
    <h2 class="browse-title">${esc(heading)}</h2>
    <nav aria-label="${esc(t('filterCountry'))}"><ul class="chips">${regionChips}</ul></nav>
    <nav aria-label="${esc(t('filterGenre'))}"><ul class="chips chips--genre">${genreChips}</ul></nav>
    <ol class="grid" id="browse-grid" aria-busy="true">${skeletons(12)}</ol>
    <p class="browse-more"></p>
  </section>`;
  await loadBrowsePage(region, genre, 1, token, true);
}

async function loadBrowsePage(region, genre, page, token, replace) {
  const grid = view.querySelector('#browse-grid');
  const more = view.querySelector('.browse-more');
  const data = await api('discover/movie', discoverParams(region, { genre: genre?.id, page }));
  if (isStale(token) || !grid) return;
  const items = data.results || [];
  if (replace) grid.innerHTML = '';
  grid.removeAttribute('aria-busy');
  if (replace && !items.length) {
    grid.outerHTML = `<p class="empty">${esc(t('browseEmpty'))}</p>`;
    more.innerHTML = '';
    return;
  }
  grid.insertAdjacentHTML('beforeend', items.map(card).join(''));
  watchCards();
  const hasMore = page < Math.min(data.total_pages || 1, 20);
  more.innerHTML = hasMore ? `<button type="button" class="btn-secondary" data-more="${page + 1}">${esc(t('loadMore'))}</button>` : '';
  more.onclick = (e) => {
    const btn = e.target.closest('[data-more]');
    if (!btn) return;
    btn.disabled = true;
    loadBrowsePage(region, genre, Number(btn.dataset.more), token, false).catch(() => {
      btn.disabled = false;
    });
  };
}

async function renderSearch(q, token, freeOnly = false) {
  document.title = `${q} | ${t('pageTitle')}`;
  const qs = encodeURIComponent(q);
  const toggle = `<ul class="chips" aria-label="${esc(t('showResults'))}">
    <li><a class="chip${freeOnly ? '' : ' is-active'}" href="/?q=${qs}" data-nav data-replace${freeOnly ? '' : ' aria-current="page"'}>${esc(t('allResultsChip'))}</a></li>
    <li><a class="chip${freeOnly ? ' is-active' : ''}" href="/?q=${qs}&free=1" data-nav data-replace${freeOnly ? ' aria-current="page"' : ''}>${esc(t('freeOnlyChip'))}</a></li>
  </ul>`;
  const heading = `<h2 class="section-title">${esc(t('resultsFor', { q }))}</h2>${toggle}`;
  view.innerHTML = `<section class="results">${heading}<p class="status">${esc(t('searching'))}</p></section>`;
  const [catalog, tmdb, dir] = await Promise.allSettled([
    loadCatalog(),
    freeOnly ? Promise.resolve({ results: [] }) : api('search/movie', { query: q, language: 'en-US', page: '1' }),
    loadDirectory(),
  ]);
  if (isStale(token)) return;
  const free = catalog.value ? searchCatalog(catalog.value, q) : [];
  const items = tmdb.value?.results || [];
  const sources = dir.value ? matchDirectory(dir.value, q).slice(0, 6) : [];
  if (tmdb.status === 'rejected' && !free.length && !sources.length) throw tmdb.reason;
  if (!free.length && !items.length && !sources.length) {
    view.innerHTML = `<section class="results">${heading}<p class="empty">${esc(t(freeOnly ? 'noFreeResults' : 'noResults', { q }))}</p></section>`;
    return;
  }
  const sourceList = sources.length
    ? `<h3 class="results-sub">${esc(t('sourceResults'))}</h3><ul class="source-mini">${sources
        .map(
          (e) =>
            `<li><a href="/free#src-${esc(e.id)}" data-nav>${esc(e.name)}</a><span class="cost cost--${esc(e.cost === 'some-free' ? 'freemium' : e.cost)}">${esc(t(`cost.${e.cost === 'some-free' ? 'freemium' : e.cost}`))}</span><span class="paid-note">${esc(e.note[getLang()] || e.note.en)}</span></li>`,
        )
        .join('')}</ul>`
    : '';
  view.innerHTML = `<section class="results">${heading}
    ${free.length ? `<h3 class="results-sub">${esc(t('freeResults'))}</h3><ol class="vgrid">${free.map(videoCard).join('')}</ol>` : ''}
    ${sourceList}
    ${items.length ? `<h3 class="results-sub">${esc(t(free.length ? 'whereResults' : 'allResults'))}</h3><ol class="grid">${items.map(card).join('')}</ol>` : ''}
  </section>`;
  watchCards();
}

async function renderWatch(id, token) {
  view.innerHTML = `<p class="status">${esc(t('loading'))}</p>`;
  const catalog = await loadCatalog();
  if (isStale(token)) return;
  const it = catalog.byId.get(id);
  if (!it || !YT_ID.test(it.id)) {
    document.title = t('pageTitle');
    view.innerHTML = `<div class="error"><p>${esc(t('videoNotFound'))}</p><a class="btn-secondary" href="/" data-nav>${esc(t('back'))}</a></div>`;
    return;
  }
  lastMovie = { title: it.title };
  currentVideo = it;
  document.title = `${it.title} | ${t('pageTitle')}`;
  const label = it.episode ? t('episodeOf', { title: it.title, n: num(it.episode) }) : it.title;
  const date = it.published ? new Date(it.published) : null;
  const facts = [
    it.seconds ? num(formatDuration(it.seconds)) : '',
    date && !Number.isNaN(date.valueOf()) ? new Intl.DateTimeFormat(getLang() === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium' }).format(date) : '',
    it.views ? t('views', { n: new Intl.NumberFormat(getLang() === 'bn' ? 'bn-BD' : 'en', { notation: 'compact' }).format(it.views) }) : '',
  ].filter(Boolean);
  const more = fromChannel(catalog, it.channelId, it.id);
  const others = byKind(catalog, it.kind, 24).filter((x) => x.id !== it.id && x.channelId !== it.channelId).slice(0, 12);
  view.innerHTML = `
    <p class="movie-back"><a href="/" data-back>${esc(t('back'))}</a></p>
    <article class="watch">
      <div class="player" data-video="${esc(it.id)}">
        <button type="button" class="player-start" data-play="${esc(it.id)}" aria-label="${esc(t('playNamed', { title: label }))}">
          <img src="https://i.ytimg.com/vi/${esc(it.id)}/hqdefault.jpg" alt="">
          <span class="player-button" aria-hidden="true"></span>
        </button>
      </div>
      <header class="watch-info">
        <h1 class="watch-title">${esc(label)}</h1>
        ${it.titleBn ? `<p class="movie-original" lang="bn">${esc(it.titleBn)}</p>` : ''}
        <p class="watch-source">${esc(t('officialUpload', { channel: it.channel }))}</p>
        ${facts.length ? `<ul class="facts">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        <div class="movie-actions">
          ${saveButton({ key: `video:${it.id}`, type: 'video', id: it.id, title: label, sub: it.channel })}
          <a class="btn-secondary" href="https://www.youtube.com/watch?v=${esc(it.id)}" target="_blank" rel="noopener noreferrer">${esc(t('openYouTube'))}</a>
          <button type="button" class="btn-secondary" data-share>${esc(t('share'))}</button>
        </div>
      </header>
    </article>
    ${videoRail('channel', t('moreFrom', { channel: it.channel }), more)}
    ${videoRail('more', t(it.kind === 'movie' ? 'freeMovies' : it.kind === 'anime' ? 'freeAnime' : 'freeNatoks'), others)}`;
}

async function renderMovie(id, token) {
  view.innerHTML = `<p class="status">${esc(t('loading'))}</p>`;
  const m = await api(`movie/${id}`, DETAIL);
  if (isStale(token)) return;
  if (!m || m.success === false || !m.id) throw Object.assign(new Error('Not found'), { status: 404 });
  lastMovie = m;

  const ranked = rankOptions(m, m['watch/providers']?.results || {});
  const catalog = await loadCatalog();
  if (isStale(token)) return;
  const freeHere = findMovie(catalog, m);
  const alternatives = freeHere || ranked.freeConfirmed.length ? [] : freeAlternatives(catalog, m);
  const streamingHref = streamingUrl(m.id);
  const year = yearOf(m);
  const facts = [
    year && num(year),
    languageName(m.original_language),
    m.runtime ? t('minutes', { h: num(Math.floor(m.runtime / 60)), m: num(m.runtime % 60) }) : '',
    m.vote_average > 0 ? t('rating', { r: num(m.vote_average.toFixed(1)) }) : '',
  ].filter(Boolean);
  const genres = (m.genres || []).map((g) => g.name);
  const original =
    m.original_title && m.original_title !== m.title
      ? `<p class="movie-original" lang="${esc(m.original_language)}">${esc(m.original_title)}</p>`
      : '';
  const trailer = pickTrailer(m.videos?.results);
  const crew = people(m.credits);
  const line = (label, names) =>
    names.length ? `<div class="credit"><dt>${esc(label)}</dt><dd>${esc(listJoin(names))}</dd></div>` : '';
  const crewLines =
    crew.directors.length || crew.writers.length || crew.cast.length
      ? `<dl class="credits">
          ${line(t(crew.directors.length > 1 ? 'directors' : 'director'), crew.directors.slice(0, 3))}
          ${line(t('writers'), crew.writers.slice(0, 4))}
          ${line(t('starring'), crew.cast.slice(0, 4).map((c) => c.name))}
        </dl>`
      : '';
  const castList = crew.cast.length
    ? `<section class="cast">
        <h2 class="section-title">${esc(t('castHeading'))}</h2>
        <ul class="cast-list">${crew.cast
          .slice(0, 16)
          .map(
            (c) =>
              `<li><span class="cast-name">${esc(c.name)}</span>${c.character ? `<span class="cast-role">${esc(c.character)}</span>` : ''}</li>`,
          )
          .join('')}</ul>
      </section>`
    : '';

  document.title = `${m.title} | ${t('pageTitle')}`;
  view.innerHTML = `
    <p class="movie-back"><a href="/" data-back>${esc(t('back'))}</a></p>
    <article class="movie">
      <div class="movie-poster">${poster(m, 'w500')}</div>
      <header class="movie-info">
        <h1 class="movie-title">${esc(m.title)}</h1>
        ${original}
        <ul class="facts">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        ${genres.length ? `<p class="genres">${esc(genres.join(', '))}</p>` : ''}
        ${crewLines}
      </header>
      <div class="movie-ticket">
        ${freeHere ? watchTicket(freeHere) : ticket(ranked.best, m.title)}
        <button type="button" class="btn-secondary free-options-trigger" data-free-options="${esc(m.id)}" aria-controls="free-options-${esc(m.id)}" aria-expanded="false">${esc(t('freeOptionsButton'))}</button>
        ${
          streamingHref
            ? `<a class="btn-secondary stream-site-link" href="${esc(streamingHref)}" target="_blank" rel="noopener noreferrer">${esc(t('watchOnSite', { name: STREAMING_SITE.name }))}</a>`
            : ''
        }
        ${freeOptionsPanel(m.id, m.title, ranked.freeConfirmed, freeHere, alternatives.length > 0)}
      </div>
      <div class="movie-rest">
        ${freeHere && ranked.best ? `<section class="options"><h2 class="section-title">${esc(t('otherWays'))}</h2><ul class="option-list">${optionRow(ranked.best, m.title, ranked.best.confirmed ? ranked.best.type : ranked.best.platform.cost)}</ul></section>` : ''}
        ${options(ranked, m.title)}
        <section class="about">
          <h2 class="section-title">${esc(t('about'))}</h2>
          ${m.overview ? `<p class="overview">${esc(m.overview)}</p>` : ''}
          <div class="movie-actions">
            ${trailer ? `<button type="button" class="btn-secondary" data-trailer="${esc(trailer.key)}">${esc(t('trailer'))}</button>` : ''}
            ${saveButton({ key: `movie:${m.id}`, type: 'movie', id: m.id, title: m.title, image: m.poster_path || null, sub: m.release_date || '', lang: m.original_language })}
            <button type="button" class="btn-secondary" data-share>${esc(t('share'))}</button>
          </div>
          <div class="trailer-slot"></div>
        </section>
        ${castList}
        ${alternatives.length ? `<div id="movie-free-alternatives">${videoRail('alternatives', t('freeInstead'), alternatives, t('freeInsteadNote'))}</div>` : ''}
      </div>
    </article>`;
}

function renderError(err) {
  const notFound = err && err.status === 404;
  document.title = t('pageTitle');
  view.innerHTML = `<div class="error">
    <p>${esc(t(notFound ? 'errorNotFound' : 'errorNetwork'))}</p>
    ${notFound ? '' : `<button type="button" class="btn-secondary" data-retry>${esc(t('retry'))}</button>`}
  </div>`;
}

// ---------- chrome ----------

function showDemoBanner() {
  const banner = $('#demo-banner');
  banner.textContent = t('demoBanner');
  banner.hidden = false;
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2200);
}

function applyStaticText() {
  const lang = getLang();
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  input.placeholder = t('searchPlaceholder');
  const toggle = $('#lang-toggle');
  toggle.textContent = t('langToggle');
  toggle.lang = lang === 'en' ? 'bn' : 'en';
  toggle.setAttribute('aria-label', t('langToggleLabel'));
  const banner = $('#demo-banner');
  if (!banner.hidden) banner.textContent = t('demoBanner');
}

async function share() {
  const url = location.href;
  const title = lastMovie ? lastMovie.title : document.title;
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast(t('copied'));
  } catch {
    toast(url);
  }
}

// ---------- events ----------

document.addEventListener('click', (e) => {
  const nav = e.target.closest('a[data-nav]');
  if (nav && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
    e.preventDefault();
    go(nav.getAttribute('href'), { replace: nav.hasAttribute('data-replace') });
    return;
  }
  const back = e.target.closest('a[data-back]');
  if (back) {
    e.preventDefault();
    if (appNavigations > 0) history.back();
    else go('/');
    return;
  }
  const trailerBtn = e.target.closest('[data-trailer]');
  if (trailerBtn) {
    const key = trailerBtn.dataset.trailer;
    if (!/^[\w-]{6,20}$/.test(key)) return;
    const slot = $('.trailer-slot');
    slot.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0" title="${esc(t('trailer'))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    trailerBtn.hidden = true;
    return;
  }
  const freeOptionsBtn = e.target.closest('[data-free-options]');
  if (freeOptionsBtn) {
    const panel = document.getElementById(`free-options-${freeOptionsBtn.dataset.freeOptions}`);
    if (!panel) return;
    panel.hidden = !panel.hidden;
    freeOptionsBtn.setAttribute('aria-expanded', String(!panel.hidden));
    freeOptionsBtn.textContent = t(panel.hidden ? 'freeOptionsButton' : 'hideFreeOptionsButton');
    return;
  }
  const play = e.target.closest('[data-play]');
  if (play) {
    const id = play.dataset.play;
    if (!YT_ID.test(id)) return;
    if (currentVideo && currentVideo.id === id) addRecent({ id, title: currentVideo.title });
    const box = play.closest('.player');
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1" title="${esc(document.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    return;
  }
  if (e.target.closest('[data-share]')) {
    share();
    return;
  }
  const saveBtn = e.target.closest('[data-save]');
  if (saveBtn) {
    const item = JSON.parse(saveBtn.dataset.save);
    const on = toggleSaved(item);
    saveBtn.classList.toggle('is-on', on);
    saveBtn.setAttribute('aria-pressed', String(on));
    saveBtn.textContent = t(on ? 'savedLabel' : 'saveLabel');
    toast(t(on ? 'addedToList' : 'removedFromList'));
    return;
  }
  const star = e.target.closest('[data-star]');
  if (star) {
    const on = toggleSource(star.dataset.star);
    star.classList.toggle('is-on', on);
    star.setAttribute('aria-pressed', String(on));
    star.textContent = on ? '★' : '☆';
    toast(t(on ? 'starredSource' : 'unstarredSource'));
    return;
  }
  if (e.target.closest('[data-clear-recent]')) {
    clearRecent();
    render();
    return;
  }
  if (e.target.closest('[data-retry]')) render();
});

// Filter the free directory as you type, without losing focus.
document.addEventListener('input', (e) => {
  if (e.target.id !== 'dir-q') return;
  clearTimeout(dirTimer);
  dirTimer = setTimeout(() => {
    const url = new URL(location.href);
    if (e.target.value.trim()) url.searchParams.set('q', e.target.value.trim());
    else url.searchParams.delete('q');
    history.replaceState({ app: true }, '', url.pathname + url.search);
    const route = currentRoute();
    renderFree(route, renderToken, true);
  }, 200);
});

// "/" or Ctrl/⌘+K jumps to the search box, like TBCPL and most apps.
document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault();
    const box = currentRoute().name === 'free' ? view.querySelector('#dir-q') : input;
    box?.focus();
    box?.select();
  }
});

// ---------- theme ----------

function applyTheme() {
  const theme = savedTheme();
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const btn = $('#theme-toggle');
  btn.textContent = t(dark ? 'lightMode' : 'darkMode');
  btn.setAttribute('aria-pressed', String(dark));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1a15' : '#006A4E');
}

$('#theme-toggle').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  saveTheme(dark ? 'light' : 'dark');
  applyTheme();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(typingTimer);
  const q = input.value.trim();
  input.blur();
  if (!q) return go('/');
  go(`/?q=${encodeURIComponent(q)}`, { replace: currentRoute().name === 'search' });
});

input.addEventListener('input', () => {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => {
    const q = input.value.trim();
    const onSearch = currentRoute().name === 'search';
    if (q.length >= 2) go(`/?q=${encodeURIComponent(q)}`, { replace: onSearch });
    else if (!q && onSearch) go('/', { replace: true });
  }, 450);
});

$('#lang-toggle').addEventListener('click', () => {
  setLang(getLang() === 'en' ? 'bn' : 'en');
  applyStaticText();
  applyTheme();
  render();
});

window.addEventListener('popstate', () => {
  appNavigations = Math.max(0, appNavigations - 1);
  render();
});

applyStaticText();
applyTheme();
render();

// Installable app: cache the app shell so it opens fast and works offline.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
