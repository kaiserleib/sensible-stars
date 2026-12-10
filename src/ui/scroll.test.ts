import { describe, expect, it } from 'vitest';
import type { ScenePointer } from '../engine/scene';
import { OVERSCROLL_MAX, ScrollList, TAP_SLOP } from './scroll';

const VIEW = { x: 10, y: 100, w: 200, h: 100 };
const DT = 1 / 60;

function ptr(type: ScenePointer['type'], x: number, y: number, id = 1): ScenePointer {
  return { type, x, y, id, pointerType: 'touch' };
}

/** 40 rows of 20 px: 800 px of content, so 700 px of travel. */
function list(): ScrollList {
  const s = new ScrollList(VIEW);
  s.setRows(40, 20);
  return s;
}

/** Drags from y0 to y1 in `steps` frames, then lets go. */
function drag(s: ScrollList, y0: number, y1: number, steps = 6): number {
  s.pointer(ptr('down', 50, y0));
  for (let i = 1; i <= steps; i++) {
    s.pointer(ptr('move', 50, y0 + ((y1 - y0) * i) / steps));
    s.update(DT);
  }
  return s.pointer(ptr('up', 50, y1));
}

function settle(s: ScrollList, maxFrames = 600): number {
  let n = 0;
  while (!s.atRest && n < maxFrames) {
    s.update(DT);
    n++;
  }
  return n;
}

describe('ScrollList geometry', () => {
  it('measures fixed rows', () => {
    const s = list();
    expect(s.rowCount).toBe(40);
    expect(s.contentHeight).toBe(800);
    expect(s.maxOffset).toBe(700);
    expect([s.first, s.last]).toEqual([0, 4]);
    expect(s.rowRect(2)).toEqual({ x: 10, y: 140, w: 200, h: 20 });
  });

  it('measures given heights and gaps', () => {
    const s = new ScrollList(VIEW, { gap: 2 });
    s.setRows([30, 10, 50, 40]);
    expect(s.contentHeight).toBe(130 + 6);
    expect(s.maxOffset).toBe(36);
    expect(s.rowRect(2).y).toBe(100 + 44);
    expect(s.rowAt(50, 100 + 29)).toBe(0);
    // The gap between rows belongs to neither.
    expect(s.rowAt(50, 100 + 30)).toBe(-1);
    expect(s.rowAt(50, 100 + 32)).toBe(1);
    expect([s.first, s.last]).toEqual([0, 3]);
    s.scrollTo(36);
    expect(s.first).toBe(1);
  });

  it('has nothing to scroll when the rows fit', () => {
    const s = new ScrollList(VIEW);
    s.setRows(3, 20);
    expect(s.maxOffset).toBe(0);
    expect(s.thumb()).toBeNull();
    s.scrollBy(50);
    expect(s.offset).toBe(0);
    const empty = new ScrollList(VIEW);
    expect([empty.first, empty.last]).toEqual([-1, -1]);
    expect(empty.rowAt(50, 150)).toBe(-1);
  });

  it('clamps scrollTo, scrollBy and a shrinking list', () => {
    const s = list();
    s.scrollTo(-50);
    expect(s.offset).toBe(0);
    s.scrollTo(9999);
    expect(s.offset).toBe(700);
    s.scrollBy(-10);
    expect(s.offset).toBe(690);
    s.setRows(10, 20);
    expect(s.offset).toBe(100);
    s.setView({ ...VIEW, h: 200 });
    expect(s.offset).toBe(0);
  });

  it('rowAt follows the scroll offset and ignores points outside the viewport', () => {
    const s = list();
    expect(s.rowAt(50, 105)).toBe(0);
    s.scrollTo(250);
    expect(s.rowAt(50, 105)).toBe(12);
    expect(s.rowAt(50, 199)).toBe(17);
    expect(s.rowAt(50, 99)).toBe(-1);
    expect(s.rowAt(50, 200)).toBe(-1);
    expect(s.rowAt(9, 150)).toBe(-1);
    expect(s.rowAt(210, 150)).toBe(-1);
    expect([s.first, s.last]).toEqual([12, 17]);
    expect(s.rowRect(12).y).toBe(90);
  });

  it('ensureVisible scrolls the least it can', () => {
    const s = list();
    s.ensureVisible(2);
    expect(s.offset).toBe(0);
    s.ensureVisible(7);
    expect(s.offset).toBe(60);
    s.ensureVisible(1);
    expect(s.offset).toBe(20);
  });

  it('sizes and places the thumb', () => {
    const s = list();
    // 100 of 800 px showing: an eighth of the viewport, at least 8 px.
    expect(s.thumb()).toEqual({ x: 208, y: 100, w: 2, h: 13 });
    s.scrollTo(700);
    expect(s.thumb()).toEqual({ x: 208, y: 187, w: 2, h: 13 });
    s.scrollTo(350);
    expect(s.thumb()!.y).toBe(100 + Math.round(87 * 0.5));
  });
});

describe('ScrollList wheel and keys', () => {
  it('wheel scrolls by its delta, clamped', () => {
    const s = list();
    s.wheel(120);
    expect(s.offset).toBe(120);
    s.wheel(-500);
    expect(s.offset).toBe(0);
    s.wheel(5000);
    expect(s.offset).toBe(700);
  });

  it('keys step, page and jump', () => {
    const s = list();
    expect(s.key('ArrowDown')).toBe(true);
    expect(s.offset).toBe(20);
    expect(s.key('PageDown')).toBe(true);
    expect(s.offset).toBe(100);
    expect(s.key('ArrowUp')).toBe(true);
    expect(s.offset).toBe(80);
    expect(s.key('PageUp')).toBe(true);
    expect(s.offset).toBe(0);
    expect(s.key('End')).toBe(true);
    expect(s.offset).toBe(700);
    expect(s.key('ArrowDown')).toBe(true);
    expect(s.offset).toBe(700);
    expect(s.key('Home')).toBe(true);
    expect(s.offset).toBe(0);
    expect(s.key('Enter')).toBe(false);
    expect(s.key('KeyA')).toBe(false);
  });

  it('a wheel or key stops a coasting list', () => {
    const s = list();
    drag(s, 180, 120);
    expect(s.velocity).toBeGreaterThan(0);
    s.wheel(10);
    expect(s.velocity).toBe(0);
  });
});

describe('ScrollList pointer', () => {
  it('a press and release on one row is a tap', () => {
    const s = list();
    expect(s.pointer(ptr('down', 50, 145))).toBe(-1);
    expect(s.pressedRow).toBe(2);
    expect(s.isHeld).toBe(true);
    expect(s.pointer(ptr('up', 50, 146))).toBe(2);
    expect(s.pressedRow).toBe(-1);
    expect(s.isHeld).toBe(false);
    expect(s.offset).toBe(0);
  });

  it('a pointer that stays within the slop is still a tap and does not scroll', () => {
    const s = list();
    s.pointer(ptr('down', 50, 145));
    s.pointer(ptr('move', 50 + TAP_SLOP, 145 + TAP_SLOP));
    expect(s.isDragging).toBe(false);
    expect(s.offset).toBe(0);
    expect(s.pointer(ptr('up', 50 + TAP_SLOP, 145 + TAP_SLOP))).toBe(2);
  });

  it('a pointer that moves more than 6 px is a drag, not a tap', () => {
    const s = list();
    s.pointer(ptr('down', 50, 145));
    s.pointer(ptr('move', 50, 145 - TAP_SLOP - 1));
    expect(s.isDragging).toBe(true);
    expect(s.pressedRow).toBe(-1);
    s.pointer(ptr('move', 50, 105));
    // The list follows the finger from where the drag began.
    expect(s.offset).toBe(33);
    // Coming back to the first row does not turn it into a tap.
    s.pointer(ptr('move', 50, 145));
    expect(s.pointer(ptr('up', 50, 145))).toBe(-1);
  });

  it('sideways travel cancels the tap without scrolling', () => {
    const s = list();
    s.pointer(ptr('down', 50, 145));
    s.pointer(ptr('move', 70, 146));
    expect(s.isDragging).toBe(false);
    expect(s.offset).toBe(0);
    expect(s.pointer(ptr('up', 50, 145))).toBe(-1);
  });

  it('ignores presses outside the viewport, other pointers and cancels', () => {
    const s = list();
    expect(s.pointer(ptr('down', 50, 50))).toBe(-1);
    expect(s.isHeld).toBe(false);
    expect(s.pointer(ptr('up', 50, 145))).toBe(-1);
    s.pointer(ptr('down', 50, 145, 1));
    s.pointer(ptr('down', 50, 165, 2));
    expect(s.pointer(ptr('up', 50, 165, 2))).toBe(-1);
    expect(s.pressedRow).toBe(2);
    expect(s.pointer(ptr('cancel', 50, 145, 1))).toBe(-1);
    expect(s.isHeld).toBe(false);
  });

  it('a release on another row is not a tap', () => {
    const s = list();
    s.pointer(ptr('down', 50, 119));
    expect(s.pointer(ptr('up', 50, 123))).toBe(-1);
  });

  it('taps the row under the pointer after scrolling', () => {
    const s = list();
    s.scrollTo(250);
    s.pointer(ptr('down', 50, 105));
    expect(s.pointer(ptr('up', 50, 105))).toBe(12);
  });
});

describe('ScrollList momentum and rubber band', () => {
  it('coasts after a flick and decays to rest', () => {
    const s = list();
    drag(s, 180, 120);
    const released = s.offset;
    const v0 = s.velocity;
    expect(v0).toBeGreaterThan(0);
    s.update(DT);
    expect(s.offset).toBeGreaterThan(released);
    expect(s.velocity).toBeLessThan(v0);
    const frames = settle(s);
    expect(s.atRest).toBe(true);
    expect(s.velocity).toBe(0);
    // A little momentum: it stops in under two seconds, inside the list.
    expect(frames).toBeLessThan(120);
    expect(s.offset).toBeGreaterThan(released);
    expect(s.offset).toBeLessThanOrEqual(s.maxOffset);
  });

  it('does not coast when the finger stopped before letting go', () => {
    const s = list();
    s.pointer(ptr('down', 50, 180));
    s.pointer(ptr('move', 50, 120));
    for (let i = 0; i < 30; i++) s.update(DT);
    s.pointer(ptr('up', 50, 120));
    const o = s.offset;
    settle(s);
    expect(s.offset).toBeCloseTo(o, 0);
  });

  it('caps the speed of a flick', () => {
    const s = list();
    drag(s, 195, 105, 1);
    expect(s.velocity).toBeLessThanOrEqual(480);
  });

  it('pulls past the top at half speed, up to a limit, and springs back', () => {
    const s = list();
    s.pointer(ptr('down', 50, 110));
    s.pointer(ptr('move', 50, 120));
    s.pointer(ptr('move', 50, 140));
    // 20 px of travel since the drag began: the list gives half of it.
    expect(s.offset).toBe(-10);
    s.pointer(ptr('move', 50, 400));
    expect(s.offset).toBe(-OVERSCROLL_MAX);
    s.pointer(ptr('up', 50, 400));
    settle(s);
    expect(s.offset).toBe(0);
    expect(s.atRest).toBe(true);
  });

  it('springs back from the bottom too', () => {
    const s = list();
    s.scrollTo(700);
    s.pointer(ptr('down', 50, 190));
    s.pointer(ptr('move', 50, 180));
    s.pointer(ptr('move', 50, 140));
    expect(s.offset).toBe(720);
    s.pointer(ptr('up', 50, 150));
    settle(s);
    expect(s.offset).toBe(700);
  });

  it('a flick into the end overshoots a little and settles on the end', () => {
    const s = list();
    s.scrollTo(690);
    drag(s, 180, 120);
    let peak = s.offset;
    for (let i = 0; i < 600 && !s.atRest; i++) {
      s.update(DT);
      peak = Math.max(peak, s.offset);
    }
    expect(peak).toBeLessThanOrEqual(700 + OVERSCROLL_MAX);
    expect(s.offset).toBe(700);
  });

  it('a press on a coasting list stops it and is not a tap', () => {
    const s = list();
    drag(s, 180, 120);
    s.update(DT);
    expect(s.pointer(ptr('down', 50, 145))).toBe(-1);
    expect(s.velocity).toBe(0);
    expect(s.pressedRow).toBe(-1);
    expect(s.pointer(ptr('up', 50, 145))).toBe(-1);
  });
});
