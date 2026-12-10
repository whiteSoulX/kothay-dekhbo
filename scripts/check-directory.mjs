// Checks every source in data/directory.json and writes
// public/data/directory.json with a status for each one:
//   up      the site answered normally
//   slow    it answered, but took more than 6 seconds
//   unverified  it failed once (could be blocking our server abroad)
//   down    it failed two checks in a row
// Run: node scripts/check-directory.mjs   (add --offline to skip the checks)

import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const SOURCE = new URL('data/directory.json', ROOT);
const OUT = new URL('public/data/directory.json', ROOT);
const OFFLINE = process.argv.includes('--offline');
const UA =
  'Mozilla/5.0 (compatible; KothayDekhboStatus/1.0; +https://github.com/whiteSoulX/kothay-dekhbo)';

async function check(url) {
  const started = Date.now();
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'user-agent': UA, accept: 'text/html,*/*' },
        signal: AbortSignal.timeout(15000),
      });
      // Read a little of the body so the server finishes the response.
      await res.body?.cancel();
      const ms = Date.now() - started;
      // Some sites block automated checks with 403/429 even though they work
      // for people, so those count as "up" rather than "down".
      const ok = res.ok || [401, 403, 429].includes(res.status);
      if (ok) return { status: ms > 6000 ? 'slow' : 'up', ms, code: res.status };
      if (attempt === 2) return { status: 'down', ms, code: res.status };
    } catch (err) {
      if (attempt === 2) return { status: 'down', ms: Date.now() - started, code: 0, error: err.name };
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
}

async function main() {
  const dir = JSON.parse(await readFile(SOURCE, 'utf8'));
  let previous = { entries: [] };
  try {
    previous = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    /* first run */
  }
  const prevById = new Map((previous.entries || []).map((e) => [e.id, e]));
  const now = new Date().toISOString();

  const entries = [];
  for (const entry of dir.entries) {
    const old = prevById.get(entry.id);
    if (OFFLINE) {
      entries.push({ ...entry, check: old?.check || null });
      continue;
    }
    const result = await check(entry.url);
    // One failed check can just mean the site blocked our server abroad, so a
    // source is only called "down" after failing two checks in a row.
    const fails = result.status === 'down' ? (old?.check?.fails || 0) + 1 : 0;
    if (result.status === 'down' && fails < 2) result.status = 'unverified';
    // "up since" lets the page say how long a source has been working.
    const upSince = ['down', 'unverified'].includes(result.status) ? old?.check?.upSince || null : old?.check?.upSince || now;
    entries.push({ ...entry, check: { ...result, fails, checkedAt: now, upSince } });
    console.log(`${result.status.padEnd(5)} ${String(result.code).padStart(3)} ${String(result.ms).padStart(6)}ms  ${entry.name}`);
  }

  await writeFile(OUT, `${JSON.stringify({ updated: OFFLINE ? previous.updated || null : now, launched: dir.launched, categories: dir.categories, entries })}\n`);
  console.log(`Wrote ${entries.length} sources.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
