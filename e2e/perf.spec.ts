import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { installBot } from '../tools/autopilot.mjs';
import {
  collectErrors,
  glyphPoint,
  perfReset,
  perfStats,
  scene,
  tapAt,
  tapItem,
  waitForScene,
  world,
  type PerfRun,
} from './helpers';

// The four busiest things the app draws, each for five seconds on a CPU throttled four
// times over (Chrome's own throttle, through the DevTools protocol), measured by the
// app's `__perf()`; then the first search of the city table and the boot, throttled the
// same way.
//
// What a frame costs is read as one sim tick plus one render pass, each at its median and
// at its 95th percentile. That is a frame on a 60 Hz display, and it does not depend on
// how the host paces frames: the `perf` project runs Chromium with the frame-rate cap off
// (playwright.config.ts), so the sim keeps its 60 ticks a second while the page renders
// as often as it can, and most rendered frames have no tick in them at all. `__perf()`'s
// own per-frame percentiles (`frameP50`, `frameP95`) are printed beside them.
//
// The numbers are printed (`PERF {...}`) and attached to the report.
const THROTTLE = 4;
const SECONDS = 5;
const WARMUP_MS = 1500;
/** docs: a 60 Hz frame at the median, two of them at the 95th percentile. */
const MEDIAN_MS = 16.7;
const P95_MS = 33;
const SEARCH_MS = 150;
const BOOT_MS = 2500;

async function throttle(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
}

async function report(info: TestInfo, name: string, numbers: object): Promise<void> {
  console.log(`PERF ${name} ${JSON.stringify(numbers)}`);
  await info.attach(`${name}.json`, {
    body: JSON.stringify(numbers, null, 2),
    contentType: 'application/json',
  });
}

const ms = (v: number): number => +v.toFixed(2);

/** Five seconds of whatever is on screen, with `during` run while they pass. */
async function measure(
  page: Page,
  info: TestInfo,
  name: string,
  during?: (elapsed: () => number) => Promise<void>,
): Promise<PerfRun> {
  // The first frames bake sprite sheets and glyph caches: not what a frame costs.
  await page.waitForTimeout(WARMUP_MS);
  await perfReset(page);
  const t0 = Date.now();
  const elapsed = (): number => Date.now() - t0;
  if (during) await during(elapsed);
  await page.waitForTimeout(Math.max(0, SECONDS * 1000 - elapsed()));
  const seconds = elapsed() / 1000;
  const run = (await perfStats(page)).run;
  const numbers = {
    throttle: THROTTLE,
    seconds: ms(seconds),
    frame60Median: ms(run.simP50 + run.renderP50),
    frame60P95: ms(run.simP95 + run.renderP95),
    simP50: ms(run.simP50),
    simP95: ms(run.simP95),
    renderP50: ms(run.renderP50),
    renderP95: ms(run.renderP95),
    frameP50: ms(run.frameP50),
    frameP95: ms(run.frameP95),
    frameMax: ms(run.frameMax),
    slowFrames: run.slowFrames,
    framesPerSecond: ms(run.frames / seconds),
    ticksPerSecond: ms(run.ticks / seconds),
  };
  await report(info, name, numbers);
  // The clock kept up: the sim ran its 60 ticks a second through the throttle.
  expect(numbers.ticksPerSecond, 'sim ticks a second').toBeGreaterThan(55);
  expect(numbers.frame60Median, 'median tick + median render, ms').toBeLessThan(MEDIAN_MS);
  expect(numbers.frame60P95, '95th percentile tick + render, ms').toBeLessThan(P95_MS);
  // The frames as they came, catch-up ticks and all.
  expect(run.frameP50, 'median frame as measured, ms').toBeLessThan(MEDIAN_MS);
  expect(run.frameP95, '95th percentile frame as measured, ms').toBeLessThan(P95_MS);
  return run;
}

test.describe.configure({ mode: 'serial' });

test('performance: a reading', async ({ page }, info) => {
  const errors = collectErrors(page);
  // Stargazing with misses off never ends, so the bot turns cards for as long as wanted.
  await page.goto('/?mute&perf&god&save=all&seed=perf&lesson=stargazing');
  await waitForScene(page, 'GameScene');
  await page.evaluate(installBot, {});
  await throttle(page);
  const from = await world(page);
  await measure(page, info, 'reading');
  const to = await world(page);
  expect(to.phase).toBe('play');
  expect(to.asked - from.asked, 'questions the bot answered').toBeGreaterThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('performance: the large chart wheel', async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&perf&save=all&scene=chart');
  await waitForScene(page, 'ChartScene');
  await throttle(page);
  // A glyph tapped a second in: the wheel dims round it and the card slides up over it.
  const moon = await glyphPoint(page, 'moon');
  await measure(page, info, 'chart', async () => {
    await page.waitForTimeout(1000);
    await tapAt(page, moon);
    await page.waitForTimeout(2000);
    await tapItem(page, 'tab.aspects', 'ChartScene');
  });
  expect(await scene<string>(page, 's.tab')).toBe('aspects');
  expect(errors).toEqual([]);
});

test('performance: the bi-wheel', async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&perf&save=all&scene=pair');
  await waitForScene(page, 'PairScene');
  await throttle(page);
  const first = await scene<string>(page, '`row.${s.rowId(0)}`');
  await measure(page, info, 'pair', async () => {
    await page.waitForTimeout(1000);
    await tapItem(page, first, 'PairScene');
  });
  expect(await scene<boolean>(page, 's.card.isOpen')).toBe(true);
  expect(errors).toEqual([]);
});

test('performance: the course, scrolling', async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&perf&save=all&scene=course');
  await waitForScene(page, 'CourseScene');
  await throttle(page);
  const size = page.viewportSize() ?? { width: 390, height: 844 };
  await page.mouse.move(size.width / 2, size.height / 2);
  const top = await scene<number>(page, 's.scroll.offset');
  let travelled = 0;
  await measure(page, info, 'course', async (elapsed) => {
    // Up the whole path and down again, a notch every twentieth of a second.
    let last = top;
    while (elapsed() < SECONDS * 1000 - 100) {
      const up = Math.floor(elapsed() / 1250) % 2 === 0;
      await page.mouse.wheel(0, up ? -40 : 40);
      await page.waitForTimeout(40);
      const now = await scene<number>(page, 's.scroll.offset');
      travelled += Math.abs(now - last);
      last = now;
    }
  });
  expect(travelled, 'buffer px scrolled').toBeGreaterThan(200);
  expect(errors).toEqual([]);
});

test('performance: the first search of the city table', async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=all');
  await waitForScene(page, 'TitleScene');
  await throttle(page);
  // As the birth form does it: the table's chunk is fetched, then searched as typed. The
  // first search also builds the index.
  const numbers = (await page.evaluate(`(async () => {
    const t0 = performance.now();
    const places = await import('/src/places/index.ts');
    const t1 = performance.now();
    const first = places.searchCities('lis');
    const t2 = performance.now();
    const second = places.searchCities('lisb');
    const t3 = performance.now();
    return {
      importMs: t1 - t0,
      firstSearchMs: t2 - t1,
      secondSearchMs: t3 - t2,
      results: first.length,
      top: second[0] ? second[0].name : '',
    };
  })()`)) as {
    importMs: number;
    firstSearchMs: number;
    secondSearchMs: number;
    results: number;
    top: string;
  };
  await report(info, 'search', {
    throttle: THROTTLE,
    ...numbers,
    importMs: ms(numbers.importMs),
    firstSearchMs: ms(numbers.firstSearchMs),
    secondSearchMs: ms(numbers.secondSearchMs),
  });
  expect(numbers.results).toBeGreaterThan(0);
  expect(numbers.top).toBe('Lisbon');
  expect(numbers.firstSearchMs, 'first search, ms').toBeLessThan(SEARCH_MS);
  expect(errors).toEqual([]);
});

test('performance: boot to the title', async ({ page }, info) => {
  const errors = collectErrors(page);
  // The page's clock starts at navigation; this notes when the title is first on top.
  await page.addInitScript(() => {
    const w = window as unknown as { __titleAt?: number; __scene?: { name(): string } };
    const poll = (): void => {
      if (w.__scene?.name() === 'TitleScene') w.__titleAt = performance.now();
      else setTimeout(poll, 4);
    };
    poll();
  });
  // Once unthrottled, so the dev server has every module transformed: what is timed is
  // the browser's work, not Vite's.
  await page.goto('/?mute&save=all');
  await waitForScene(page, 'TitleScene');
  const warm = await page.evaluate('window.__titleAt');
  await throttle(page);
  await page.goto('/?mute&save=all&boot=throttled');
  await waitForScene(page, 'TitleScene');
  const throttled = (await page.evaluate('window.__titleAt')) as number;
  await report(info, 'boot', {
    throttle: THROTTLE,
    titleMs: ms(throttled),
    unthrottledMs: ms(warm as number),
  });
  expect(throttled, 'boot to the title, ms').toBeLessThan(BOOT_MS);
  expect(errors).toEqual([]);
});
