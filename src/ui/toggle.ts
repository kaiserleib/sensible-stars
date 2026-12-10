import { DUSK, GOLD, NIGHT, PAPER, PLUM } from '../gfx/palette';
import type { Renderer, TextOpts } from '../gfx/renderer';
import { inside, ring, tickSfx, type WidgetRect } from './stepper';

export interface ToggleOpts {
  /** 2 to 4 short labels. */
  labels: readonly string[];
  index?: number;
  onChange?: (index: number) => void;
}

const ON: TextOpts = { align: 'center', color: GOLD.hot };
const OFF: TextOpts = { align: 'center', color: DUSK.hot, shadow: false };

/** A segmented control: one of a few labels is selected. Coordinates are buffer px. */
export class Toggle {
  readonly labels: readonly string[];
  /** Draws the keyboard-focus ring. */
  focused = false;
  onChange: ((index: number) => void) | null;
  private i: number;
  private readonly rect: WidgetRect = { x: 0, y: 0, w: 0, h: 0 };
  private readonly seg: WidgetRect = { x: 0, y: 0, w: 0, h: 0 };

  constructor(o: ToggleOpts) {
    if (o.labels.length < 2 || o.labels.length > 4) throw new Error('Toggle: 2 to 4 labels');
    this.labels = o.labels;
    this.onChange = o.onChange ?? null;
    this.i = 0;
    this.index = o.index ?? 0;
  }

  get index(): number {
    return this.i;
  }

  /** Clamps; no sound and no `onChange`. */
  set index(n: number) {
    this.i = Math.max(0, Math.min(this.labels.length - 1, Math.round(n)));
  }

  layout(rect: Readonly<WidgetRect>): void {
    const r = this.rect;
    r.x = rect.x;
    r.y = rect.y;
    r.w = rect.w;
    r.h = rect.h;
  }

  /**
   * The rect of segment `n`, written into a scratch rect that the next call reuses.
   * Segments are equal; the last one takes the leftover pixels.
   */
  segment(n: number): Readonly<WidgetRect> {
    const r = this.rect;
    const count = this.labels.length;
    const w = Math.floor(r.w / count);
    const s = this.seg;
    s.x = r.x + n * w;
    s.y = r.y;
    s.w = n === count - 1 ? r.w - n * w : w;
    s.h = r.h;
    return s;
  }

  /** The segment under a point, or −1. */
  hit(x: number, y: number): number {
    if (!inside(this.rect, x, y)) return -1;
    const w = Math.floor(this.rect.w / this.labels.length);
    return Math.min(this.labels.length - 1, Math.floor((x - this.rect.x) / w));
  }

  /** Selects the segment under the press. True if the press landed on the control. */
  pointerDown(x: number, y: number): boolean {
    const n = this.hit(x, y);
    if (n < 0) return false;
    this.select(n);
    return true;
  }

  /** Left or right by key; stops at the ends. True if the selection moved. */
  keyStep(dir: number): boolean {
    return this.select(this.i + (dir < 0 ? -1 : 1));
  }

  draw(r: Renderer): void {
    const b = this.rect;
    r.rect(b.x + 1, b.y, b.w - 2, b.h, PLUM.dark);
    r.rect(b.x, b.y + 1, b.w, b.h - 2, PLUM.dark);
    r.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, NIGHT.dark);
    const ty = b.y + Math.floor((b.h - 8) / 2);
    for (let n = 0; n < this.labels.length; n++) {
      const s = this.segment(n);
      const on = n === this.i;
      if (on) {
        r.rect(s.x + 2, s.y + 2, s.w - 4, s.h - 4, PLUM.base);
        r.rect(s.x + 3, s.y + 2, s.w - 6, 1, PLUM.hot);
        r.rect(s.x + 3, s.y + s.h - 3, s.w - 6, 1, GOLD.base);
      } else if (n > 0 && n - 1 !== this.i) {
        r.rect(s.x, s.y + 4, 1, s.h - 8, PLUM.base);
      }
      r.text(this.labels[n] as string, s.x + s.w / 2, ty, on ? ON : OFF);
    }
    if (this.focused) ring(r, b.x - 2, b.y - 2, b.w + 4, b.h + 4, GOLD.light);
    else ring(r, b.x, b.y, b.w, b.h, PAPER.dark);
  }

  private select(n: number): boolean {
    if (n < 0 || n >= this.labels.length || n === this.i) return false;
    this.i = n;
    tickSfx();
    this.onChange?.(n);
    return true;
  }
}
