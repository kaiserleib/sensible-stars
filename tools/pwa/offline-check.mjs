// Checks the built app the way GitHub Pages will serve it: from a sub-path, and then
// again with the network off. Run `npm run build` first.
//
//   node tools/pwa/offline-check.mjs [--shots <dir>]
//
// It copies dist/ under <tmp>/<slug>/, serves <tmp> on PORT (default 5135), loads
// http://localhost:PORT/<slug>/ in Chromium, waits for the service worker to take the
// page, goes offline, reloads, opens the privacy page and takes a new player through
// onboarding and the birth form, finding a city in the table. Every request the browser makes is listed, and none may
// leave the sub-path. `--shots` writes a screenshot of each step. Exits non-zero if
// anything is wrong.
import { chromium } from '@playwright/test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const { slug, name } = JSON.parse(readFileSync(join(root, 'game.config.json'), 'utf8'));
const port = Number(process.env.PORT ?? 5135);
const shotsAt = process.argv.indexOf('--shots');
const shots = shotsAt > 0 ? process.argv[shotsAt + 1] : null;

const dist = join(root, 'dist');
if (!existsSync(join(dist, 'sw.js'))) {
  console.error('offline-check: dist/sw.js not found. Run `npm run build` first.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

const site = mkdtempSync(join(tmpdir(), 'offline-check-'));
cpSync(dist, join(site, slug), { recursive: true });

const requests = [];
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  requests.push(path);
  let file = normalize(join(site, path));
  if (!file.startsWith(site)) return void res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) return void res.writeHead(404).end('not found');
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(port, ok));

const base = `http://localhost:${port}/${slug}/`;
const problems = [];
const VIEW = { width: 390, height: 700 };
/** Where the birth form draws its place field, first search result and SAVE at VIEW, CSS px. */
const FORM = { place: [195, 404], firstResult: [195, 438], save: [104, 558] };
const PLAYER = { name: 'Ada', typed: 'Lisb', place: 'Lisbon, PT' };
/** Every URL the browser asked for, by any route (page, worker, cache fill). */
const asked = [];
const browser = await chromium.launch();
let failed = false;

function check(ok, what) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed = true;
}

/** How many different colours the game canvas shows: a blank or crashed page has one. */
async function canvasColours(page) {
  const png = await page.locator('#game').screenshot();
  return page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(img.width, img.height);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, img.width, img.height).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 16) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return seen.size;
  }, png.toString('base64'));
}

async function shot(page, name) {
  if (shots) await page.screenshot({ path: join(shots, `${name}.png`) });
}

try {
  const context = await browser.newContext({ viewport: VIEW });
  context.on('request', (r) => asked.push(r.url()));
  context.on('serviceworker', (w) => w.on('request', (r) => asked.push(r.url())));
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`);
  });

  // 1. Online, from the sub-path.
  await page.goto(`${base}?mute`);
  await page.waitForTimeout(1500);
  check((await canvasColours(page)) > 8, `the app draws at ${base}`);
  check(
    requests.every((p) => p.startsWith(`/${slug}/`)),
    `every request stays under /${slug}/ (${requests.length} requests)`,
  );
  await shot(page, '1-online-title');

  // 2. The service worker installs, precaches what the build emitted and takes the page.
  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((ok) =>
        navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }),
      );
    const keys = await caches.keys();
    const cached = [];
    for (const k of keys)
      for (const r of await (await caches.open(k)).keys()) cached.push(new URL(r.url).pathname);
    return { scope: reg.scope, keys, cached };
  });
  check(sw.scope === base, `service worker scope is ${sw.scope}`);
  check(sw.keys.length === 1 && sw.keys[0].startsWith(`${slug}-`), `one cache: ${sw.keys}`);
  const swSource = readFileSync(join(dist, 'sw.js'), 'utf8');
  const precache = JSON.parse(/self\.__PRECACHE = (\{.*\});/.exec(swSource)[1]).files;
  const missing = precache.filter(
    (f) => !sw.cached.includes(`/${slug}/${f === './' ? '' : f}`) || !existsSync(join(dist, f)),
  );
  check(
    missing.length === 0,
    `all ${precache.length} precached files are in dist/ and in the cache ${missing.join(' ')}`,
  );
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const linked = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]);
  check(
    linked.length > 0 && linked.every((f) => precache.includes(f)),
    `everything index.html loads is precached (${linked.join(', ')})`,
  );

  // The lazy chunks the browser build can load are precached, the native shell's are not.
  const places = precache.filter((f) => /^assets\/places-.*\.js$/.test(f));
  check(places.length === 1, `the city table chunk is precached (${places.join(', ')})`);
  check(!precache.some((f) => /capacitor/.test(f)), 'no native-shell chunk is precached');
  const policy = await page.evaluate(async () => {
    const r = await fetch('privacy.html');
    return { status: r.status, text: await r.text() };
  });
  check(
    policy.status === 200 && policy.text.includes(`${name}: Privacy Policy`),
    'privacy.html is served',
  );

  // 3. Network off: reload, with and without a query string, and play.
  await context.setOffline(true);
  const before = requests.length;
  await page.reload();
  await page.waitForTimeout(1500);
  check((await canvasColours(page)) > 8, 'the app draws after an offline reload');
  await shot(page, '2-offline-title');
  await page.goto(`${base}?seed=OFFLINE`);
  await page.waitForTimeout(1500);
  check((await canvasColours(page)) > 8, 'the app draws offline with a query string');
  // The browser's own update check for sw.js is not a page request and may still get out.
  const leaked = requests.slice(before).filter((p) => !p.endsWith('/sw.js'));
  check(leaked.length === 0, `the server saw no page request while offline ${leaked.join(' ')}`);
  const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json());
  check(manifest.name === name, 'the manifest is served offline');
  const icon = await page.evaluate(async () => (await fetch('icons/icon-192.png')).status);
  check(icon === 200, 'the icon is served offline');
  // The city table is fetched only when the place field is first used: load it as the
  // app would, with the network off.
  const cities = await page.evaluate(async (file) => {
    const m = await import(new URL(file, document.baseURI).href);
    return Object.keys(m).length;
  }, places[0]);
  check(cities > 0, 'the city table loads offline');

  // A new player, offline, through the real screens: Vesper's pages by Enter, then the
  // birth form with a city found in the table. Production builds have no dev hooks, so
  // the form is tapped where it draws at this viewport (FORM, below) and judged by what
  // lands in the save; the screenshots show each step.
  await shot(page, '3-offline-onboarding');
  const nameField = page.locator('[data-testid="field-name"]');
  for (let i = 0; i < 8 && (await nameField.count()) === 0; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1200);
  }
  check((await nameField.count()) === 1, 'Enter walks onboarding to the birth form');
  await page.keyboard.type(PLAYER.name, { delay: 40 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.mouse.click(...FORM.place);
  await page.waitForTimeout(1200);
  check((await page.locator('[data-testid="field-place"]').count()) === 1, 'the place field opens');
  await page.keyboard.type(PLAYER.typed, { delay: 40 });
  await page.waitForTimeout(1200);
  await shot(page, '3-offline-city-search');
  await page.mouse.click(...FORM.firstResult);
  await page.waitForTimeout(600);
  await page.mouse.click(...FORM.save);
  await page.waitForTimeout(1500);
  await shot(page, '3-offline-cast');
  const stored = (key) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.people?.[0] ?? null, key);
  let player = await stored(`${slug}.save`);
  check(
    player?.name === PLAYER.name && player?.birth?.place?.name === PLAYER.place,
    `a player born in ${PLAYER.place} is saved, offline (${player?.birth?.place?.name})`,
  );
  check((await canvasColours(page)) > 8, 'the app still draws after that');
  await page.reload();
  await page.waitForTimeout(1500);
  player = await stored(`${slug}.save`);
  check(player?.name === PLAYER.name, 'the save is there after another offline reload');

  // The policy and the notices open offline as themselves, not as the app.
  await page.goto(`${base}privacy.html`);
  check(
    (await page.title()) === `${name}: Privacy Policy` &&
      (await page.locator('#game').count()) === 0,
    'privacy.html opens offline',
  );
  await shot(page, '4-offline-privacy');
  const notices = await page.evaluate(async () => (await fetch('licenses.txt')).text());
  check(notices.includes('MIT License'), 'licenses.txt is served offline');
  await page.goto(base);
  await page.waitForTimeout(1500);
  check((await canvasColours(page)) > 8, 'the app draws again after the policy');
  await shot(page, '5-offline-back');

  // Nothing the browser asked for, online or off, was outside the app's own folder.
  const kinds = (u) => (u.startsWith(base) ? 'own' : /^(data|blob):/.test(u) ? 'inline' : 'other');
  const other = [...new Set(asked.filter((u) => kinds(u) === 'other'))];
  const own = [
    ...new Set(
      asked
        .filter((u) => kinds(u) === 'own')
        .map((u) => u.slice(base.length).split('?')[0] || './'),
    ),
  ].sort();
  console.log(`     ${asked.length} requests, ${own.length} distinct paths under ${base}:`);
  for (const path of own) console.log(`       ${path}`);
  check(other.length === 0, `no request left ${base} ${other.join(' ')}`);

  check(problems.length === 0, `no console errors or failed requests ${problems.join(' | ')}`);
} finally {
  await browser.close();
  server.close();
  rmSync(site, { recursive: true, force: true });
}

console.log(failed ? 'offline-check: FAILED' : 'offline-check: passed');
process.exit(failed ? 1 : 0);
