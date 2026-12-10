import { describe, expect, it } from 'vitest';
import type { GameEvents } from '../../engine/events';
import { GOLD } from '../../gfx/palette';
import type { Renderer } from '../../gfx/renderer';
import { fixtureCheckpoint, fixtureSpec } from '../../sim/fixtures';
import type { LessonSpec } from '../../sim/types';
import type { World } from '../../sim/world';
import { CARD_W, CARD_X, OPTION_H, optionY } from '../cardview';
import { createGame, createHeadlessGame, type Game } from '../game';
import { hudLayout } from '../hud';
import { startRun } from '../lesson';
import { MODULES, SIM_MODULES } from '../modules';
import {
  DIM_MAX,
  DIM_TIME,
  DIM_Z,
  GLINTS,
  GLINT_TIME,
  HUD_JUICE_Z,
  JUICE_Z,
  POPUP_RISE,
  POPUP_TIME,
  SMOKE_TIME,
  dimAlpha,
  initJuice,
  juiceFor,
  juiceLayers,
  juiceModule,
  juiceSystem,
  showing,
  type Juice,
} from './index';

const DT = 1 / 60;

/** A headless game with the juice listening: the test emits what the sim would. */
function setup(spec: LessonSpec = fixtureSpec()): { g: Game; w: World; s: Juice; sfx: string[] } {
  const g = createHeadlessGame({ seed: 'juice', spec });
  const w = g.world;
  initJuice(w);
  const sfx: string[] = [];
  w.events.on('sfx', (e) => sfx.push(e.id));
  return { g, w, s: juiceFor(w)!, sfx };
}

/** Time passes; no card is up, so the sim itself stays quiet. */
function wait(w: World, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    w.tick++;
    w.time += DT;
    juiceSystem.update(w, DT);
  }
}

const RIGHT: GameEvents['cardGraded'] = {
  item: 'z.element.aries',
  right: true,
  picked: 2,
  correct: 2,
};
const WRONG: GameEvents['cardGraded'] = {
  item: 'z.element.aries',
  right: false,
  picked: 1,
  correct: 2,
};

interface Drawn {
  sprites: { id: string; x: number; y: number; alpha: number }[];
  texts: { str: string; y: number; color: string | undefined }[];
  rects: { x: number; y: number; w: number; h: number; color: string; alpha: number }[];
}

function draw(w: World, height = 400, offsetY = 0): Drawn {
  const d: Drawn = { sprites: [], texts: [], rects: [] };
  const ctx = { globalAlpha: 1 };
  const r = {
    ctx,
    width: 240,
    height,
    offsetY,
    shakeX: 0,
    shakeY: 0,
    sprite: (id: string, x: number, y: number, o?: { alpha?: number }) =>
      void d.sprites.push({ id, x, y: y + r.offsetY, alpha: o?.alpha ?? 1 }),
    rect: (x: number, y: number, rw: number, h: number, color: string) =>
      void d.rects.push({ x, y: y + r.offsetY, w: rw, h, color, alpha: ctx.globalAlpha }),
    text: (str: string, _x: number, y: number, o?: { color?: string }) =>
      void d.texts.push({ str, y: y + r.offsetY, color: o?.color }),
    circle: () => {},
  } as unknown as Renderer;
  for (const l of juiceLayers) l.draw(w, r, 0);
  expect(ctx.globalAlpha).toBe(1);
  expect(r.offsetY).toBe(offsetY);
  return d;
}

describe('a right answer', () => {
  it('five glints rise from the picked option and are gone in 0.6 s', () => {
    const { w, s } = setup();
    w.events.emit('cardGraded', RIGHT);
    expect(showing(s.glintT)).toBe(GLINTS);
    const top = optionY(2);
    for (let i = 0; i < s.glintT.length; i++) {
      if (s.glintT[i] === -1) continue;
      expect(s.glintX[i]).toBeGreaterThanOrEqual(CARD_X);
      expect(s.glintX[i]).toBeLessThan(CARD_X + CARD_W);
      expect(s.glintY[i]).toBeGreaterThanOrEqual(top);
      expect(s.glintY[i]).toBeLessThan(top + OPTION_H);
      // Never faster than the art direction's 120 px/s (an ease-out starts at twice its mean).
      expect((2 * s.glintRise[i]!) / s.glintLife[i]!).toBeLessThan(120);
    }
    wait(w, 0.3);
    const mid = draw(w).sprites;
    expect(mid.length).toBe(GLINTS);
    expect(mid.every((g) => g.id === 'fx_glint' && g.y < top + OPTION_H)).toBe(true);
    wait(w, GLINT_TIME - 0.3 - 2 * DT);
    expect(showing(s.glintT)).toBeGreaterThan(0);
    wait(w, 3 * DT);
    expect(showing(s.glintT)).toBe(0);
    expect(draw(w).sprites).toEqual([]);
  });

  it('they rise and fade', () => {
    const { w } = setup();
    w.events.emit('cardGraded', RIGHT);
    wait(w, 0.2);
    const early = draw(w).sprites;
    wait(w, 0.25);
    const late = draw(w).sprites;
    expect(late.length).toBe(GLINTS);
    for (let i = 0; i < GLINTS; i++) {
      expect(late[i]!.y).toBeLessThan(early[i]!.y);
      expect(late[i]!.alpha).toBeLessThan(1);
      expect(late[i]!.x).toBe(early[i]!.x);
    }
  });

  it('a second answer does not cut the first short', () => {
    const { w, s } = setup();
    w.events.emit('cardGraded', RIGHT);
    wait(w, 0.1);
    w.events.emit('cardGraded', { ...RIGHT, picked: 0, correct: 0 });
    expect(showing(s.glintT)).toBe(GLINTS * 2);
  });

  it('makes no sound of its own', () => {
    const { w, sfx } = setup();
    w.events.emit('cardGraded', RIGHT);
    expect(sfx).toEqual([]);
  });
});

describe('a wrong answer', () => {
  it('spawns nothing in a lesson without strikes', () => {
    const { w, s, sfx } = setup(fixtureSpec());
    w.events.emit('cardGraded', WRONG);
    // The sim never sends this in a lesson; if something did, there is no candle to put out.
    w.events.emit('lifeLost', { livesLeft: 0 });
    expect(showing(s.glintT)).toBe(0);
    expect(showing(s.popT)).toBe(0);
    expect(s.smokeT).toBe(-1);
    expect(s.dimT).toBe(-1);
    expect(sfx).toEqual([]);
    const d = draw(w);
    expect(d.sprites.length + d.texts.length + d.rects.length).toBe(0);
  });

  it('in a Checkpoint the next candle goes out with a wisp, and `candle` plays', () => {
    const { w, s, sfx } = setup(fixtureCheckpoint());
    expect(s.smokeT).toBe(-1);
    // The director counts the miss and says so with `lifeLost`.
    w.events.emit('cardGraded', WRONG);
    expect(w.run.lives).toBe(2);
    expect(sfx).toEqual(['candle']);
    expect(s.smokeI).toBe(2);
    wait(w, 0.1);
    const d = draw(w);
    const l = hudLayout();
    expect(d.rects.length).toBeGreaterThan(0);
    expect(d.rects.length).toBeLessThanOrEqual(4);
    for (const p of d.rects) {
      expect(p.w * p.h).toBe(1);
      // Over the rightmost candle, above its wick, inside the HUD row.
      expect(Math.abs(p.x - (l.candleMidX + 10))).toBeLessThanOrEqual(1);
      expect(p.y).toBeLessThan(l.candleY - 1);
      expect(p.y).toBeGreaterThanOrEqual(l.row.y);
    }
    wait(w, SMOKE_TIME);
    expect(s.smokeT).toBe(-1);
    expect(draw(w).rects).toEqual([]);
  });

  it('the wisp stays in the row on a tall screen', () => {
    const { w } = setup(fixtureCheckpoint());
    w.events.emit('lifeLost', { livesLeft: 0 });
    for (let t = 0; t < SMOKE_TIME; t += 0.05) {
      wait(w, 0.05);
      for (const p of draw(w, 520, 60).rects) {
        expect(p.y).toBeGreaterThanOrEqual(44);
        expect(p.y).toBeLessThan(60);
      }
    }
  });
});

describe('the book closing', () => {
  it('dims to 50% over 0.8 s and stops there', () => {
    expect(dimAlpha(0)).toBe(0);
    expect(dimAlpha(DIM_TIME / 2)).toBeCloseTo(DIM_MAX / 2);
    expect(dimAlpha(DIM_TIME)).toBe(0.5);
    expect(dimAlpha(60)).toBe(0.5);

    const { w, s, sfx } = setup(fixtureCheckpoint());
    w.events.emit('bookClosed', {});
    expect(sfx).toEqual(['close_book']);
    let last = 0;
    for (let t = 0; t < DIM_TIME - DT; t += DT) {
      wait(w, DT);
      const a = draw(w).rects[0]!.alpha;
      expect(a).toBeGreaterThan(last);
      expect(a).toBeLessThanOrEqual(DIM_MAX);
      last = a;
    }
    wait(w, 5);
    const d = draw(w, 520, 60).rects;
    expect(d.length).toBe(1);
    // The whole buffer, bands included.
    expect(d[0]).toMatchObject({ x: 0, y: 0, w: 240, h: 520, alpha: DIM_MAX });
    expect(s.dimT).not.toBe(-1);
  });

  it('a new reading starts undimmed', () => {
    const { w, s } = setup(fixtureCheckpoint());
    w.events.emit('cardGraded', RIGHT);
    w.events.emit('bookClosed', {});
    w.events.emit('runStarted', { time: 0 });
    expect(s.dimT).toBe(-1);
    expect(showing(s.glintT)).toBe(0);
  });
});

describe('XP', () => {
  it('a +N in gold rises 10 px by the progress bar', () => {
    const { w, s } = setup();
    w.events.emit('scoreChanged', { score: 12, delta: 12, x: 120, y: 300 });
    w.events.emit('scoreChanged', { score: 12, delta: 0, x: 120, y: 300 });
    expect(showing(s.popT)).toBe(1);
    const a = draw(w).texts[0]!;
    expect(a.str).toBe('+12');
    expect(a.color).toBe(GOLD.light);
    const l = hudLayout();
    expect(a.y).toBe(l.popupY);
    wait(w, POPUP_TIME - 2 * DT);
    const b = draw(w).texts[0]!;
    expect(a.y - b.y).toBe(POPUP_RISE);
    expect(b.y).toBeGreaterThanOrEqual(l.row.y);
    wait(w, 3 * DT);
    expect(showing(s.popT)).toBe(0);
    expect(draw(w).texts).toEqual([]);
  });
});

describe('the module', () => {
  it('draws at juice 75, dim 90 and over the HUD', () => {
    expect(juiceLayers.map((l) => l.z)).toEqual([JUICE_Z, DIM_Z, HUD_JUICE_Z]);
    expect(JUICE_Z).toBe(75);
    expect(DIM_Z).toBe(90);
    expect(HUD_JUICE_Z).toBeGreaterThan(100);
    expect(MODULES).toContain(juiceModule);
    expect(SIM_MODULES).not.toContain(juiceModule);
  });

  it('never changes the sim: a Checkpoint played with it matches a headless one', () => {
    const play = (g: Game): string => {
      const seen: string[] = [];
      g.world.events.on('lifeLost', (e) => seen.push(`lost${e.livesLeft}`));
      g.world.events.on('bookClosed', () => seen.push('closed'));
      startRun(g.world, 0);
      for (let t = 1; t <= 2400 && g.world.phase === 'play'; t++) {
        const phase = g.world.card.phase;
        g.world.input.choice = t % 20 !== 0 ? null : phase === 'ask' ? 'opt0' : 'next';
        g.step(DT);
      }
      const w = g.world;
      return `${w.tick}|${w.run.score}|${w.run.lives}|${w.lesson.asked}|${seen.join()}|${w.rng.next()}`;
    };
    const spec = fixtureCheckpoint();
    const withJuice = createGame({ seed: 'same', spec, modules: [...SIM_MODULES, juiceModule] });
    const sfx: string[] = [];
    withJuice.world.events.on('sfx', (e) => sfx.push(e.id));
    const a = play(withJuice);
    expect(a).toBe(play(createHeadlessGame({ seed: 'same', spec })));
    // Always answering the first option closes this book: the juice had the whole story to react to.
    expect(a).toContain('closed');
    expect(sfx.filter((id) => id === 'candle').length).toBe(3);
    expect(sfx.filter((id) => id === 'close_book').length).toBe(1);
    expect(juiceFor(withJuice.world)!.dimT).not.toBe(-1);
  });
});
