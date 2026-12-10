// Store screenshots from the dev server: `npx vite --port 5141` then
// `node tools/release/screenshots.mjs [outDir]`. Dev flags (?t, ?god, ?save) and the
// `window.__scene` / `window.__game` hooks only exist in dev builds, which is why this
// doesn't run against `dist/`.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import process from 'node:process';
import { installBot } from '../autopilot.mjs';

const BASE = process.env.SHOT_URL ?? 'http://localhost:5141';
const OUT = process.argv[2] ?? 'store/screenshots';

// App Store 6.9" (1290x2796) and Play phone (1080x1920; Play rejects anything taller than 2:1).
const SIZES = {
  ios: { width: 430, height: 932 },
  android: { width: 360, height: 640 },
  // App Store 13" iPad (2048x2732).
  ipad: { width: 1024, height: 1366, scale: 2 },
};

const TITLE = 'TitleScene';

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

/** The god bot on the controls of the reading that `?lesson=` booted into. */
async function play(page) {
  await page.waitForFunction(() => !!window.__game?.world);
  await page.evaluate(installBot, {});
}

/**
 * The app's photogenic moments: `query` is the dev flags that boot nearest to one
 * (docs/tech-stack.md → "Dev URL flags"; `?mute` is added), and `ready` takes the page
 * the rest of the way and returns when the shot can be taken. The store ticket chooses
 * among them, orders them and writes the captions.
 */
const SHOTS = [
  {
    // The chart being cast: the finished wheel, and Vesper saying so.
    name: '1-cast',
    query: 'scene=cast&seed=shot1',
    ready: async (page) => {
      await sceneIs(page, 'CastScene');
      await page.waitForFunction(() => window.__scene.flow.top().step === 'ready', null, {
        timeout: 20_000,
      });
      await page.waitForTimeout(2500);
    },
  },
  {
    // A right answer: the option gold, the `why` on the card, Vesper pleased.
    name: '2-answer',
    query: 'lesson=u2.1&t=4&save=mid&seed=shot2',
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
    // The two of you: the bi-wheel with one line drawn across it.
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
    // A constellation earned: the last question of a Checkpoint `mid` has not passed.
    name: '5-constellation',
    query: 'lesson=u3.cp&t=11&god&save=mid&seed=shot5',
    ready: async (page) => {
      await play(page);
      await sceneIs(page, 'ResultsOverlay');
      // The numbers count up, then the stars come out one by one and the lines join them.
      await page.waitForTimeout(5000);
    },
  },
  {
    name: '6-title',
    query: 'save=all',
    ready: async (page) => {
      await sceneIs(page, TITLE);
      await page.waitForTimeout(2500);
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
