import { expect, type Page } from '@playwright/test';

// Everything here goes through the dev-only hooks `window.__scene`, `window.__game`,
// `window.__save` and `window.__perf` (src/main.ts, docs/tech-stack.md → "Dev hooks"), so
// taps land on real item rects instead of hard-coded coordinates.

export interface Point {
  x: number;
  y: number;
}

/** The handful of world fields the tests read. */
export interface WorldProbe {
  tick: number;
  /** `play` or `over`. */
  phase: string;
  /** The lesson id. */
  lesson: string;
  asked: number;
  right: number;
  misses: number;
  /** Cards shown so far. */
  cards: number;
  xp: number;
  lives: number;
  /** The card's phase: `idle`, `teach`, `ask`, `feedback`. */
  card: string;
  /** Options on the card, and which is right (-1 with no question up). */
  options: number;
  correct: number;
}

/** `__game.card()`: where to tap the card that is up. */
export interface CardPoints {
  phase: 'teach' | 'ask' | 'feedback';
  card: Point;
  options: Point[];
  cont: Point | null;
}

export interface PerfRun {
  frames: number;
  ticks: number;
  sim: number;
  render: number;
  frame: number;
  frameMax: number;
  slowFrames: number;
  intervalMax: number;
  simP50: number;
  simP95: number;
  renderP50: number;
  renderP95: number;
  frameP50: number;
  frameP95: number;
}

export interface PerfStats {
  fps: number;
  tps: number;
  frame: number;
  run: PerfRun;
  entities: number;
  particles: number;
}

/** The parts of the save the tests assert on (`__save()`). */
export interface SaveProbe {
  xp: number;
  people: { id: number; name: string; kind: string; birth: Record<string, unknown> }[];
  settings: { music: number; sfx: number; haptics: boolean; clock24: boolean };
  progress: { finished: string[]; passed: string[]; best: Record<string, number> };
  seen: Record<string, boolean>;
  kept: number;
  streak: { day: number; length: number; best: number };
  tonight: { day: number };
  small: { day: number; id: string; state: string } | null;
  firstRun: { step: string; day: number; later: number };
}

interface CssPoint {
  cssX: number;
  cssY: number;
}

interface Hooks {
  __scene?: {
    name(): string;
    items(): ({ id: string } & CssPoint)[];
    point(x: number, y: number): CssPoint;
    flow: { top(): unknown };
  };
  __game?: {
    world: unknown;
    pause(): CssPoint;
    card(): {
      phase: CardPoints['phase'];
      card: CssPoint;
      options: CssPoint[];
      cont: CssPoint | null;
    } | null;
  };
  __save?: () => SaveProbe;
  __perf?: (() => PerfStats) & { reset(): void };
}

/** Console errors and uncaught exceptions; assert it is empty at the end of a test. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

export function sceneName(page: Page): Promise<string | undefined> {
  return page.evaluate(() => (window as unknown as Hooks).__scene?.name());
}

export async function waitForScene(page: Page, name: string, timeout = 15_000): Promise<void> {
  await expect.poll(() => sceneName(page), { timeout, message: name }).toBe(name);
}

/**
 * Evaluates `expr` in the page with `s` bound to the scene on top, for state no hook
 * carries (a model, a scroll offset). `expr` is JavaScript source, e.g. `'s.page()'`.
 */
export function scene<T>(page: Page, expr: string): Promise<T> {
  return page.evaluate(`(() => { const s = window.__scene.flow.top(); return ${expr}; })()`);
}

const touch = new WeakMap<Page, boolean>();

/** A tap where the context has a touchscreen, a click where it has a mouse. */
export async function tapAt(page: Page, p: Point): Promise<void> {
  let t = touch.get(page);
  if (t === undefined) {
    t = await page.evaluate(() => navigator.maxTouchPoints > 0);
    touch.set(page, t);
  }
  if (t) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
}

/** The ids `__scene.items()` lists now. */
export function itemIds(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      (window as unknown as Hooks).__scene
        ?.items()
        .map((i) => i.id)
        .sort() ?? [],
  );
}

export async function hasItem(page: Page, id: string): Promise<boolean> {
  return (await itemIds(page)).includes(id);
}

function itemPoint(page: Page, id: string, scene?: string): Promise<Point | null> {
  return page.evaluate(
    ([id, scene]) => {
      const s = (window as unknown as Hooks).__scene;
      if (!s || (scene && s.name() !== scene)) return null;
      const it = s.items().find((i) => i.id === id);
      return it ? { x: it.cssX, y: it.cssY } : null;
    },
    [id, scene] as const,
  );
}

/**
 * Waits for item `id` to be laid out (on `scene`, when one is named: `back` and `next`
 * are on many screens), then taps its centre. An item below the fold of a scrolling
 * screen is wheeled into view first.
 */
export async function tapItem(page: Page, id: string, scene?: string): Promise<void> {
  let at: Point | null = null;
  await expect
    .poll(async () => (at = await itemPoint(page, id, scene)) !== null, {
      timeout: 15_000,
      message: `${scene ?? 'the top scene'} item "${id}"`,
    })
    .toBe(true);
  const height = page.viewportSize()?.height ?? 0;
  for (let i = 0; i < 12; i++) {
    const p = at as unknown as Point;
    if (p.y >= 8 && p.y <= height - 8) break;
    await page.mouse.move(p.x, height / 2);
    await page.mouse.wheel(0, p.y < 8 ? -160 : 160);
    await page.waitForTimeout(120);
    at = (await itemPoint(page, id, scene)) ?? at;
  }
  // A scene change runs from update(), and a screen's layout follows its first frame.
  await page.waitForTimeout(150);
  at = (await itemPoint(page, id, scene)) ?? at;
  await tapAt(page, at as unknown as Point);
}

/** Taps `id` again and again until `until` is true: for screens that ignore early taps. */
export async function tapUntil(
  page: Page,
  id: string,
  until: () => Promise<boolean>,
  tries = 40,
): Promise<void> {
  for (let i = 0; i < tries; i++) {
    if (await until()) return;
    const p = await itemPoint(page, id);
    if (p) await tapAt(page, p);
    await page.waitForTimeout(250);
  }
  expect(await until(), `tapping "${id}" got there`).toBe(true);
}

export function probe(page: Page): Promise<WorldProbe | null> {
  return page.evaluate(() => {
    interface W {
      tick: number;
      phase: string;
      run: { score: number; lives: number };
      lesson: {
        spec: { id: string };
        asked: number;
        right: number;
        misses: number;
        cards: number;
      };
      card: { phase: string; card: { options: string[]; correct: number } | null };
    }
    const w = (window as unknown as Hooks).__game?.world as W | null | undefined;
    if (!w) return null;
    return {
      tick: w.tick,
      phase: w.phase,
      lesson: w.lesson.spec.id,
      asked: w.lesson.asked,
      right: w.lesson.right,
      misses: w.lesson.misses,
      cards: w.lesson.cards,
      xp: w.run.score,
      lives: w.run.lives,
      card: w.card.phase,
      options: w.card.card?.options.length ?? 0,
      correct: w.card.card?.correct ?? -1,
    };
  });
}

export async function world(page: Page): Promise<WorldProbe> {
  const w = await probe(page);
  if (!w) throw new Error('no reading is running');
  return w;
}

export function save(page: Page): Promise<SaveProbe> {
  return page.evaluate(() => {
    const s = (window as unknown as Hooks).__save?.();
    if (!s) throw new Error('no __save hook');
    return JSON.parse(JSON.stringify(s)) as SaveProbe;
  });
}

/** CSS-px centre of the HUD pause button. */
export function pausePoint(page: Page): Promise<Point> {
  return page.evaluate(() => {
    const p = (window as unknown as Hooks).__game!.pause();
    return { x: p.cssX, y: p.cssY };
  });
}

/** Where the card view has put the card, its options and CONTINUE; null with no card up. */
export function cardPoints(page: Page): Promise<CardPoints | null> {
  return page.evaluate(() => {
    const c = (window as unknown as Hooks).__game?.card();
    if (!c) return null;
    const at = (p: CssPoint): { x: number; y: number } => ({ x: p.cssX, y: p.cssY });
    return {
      phase: c.phase,
      card: at(c.card),
      options: c.options.map(at),
      cont: c.cont ? at(c.cont) : null,
    };
  });
}

/** Buffer px (a scene's own rects) → the CSS px to tap. */
export function bufferPoint(page: Page, x: number, y: number): Promise<Point> {
  return page.evaluate(
    ([x, y]) => {
      const p = (window as unknown as Hooks).__scene!.point(x, y);
      return { x: p.cssX, y: p.cssY };
    },
    [x, y] as const,
  );
}

export async function waitForPhase(page: Page, phase: string, timeout = 10_000): Promise<void> {
  await expect
    .poll(async () => (await probe(page))?.card, { timeout, message: `card phase ${phase}` })
    .toBe(phase);
}

/** What changes whenever a press is taken: the card's phase, the cards shown, the answers. */
function stamp(w: WorldProbe | null): string {
  return w ? `${w.phase}:${w.card}:${w.cards}:${w.asked}` : 'none';
}

/**
 * Presses until the reading takes it. A card ignores presses for its first quarter to
 * half second, and an ignored press changes nothing, so trying again is safe and needs
 * no fixed wait.
 */
async function pressUntilTaken(page: Page, press: () => Promise<void>): Promise<void> {
  const before = stamp(await probe(page));
  for (let i = 0; i < 30; i++) {
    await press();
    for (let j = 0; j < 6; j++) {
      await page.waitForTimeout(50);
      if (stamp(await probe(page)) !== before) return;
    }
  }
  throw new Error(`the reading took no press (${before})`);
}

/** Taps the right option, or a wrong one, of the question on screen. */
export async function answer(page: Page, right: boolean): Promise<void> {
  await waitForPhase(page, 'ask');
  const w = await world(page);
  const row = right ? w.correct : (w.correct + 1) % w.options;
  await pressUntilTaken(page, async () => {
    const c = await cardPoints(page);
    const p = c?.phase === 'ask' ? c.options[row] : undefined;
    if (p) await tapAt(page, p);
  });
}

/** CONTINUE on a teach card or on feedback. */
export async function tapNext(page: Page): Promise<void> {
  await pressUntilTaken(page, async () => {
    const c = await cardPoints(page);
    if (c && c.phase !== 'ask' && c.cont) await tapAt(page, c.cont);
  });
}

export interface PlayOptions {
  /** How many questions to get wrong, from the first one on. Default none. */
  wrong?: number;
  /** Answer with the keys `1`–`4` and `Enter` instead of taps. */
  keys?: boolean;
}

/**
 * Plays the reading on screen to its end: reads on through teach cards and feedback and
 * answers every question from `world.card` (right, after `wrong` wrong ones). Returns
 * once the results are up, with the world as it ended.
 */
export async function playReading(page: Page, opts: PlayOptions = {}): Promise<WorldProbe> {
  let wrong = opts.wrong ?? 0;
  for (let i = 0; i < 400; i++) {
    if ((await sceneName(page)) === 'ResultsOverlay') return world(page);
    const w = await probe(page);
    if (!w || w.phase === 'over' || w.card === 'idle') {
      await page.waitForTimeout(60);
      continue;
    }
    if (w.card === 'ask') {
      const right = wrong <= 0;
      wrong--;
      if (opts.keys) {
        const row = right ? w.correct : (w.correct + 1) % w.options;
        await pressUntilTaken(page, () => page.keyboard.press(`Digit${row + 1}`));
      } else await answer(page, right);
    } else if (opts.keys) await pressUntilTaken(page, () => page.keyboard.press('Enter'));
    else await tapNext(page);
  }
  throw new Error('the reading did not end');
}

/** Reads on through any teach cards until a question is up. */
export async function reachQuestion(page: Page): Promise<void> {
  for (let i = 0; i < 12; i++) {
    await expect
      .poll(async () => (await probe(page))?.card ?? '', { timeout: 10_000 })
      .toMatch(/^(ask|teach)$/);
    if ((await probe(page))?.card === 'ask') return;
    await tapNext(page);
  }
  throw new Error('no question after twelve cards');
}

export interface BirthDetails {
  name: string;
  /** Typed into the place field; the first result is picked. */
  city: string;
  /** Taps on each stepper's plus (or, negative, its minus) from 1 January 1990, 12:00 PM. */
  day?: number;
  month?: number;
  year?: number;
  hour?: number;
  minute?: number;
  /** The AM / PM toggle; the hour stepper goes round the clock face without changing it. */
  ampm?: 'am' | 'pm';
  /** `kind.0`..`kind.3` (partner, friend, family, colleague); not on the player's form. */
  kind?: number;
}

/**
 * Fills the birth form that is on screen and taps SAVE: the name typed into its DOM
 * field, the date and time stepped, a city searched and the first result picked.
 */
export async function fillBirthForm(page: Page, d: BirthDetails): Promise<void> {
  const form = 'BirthFormScene';
  await waitForScene(page, form);
  // The DOM input exists only while its field is open.
  await tapItem(page, 'name', form);
  const name = page.getByTestId('field-name');
  await name.fill(d.name);
  await name.press('Enter');
  await expect(name).toHaveCount(0);

  if (d.kind !== undefined) await tapItem(page, `kind.${d.kind}`, form);
  // A stepper steps on pointer-down: one tap is one step.
  for (const part of ['day', 'month', 'year', 'hour', 'minute'] as const) {
    const n = d[part] ?? 0;
    for (let i = 0; i < Math.abs(n); i++) {
      await tapItem(page, `${part}.${n > 0 ? 'plus' : 'minus'}`, form);
    }
  }
  if (d.ampm) await tapItem(page, `ampm.${d.ampm === 'am' ? 0 : 1}`, form);

  await tapItem(page, 'place', form);
  await page.getByTestId('field-place').fill(d.city);
  // The city table is fetched the first time the field opens.
  await tapItem(page, 'result.0', form);
  // CHANGE stands where the search was once a place is chosen.
  await expect.poll(() => hasItem(page, 'change'), { message: 'a place chosen' }).toBe(true);
  await tapItem(page, 'save', form);
}

/** Loads one of the app's own modules in the page: the instance the app itself runs. */
const LOAD = `(path) => import(/* @vite-ignore */ path)`;

/**
 * A stored player for tests that need the real store (a reload must find what was
 * saved): the dev save's Juniper, added through the save's own API on a first launch,
 * then the page is opened again. Ends on the title. `query` is appended to the URL
 * (`'&day=20800'`).
 */
export async function storedPlayer(page: Page, query = ''): Promise<void> {
  await page.goto(`/?mute${query}`);
  await waitForScene(page, 'OnboardingScene');
  await page.evaluate(`(async () => {
    const load = ${LOAD};
    const meta = await load('/src/meta/index.ts');
    const dev = await load('/src/ui/debugSaves.ts');
    const p = dev.DEBUG_PEOPLE[0];
    if (meta.addPerson({ name: p.name, kind: p.kind, birth: p.birth }) !== 0) {
      throw new Error('the player was not added');
    }
    meta.markSeen('onboarded');
    // Past the first run, as anyone who has used the app for a while is.
    meta.setFirstRunStep('done');
    await meta.flushSave();
  })()`);
  await page.goto(`/?mute${query}`);
  await waitForScene(page, 'TitleScene');
}

/**
 * A stored player who has just finished the chart intro: the same Juniper, onboarded today
 * with the first run ahead of her. Ends on the first run's first card.
 */
export async function storedFirstRun(page: Page, query = ''): Promise<void> {
  await page.goto(`/?mute${query}`);
  await waitForScene(page, 'OnboardingScene');
  await page.evaluate(`(async () => {
    const load = ${LOAD};
    const meta = await load('/src/meta/index.ts');
    const dev = await load('/src/ui/debugSaves.ts');
    const p = dev.DEBUG_PEOPLE[0];
    if (meta.addPerson({ name: p.name, kind: p.kind, birth: p.birth }) !== 0) {
      throw new Error('the player was not added');
    }
    meta.beginFirstRun(meta.today());
    await meta.flushSave();
  })()`);
  await page.goto(`/?mute${query}`);
  await waitForScene(page, 'FirstRunScene');
}

/** Opens the page again on the stored save, once pending writes are in storage. */
export async function reload(page: Page): Promise<void> {
  await page.evaluate(`(async () => {
    const load = ${LOAD};
    await (await load('/src/meta/index.ts')).flushSave();
    await (await load('/src/meta/journalStore.ts')).flushJournal();
  })()`);
  await page.reload();
}

export function perfStats(page: Page): Promise<PerfStats> {
  return page.evaluate(() => (window as unknown as Hooks).__perf!());
}

export function perfReset(page: Page): Promise<void> {
  return page.evaluate(() => (window as unknown as Hooks).__perf!.reset());
}

/**
 * The middle of the region of the wheel on screen (`scene.spec`) where a tap lands on
 * `body`, in CSS px: glyphs are not menu items, so the wheel's own hit test finds it.
 * `of` is `other` for the outer ring of a bi-wheel.
 */
export async function glyphPoint(
  page: Page,
  body: string,
  of: 'chart' | 'other' = 'chart',
): Promise<Point> {
  const at = await page.evaluate(`(async () => {
    const load = ${LOAD};
    const { wheelHit } = await load('/src/ui/wheel.ts');
    const spec = window.__scene.flow.top().spec;
    const reach = spec.radius + 16;
    let sx = 0, sy = 0, n = 0;
    for (let y = spec.cy - reach; y <= spec.cy + reach; y++) {
      for (let x = spec.cx - reach; x <= spec.cx + reach; x++) {
        const hit = wheelHit(spec, x, y);
        if (hit && hit.body === ${JSON.stringify(body)} && hit.of === ${JSON.stringify(of)}) {
          sx += x; sy += y; n++;
        }
      }
    }
    return n > 0 ? { x: sx / n, y: sy / n } : null;
  })()`);
  if (!at) throw new Error(`no glyph for ${body} on the wheel`);
  const p = at as Point;
  return bufferPoint(page, p.x, p.y);
}
