// What the two chart screens share: a wheel at the top, a scrolling list under it, and a
// paper card that slides up from the bottom with a three-part reading and CLOSE.
import type { BodyId } from '../astro/types';
import type { ScenePointer } from '../engine/scene';
import { DUSK, NIGHT, PAPER, PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { input, type UiEvent } from '../input';
import type { Reading } from '../lore';
import {
  CARD_W,
  DIM,
  drawButton,
  drawReading,
  GOLD,
  layoutReading,
  MenuScene,
  ScrollList,
  sfx,
  type MenuItem,
  type ReadingLayout,
  type ScrollRect,
} from '../ui';
import { wheelHit, type WheelSpec } from '../ui/wheel';

export const SIDE = 12;
export const LIST_W = CARD_W;
/** 44 CSS px on a 360 px wide phone at 3x is 33 buffer px. */
export const ROW_H = 33;
export const HEADER_H = 22;

const SLIDE_TIME = 0.16;
const PANEL_PAD = 3;
const CLOSE_W = 96;
const CLOSE_H = 22;

/** The sliding card: a reading on paper over a dark band, with room for CLOSE under it. */
export class CardPanel {
  private layout: ReadingLayout | null = null;
  private open = false;
  /** 0 hidden .. 1 fully up. */
  private shown = 0;

  get isOpen(): boolean {
    return this.open;
  }

  /** Still on screen (open, or sliding away). */
  get visible(): boolean {
    return this.layout !== null && this.shown > 0;
  }

  show(reading: Reading, glyph: string | null): void {
    this.layout = layoutReading({
      title: reading.title,
      sprite: glyph ? { id: glyph, scale: 1, tint: PLUM.base } : undefined,
      body: reading.tradition,
      affirmation: reading.affirmation,
      smallThing: reading.smallThing,
    });
    this.open = true;
  }

  hide(): void {
    this.open = false;
  }

  update(dt: number): void {
    const to = this.open ? 1 : 0;
    if (this.shown === to) return;
    const step = dt / SLIDE_TIME;
    this.shown = to > this.shown ? Math.min(1, this.shown + step) : Math.max(0, this.shown - step);
  }

  /** The whole panel's height: the card, CLOSE and the padding round them. */
  get height(): number {
    return this.layout ? this.layout.height + CLOSE_H + PANEL_PAD * 3 : 0;
  }

  /** Where the panel's top rests when it is fully up, on a screen `h` tall. */
  restTop(h: number): number {
    return h - this.height;
  }

  /** The panel's top now; `h` (nothing covered) while it is hidden. */
  top(h: number): number {
    if (!this.visible) return h;
    // Ease out: fast off the bottom edge, settling into place.
    const k = 1 - (1 - this.shown) * (1 - this.shown);
    return h - Math.round(this.height * k);
  }

  /** CLOSE at rest, for the menu. */
  closeRect(h: number): ScrollRect {
    const top = this.restTop(h);
    return {
      x: Math.floor((240 - CLOSE_W) / 2),
      y: top + PANEL_PAD * 2 + (this.layout?.height ?? 0),
      w: CLOSE_W,
      h: CLOSE_H,
    };
  }

  /** Draws the band and the card; returns how far below its resting place the panel is. */
  draw(r: Renderer): number {
    const layout = this.layout;
    if (!layout || this.shown <= 0) return 0;
    const top = this.top(r.height);
    r.rect(0, top - 1, r.width, 1, PLUM.light);
    r.rect(0, top, r.width, r.height - top, NIGHT.dark);
    drawReading(r, SIDE, top + PANEL_PAD, layout);
    return top - this.restTop(r.height);
  }
}

export interface RowLook {
  selected: boolean;
  pressed: boolean;
  /** A row that can't be picked: no plate. */
  flat?: boolean;
}

/** A list row's plate; the caller draws what is on it. */
export function drawRowPlate(r: Renderer, rect: Readonly<ScrollRect>, look: RowLook): void {
  if (look.flat) return;
  const lit = look.selected || look.pressed;
  r.rect(rect.x, rect.y + 1, rect.w, rect.h - 2, lit ? PLUM.light : NIGHT.light);
  r.rect(rect.x + 1, rect.y + 2, rect.w - 2, rect.h - 4, lit ? PLUM.base : NIGHT.dark);
}

/** The mark at the right of a row that opens a card. */
export function drawRowMark(r: Renderer, rect: Readonly<ScrollRect>, selected: boolean): void {
  r.text('>', rect.x + rect.w - 10, rect.y + 13, {
    color: selected ? PAPER.hot : DUSK.light,
    shadow: false,
  });
}

type Capture = 'none' | 'list' | 'wheel' | 'menu';

/**
 * Base for the chart and the pair screens. The menu holds the buttons (BACK, tabs, CLOSE);
 * the list and the wheel take their own taps. A subclass fills `spec` and the list's rows.
 */
export abstract class WheelScreen extends MenuScene {
  protected readonly list = new ScrollList({ x: SIDE, y: 0, w: LIST_W, h: 0 });
  protected readonly card = new CardPanel();
  protected readonly spec: WheelSpec = { cx: 120, cy: 0, radius: 100, chart: null, t: 0 };
  private readonly rowScratch: ScrollRect = { x: 0, y: 0, w: 0, h: 0 };

  private capture: Capture = 'none';
  private captureId = -1;
  private downBody: BodyId | null = null;
  private downOf: 'chart' | 'other' = 'chart';

  override enter(_data?: unknown): void {
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  override exit(): void {
    window.removeEventListener('wheel', this.onWheel);
  }

  // Scenes get no wheel events from the input layer.
  private readonly onWheel = (e: WheelEvent): void => {
    if (!this.blocked()) this.list.wheel(e.deltaY * 0.5);
  };

  /** True while something modal (Vesper's hello) is up: it takes every tap and key. */
  protected blocked(): boolean {
    return false;
  }
  /** A tap or a key while `blocked()`. */
  protected dismiss(): void {}
  protected abstract rowTapped(i: number): void;
  protected abstract glyphTapped(body: BodyId, of: 'chart' | 'other'): void;
  /** An arrow key: `dir` is -1 or 1. */
  protected abstract step(dir: number): void;
  /** The e2e id of row `i`; empty for a row that can't be tapped. */
  protected abstract rowId(i: number): string;
  protected abstract leave(): void;

  /** The buttons, then the rows on screen now, so e2e can tap either. */
  override menuItems(): readonly MenuItem[] {
    const out: MenuItem[] = [...this.menu.items];
    const list = this.list;
    if (list.rowCount === 0 || this.blocked()) return out;
    const v = list.view;
    const bottom = Math.min(v.y + v.h, this.card.top(this.height));
    for (let i = list.first; i <= list.last; i++) {
      const rect = list.rowRect(i, this.rowScratch);
      const y0 = Math.max(rect.y, v.y);
      const y1 = Math.min(rect.y + rect.h, bottom);
      // Only rows with enough showing that their middle is a safe place to tap.
      if (y1 - y0 < 12) continue;
      const id = this.rowId(i);
      if (id) out.push({ id: `row.${id}`, x: rect.x, y: y0, w: rect.w, h: y1 - y0 });
    }
    return out;
  }

  /** The menu's items, less any the open card covers, plus CLOSE. */
  protected withCard(items: MenuItem[], h: number): MenuItem[] {
    if (!this.card.isOpen) return items;
    const top = this.card.restTop(h);
    const out = items.filter((it) => it.y + it.h <= top);
    const c = this.card.closeRect(h);
    out.push(this.button('close', c.x, c.y, c.w, c.h));
    return out;
  }

  override onPointer(e: ScenePointer): void {
    if (e.type === 'down') input.releaseStick();
    if (this.blocked()) {
      if (e.type === 'up') this.dismiss();
      return;
    }
    if (e.type === 'down') {
      if (this.captureId >= 0) return;
      this.captureId = e.id;
      const v = this.list.view;
      const inPanel = e.y >= this.card.top(this.height);
      if (!inPanel && e.y >= v.y && e.y < v.y + v.h && e.x >= v.x && e.x < v.x + v.w) {
        this.capture = 'list';
        this.list.pointer(e);
        return;
      }
      const hit = inPanel ? null : wheelHit(this.spec, e.x, e.y);
      if (hit && 'body' in hit) {
        this.capture = 'wheel';
        this.downBody = hit.body;
        this.downOf = hit.of;
        return;
      }
      this.capture = 'menu';
      this.menu.pointer(e);
      return;
    }
    if (e.id !== this.captureId) {
      // Hover focus for a mouse with no button down.
      if (e.type === 'move' && this.captureId < 0) this.menu.pointer(e);
      return;
    }
    const capture = this.capture;
    if (e.type !== 'move') {
      this.captureId = -1;
      this.capture = 'none';
    }
    if (capture === 'list') {
      const row = this.list.pointer(e);
      if (row >= 0) this.rowTapped(row);
    } else if (capture === 'wheel') {
      if (e.type !== 'up') return;
      const hit = wheelHit(this.spec, e.x, e.y);
      if (hit && 'body' in hit && hit.body === this.downBody && hit.of === this.downOf) {
        this.glyphTapped(hit.body, hit.of);
      }
    } else if (capture === 'menu') this.menu.pointer(e);
  }

  override onUi(e: UiEvent): void {
    if (this.blocked()) {
      if (e.kind !== 'nav') this.dismiss();
      return;
    }
    super.onUi(e);
  }

  // Left and right step through the chart; up and down walk the buttons in order (the
  // tabs sit side by side, so spatial navigation would never reach the second one).
  protected override nav(dx: number, dy: number): void {
    if (dx !== 0) {
      this.step(dx);
      return;
    }
    const items = this.menu.items;
    const n = items.length;
    if (n === 0 || dy === 0) return;
    const next = items[(this.menu.focus + (dy > 0 ? 1 : -1) + n) % n];
    if (next) this.menu.focusId(next.id, true);
  }

  protected override tick(dt: number): void {
    this.list.update(dt);
    this.card.update(dt);
    this.spec.t = this.t;
  }

  protected override back(): void {
    sfx('ui_back');
    if (this.card.isOpen || this.hasSelection()) this.clearSelection();
    else this.later(() => this.leave());
  }

  protected abstract hasSelection(): boolean;
  protected abstract clearSelection(): void;

  /** BACK at the top left and the heading beside it, with an optional small line under it. */
  protected drawHeader(r: Renderer, heading: string, sub = ''): void {
    r.text(heading, r.width / 2 + 12, sub ? 3 : 7, { align: 'center', color: GOLD });
    if (sub) {
      r.text(sub, r.width / 2 + 12, 14, {
        align: 'center',
        color: DIM,
        font: 'small',
        shadow: false,
      });
    }
    this.plain(r, 'back', 'BACK');
  }

  protected backItem(): MenuItem {
    return this.button('back', 4, 3, 40, 17);
  }

  protected plain(r: Renderer, id: string, label: string, dy = 0): void {
    const it = this.menu.items.find((i) => i.id === id);
    if (!it) return;
    const at = dy === 0 ? it : { ...it, y: it.y + dy };
    drawButton(r, at, label, { focused: this.focused(id), pressed: this.pressed(id), t: this.t });
  }

  /** The card and CLOSE, over everything else. */
  protected drawCard(r: Renderer): void {
    if (!this.card.visible) return;
    const dy = this.card.draw(r);
    if (this.card.isOpen) this.plain(r, 'close', 'CLOSE', dy);
  }
}
