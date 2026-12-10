import { describe, expect, it, vi } from 'vitest';
import { GOLD, mix, STRENGTH_TINTS } from '../../gfx/palette';
import type { Renderer, SpriteOpts } from '../../gfx/renderer';
import type { Card, CardFocus } from '../../sim/types';
import type { World } from '../../sim/world';
import { createHeadlessGame } from '../game';
import { MINI_CX, MINI_CY, MINI_RADIUS, wheelviewModule, wheelviewSpec } from './index';

// The question maker is a stub with no chart items yet: give the Moon and the Sun some.
vi.mock('../quiz', async (original) => ({
  ...(await original<typeof import('../quiz')>()),
  personItems: (p: { id: number }) => [
    `c.${p.id}.sign.moon`,
    `c.${p.id}.means.moon`,
    `c.${p.id}.sign.sun`,
  ],
}));

interface Sprite {
  id: string;
  x: number;
  y: number;
  tint: string | undefined;
}

function recorder(): { r: Renderer; sprites: Sprite[]; circles: number[][]; rects: number } {
  const out = {
    r: null as unknown as Renderer,
    sprites: [] as Sprite[],
    circles: [] as number[][],
    rects: 0,
  };
  out.r = {
    width: 240,
    height: 400,
    offsetY: 0,
    shakeX: 0,
    shakeY: 0,
    rect: () => void out.rects++,
    sprite: (id: string, x: number, y: number, o?: SpriteOpts) =>
      void out.sprites.push({ id, x, y, tint: o?.tint }),
    text: () => {},
    circle: (x: number, y: number, rad: number, _c: string, fill = true) => {
      if (!fill) out.circles.push([x, y, rad]);
    },
  } as unknown as Renderer;
  return out;
}

const layer = wheelviewModule.layers![0]!;

function setup(memory = {}): World {
  const game = createHeadlessGame({ memory });
  wheelviewModule.init!(game.world);
  return game.world;
}

function frame(w: World): ReturnType<typeof recorder> {
  const d = recorder();
  layer.draw(w, d.r, 0);
  return d;
}

function card(focus: Partial<CardFocus>): Card {
  return {
    kind: 'ask',
    id: 'c.0.sign.moon',
    covers: ['c.0.sign.moon'],
    title: 'YOUR MOON',
    focus: { person: 0, other: -1, bodies: [], sign: null, aspect: null, ...focus },
    sprite: null,
    body: '',
    affirmation: '',
    smallThing: '',
    ask: 'Which sign?',
    options: ['Capricorn', 'Cancer'],
    correct: 0,
    why: '',
  };
}

function show(w: World, c: Card): void {
  w.card.card = c;
  w.card.phase = c.kind;
  w.events.emit('cardShown', { kind: c.kind, id: c.id });
}

const planets = (d: { sprites: Sprite[] }): Sprite[] =>
  d.sprites.filter((s) => s.id.startsWith('gp_'));

describe('wheelview', () => {
  it('is a layer at z 20, and one system for its sound', () => {
    expect(layer.z).toBe(20);
    expect(wheelviewModule.systems).toHaveLength(1);
  });

  it("survives a null card: the player's wheel, nothing picked out", () => {
    const w = setup();
    expect(w.card.card).toBeNull();
    const d = frame(w);
    expect(planets(d)).toHaveLength(13);
    expect(d.circles).toEqual([]);
    const spec = wheelviewSpec(w)!;
    expect(spec.chart).toBe(w.people[0]!.chart);
    expect([spec.cx, spec.cy, spec.radius, spec.mini]).toEqual([
      MINI_CX,
      MINI_CY,
      MINI_RADIUS,
      true,
    ]);
  });

  it('draws nothing in a world it was not set up for, or one with no people', () => {
    const game = createHeadlessGame();
    expect(frame(game.world).rects).toBe(0);
    const empty = createHeadlessGame({ people: [] });
    wheelviewModule.init!(empty.world);
    expect(frame(empty.world).sprites).toEqual([]);
    expect(wheelviewSpec(empty.world)).toBeNull();
  });

  it('reads focus from the card a running reading shows', () => {
    const game = createHeadlessGame();
    const w = game.world;
    wheelviewModule.init!(w);
    for (let i = 0; i < 120 && !w.card.card; i++) game.step(1 / 60);
    const shown = w.card.card!;
    expect(shown).not.toBeNull();
    const d = frame(w);
    const spec = wheelviewSpec(w)!;
    expect(spec.focus?.sign ?? null).toBe(shown.focus.sign);
    const person = w.people.find((p) => p.id === shown.focus.person);
    expect(spec.chart).toBe(person ? person.chart : null);
    // The bare zodiac has no planets on it.
    if (!person) expect(planets(d)).toEqual([]);
  });

  it('shows the bare zodiac for person -1, with the sign in focus', () => {
    const w = setup();
    show(w, card({ person: -1, sign: 'leo' }));
    const d = frame(w);
    const spec = wheelviewSpec(w)!;
    expect(spec.chart).toBeNull();
    expect(spec.focus?.sign).toBe('leo');
    expect(planets(d)).toEqual([]);
    expect(d.sprites.filter((s) => s.id.startsWith('gl_'))).toHaveLength(12);
  });

  it('rings the focused body of the focused person, and shows its sign with its neighbours', () => {
    const w = setup();
    show(w, card({ person: 1, bodies: ['moon'], sign: 'aries' }));
    const d = frame(w);
    const spec = wheelviewSpec(w)!;
    expect(spec.chart).toBe(w.people[1]!.chart);
    expect(spec.other).toBeNull();
    const moon = d.sprites.find((s) => s.id === 'gp_moon')!;
    expect(d.circles).toEqual([[moon.x, moon.y, 6]]);
    expect(d.sprites.filter((s) => s.id.startsWith('gl_')).map((s) => s.id)).toEqual([
      'gl_aries',
      'gl_taurus',
      'gl_pisces',
    ]);
  });

  it('draws the aspect line when the card is about an aspect', () => {
    const w = setup();
    const natal = w.people[0]!.chart.aspects[0]!;
    show(w, card({ bodies: [natal.b, natal.a], aspect: natal.kind }));
    const withLine = frame(w);
    // The chart's own aspect, whichever way round the card names the bodies.
    expect(wheelviewSpec(w)!.focus?.aspect).toBe(natal);
    expect(withLine.circles).toHaveLength(2);
    show(w, card({ bodies: [natal.a, natal.b] }));
    const without = frame(w);
    expect(wheelviewSpec(w)!.focus?.aspect).toBeNull();
    expect(withLine.rects).toBeGreaterThan(without.rects + 5);
  });

  it('draws a pair as a bi-wheel of the two bodies in question', () => {
    const w = setup();
    show(w, card({ person: 0, other: 1, bodies: ['mars', 'moon'], aspect: 'square' }));
    const d = frame(w);
    const spec = wheelviewSpec(w)!;
    expect(spec.chart).toBe(w.people[0]!.chart);
    expect(spec.other).toBe(w.people[1]!.chart);
    expect([spec.slot, spec.otherSlot]).toEqual([0, 1]);
    expect(spec.focus).toMatchObject({ bodies: ['mars'], otherBodies: ['moon'] });
    expect(spec.focus?.aspect).toMatchObject({
      a: 'mars',
      b: 'moon',
      kind: 'square',
      tone: 'hard',
    });
    expect(planets(d).map((s) => s.id)).toEqual(['gp_mars', 'gp_moon']);
    expect(d.circles).toHaveLength(2);
    // A card about the pair in general: the big three of each.
    show(w, card({ person: 0, other: 1 }));
    expect(planets(frame(w))).toHaveLength(6);
    // And back to one chart, with every body again.
    show(w, card({ bodies: ['sun'] }));
    expect(planets(frame(w))).toHaveLength(13);
  });

  it('falls back to the bare zodiac for a person who is not there', () => {
    const w = setup();
    show(w, card({ person: 9, bodies: ['moon'] }));
    expect(planets(frame(w))).toEqual([]);
    expect(wheelviewSpec(w)!.chart).toBeNull();
  });

  it('keeps the last wheel between cards', () => {
    const w = setup();
    show(w, card({ bodies: ['moon'] }));
    const before = frame(w);
    w.card.card = null;
    w.card.phase = 'idle';
    const after = frame(w);
    expect(after.sprites).toEqual(before.sprites);
    expect(after.circles).toEqual(before.circles);
  });

  it('tints glyphs by what is remembered of their items', () => {
    const mem = (s: number) => ({ s, due: 0, seen: 1, wrong: 0 });
    const w = setup({ 'c.0.sign.moon': mem(5), 'c.0.means.moon': mem(3), 'c.0.sign.sun': mem(1) });
    show(w, card({ bodies: [] }));
    const d = frame(w);
    const tint = (id: string): string | undefined => d.sprites.find((s) => s.id === id)?.tint;
    // The Moon's two items average 4.
    expect(tint('gp_moon')).toBe(STRENGTH_TINTS[4]);
    expect(tint('gp_sun')).toBe(STRENGTH_TINTS[1]);
    // Nothing is asked about Pluto here: it keeps the wheel's own default.
    expect(wheelviewSpec(w)!.tints?.pluto).toBeUndefined();
  });

  it('steps the focused glyph one tint brighter over 0.4 s after a right answer', () => {
    const w = setup({ 'c.0.sign.sun': { s: 2, due: 0, seen: 1, wrong: 0 } });
    show(w, card({ bodies: ['sun'] }));
    const tint = (): string | undefined => frame(w).sprites.find((s) => s.id === 'gp_sun')?.tint;
    expect(tint()).toBe(STRENGTH_TINTS[2]);
    w.time = 10;
    w.events.emit('cardGraded', { item: 'c.0.sign.sun', right: true, picked: 0, correct: 0 });
    expect(tint()).toBe(STRENGTH_TINTS[2]);
    w.time = 10.3;
    expect(tint()).toBe(mix(STRENGTH_TINTS[2]!, STRENGTH_TINTS[3]!, 0.5));
    w.time = 10.4;
    expect(tint()).toBe(STRENGTH_TINTS[3]);
    w.time = 12;
    expect(tint()).toBe(STRENGTH_TINTS[3]);
    // The next card reads memory again: whatever the director made of the answer.
    show(w, card({ bodies: ['sun'] }));
    expect(tint()).toBe(STRENGTH_TINTS[Math.round(w.memory['c.0.sign.sun']!.s)]);
  });

  it('does not step up on a wrong answer, or past gold', () => {
    const w = setup({ 'c.0.sign.sun': { s: 5, due: 0, seen: 1, wrong: 0 } });
    show(w, card({ bodies: ['sun', 'moon'] }));
    const tint = (id: string): string | undefined =>
      frame(w).sprites.find((s) => s.id === id)?.tint;
    expect(tint('gp_moon')).toBe(STRENGTH_TINTS[0]);
    w.events.emit('cardGraded', { item: 'c.0.sign.moon', right: false, picked: 1, correct: 0 });
    w.time = 5;
    expect(tint('gp_moon')).toBe(STRENGTH_TINTS[0]);
    w.events.emit('cardGraded', { item: 'c.0.sign.sun', right: true, picked: 0, correct: 0 });
    w.time = 6;
    expect(tint('gp_sun')).toBe(GOLD.light);
    expect(tint('gp_moon')).toBe(STRENGTH_TINTS[1]);
  });

  it('rings the small bell once as the glyph changes, and not for a glyph already gold', () => {
    const w = setup({ 'c.0.sign.sun': { s: 2, due: 0, seen: 1, wrong: 0 } });
    const heard: string[] = [];
    w.events.on('sfx', (e) => heard.push(e.id));
    const tick = (): void => wheelviewModule.systems![0]!.update(w, 1 / 60);
    show(w, card({ bodies: ['sun'] }));
    frame(w);
    w.time = 10;
    w.events.emit('cardGraded', { item: 'c.0.sign.sun', right: true, picked: 0, correct: 0 });
    tick();
    expect(heard).toEqual([]);
    w.time = 10.25;
    tick();
    tick();
    expect(heard).toEqual(['star']);

    const gold = setup({ 'c.0.sign.sun': { s: 5, due: 0, seen: 1, wrong: 0 } });
    gold.events.on('sfx', (e) => heard.push(e.id));
    show(gold, card({ bodies: ['sun'] }));
    frame(gold);
    gold.events.emit('cardGraded', { item: 'c.0.sign.sun', right: true, picked: 0, correct: 0 });
    gold.time = 1;
    wheelviewModule.systems![0]!.update(gold, 1 / 60);
    expect(heard).toEqual(['star']);
  });
});
