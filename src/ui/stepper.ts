import { playSfx, type SfxId } from '../audio';
import { DUSK, GOLD, PAPER, PLUM } from '../gfx/palette';
import type { Renderer, TextOpts } from '../gfx/renderer';
import { hasSprite } from '../gfx/sprite';

export interface WidgetRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Side of the minus and plus hit areas, buffer px. */
export const STEPPER_BUTTON = 28;
/** Hold to repeat: nothing for the delay, then the slow rate, then the fast one. */
export const HOLD_DELAY = 0.4;
export const HOLD_RATE = 8;
export const HOLD_FAST_AFTER = 2;
export const HOLD_FAST_RATE = 20;

const LABEL_H = 10;
// T08 adds `tick` to the presets; until then the audio module ignores an unknown id.
const TICK = 'tick' as SfxId;

/** The stepper's and the toggle's change sound. */
export function tickSfx(): void {
  playSfx(TICK);
}

export interface StepperOpts {
  min: number;
  max: number;
  value?: number;
  /** Past an end, come round to the other one (months, hours). */
  wrap?: boolean;
  format?: (value: number) => string;
  /** Drawn in the small font above the control. */
  label?: string;
  /** Plus above the value and minus below it, instead of minus – value – plus. */
  vertical?: boolean;
  onChange?: (value: number) => void;
}

const VALUE: TextOpts = { align: 'center', color: PAPER.light };
const LABEL: TextOpts = { align: 'center', color: DUSK.hot, font: 'small', shadow: false };

/** An integer in `[min, max]` with a minus and a plus. Coordinates are buffer px. */
export class Stepper {
  min: number;
  max: number;
  wrap: boolean;
  label: string;
  /** Draws the keyboard-focus ring. */
  focused = false;
  onChange: ((value: number) => void) | null;
  readonly minus: WidgetRect = { x: 0, y: 0, w: STEPPER_BUTTON, h: STEPPER_BUTTON };
  readonly plus: WidgetRect = { x: 0, y: 0, w: STEPPER_BUTTON, h: STEPPER_BUTTON };

  private v: number;
  private text = '';
  private readonly fmt: (value: number) => string;
  private readonly vertical: boolean;
  private readonly rect: WidgetRect = { x: 0, y: 0, w: 0, h: 0 };
  /** −1 or +1 while a button is held. */
  private held = 0;
  private holdT = 0;
  private nextAt = 0;

  constructor(o: StepperOpts) {
    this.min = o.min;
    this.max = o.max;
    this.wrap = o.wrap ?? false;
    this.label = o.label ?? '';
    this.fmt = o.format ?? String;
    this.vertical = o.vertical ?? false;
    this.onChange = o.onChange ?? null;
    this.v = this.clamp(o.value ?? o.min);
    this.text = this.fmt(this.v);
  }

  get value(): number {
    return this.v;
  }

  /** Clamps; no sound and no `onChange` (the caller already knows). */
  set value(n: number) {
    this.v = this.clamp(Math.round(n));
    this.text = this.fmt(this.v);
  }

  /** The formatted value, as drawn. */
  get display(): string {
    return this.text;
  }

  /** New bounds (a month's length); the value is clamped quietly. True if it moved. */
  setRange(min: number, max: number): boolean {
    this.min = min;
    this.max = max;
    const before = this.v;
    this.value = before;
    return this.v !== before;
  }

  layout(rect: Readonly<WidgetRect>): void {
    const r = this.rect;
    r.x = rect.x;
    r.y = rect.y;
    r.w = rect.w;
    r.h = rect.h;
    const B = STEPPER_BUTTON;
    const top = r.y + (this.label ? LABEL_H : 0);
    const h = r.y + r.h - top;
    if (this.vertical) {
      const x = Math.floor(r.x + (r.w - B) / 2);
      this.plus.x = x;
      this.plus.y = top;
      this.minus.x = x;
      this.minus.y = r.y + r.h - B;
    } else {
      const y = Math.floor(top + (h - B) / 2);
      this.minus.x = r.x;
      this.minus.y = y;
      this.plus.x = r.x + r.w - B;
      this.plus.y = y;
    }
  }

  /** A step by key or by code: −1 or +1. True if the value changed. */
  keyStep(dir: number): boolean {
    return this.step(dir < 0 ? -1 : 1);
  }

  /** True if the press landed on minus or plus (it steps once at once). */
  pointerDown(x: number, y: number): boolean {
    const dir = inside(this.minus, x, y) ? -1 : inside(this.plus, x, y) ? 1 : 0;
    if (dir === 0) return false;
    this.held = dir;
    this.holdT = 0;
    this.nextAt = HOLD_DELAY;
    this.step(dir);
    return true;
  }

  /** Any release ends a hold, wherever it lands (also call it on cancel). */
  pointerUp(_x?: number, _y?: number): void {
    this.held = 0;
  }

  update(dt: number): void {
    if (this.held === 0) return;
    this.holdT += dt;
    while (this.holdT >= this.nextAt) {
      this.step(this.held);
      this.nextAt += 1 / (this.nextAt >= HOLD_FAST_AFTER ? HOLD_FAST_RATE : HOLD_RATE);
    }
  }

  draw(r: Renderer): void {
    const b = this.rect;
    const cx = b.x + b.w / 2;
    if (this.label) r.text(this.label, cx, b.y, LABEL);
    this.button(r, this.minus, -1);
    this.button(r, this.plus, 1);
    const ty = this.vertical
      ? (this.plus.y + STEPPER_BUTTON + this.minus.y) / 2 - 4
      : this.minus.y + STEPPER_BUTTON / 2 - 4;
    r.text(this.text, cx, ty, VALUE);
    if (this.focused) ring(r, b.x - 2, b.y - 2, b.w + 4, b.h + 4, GOLD.light);
  }

  private clamp(n: number): number {
    return Math.max(this.min, Math.min(this.max, n));
  }

  private can(dir: number): boolean {
    if (this.max <= this.min) return false;
    return this.wrap || (dir < 0 ? this.v > this.min : this.v < this.max);
  }

  private step(dir: number): boolean {
    if (!this.can(dir)) return false;
    let n = this.v + dir;
    if (n > this.max) n = this.min;
    else if (n < this.min) n = this.max;
    this.v = n;
    this.text = this.fmt(n);
    tickSfx();
    this.onChange?.(n);
    return true;
  }

  private button(r: Renderer, b: Readonly<WidgetRect>, dir: number): void {
    const down = this.held === dir;
    const live = this.can(dir);
    const y = b.y + (down ? 1 : 0);
    // A plate inset from the hit area, so neighbours read as separate buttons.
    const px = b.x + 4;
    const py = y + 4;
    const s = STEPPER_BUTTON - 8;
    r.rect(px + 1, py, s - 2, s, PLUM.dark);
    r.rect(px, py + 1, s, s - 2, PLUM.dark);
    r.rect(px + 1, py + 1, s - 2, s - 2, down ? PLUM.light : PLUM.base);
    r.rect(px + 2, py + 1, s - 4, 1, live ? PLUM.hot : PLUM.light);
    const cx = b.x + STEPPER_BUTTON / 2;
    const cy = y + STEPPER_BUTTON / 2;
    const id = dir < 0 ? 'icon_minus' : 'icon_plus';
    if (hasSprite(id)) {
      r.ctx.globalAlpha = live ? 1 : 0.35;
      r.sprite(id, cx, cy);
      r.ctx.globalAlpha = 1;
      return;
    }
    const ink = live ? PAPER.light : DUSK.base;
    r.rect(cx - 3, cy - 1, 7, 1, ink);
    if (dir > 0) r.rect(cx, cy - 4, 1, 7, ink);
  }
}

export function inside(b: Readonly<WidgetRect>, x: number, y: number): boolean {
  return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
}

/** A 1 px rounded outline. */
export function ring(r: Renderer, x: number, y: number, w: number, h: number, color: string): void {
  r.rect(x + 1, y, w - 2, 1, color);
  r.rect(x + 1, y + h - 1, w - 2, 1, color);
  r.rect(x, y + 1, 1, h - 2, color);
  r.rect(x + w - 1, y + 1, 1, h - 2, color);
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Days in a month (1 to 12) of a Gregorian year: what a date's day stepper may reach. */
export function daysInMonth(year: number, month: number): number {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return month === 2 && leap ? 29 : (MONTH_DAYS[month - 1] ?? 31);
}
