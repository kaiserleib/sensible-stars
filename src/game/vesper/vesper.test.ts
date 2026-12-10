import { describe, expect, it } from 'vitest';
import { NAME_PROBE } from '../../content/limits';
import { VESPER } from '../../content/vesper';
import type { Renderer } from '../../gfx/renderer';
import { fill } from '../../gfx/wrap';
import { createWorld } from '../../sim/world';
import { layoutBubble } from '../../ui/bubble';
import { createGame, createHeadlessGame, type Game } from '../game';
import {
  BUBBLE_FADE,
  BUBBLE_HOLD,
  BUBBLE_LEFT,
  BUBBLE_RIGHT,
  BUBBLE_TEXT_W,
  BUBBLE_TOP,
  IDLE_FRAME_TIME,
  PLEASED_TIME,
  vesperModule,
  vesperView,
  VESPER_POS,
} from './index';

const DT = 1 / 60;
const THREE = 'You came back. That is the whole trick, you know. Sit down and we can look up.';

/** Vesper alone, with nobody else emitting: the timings below are hers. */
function alone(): Game {
  return createGame({ modules: [vesperModule] });
}

function run(g: Game, seconds: number): void {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) g.step(DT);
}

const shown = { kind: 'ask', id: 'z.element.leo' } as const;
const graded = (right: boolean) => ({ item: 'z.element.leo', right, picked: 0, correct: 1 });

interface Draw {
  kind: 'sprite' | 'rect' | 'text';
  id?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  frame?: number;
}

function fakeRenderer(): { r: Renderer; calls: Draw[] } {
  const calls: Draw[] = [];
  const r = {
    ctx: { globalAlpha: 1 },
    width: 240,
    height: 400,
    offsetY: 0,
    shakeX: 0,
    shakeY: 0,
    circle() {},
    sprite(id: string, x: number, y: number, o?: { frame?: number }) {
      calls.push({ kind: 'sprite', id, x, y, frame: o?.frame });
    },
    rect(x: number, y: number, w: number, h: number) {
      calls.push({ kind: 'rect', x, y, w, h });
    },
    text(_s: string, x: number, y: number) {
      calls.push({ kind: 'text', x, y });
    },
  } as unknown as Renderer;
  return { r, calls };
}

describe('Vesper in a reading', () => {
  it('is calm with no bubble before anything is said, and draws', () => {
    const g = alone();
    run(g, 0.5);
    const v = vesperView(g.world);
    expect(v.mood).toBe('calm');
    expect(v.bubble).toBeNull();
    const { r, calls } = fakeRenderer();
    g.render(r, 0);
    const her = calls.filter((c) => c.id?.startsWith('vesper_'));
    expect(her).toEqual([{ kind: 'sprite', id: 'vesper_calm', x: 212, y: 44, frame: 0 }]);
    expect(calls.some((c) => c.kind === 'rect')).toBe(false);
  });

  it('gives a world she was never attached to a calm Vesper', () => {
    const v = vesperView(createWorld());
    expect(v.mood).toBe('calm');
    expect(v.bubble).toBeNull();
  });

  it('runs beside the real reading', () => {
    const g = createHeadlessGame();
    vesperModule.init?.(g.world);
    run(g, 1);
    g.world.events.emit('vesperSays', { text: THREE, mood: 'pleased' });
    run(g, 1);
    expect(vesperView(g.world).mood).toBe('pleased');
    expect(vesperView(g.world).bubble).not.toBeNull();
  });

  it('idles between her two frames every 1.2 s', () => {
    const g = alone();
    expect(IDLE_FRAME_TIME).toBe(1.2);
    run(g, 0.6);
    expect(vesperView(g.world).frame).toBe(0);
    run(g, 1.2);
    expect(vesperView(g.world).frame).toBe(1);
    run(g, 1.2);
    expect(vesperView(g.world).frame).toBe(0);
  });

  it('takes her pose from the last line', () => {
    const g = alone();
    for (const mood of ['thinking', 'pleased', 'sleepy', 'calm'] as const) {
      g.world.events.emit('vesperSays', { text: 'Mm.', mood });
      expect(vesperView(g.world).mood).toBe(mood);
      run(g, 10);
      expect(vesperView(g.world).mood).toBe(mood);
    }
  });

  it('types a line in at sixty characters a second', () => {
    const g = alone();
    run(g, 1);
    g.world.events.emit('vesperSays', { text: THREE, mood: 'calm' });
    const total = layoutBubble(THREE, BUBBLE_TEXT_W).chars;
    expect(vesperView(g.world).chars).toBe(0);
    run(g, 0.5);
    expect(vesperView(g.world).chars).toBe(30);
    run(g, 2);
    expect(vesperView(g.world).chars).toBe(total);
    expect(vesperView(g.world).alpha).toBe(1);
  });

  it('keeps a line six seconds when the next card comes sooner', () => {
    const g = alone();
    g.world.events.emit('vesperSays', { text: THREE, mood: 'calm' });
    run(g, 1);
    g.world.events.emit('cardShown', shown);
    run(g, BUBBLE_HOLD - 1 - 0.1);
    expect(vesperView(g.world).alpha).toBe(1);
    run(g, 0.1 + BUBBLE_FADE / 2);
    const mid = vesperView(g.world).alpha;
    expect(mid).toBeGreaterThan(0.3);
    expect(mid).toBeLessThan(0.7);
    run(g, BUBBLE_FADE);
    expect(vesperView(g.world).bubble).toBeNull();
  });

  it('keeps a line until the next card when that comes later', () => {
    const g = alone();
    g.world.events.emit('vesperSays', { text: THREE, mood: 'calm' });
    run(g, 20);
    expect(vesperView(g.world).alpha).toBe(1);
    g.world.events.emit('cardShown', shown);
    run(g, BUBBLE_FADE / 2);
    expect(vesperView(g.world).alpha).toBeLessThan(1);
    expect(vesperView(g.world).bubble).not.toBeNull();
    run(g, BUBBLE_FADE);
    expect(vesperView(g.world).bubble).toBeNull();
  });

  it('lets a new line take over from a fading one', () => {
    const g = alone();
    g.world.events.emit('vesperSays', { text: THREE, mood: 'calm' });
    run(g, 7);
    g.world.events.emit('cardShown', shown);
    run(g, 0.1);
    g.world.events.emit('vesperSays', { text: 'Mm.', mood: 'calm' });
    const v = vesperView(g.world);
    expect(v.alpha).toBe(1);
    expect(v.bubble?.rows).toEqual(['Mm.']);
    // A card shown before the line does not count as the next one.
    run(g, 30);
    expect(vesperView(g.world).alpha).toBe(1);
  });

  it('is pleased for 1.5 s at a right answer, then goes back', () => {
    const g = alone();
    run(g, 1);
    g.world.events.emit('cardGraded', graded(true));
    expect(vesperView(g.world).mood).toBe('pleased');
    run(g, PLEASED_TIME - 0.1);
    expect(vesperView(g.world).mood).toBe('pleased');
    run(g, 0.2);
    expect(vesperView(g.world).mood).toBe('calm');
  });

  it('thinks over a wrong answer until the next card', () => {
    const g = alone();
    run(g, 1);
    g.world.events.emit('cardGraded', graded(false));
    run(g, 8);
    expect(vesperView(g.world).mood).toBe('thinking');
    g.world.events.emit('cardShown', shown);
    expect(vesperView(g.world).mood).toBe('calm');
  });

  it('reacts whichever side of the answer the line arrives, and yields to a later line', () => {
    const before = alone();
    run(before, 1);
    before.world.events.emit('vesperSays', { text: 'Mm.', mood: 'calm' });
    before.world.events.emit('cardGraded', graded(true));
    expect(vesperView(before.world).mood).toBe('pleased');

    const after = alone();
    run(after, 1);
    after.world.events.emit('cardGraded', graded(true));
    after.world.events.emit('vesperSays', { text: 'Mm.', mood: 'calm' });
    expect(vesperView(after.world).mood).toBe('pleased');
    run(after, 0.5);
    after.world.events.emit('vesperSays', { text: 'Mm.', mood: 'thinking' });
    expect(vesperView(after.world).mood).toBe('thinking');
  });

  it('goes sleepy when the book closes, and stays', () => {
    const g = alone();
    g.world.events.emit('bookClosed', {});
    expect(vesperView(g.world).mood).toBe('sleepy');
    g.world.events.emit('vesperSays', { text: 'Mm.', mood: 'calm' });
    g.world.events.emit('cardGraded', graded(true));
    run(g, 30);
    expect(vesperView(g.world).mood).toBe('sleepy');
  });

  it('keeps separate worlds apart', () => {
    const a = alone();
    const b = alone();
    a.world.events.emit('vesperSays', { text: 'Mm.', mood: 'pleased' });
    expect(vesperView(b.world).mood).toBe('calm');
    expect(vesperView(b.world).bubble).toBeNull();
  });

  it('never spends the world rng', () => {
    const g = alone();
    const twin = createWorld();
    g.world.events.emit('vesperSays', { text: THREE, mood: 'calm' });
    run(g, 2);
    g.render(fakeRenderer().r, 0);
    expect(g.world.rng.next()).toBe(twin.rng.next());
  });
});

describe('the bubble in a reading', () => {
  it('fits every line she has in three rows', () => {
    for (const [set, lines] of Object.entries(VESPER)) {
      for (const line of lines) {
        const l = layoutBubble(fill(line, { name: NAME_PROBE }), BUBBLE_TEXT_W);
        expect(l.rows.length, `${set}: ${line}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it('stays in its column: right of the wheel, under her, above the card', () => {
    const g = alone();
    g.world.events.emit('vesperSays', { text: THREE, mood: 'calm' });
    run(g, 3);
    expect(vesperView(g.world).bubble?.rows).toHaveLength(3);
    const { r, calls } = fakeRenderer();
    g.render(r, 0);
    const rects = calls.filter((c) => c.kind === 'rect');
    expect(rects.length).toBeGreaterThan(2);
    const panel = rects[0]!;
    expect(panel.x + panel.w!).toBe(BUBBLE_RIGHT);
    expect(panel.y).toBe(BUBBLE_TOP);
    for (const c of rects) {
      expect(c.x).toBeGreaterThanOrEqual(BUBBLE_LEFT);
      expect(c.x + c.w!).toBeLessThanOrEqual(BUBBLE_RIGHT);
      // Her sprite ends at y 60; the card starts at 116.
      expect(c.y).toBeGreaterThan(VESPER_POS.y + 14);
      expect(c.y + c.h!).toBeLessThanOrEqual(108);
    }
    // The tail's tip is under her.
    const tip = rects.find((c) => c.w === 1 && c.h === 1)!;
    expect(tip.x).toBe(VESPER_POS.x);
  });

  it('drifts a mote or two near her, slowly', () => {
    const g = alone();
    const at = (): Draw[] => {
      const { r, calls } = fakeRenderer();
      g.render(r, 0);
      return calls.filter((c) => c.id === 'fx_mote');
    };
    let last = at();
    expect(last.length).toBeGreaterThanOrEqual(1);
    expect(last.length).toBeLessThanOrEqual(2);
    for (let i = 0; i < 600; i++) {
      g.step(DT);
      const now = at();
      for (let m = 0; m < now.length; m++) {
        const a = now[m]!;
        const b = last[m]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y) / DT).toBeLessThan(8);
        expect(Math.abs(a.x - VESPER_POS.x)).toBeLessThan(28);
        expect(a.x).toBeLessThan(239);
        expect(a.y).toBeGreaterThan(18);
        expect(a.y).toBeLessThan(60);
      }
      last = now;
    }
  });
});
