// Small per-browser storage: saved titles, saved sources, recently watched
// and theme. Everything is wrapped in try/catch because storage can be
// blocked (private mode, some in-app browsers) and the site must still work.

const KEYS = { saved: 'kd-saved', recent: 'kd-recent', sources: 'kd-sources', theme: 'kd-theme' };

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: changes last until the tab closes */
  }
}

// Saved titles: { key: 'video:ID' | 'movie:ID', type, id, title, image, sub }
export const savedList = () => read(KEYS.saved, []);
export const isSaved = (key) => savedList().some((s) => s.key === key);
export function toggleSaved(item) {
  const list = savedList();
  const i = list.findIndex((s) => s.key === item.key);
  if (i >= 0) list.splice(i, 1);
  else list.unshift({ ...item, at: Date.now() });
  write(KEYS.saved, list.slice(0, 200));
  return i < 0;
}

// Recently played videos, newest first.
export const recentList = () => read(KEYS.recent, []);
export function addRecent(item) {
  const list = recentList().filter((r) => r.id !== item.id);
  list.unshift({ ...item, at: Date.now() });
  write(KEYS.recent, list.slice(0, 30));
}
export function clearRecent() {
  write(KEYS.recent, []);
}

// Starred sources on the free directory.
export const starredSources = () => new Set(read(KEYS.sources, []));
export function toggleSource(id) {
  const set = starredSources();
  if (set.has(id)) set.delete(id);
  else set.add(id);
  write(KEYS.sources, [...set]);
  return set.has(id);
}

// Theme: 'light' | 'dark' | null (follow the device).
export const savedTheme = () => read(KEYS.theme, null);
export const saveTheme = (theme) => write(KEYS.theme, theme);
