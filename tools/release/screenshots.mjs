// Store screenshots from the dev server: `npx vite --port 5141` then
// `node tools/release/screenshots.mjs [outDir]`. Dev flags (?t, ?god, ?save) and the
// `window.__scene` / `window.__game` hooks only exist in dev builds, which is why this
// doesn't run against `dist/`.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import process from 'node:process';

const BASE = process.env.SHOT_URL ?? 'http://localhost:5141';
const OUT = process.argv[2] ?? 'store/screenshots';

// One set per store slot. The game scales in whole device pixels, so a set's look depends
// only on its pixel size: the tablet sets are larger, not just relabelled.
const SIZES = {
  // App Store 6.9" (1290x2796).
  ios: { width: 430, height: 932 },
  // Play phone (1080x1920). Play wants 9:16 or 16:9, each side 320 to 3840 px, 2 to 8 shots.
  android: { width: 360, height: 640 },
  // Play 7-inch tablet (1440x2560) and 10-inch tablet (2160x3840): 9:16, each side
  // 1080 to 7680 px. Play asks for both before it lists the app as fit for tablets.
  'android-tablet7': { width: 720, height: 1280, scale: 2 },
  'android-tablet10': { width: 1080, height: 1920, scale: 2 },
  // App Store 13" iPad (2064x2752).
  ipad: { width: 1032, height: 1376, scale: 2 },
};

const sceneIs = (page, name) =>
  page.waitForFunction((n) => window.__scene?.name() === n, name, { timeout: 20_000 });

/** Taps the first item whose id starts with `prefix` (ids: docs/tech-stack.md → "Dev hooks"). */
async function tap(page, prefix) {
  const handle = await page.waitForFunction(
    (p) => {
      const it = window.__scene?.items().find((i) => i.id.startsWith(p));
      return it ? { x: it.cssX, y: it.cssY } : null;
    },
    prefix,
    { timeout: 20_000 },
  );
  const at = await handle.jsonValue();
  await page.touchscreen.tap(at.x, at.y);
}

const JOURNAL_LINES =
  'To leave my phone in the kitchen and read ten pages before bed.\n\n' +
  'Small enough to keep, I think. Today I said I would call Wren back and I did, ' +
  'and it took four minutes. The thing I was putting off was smaller than the putting off.';

/** Waits until Vesper has finished typing: `expr` is the bubble's typed fraction, 0..1. */
const settled = (page, ms = 2500) => page.waitForTimeout(ms);

/** Taps NEXT in Tonight's Sky until the page named `want` is up. */
async function tonightPage(page, want) {
  await sceneIs(page, 'TonightScene');
  for (let i = 0; i < 12; i++) {
    const at = await page.evaluate(() => window.__scene.flow.top().page());
    if (at === want) return;
    // The check-in, when a small thing from an earlier day is open, is answered DID IT.
    const did = await page.evaluate(() => window.__scene.items().some((i) => i.id === 'did'));
    await tap(page, did ? 'did' : 'next');
    await page.waitForTimeout(900);
  }
  throw new Error(`Tonight's Sky never reached "${want}"`);
}

/**
 * The store page's six moments, in store order: `query` is the dev flags that boot
 * nearest to one (docs/tech-stack.md → "Dev URL flags"; `?mute` is added), and `ready`
 * takes the page the rest of the way and returns when the shot can be taken. Everyone
 * shown is one of the dev saves' fictional people.
 */
const SHOTS = [
  {
    // The chart cast: the finished wheel, Vesper, and the first of the big three read out.
    name: '1-cast',
    query: 'scene=cast&seed=shot1',
    ready: async (page) => {
      await sceneIs(page, 'CastScene');
      const step = (want) =>
        page.waitForFunction((s) => window.__scene.flow.top().step === s, want, {
          timeout: 20_000,
        });
      await step('ready');
      await settled(page);
      // Anywhere on the page goes on: a point inside every set's viewport.
      const { width, height } = page.viewportSize();
      await page.touchscreen.tap(width / 2, height * 0.75);
      await step('sun');
      await settled(page);
    },
  },
  {
    // Today's reading: the affirmation, under tonight's Moon.
    name: '2-today',
    query: 'scene=tonight&save=all&seed=shot2',
    ready: async (page) => {
      await tonightPage(page, 'affirmation');
      await settled(page, 1500);
    },
  },
  {
    // My Chart: the large wheel with the Moon picked out and its reading up.
    name: '3-chart',
    query: 'scene=chart&save=all',
    ready: async (page) => {
      await sceneIs(page, 'ChartScene');
      await tap(page, 'row.body.moon');
      await page.waitForTimeout(1200);
    },
  },
  {
    // The Two of You: the bi-wheel with one line drawn across it and its card.
    name: '4-pair',
    query: 'scene=pair&save=all',
    ready: async (page) => {
      await sceneIs(page, 'PairScene');
      await page.waitForTimeout(600);
      await tap(page, 'row.aspect.');
      await page.waitForTimeout(1200);
    },
  },
  {
    // The journal: tonight's page, its prompt at the top and the field open under it.
    name: '5-journal',
    query: 'scene=page&save=all&seed=shot5',
    ready: async (page) => {
      await sceneIs(page, 'PageScene');
      await tap(page, 'skip');
      await tap(page, 'weather.1');
      await tap(page, 'write');
      // Nobody's real page: a few lines written for the shot.
      await page.locator('textarea').fill(JOURNAL_LINES);
      await settled(page, 1200);
    },
  },
  {
    // A lesson: a right answer, the option gold, the `why` on the card, Vesper pleased.
    // She praises a right answer only now and then: this seed is one where she does.
    name: '6-lesson',
    query: 'lesson=u4.1&t=4&save=all&seed=f',
    ready: async (page) => {
      // Answered here, by a tap on the right option, not by the bot: the bot reads on
      // within the second, and this card has to stay up while the shot is taken.
      const phase = (want) =>
        page.waitForFunction(
          (p) => {
            const c = window.__game?.world?.card;
            return !!c && c.phase === p && c.t >= 0.4;
          },
          want,
          { timeout: 20_000 },
        );
      await phase('ask');
      const at = await page.evaluate(() => {
        const right = window.__game.world.card.card.correct;
        return window.__game.card().options[right];
      });
      await page.touchscreen.tap(at.cssX, at.cssY);
      await phase('feedback');
      await settled(page, 2200);
    },
  },
];

const browser = await chromium.launch();
for (const [platform, { scale = 3, ...viewport }] of Object.entries(SIZES)) {
  // SHOT_PLATFORM=ipad retakes one platform's set.
  if (process.env.SHOT_PLATFORM && platform !== process.env.SHOT_PLATFORM) continue;
  mkdirSync(`${OUT}/${platform}`, { recursive: true });
  for (const { name, query, ready } of SHOTS) {
    // SHOT_ONLY=title retakes just the shots whose name contains it.
    if (process.env.SHOT_ONLY && !name.includes(process.env.SHOT_ONLY)) continue;
    const ctx = await browser.newContext({
      viewport,
      deviceScaleFactor: scale,
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('page error:', e.message));
    await page.goto(`${BASE}/?mute&${query}`);
    await ready(page);
    await page.screenshot({ path: `${OUT}/${platform}/${name}.png` });
    console.log(platform, name);
    await ctx.close();
  }
}
await browser.close();
