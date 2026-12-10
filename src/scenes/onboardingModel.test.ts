import { describe, expect, it } from 'vitest';
import { problems } from '../../tests/contentRules';
import { chartFromLongitudes } from '../astro';
import { BODIES, SIGNS, type BodyId, type Chart } from '../astro/types';
import { NAME_PROBE } from '../content/limits';
import { VESPER } from '../content/vesper';
import { wrapText } from '../gfx/wrap';
import { readPlacement } from '../lore';
import { fixturePeople } from '../sim/fixtures';
import { layoutReading } from '../ui/reading';
import { castCount } from '../ui/wheel';
import {
  acceptsTap,
  BUBBLE_PAUSE,
  bubbleStart,
  CAST,
  CAST_CARD_MAX,
  CAST_STRIP_H,
  castAdvance,
  castBodies,
  castDuration,
  castFinish,
  castLayout,
  castLine,
  castProgress,
  castSteps,
  castTap,
  createCast,
  currentStep,
  DROP_PITCHES,
  dropPitch,
  entryStep,
  landedAt,
  landTime,
  NO_TIME_LATER,
  NO_TIME_TITLE,
  noTimeBody,
  ONBOARDING_PAGES,
  OUTRO_LINE,
  PAGE_LOCK,
  pagesBack,
  pagesTap,
  pageTime,
  stepCount,
  type CastStep,
  type PagesState,
} from './onboardingModel';

const LONS: Record<BodyId, number> = {
  sun: 95,
  moon: 275,
  mercury: 100,
  venus: 65,
  mars: 185,
  jupiter: 35,
  saturn: 215,
  uranus: 300,
  neptune: 330,
  pluto: 245,
  asc: 155,
  mc: 65,
  node: 20,
};

const timed = (): Chart => fixturePeople()[0]!.chart;

/** A chart with no birth time: no rising sign or Midheaven, and the listed bodies unknown. */
function untimed(...unknown: BodyId[]): Chart {
  const lons: Partial<Record<BodyId, number>> = { ...LONS };
  delete lons.asc;
  delete lons.mc;
  for (const b of unknown) delete lons[b];
  return chartFromLongitudes(lons);
}

const TICK = 1 / 60;

describe("Vesper's pages", () => {
  const lines = ONBOARDING_PAGES.flat();

  it('are two pages of up to three bubbles', () => {
    expect(ONBOARDING_PAGES).toHaveLength(2);
    for (const page of ONBOARDING_PAGES) {
      expect(page.length).toBeGreaterThan(0);
      expect(page.length).toBeLessThanOrEqual(3);
    }
  });

  it("keep Vesper's rules: three lines, ASCII, no banned words", () => {
    const entries = [...lines, OUTRO_LINE].map((text, i) => ({
      path: `onboarding.${i}`,
      text,
      limit: 'vesper' as const,
    }));
    expect(entries.flatMap((e) => problems(e, false))).toEqual([]);
  });

  it('promise nothing and raise no voice', () => {
    for (const text of [
      ...lines,
      OUTRO_LINE,
      NO_TIME_TITLE,
      NO_TIME_LATER,
      noTimeBody(untimed('moon')),
    ]) {
      expect(text).not.toMatch(/!/);
      expect(text.toLowerCase()).not.toMatch(
        /\bwill (be|find|meet|get|have)\b|predict|future|lucky/,
      );
    }
  });

  it('say what the idea is and that the details stay here', () => {
    const first = ONBOARDING_PAGES[0]!.join(' ').toLowerCase();
    expect(first).toContain('astronomy');
    expect(first).toContain('tradition');
    expect(first).toContain('advice');
    expect(ONBOARDING_PAGES[1]!.join(' ')).toContain('stays on this device');
  });

  it('type one bubble after another', () => {
    const chars = [60, 30, 90];
    expect(bubbleStart(chars, 0, 60)).toBe(0);
    expect(bubbleStart(chars, 1, 60)).toBeCloseTo(1 + BUBBLE_PAUSE);
    expect(bubbleStart(chars, 2, 60)).toBeCloseTo(1.5 + 2 * BUBBLE_PAUSE);
    expect(pageTime(chars, 60)).toBeCloseTo(3 + 2 * BUBBLE_PAUSE);
    expect(pageTime([], 60)).toBe(0);
  });

  it('a tap finishes the typing, the next turns the page, the last opens the form', () => {
    const s: PagesState = { page: 0, t: 0 };
    expect(pagesTap(s, 3)).toBe('ignored');
    s.t = PAGE_LOCK;
    expect(pagesTap(s, 3)).toBe('filled');
    expect(s).toEqual({ page: 0, t: 3 });
    expect(pagesTap(s, 3)).toBe('turned');
    expect(s).toEqual({ page: 1, t: 0 });
    // The tap that turned the page cannot also close the next one.
    expect(pagesTap(s, 3)).toBe('ignored');
    s.t = 5;
    expect(pagesTap(s, 3)).toBe('form');
    expect(s.page).toBe(1);
  });

  it('BACK goes to the page before, typed in, and stops at the first', () => {
    const s: PagesState = { page: 1, t: 0.1 };
    expect(pagesBack(s)).toBe(true);
    expect(s.page).toBe(0);
    expect(pagesTap(s, 3)).toBe('turned');
    s.page = 0;
    expect(pagesBack(s)).toBe(false);
  });

  it('a saved player who is not onboarded resumes at the cast', () => {
    expect(entryStep(false)).toBe('pages');
    expect(entryStep(true)).toBe('cast');
  });
});

describe('the steps of a cast', () => {
  it('names the big three for a chart with a birth time', () => {
    expect(castSteps(timed(), true)).toEqual(['cast', 'ready', 'sun', 'moon', 'rising', 'outro']);
  });

  it('without a birth time says what the time would add, in place of the rising sign', () => {
    expect(castSteps(untimed(), true)).toEqual(['cast', 'ready', 'sun', 'moon', 'noTime', 'outro']);
  });

  it('leaves out a Moon that changed sign that day, and says so', () => {
    const chart = untimed('moon');
    expect(castSteps(chart, true)).toEqual(['cast', 'ready', 'sun', 'noTime', 'outro']);
    expect(noTimeBody(chart)).toContain('Moon');
    expect(noTimeBody(untimed())).not.toContain('Moon');
  });

  it('is short for someone added from People', () => {
    expect(castSteps(timed(), false)).toEqual(['cast', 'done']);
    expect(castSteps(untimed(), false)).toEqual(['cast', 'done']);
  });

  it('counts the cards', () => {
    const s = createCast(untimed(), true);
    const seen: string[] = [];
    for (s.index = 0; s.index < s.steps.length; s.index++) seen.push(stepCount(s));
    expect(seen).toEqual(['', '', '1 OF 3', '2 OF 3', '3 OF 3', '']);
  });
});

describe("the cast's timeline", () => {
  it('brings in the known bodies in order', () => {
    expect(castBodies(timed())).toEqual([...BODIES]);
    expect(castBodies(untimed('moon'))).toEqual(
      BODIES.filter((b) => b !== 'moon' && b !== 'asc' && b !== 'mc'),
    );
  });

  it('lands a planet every 0.15 s after 2.4 s of rings', () => {
    expect(landTime(0)).toBeCloseTo(2.55);
    expect(landTime(12)).toBeCloseTo(4.35);
    expect(castDuration(13)).toBeCloseTo(4.35);
    expect(landedAt(0, 13)).toBe(0);
    expect(landedAt(2.5, 13)).toBe(0);
    for (let k = 0; k < 13; k++) {
      expect(landedAt(landTime(k) - 0.01, 13)).toBe(k);
      expect(landedAt(landTime(k), 13)).toBe(k + 1);
    }
    expect(landedAt(99, 11)).toBe(11);
  });

  it("agrees with the wheel's own count of landed planets", () => {
    for (const bodies of [13, 11, 10]) {
      for (let t = 0; t < castDuration(bodies); t += 0.01) {
        const p = castProgress(t, bodies);
        expect(p).toBeLessThan(1);
        expect(Math.min(bodies, castCount(p, BODIES.length))).toBe(landedAt(t, bodies));
      }
      expect(castProgress(castDuration(bodies), bodies)).toBe(1);
    }
    expect(castProgress(0, 13)).toBe(0);
    expect(castProgress(CAST.rings / 2, 13)).toBeCloseTo(0.25);
    expect(castProgress(Infinity, 13)).toBe(1);
  });

  it('sounds one drop per planet, at 60 ticks a second, never two at once', () => {
    const s = createCast(timed(), true);
    const at: number[] = [];
    while (currentStep(s) === 'cast') {
      const n = castAdvance(s, TICK);
      expect(n).toBeLessThanOrEqual(1);
      if (n) at.push(s.t);
    }
    expect(at).toHaveLength(13);
    at.forEach((t, k) => expect(t - landTime(k)).toBeLessThan(TICK + 1e-9));
    for (let k = 1; k < at.length; k++) expect(at[k]! - at[k - 1]!).toBeGreaterThan(0.03);
    // The animation hands over by itself, and the next step starts its own clock.
    expect(currentStep(s)).toBe('ready');
    expect(s.t).toBe(0);
    expect(castAdvance(s, TICK)).toBe(0);
  });

  it('pitches the drops up G major pentatonic from where the cast sound ends', () => {
    expect(DROP_PITCHES).toHaveLength(BODIES.length);
    for (let k = 1; k < DROP_PITCHES.length; k++) {
      expect(DROP_PITCHES[k]!).toBeGreaterThan(DROP_PITCHES[k - 1]!);
    }
    // `drop` is C5 (523.25 Hz) at pitch 1; G4 is 392 Hz.
    expect(dropPitch(0) * 523.25).toBeCloseTo(392, 0);
    const G = [7, 9, 11, 2, 4];
    for (const p of DROP_PITCHES) {
      const semis = Math.round(12 * Math.log2(p));
      expect(G).toContain(((semis % 12) + 12) % 12);
    }
    expect(dropPitch(-1)).toBe(DROP_PITCHES[0]);
    expect(dropPitch(99)).toBe(DROP_PITCHES[12]);
    expect(Math.max(...DROP_PITCHES)).toBeLessThan(8);
  });
});

describe('taps during a cast', () => {
  it('a tap during the animation skips to the finished wheel, with no drops left to sound', () => {
    const s = createCast(timed(), true);
    castAdvance(s, 1);
    expect(acceptsTap(s)).toBe(true);
    expect(castTap(s)).toBe('skipped');
    expect(currentStep(s)).toBe('ready');
    expect(s.landed).toBe(13);
    expect(castAdvance(s, TICK)).toBe(0);
  });

  it('a second tap right after the skip is ignored until the lock has passed', () => {
    const s = createCast(timed(), true);
    castTap(s);
    expect(castTap(s)).toBe('ignored');
    castAdvance(s, CAST.lock - 0.01);
    expect(acceptsTap(s)).toBe(false);
    expect(castTap(s)).toBe('ignored');
    castAdvance(s, 0.02);
    expect(castTap(s)).toBe('advanced');
    expect(currentStep(s)).toBe('sun');
  });

  it('walks the big three one tap each and ends on BEGIN', () => {
    const s = createCast(timed(), true);
    castTap(s);
    const seen: CastStep[] = [];
    for (let i = 0; i < 10 && currentStep(s) !== 'outro'; i++) {
      castAdvance(s, CAST.lock);
      expect(castFinish(s)).toBe(false);
      expect(castTap(s)).toBe('advanced');
      seen.push(currentStep(s));
    }
    expect(seen).toEqual(['sun', 'moon', 'rising', 'outro']);
    // BEGIN is a button: a tap elsewhere does nothing, and the button has the lock too.
    expect(castFinish(s)).toBe(false);
    castAdvance(s, CAST.lock);
    expect(castTap(s)).toBe('ignored');
    expect(currentStep(s)).toBe('outro');
    expect(castFinish(s)).toBe(true);
  });

  it('the short cast ends on CONTINUE whether it is watched or skipped', () => {
    const watched = createCast(untimed(), false);
    while (currentStep(watched) === 'cast') castAdvance(watched, TICK);
    expect(currentStep(watched)).toBe('done');
    const skipped = createCast(untimed(), false);
    expect(castTap(skipped)).toBe('skipped');
    expect(currentStep(skipped)).toBe('done');
    castAdvance(skipped, CAST.lock);
    expect(castFinish(skipped)).toBe(true);
  });

  it('a card rises slower than 120 px a second', () => {
    expect(CAST.cardRise / CAST.cardTime).toBeLessThanOrEqual(120);
    expect(CAST.cardTime).toBeLessThanOrEqual(CAST.lock);
  });
});

describe('what Vesper says during a cast', () => {
  const STEPS: CastStep[] = ['cast', 'ready', 'sun', 'moon', 'rising', 'noTime', 'outro', 'done'];
  // The scene's bubble wraps at 172 px beside her; three rows is what the row has room for.
  const rows = (text: string): number => wrapText(text, 172).length;

  it('uses her cast lines for the player, and each fits beside her', () => {
    const said = new Set<string>();
    for (const step of STEPS) {
      for (const t of [0, CAST.rings]) {
        const line = castLine(step, t, true, 'Juniper');
        if (line.text) {
          said.add(line.text);
          expect(rows(line.text), line.text).toBeLessThanOrEqual(3);
        }
      }
    }
    expect([...said].filter((x) => VESPER.cast.includes(x)).length).toBeGreaterThanOrEqual(4);
    expect(said.has(OUTRO_LINE)).toBe(true);
    expect(castLine('noTime', 0, true, 'Juniper').text).toBe(VESPER.unknownTime[0]);
  });

  it('never says "you" over someone else\'s chart', () => {
    for (const t of [0, CAST.rings]) {
      expect(castLine('cast', t, false, 'Sol').text).not.toMatch(/\byou/i);
    }
    const done = castLine('done', 0, false, 'Sol').text;
    expect(done).toContain('Sol');
    expect(done).not.toContain('{');
    expect(rows(castLine('done', 0, false, NAME_PROBE).text)).toBeLessThanOrEqual(3);
  });
});

describe('the big-three cards', () => {
  it('fit under the wheel on the shortest screen, in every sign', () => {
    const at = castLayout(400, { radius: 0, cy: 0, rowY: 0, cardY: 0, cardRoom: 0 });
    expect(at.radius).toBeGreaterThanOrEqual(88);
    expect(castLayout(520, { ...at }).radius).toBe(100);
    // Never off the bottom, at any height the buffer can be.
    for (let h = 400; h <= 520; h++) {
      const l = castLayout(h, { ...at });
      expect(l.cardRoom, String(h)).toBeGreaterThanOrEqual(CAST_CARD_MAX);
      expect(l.cy - l.radius, String(h)).toBeGreaterThanOrEqual(8);
    }
    const room = CAST_CARD_MAX - CAST_STRIP_H;
    let tallest = 0;
    for (const body of ['sun', 'moon', 'asc'] as const) {
      SIGNS.forEach((sign, i) => {
        const chart = chartFromLongitudes({ ...LONS, [body]: i * 30 + 15 });
        const reading = readPlacement(
          { id: 0, name: 'Juniper', kind: 'friend', slot: 0, chart },
          body,
          'self',
        );
        expect(reading, `${body} ${sign}`).not.toBeNull();
        const h = layoutReading({
          title: reading!.title,
          sprite: { id: 'gl_aries' },
          body: reading!.tradition,
          affirmation: reading!.affirmation,
          smallThing: reading!.smallThing,
        }).height;
        tallest = Math.max(tallest, h);
      });
    }
    expect(tallest).toBeLessThanOrEqual(room);
    for (const chart of [untimed(), untimed('moon')]) {
      const h = layoutReading({
        title: NO_TIME_TITLE,
        body: noTimeBody(chart),
        smallThing: NO_TIME_LATER,
        labels: { body: '', smallThing: 'LATER' },
      }).height;
      expect(h).toBeLessThanOrEqual(room);
    }
  });
});
