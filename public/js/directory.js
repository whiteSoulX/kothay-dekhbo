// The free directory: legal places to watch for free, grouped like a link
// list, with live status checks, tags, filters and starred sources.

import { t, num, getLang } from './i18n.js';
import { PLATFORMS } from './platforms.js';
import { starredSources } from './store.js';

let loading = null;

export function loadDirectory() {
  if (!loading) {
    loading = fetch('/data/directory.json')
      .then((res) => (res.ok ? res.json() : { categories: [], entries: [] }))
      .catch(() => ({ categories: [], entries: [] }));
  }
  return loading;
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const domainOf = (url) => {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '') + (u.hostname.includes('youtube.com') ? u.pathname : '');
  } catch {
    return url;
  }
};

// Filters shown as chips. Each one is a test on an entry.
const FILTERS = [
  { id: 'starred', test: (e, starred) => starred.has(e.id) },
  { id: 'plays-here', test: (e) => Boolean(e.playsHere) },
  { id: 'fully-free', test: (e) => e.cost === 'free' || e.cost === 'ads' },
  { id: 'no-signup', test: (e) => e.tags.includes('no-signup') },
  { id: 'app', test: (e) => e.tags.includes('app') },
  { id: 'working', test: (e) => !e.check || !['down', 'unverified'].includes(e.check.status) },
];

const DAY = 864e5;

export function timeAgo(iso) {
  if (!iso) return '';
  const mins = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 6e4));
  if (mins < 60) return t('minsAgo', { n: num(mins) });
  const hours = Math.round(mins / 60);
  if (hours < 48) return t('hoursAgo', { n: num(hours) });
  return t('daysAgo', { n: num(Math.round(hours / 24)) });
}

function statusBadge(e) {
  if (!e.check) return `<span class="status status--unknown">${esc(t('statusUnknown'))}</span>`;
  const label = t(`status_${e.check.status}`);
  return `<span class="status status--${esc(e.check.status)}" title="${esc(t('checkedAgo', { when: timeAgo(e.check.checkedAt) }))}">${esc(label)}</span>`;
}

function entryCard(e, starred, launched) {
  const lang = getLang();
  // "New" marks sources added after launch, for three weeks.
  const isNew = e.added > (launched || '') && Date.now() - Date.parse(e.added) < 21 * DAY;
  const tags = e.tags.map((tag) => `<li class="tag">${esc(t(`tag_${tag}`))}</li>`).join('');
  const star = starred.has(e.id);
  return `<li class="source" id="src-${esc(e.id)}">
    <div class="source-head">
      <a class="source-name" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.name)}</a>
      <span class="cost cost--${esc(e.cost === 'some-free' ? 'freemium' : e.cost)}">${esc(t(`cost.${e.cost === 'some-free' ? 'freemium' : e.cost}`))}</span>
      ${e.trusted ? `<span class="label label--trusted">${esc(t('labelTrusted'))}</span>` : ''}
      ${isNew ? `<span class="label label--new">${esc(t('labelNew'))}</span>` : ''}
      <button type="button" class="star${star ? ' is-on' : ''}" data-star="${esc(e.id)}" aria-pressed="${star}" aria-label="${esc(t(star ? 'unstar' : 'star', { name: e.name }))}">${star ? '★' : '☆'}</button>
    </div>
    <p class="source-domain">${esc(domainOf(e.url))}</p>
    <p class="source-note">${esc(e.note[lang] || e.note.en)}</p>
    <div class="source-foot">
      ${statusBadge(e)}
      <ul class="tags">${tags}</ul>
    </div>
    <div class="source-actions">
      ${e.playsHere ? `<a class="btn-play" href="/channel/${esc(e.playsHere)}" data-nav>${esc(t('playsHere'))}</a>` : ''}
      <a class="option-link" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(t('openSite', { name: e.name }))}</a>
    </div>
  </li>`;
}

export function matchDirectory(dir, query) {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return dir.entries.filter((e) => {
    const cats = e.categories
      .map((id) => dir.categories.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => `${c.en} ${c.bn}`)
      .join(' ');
    return `${e.name} ${e.note.en} ${e.note.bn} ${e.tags.join(' ')} ${cats}`.toLowerCase().includes(q);
  });
}

export function renderDirectory(view, dir, { filter = null, query = '', catalogCount = 0 } = {}) {
  const lang = getLang();
  const starred = starredSources();
  const active = FILTERS.find((f) => f.id === filter);
  const q = query.toLowerCase().trim();
  const visible = dir.entries.filter(
    (e) =>
      (!active || active.test(e, starred)) &&
      (!q || `${e.name} ${e.note.en} ${e.note.bn} ${e.tags.join(' ')}`.toLowerCase().includes(q)),
  );
  const up = dir.entries.filter((e) => e.check && ['up', 'slow'].includes(e.check.status)).length;

  const sections = dir.categories
    .map((cat) => {
      const items = visible.filter((e) => e.categories.includes(cat.id));
      if (!items.length) return '';
      return `<section class="dir-section" id="cat-${esc(cat.id)}" aria-labelledby="h-${esc(cat.id)}">
        <h2 class="section-title" id="h-${esc(cat.id)}">${esc(cat[lang])} <span class="count">${esc(num(items.length))}</span></h2>
        <p class="dir-desc">${esc(cat.desc[lang])}</p>
        <ul class="sources">${items.map((e) => entryCard(e, starred, dir.launched)).join('')}</ul>
      </section>`;
    })
    .join('');

  const paid = PLATFORMS.filter((p) => p.cost !== 'free')
    .map(
      (p) => `<li class="paid-item"><a href="${esc(p.home)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>
        <span class="cost cost--${esc(p.cost)}">${esc(t(`cost.${p.cost}`))}</span>
        <span class="paid-note">${esc(p.note[lang])}</span></li>`,
    )
    .join('');

  const catNav = dir.categories
    .map((c) => {
      const n = visible.filter((e) => e.categories.includes(c.id)).length;
      return n ? `<li><a class="chip" href="#cat-${esc(c.id)}">${esc(c[lang])} <span class="count">${esc(num(n))}</span></a></li>` : '';
    })
    .join('');

  const filterChips = [
    `<li><a class="chip${!active ? ' is-active' : ''}" href="/free" data-nav>${esc(t('filterAll'))}</a></li>`,
    ...FILTERS.map(
      (f) =>
        `<li><a class="chip${active === f ? ' is-active' : ''}" href="/free?filter=${f.id}" data-nav>${esc(t(`filter_${f.id}`))}</a></li>`,
    ),
  ].join('');

  view.innerHTML = `<section class="directory">
    <header class="dir-hero">
      <h2 class="browse-title">${esc(t('freeTitle'))}</h2>
      <p class="intro">${esc(t('freeIntro'))}</p>
      <dl class="stats">
        <div><dt>${esc(t('statSources'))}</dt><dd>${esc(num(dir.entries.length))}</dd></div>
        <div><dt>${esc(t('statWorking'))}</dt><dd>${esc(num(up || dir.entries.length))}</dd></div>
        <div><dt>${esc(t('statPlayable'))}</dt><dd>${esc(num(catalogCount))}</dd></div>
        <div><dt>${esc(t('statChecked'))}</dt><dd>${esc(dir.updated ? timeAgo(dir.updated) : t('statusUnknown'))}</dd></div>
      </dl>
    </header>
    <div class="dir-tools">
      <label class="visually-hidden" for="dir-q">${esc(t('dirSearch'))}</label>
      <input id="dir-q" class="dir-search" type="search" placeholder="${esc(t('dirSearch'))}" value="${esc(query)}" autocomplete="off">
    </div>
    <nav aria-label="${esc(t('filterBy'))}"><ul class="chips">${filterChips}</ul></nav>
    <nav aria-label="${esc(t('jumpTo'))}"><ul class="chips chips--genre">${catNav}</ul></nav>
    ${sections || `<p class="empty">${esc(t(filter === 'starred' ? 'noStarred' : 'dirEmpty'))}</p>`}
    <section class="dir-section" id="cat-paid">
      <h2 class="section-title">${esc(t('paidTitle'))}</h2>
      <p class="dir-desc">${esc(t('paidDesc'))}</p>
      <ul class="paid-list">${paid}</ul>
    </section>
    <section class="dir-section faq" id="faq">
      <h2 class="section-title">${esc(t('faqTitle'))}</h2>
      ${['faqLegal', 'faqRegion', 'faqStatus', 'faqAdd']
        .map((k) => `<details><summary>${esc(t(`${k}Q`))}</summary><p>${esc(t(`${k}A`))}</p></details>`)
        .join('')}
      <p class="faq-links">
        <a href="https://github.com/whiteSoulX/kothay-dekhbo/issues/new?title=${encodeURIComponent('Suggest a free source: ')}" target="_blank" rel="noopener noreferrer">${esc(t('suggestSource'))}</a>
        <a href="https://github.com/whiteSoulX/kothay-dekhbo/issues/new?title=${encodeURIComponent('Broken link: ')}" target="_blank" rel="noopener noreferrer">${esc(t('reportBroken'))}</a>
      </p>
    </section>
  </section>`;
}
