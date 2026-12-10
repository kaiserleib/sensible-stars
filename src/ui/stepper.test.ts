import { describe, expect, it, vi } from 'vitest';
import {
  daysInMonth,
  HOLD_DELAY,
  HOLD_FAST_AFTER,
  HOLD_FAST_RATE,
  HOLD_RATE,
  Stepper,
  STEPPER_BUTTON,
} from './stepper';
import { Toggle } from './toggle';

const RECT = { x: 10, y: 20, w: 100, h: 28 };

function make(o: Partial<ConstructorParameters<typeof Stepper>[0]> = {}): Stepper {
  const s = new Stepper({ min: 1, max: 5, ...o });
  s.layout(RECT);
  return s;
}

/** Runs `seconds` of updates at 60 Hz. */
function hold(s: Stepper, seconds: number): void {
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) s.update(1 / 60);
}

describe('Stepper', () => {
  it('starts inside its bounds and stops at them', () => {
    const s = make({ value: 9 });
    expect(s.value).toBe(5);
    expect(s.keyStep(1)).toBe(false);
    expect(s.keyStep(-1)).toBe(true);
    expect(s.value).toBe(4);
    s.value = -3;
    expect(s.value).toBe(1);
    expect(s.keyStep(-1)).toBe(false);
    expect(s.value).toBe(1);
  });

  it('wraps when asked', () => {
    const s = make({ wrap: true, value: 5 });
    s.keyStep(1);
    expect(s.value).toBe(1);
    s.keyStep(-1);
    expect(s.value).toBe(5);
  });

  it('calls onChange only when the value changes', () => {
    const onChange = vi.fn();
    const s = make({ value: 4, onChange });
    s.keyStep(1);
    s.keyStep(1);
    expect(onChange.mock.calls).toEqual([[5]]);
    s.value = 2;
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('formats the value', () => {
    const s = make({ min: 0, max: 59, value: 7, format: (v) => String(v).padStart(2, '0') });
    expect(s.display).toBe('07');
    s.keyStep(1);
    expect(s.display).toBe('08');
  });

  it('clamps quietly when the range shrinks', () => {
    const onChange = vi.fn();
    const s = make({ min: 1, max: 31, value: 31, onChange });
    expect(s.setRange(1, 28)).toBe(true);
    expect(s.value).toBe(28);
    expect(s.setRange(1, 31)).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('puts 28 px buttons at the ends, or above and below', () => {
    const s = make();
    expect(s.minus).toEqual({ x: 10, y: 20, w: STEPPER_BUTTON, h: STEPPER_BUTTON });
    expect(s.plus).toEqual({ x: 82, y: 20, w: STEPPER_BUTTON, h: STEPPER_BUTTON });
    const v = new Stepper({ min: 1, max: 5, vertical: true, label: 'DAY' });
    v.layout({ x: 0, y: 0, w: 40, h: 90 });
    expect(v.plus).toMatchObject({ x: 6, y: 10 });
    expect(v.minus).toMatchObject({ x: 6, y: 62 });
  });

  it('steps once on a press and ignores a press elsewhere', () => {
    const s = make({ value: 3 });
    expect(s.pointerDown(60, 30)).toBe(false);
    expect(s.pointerDown(90, 30)).toBe(true);
    expect(s.value).toBe(4);
    s.pointerUp(90, 30);
    expect(s.pointerDown(12, 47)).toBe(true);
    expect(s.value).toBe(3);
    expect(s.pointerDown(12, 48)).toBe(false);
  });

  it('repeats while held: a delay, then 8 a second, then 20 a second', () => {
    const s = make({ min: 0, max: 1000 });
    s.pointerDown(90, 30);
    expect(s.value).toBe(1);
    hold(s, HOLD_DELAY - 0.05);
    expect(s.value).toBe(1);
    hold(s, 0.1);
    expect(s.value).toBe(2);
    // From 0.45 s to 1.45 s: one second at the slow rate.
    hold(s, 1);
    expect(s.value).toBe(2 + HOLD_RATE);
    // To 2.05 s: the slow steps up to 2 s, 13 in all since the delay.
    hold(s, 0.6);
    const atFast = s.value;
    expect(atFast).toBeGreaterThanOrEqual(1 + 13);
    expect(atFast).toBeLessThanOrEqual(1 + 14);
    expect(HOLD_FAST_AFTER).toBe(2);
    hold(s, 1);
    expect(s.value - atFast).toBeGreaterThanOrEqual(HOLD_FAST_RATE - 1);
    expect(s.value - atFast).toBeLessThanOrEqual(HOLD_FAST_RATE + 1);
  });

  it('stops repeating on release and at a bound', () => {
    const s = make({ min: 0, max: 3 });
    s.pointerDown(90, 30);
    hold(s, 3);
    expect(s.value).toBe(3);
    s.pointerUp();
    s.pointerDown(12, 30);
    s.pointerUp();
    hold(s, 3);
    expect(s.value).toBe(2);
  });

  it('survives one long frame without looping forever', () => {
    const s = make({ min: 0, max: 1000 });
    s.pointerDown(90, 30);
    s.update(10);
    expect(s.value).toBeGreaterThan(100);
  });
});

describe('daysInMonth', () => {
  it('knows short months and leap years', () => {
    expect(daysInMonth(2025, 1)).toBe(31);
    expect(daysInMonth(2025, 4)).toBe(30);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
  });
});

describe('Toggle', () => {
  const four = (): Toggle => {
    const t = new Toggle({ labels: ['PARTNER', 'FRIEND', 'FAMILY', 'WORK'] });
    t.layout({ x: 10, y: 100, w: 222, h: 20 });
    return t;
  };

  it('hit-tests its segments, the last taking the leftover pixels', () => {
    const t = four();
    expect(t.hit(10, 100)).toBe(0);
    expect(t.hit(64, 119)).toBe(0);
    expect(t.hit(65, 110)).toBe(1);
    expect(t.hit(175, 110)).toBe(3);
    expect(t.hit(231, 110)).toBe(3);
    expect(t.hit(232, 110)).toBe(-1);
    expect(t.hit(9, 110)).toBe(-1);
    expect(t.hit(50, 99)).toBe(-1);
    expect(t.hit(50, 120)).toBe(-1);
    expect(t.segment(3)).toEqual({ x: 175, y: 100, w: 57, h: 20 });
  });

  it('selects on a press and reports each change once', () => {
    const onChange = vi.fn();
    const t = four();
    t.onChange = onChange;
    expect(t.pointerDown(120, 110)).toBe(true);
    expect(t.index).toBe(2);
    expect(t.pointerDown(120, 110)).toBe(true);
    expect(t.pointerDown(120, 300)).toBe(false);
    expect(onChange.mock.calls).toEqual([[2]]);
  });

  it('steps by key and stops at the ends', () => {
    const t = new Toggle({ labels: ['AM', 'PM'], index: 1 });
    expect(t.keyStep(1)).toBe(false);
    expect(t.keyStep(-1)).toBe(true);
    expect(t.index).toBe(0);
    expect(t.keyStep(-1)).toBe(false);
    t.index = 7;
    expect(t.index).toBe(1);
  });

  it('refuses one label or five', () => {
    expect(() => new Toggle({ labels: ['A'] })).toThrow();
    expect(() => new Toggle({ labels: ['A', 'B', 'C', 'D', 'E'] })).toThrow();
  });
});
