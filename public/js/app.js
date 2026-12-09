import { t, num, getLang, setLang, languageName } from './i18n.js';
import { rankOptions } from './rank.js';
import { searchUrl } from './platforms.js';

const IMG = 'https://image.tmdb.org/t/p/';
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
  const q = (url.searchParams.get('q') || '').trim();
  if (q) return { name: 'search', q };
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
    else if (route.name === 'search') await renderSearch(route.q, token);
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
  return `<li><a class="card" href="/movie/${m.id}" data-nav>
    ${poster(m, 'w342')}
    <span class="card-title">${esc(m.title)}</span>
    <span class="card-meta">${year ? `<span>${num(year)}</span>` : ''}<span>${esc(languageName(m.original_language))}</span></span>
  </a></li>`;
}

const skeletons = (n) => Array.from({ length: n }, () => '<li><span class="card card--skeleton"><span class="poster"></span></span></li>').join('');

function rail(id, title, items) {
  if (items && !items.length) return '';
  return `<section class="rail" aria-labelledby="rail-${id}">
    <h2 class="section-title" id="rail-${id}">${esc(title)}</h2>
    <ol class="rail-list"${items ? '' : ' aria-busy="true"'}>${items ? items.slice(0, 18).map(card).join('') : skeletons(8)}</ol>
  </section>`;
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

async function renderHome(token) {
  document.title = t('pageTitle');
  view.innerHTML = rail('trending', t('trending'), null) + rail('bangla', t('popularBangla'), null);
  const [trending, bangla] = await Promise.allSettled([
    api('trending/movie/week', { language: 'en-US' }),
    api('discover/movie', { with_original_language: 'bn', sort_by: 'popularity.desc', language: 'en-US' }),
  ]);
  if (isStale(token)) return;
  if (trending.status === 'rejected' && bangla.status === 'rejected') throw trending.reason;
  view.innerHTML =
    rail('trending', t('trending'), trending.value?.results || []) +
    rail('bangla', t('popularBangla'), bangla.value?.results || []);
}

async function renderSearch(q, token) {
  document.title = `${q} | ${t('pageTitle')}`;
  const heading = `<h2 class="section-title">${esc(t('resultsFor', { q }))}</h2>`;
  view.innerHTML = `<section class="results">${heading}<p class="status">${esc(t('searching'))}</p></section>`;
  const data = await api('search/movie', { query: q, language: 'en-US', page: '1' });
  if (isStale(token)) return;
  const items = data.results || [];
  view.innerHTML = items.length
    ? `<section class="results">${heading}<ol class="grid">${items.map(card).join('')}</ol></section>`
    : `<section class="results">${heading}<p class="empty">${esc(t('noResults', { q }))}</p></section>`;
}

async function renderMovie(id, token) {
  view.innerHTML = `<p class="status">${esc(t('loading'))}</p>`;
  const m = await api(`movie/${id}`, { append_to_response: 'videos,watch/providers', language: 'en-US' });
  if (isStale(token)) return;
  if (!m || m.success === false || !m.id) throw Object.assign(new Error('Not found'), { status: 404 });
  lastMovie = m;

  const ranked = rankOptions(m, m['watch/providers']?.results || {});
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
      </header>
      <div class="movie-ticket">${ticket(ranked.best, m.title)}</div>
      <div class="movie-rest">
        ${options(ranked, m.title)}
        <section class="about">
          <h2 class="section-title">${esc(t('about'))}</h2>
          ${m.overview ? `<p class="overview">${esc(m.overview)}</p>` : ''}
          <div class="movie-actions">
            ${trailer ? `<button type="button" class="btn-secondary" data-trailer="${esc(trailer.key)}">${esc(t('trailer'))}</button>` : ''}
            <button type="button" class="btn-secondary" data-share>${esc(t('share'))}</button>
          </div>
          <div class="trailer-slot"></div>
        </section>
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
    go(nav.getAttribute('href'));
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
  if (e.target.closest('[data-share]')) {
    share();
    return;
  }
  if (e.target.closest('[data-retry]')) render();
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
  render();
});

window.addEventListener('popstate', () => {
  appNavigations = Math.max(0, appNavigations - 1);
  render();
});

applyStaticText();
render();
