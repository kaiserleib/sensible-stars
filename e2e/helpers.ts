import { expect, type Page } from '@playwright/test';

// Everything here goes through the dev-only hooks `window.__scene`, `window.__game` and
// `window.__perf` (src/main.ts, docs/tech-stack.md → "Dev hooks"), so taps land on real
// item rects instead of hard-coded coordinates.

export interface Point {
  x: number;
  y: number;
}

/** The handful of world fields the smoke test reads. Extend it per test. */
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

export interface PerfRun {
  frames: number;
  ticks: number;
  sim: number;
  render: number;
  frame: number;
  frameMax: number;
  slowFrames: number;
  intervalMax: number;
}

export interface PerfStats {
  fps: number;
  tps: number;
  run: PerfRun;
  entities: number;
  particles: number;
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
  return page.evaluate(() =>
    (window as unknown as { __scene?: { name(): string } }).__scene?.name(),
  );
}

export async function waitForScene(page: Page, name: string, timeout = 15_000): Promise<void> {
  await expect.poll(() => sceneName(page), { timeout, message: name }).toBe(name);
}

/** Waits for `scene` to be on top with item `id` laid out, then taps the item's centre. */
export async function tapItem(page: Page, scene: string, id: string): Promise<void> {
  let at: Point | null = null;
  await expect
    .poll(
      async () => {
        at = await page.evaluate(
          ([scene, id]) => {
            const s = (
              window as unknown as {
                __scene?: {
                  name(): string;
                  items(): { id: string; cssX: number; cssY: number }[];
                };
              }
            ).__scene;
            if (!s || s.name() !== scene) return null;
            const it = s.items().find((i) => i.id === id);
            return it ? { x: it.cssX, y: it.cssY } : null;
          },
          [scene, id] as const,
        );
        return at !== null;
      },
      { timeout: 15_000, message: `${scene} item "${id}"` },
    )
    .toBe(true);
  // Menus ignore input for a moment after they open; scene changes run from update().
  await page.waitForTimeout(250);
  const p = at as unknown as Point;
  await page.touchscreen.tap(p.x, p.y);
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
    const w = (window as unknown as { __game?: { world: W | null } }).__game?.world;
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

/** CSS-px centre of the HUD pause button. */
export function pausePoint(page: Page): Promise<Point> {
  return page.evaluate(() => {
    const p = (
      window as unknown as { __game: { pause(): { cssX: number; cssY: number } } }
    ).__game.pause();
    return { x: p.cssX, y: p.cssY };
  });
}

export async function waitForPhase(page: Page, phase: string, timeout = 10_000): Promise<void> {
  await expect
    .poll(async () => (await probe(page))?.card, { timeout, message: `card phase ${phase}` })
    .toBe(phase);
}

/**
 * The CSS-px centre of option row `i` (docs/art-direction.md → "Reading layout": rows of
 * 30 px from y 266 with 3 px gaps, in playfield px).
 */
export function optionPoint(page: Page, i: number): Promise<Point> {
  return page.evaluate((row) => {
    const p = (
      window as unknown as {
        __game: { point(x: number, y: number): { cssX: number; cssY: number } };
      }
    ).__game.point(120, 266 + row * 33 + 15);
    return { x: p.cssX, y: p.cssY };
  }, i);
}

/** Taps the right option, or a wrong one, of the question on screen. */
export async function answer(page: Page, right: boolean): Promise<void> {
  const w = await probe(page);
  if (!w || w.card !== 'ask') throw new Error('no question on screen');
  const row = right ? w.correct : (w.correct + 1) % w.options;
  // A question ignores taps for its first quarter second.
  await page.waitForTimeout(350);
  const p = await optionPoint(page, row);
  await page.touchscreen.tap(p.x, p.y);
}

/** Taps the card: CONTINUE on a teach card or feedback. */
export async function tapNext(page: Page): Promise<void> {
  // Feedback ignores taps for its first half second.
  await page.waitForTimeout(600);
  // Inside the card whether it is a question (y 116 to 260) or a teach card: in feedback
  // the option rows do nothing.
  const p = await page.evaluate(() => {
    const c = (
      window as unknown as {
        __game: { point(x: number, y: number): { cssX: number; cssY: number } };
      }
    ).__game.point(120, 180);
    return { x: c.cssX, y: c.cssY };
  });
  await page.touchscreen.tap(p.x, p.y);
}

export function perfStats(page: Page): Promise<PerfStats> {
  return page.evaluate(() => (window as unknown as { __perf(): PerfStats }).__perf());
}

export function perfReset(page: Page): Promise<void> {
  return page.evaluate(() => (window as unknown as { __perf: { reset(): void } }).__perf.reset());
}
