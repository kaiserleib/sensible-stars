import { describe, expect, it } from 'vitest';
import { PLAYFIELD_H } from '../../engine/display';
import type { Renderer } from '../../gfx/renderer';
import { TEAL } from '../../gfx/palette';
import { fixtureCheckpoint, fixtureSpec } from '../../sim/fixtures';
import type { LessonSpec } from '../../sim/types';
import { createGame, type Game } from '../game';
import {
  BAR_W,
  FILL_EASE,
  HUD_H,
  NumberText,
  TITLE_FADE,
  TITLE_HOLD,
  candleX,
  formatHudScore,
  hudLayout,
  hudModule,
  hudPauseHit,
  hudStateFor,
  hudTap,
  titleColor,
} from './index';
import { BAND_MIN, computeHudLayout, defaultViewport, inRect, PAUSE_HIT_CSS } from './layout';

const DT = 1 / 60;

describe('HUD layout', () => {
  it('overlays the playfield when there is no room for bands', () => {
    const l = computeHudLayout(defaultViewport(240, PLAYFIELD_H, 0));
    expect(l.topBand).toBe(false);
    expect(l.bottomBand).toBe(false);
    expect(l.topRowY).toBeGreaterThanOrEqual(0);
    expect(l.bottomRowY).toBeLessThan(PLAYFIELD_H);
  });

  it('uses bands once they are tall enough', () => {
    const l = computeHudLayout(defaultViewport(240, PLAYFIELD_H + BAND_MIN * 2, BAND_MIN));
    expect(l.topBand).toBe(true);
    expect(l.bottomBand).toBe(true);
    expect(l.topRowY).toBeLessThan(l.pfTop);
    expect(l.bottomRowY).toBeGreaterThanOrEqual(l.pfBottom);
  });

  it('at 400 the row is the top 16 px of the playfield', () => {
    const l = computeHudLayout(defaultViewport(240, 400, 0));
    expect(l.row).toEqual({ x: 0, y: 0, w: 240, h: HUD_H });
    expect(l.bar.w).toBe(BAR_W);
    expect(l.belowTopY).toBe(HUD_H);
  });

  it('at 520 the row sits in the band, against the playfield', () => {
    const l = computeHudLayout(defaultViewport(240, 520, 60));
    expect(l.topBand).toBe(true);
    expect(l.row.y + l.row.h).toBe(l.pfTop);
    expect(l.row.y).toBe(44);
  });

  it.each([400, 520])('at %i everything is inside the row and nothing overlaps', (h) => {
    const l = computeHudLayout(defaultViewport(240, h, Math.floor((h - PLAYFIELD_H) / 2)));
    const top = l.row.y;
    const bottom = l.row.y + HUD_H;
    expect(l.bar.y).toBeGreaterThanOrEqual(top);
    // The title is 5 px of the small font under the bar.
    expect(l.titleY).toBeGreaterThanOrEqual(l.bar.y + l.bar.h + 1);
    expect(l.titleY + 5).toBeLessThanOrEqual(bottom);
    // Candles are 7×11 about their centre.
    expect(l.candleY - 5).toBeGreaterThanOrEqual(top);
    expect(l.candleY + 6).toBeLessThanOrEqual(bottom);
    expect(candleX(l, 0, 3) - 3).toBeGreaterThan(l.popupX + 16);
    expect(candleX(l, 2, 3) + 4).toBeLessThan(l.pauseIcon.x);
    expect(candleX(l, 1, 3) - candleX(l, 0, 3)).toBeGreaterThanOrEqual(8);
    expect(l.pauseIcon.y).toBeGreaterThanOrEqual(top);
    expect(l.pauseIcon.y + l.pauseIcon.h).toBeLessThanOrEqual(bottom);
    // A "+12" starts and ends inside the row.
    expect(l.popupY + 5).toBeLessThanOrEqual(bottom);
    expect(l.popupY - 10).toBeGreaterThanOrEqual(top);
  });

  it('keeps the pause target at 44 CSS px and inside the buffer', () => {
    const v = defaultViewport(240, 480, 40);
    const l = computeHudLayout(v);
    expect(l.pauseHit.w).toBeGreaterThanOrEqual(Math.floor(PAUSE_HIT_CSS * v.logicalPerCss));
    expect(l.pauseHit.x + l.pauseHit.w).toBeLessThanOrEqual(240);
    expect(l.pauseHit.y).toBeGreaterThanOrEqual(0);
    expect(inRect(l.pauseHit, l.pauseIcon.x + 2, l.pauseIcon.y + 2)).toBe(true);
  });

  it('moves the rows inside the safe area', () => {
    const v = defaultViewport(240, 400, 0);
    v.safe.top = 12;
    v.safe.right = 10;
    const l = computeHudLayout(v);
    expect(l.topRowY).toBeGreaterThanOrEqual(12);
    expect(l.row.y).toBe(12);
    expect(l.right).toBeLessThanOrEqual(230);
  });
});

describe('NumberText', () => {
  it('rebuilds the string only when the number changes', () => {
    const t = new NumberText(formatHudScore);
    expect(t.get(120)).toBe('000120');
    t.get(120);
    t.get(120);
    expect(t.builds).toBe(1);
    expect(t.get(130)).toBe('000130');
    expect(t.builds).toBe(2);
  });
});

interface Drawn {
  sprites: string[];
  texts: { str: string; color: string | undefined }[];
  rects: { w: number; color: string }[];
}

/** Draws the HUD into a renderer that only takes notes. */
function drawHud(g: Game, height = 400, offsetY = 0): Drawn {
  const d: Drawn = { sprites: [], texts: [], rects: [] };
  const r = {
    get ctx(): never {
      throw new Error('the HUD must not use ctx directly');
    },
    width: 240,
    height,
    offsetY,
    shakeX: 0,
    shakeY: 0,
    sprite: (id: string) => void d.sprites.push(id),
    rect: (_x: number, _y: number, w: number, _h: number, color: string) =>
      void d.rects.push({ w, color }),
    text: (str: string, _x: number, _y: number, o?: { color?: string }) =>
      void d.texts.push({ str, color: o?.color }),
    circle: () => {},
  } as unknown as Renderer;
  g.render(r, 1);
  expect(r.offsetY).toBe(offsetY);
  return d;
}

function hudGame(spec: LessonSpec): Game {
  return createGame({ seed: 'hud', spec, modules: [hudModule] });
}

function count(list: readonly string[], id: string): number {
  return list.filter((s) => s === id).length;
}

function fillOf(d: Drawn): number {
  return d.rects.find((r) => r.color === TEAL.base)?.w ?? 0;
}

describe('progress', () => {
  it('follows lessonProgress, easing over 0.2 s', () => {
    const g = hudGame(fixtureSpec());
    const s = hudStateFor(g.world)!;
    g.world.events.emit('runStarted', { time: 0 });
    g.world.events.emit('lessonProgress', { done: 0, total: 10 });
    expect(fillOf(drawHud(g))).toBe(0);
    g.world.events.emit('lessonProgress', { done: 5, total: 10 });
    // Not there at once.
    expect(s.shown).toBe(0);
    g.step(DT);
    expect(s.shown).toBeGreaterThan(0);
    expect(s.shown).toBeLessThan(0.5);
    for (let t = 0; t < FILL_EASE; t += DT) g.step(DT);
    expect(s.shown).toBe(0.5);
    expect(fillOf(drawHud(g))).toBe(BAR_W / 2);
    g.world.events.emit('lessonProgress', { done: 10, total: 10 });
    for (let t = 0; t <= FILL_EASE; t += DT) g.step(DT);
    expect(fillOf(drawHud(g))).toBe(BAR_W);
  });

  it('a reading that starts part-way shows that at once', () => {
    const g = hudGame(fixtureSpec());
    g.world.events.emit('runStarted', { time: 4 });
    g.world.events.emit('lessonProgress', { done: 4, total: 10 });
    expect(hudStateFor(g.world)!.shown).toBe(0.4);
    expect(fillOf(drawHud(g))).toBe(48);
  });

  it('an endless reading shows the count of right answers, and no bar', () => {
    const g = hudGame({
      ...fixtureCheckpoint(),
      id: 'stargazing',
      kind: 'stargazing',
      questions: 0,
    });
    g.world.events.emit('runStarted', { time: 0 });
    g.world.events.emit('lessonProgress', { done: 9, total: 0 });
    g.world.lesson.right = 7;
    const d = drawHud(g);
    expect(fillOf(d)).toBe(0);
    expect(d.texts.some((t) => t.str === '7')).toBe(true);
    expect(d.sprites).toContain('icon_s5');
  });
});

describe('candles', () => {
  it.each([3, 2, 1, 0])('%i misses left', (lives) => {
    const g = hudGame(fixtureCheckpoint());
    g.world.run.lives = lives;
    const d = drawHud(g);
    expect(count(d.sprites, 'icon_candle')).toBe(lives);
    expect(count(d.sprites, 'icon_candle_out')).toBe(3 - lives);
  });

  it('none in a lesson', () => {
    const d = drawHud(hudGame(fixtureSpec()));
    expect(d.sprites.filter((s) => s.startsWith('icon_candle'))).toEqual([]);
    expect(d.sprites).toEqual(['icon_pause']);
  });

  it('draws the same row in a band at 520', () => {
    const g = hudGame(fixtureCheckpoint());
    const d = drawHud(g, 520, 60);
    expect(count(d.sprites, 'icon_candle')).toBe(3);
    expect(hudLayout().row.y).toBe(44);
  });
});

describe('the title', () => {
  it('shows in capitals for 2 s, then fades and goes', () => {
    const g = hudGame(fixtureSpec());
    g.world.events.emit('runStarted', { time: 0 });
    const title = 'FIRE, EARTH, AIR, WATER';
    const first = drawHud(g).texts.find((t) => t.str === title);
    expect(first).toBeDefined();
    for (let t = 0; t < TITLE_HOLD + TITLE_FADE / 2; t += DT) g.step(DT);
    const fading = drawHud(g).texts.find((t) => t.str === title);
    expect(fading).toBeDefined();
    expect(fading!.color).not.toBe(first!.color);
    for (let t = 0; t < TITLE_FADE; t += DT) g.step(DT);
    expect(drawHud(g).texts).toEqual([]);
  });

  it('steps through at most three dimmer colors', () => {
    const seen = new Set<string | null>();
    for (let t = TITLE_HOLD; t < TITLE_HOLD + TITLE_FADE; t += DT) seen.add(titleColor(t));
    expect(seen.size).toBe(3);
    expect(titleColor(TITLE_HOLD + TITLE_FADE)).toBeNull();
  });
});

describe('pause', () => {
  it('hudPauseHit covers the icon and not the bar', () => {
    drawHud(hudGame(fixtureSpec()));
    const l = hudLayout();
    expect(hudPauseHit(l.pauseIcon.x + 4, l.pauseIcon.y + 4)).toBe(true);
    expect(hudPauseHit(l.bar.x + 10, l.bar.y + 2)).toBe(false);
    expect(hudPauseHit(120, 300)).toBe(false);
  });

  it('hudTap emits pauseRequested on the button only', () => {
    const g = hudGame(fixtureSpec());
    drawHud(g);
    const l = hudLayout();
    let asked = 0;
    g.world.events.on('pauseRequested', () => asked++);
    expect(hudTap(g.world, 120, 300)).toBe(false);
    expect(asked).toBe(0);
    expect(hudTap(g.world, l.pauseIcon.x + 4, l.pauseIcon.y + 4)).toBe(true);
    expect(asked).toBe(1);
  });
});
