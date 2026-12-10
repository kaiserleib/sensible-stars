import type { ScenePointer } from '../engine/scene';
import { DUSK } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';

export interface ScrollRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A pointer that travels further than this (px) is a drag, not a tap. */
export const TAP_SLOP = 6;
/** How far past an end the list can be pulled (px). */
export const OVERSCROLL_MAX = 24;

// "A little momentum": a flick coasts for well under a second.
const FRICTION = 5;
const MAX_FLING = 480;
const REST_SPEED = 6;
const SPRING = 14;
const THUMB_W = 2;
const THUMB_MIN = 8;
const KEY_STEP = 20;

export interface ScrollOpts {
  /** Space between rows (px). Default 0. */
  gap?: number;
  thumbColor?: string;
}

/**
 * Scroll state and hit testing for rows inside a viewport. It draws only the thumb: each
 * frame the caller calls `begin(r)`, draws rows `first..last` at `rowRect(i)`, then `end(r)`.
 */
export class ScrollList {
  readonly view: ScrollRect;
  /** Scroll position: content px above the viewport's top. Beyond 0..max while rubber-banding. */
  offset = 0;
  /** px/s, positive towards the end of the list. */
  velocity = 0;
  /** Row under a held pointer that has not become a drag (for a pressed look), or -1. */
  pressedRow = -1;

  private readonly gap: number;
  private readonly thumbColor: string;
  private readonly tops: number[] = [];
  private readonly heights: number[] = [];
  private content = 0;

  private pointerId = -1;
  private dragging = false;
  private downX = 0;
  private downY = 0;
  private anchorOffset = 0;
  /** Scroll distance since the last `update`, for the fling speed. */
  private pending = 0;
  private readonly scratch: ScrollRect = { x: 0, y: 0, w: 0, h: 0 };

  constructor(view: Readonly<ScrollRect>, opts?: ScrollOpts) {
    this.view = { x: view.x, y: view.y, w: view.w, h: view.h };
    this.gap = opts?.gap ?? 0;
    this.thumbColor = opts?.thumbColor ?? DUSK.light;
  }

  /** `count` rows of one height, or one height per row. Keeps the scroll position, clamped. */
  setRows(count: number, height: number): void;
  setRows(heights: readonly number[]): void;
  setRows(a: number | readonly number[], height = 0): void {
    const n = typeof a === 'number' ? a : a.length;
    this.tops.length = n;
    this.heights.length = n;
    let y = 0;
    for (let i = 0; i < n; i++) {
      const h = typeof a === 'number' ? height : (a[i] as number);
      this.tops[i] = y;
      this.heights[i] = h;
      y += h + this.gap;
    }
    this.content = n > 0 ? y - this.gap : 0;
    this.offset = this.clamp(this.offset);
    this.pressedRow = -1;
  }

  setView(view: Readonly<ScrollRect>): void {
    this.view.x = view.x;
    this.view.y = view.y;
    this.view.w = view.w;
    this.view.h = view.h;
    this.offset = this.clamp(this.offset);
  }

  get rowCount(): number {
    return this.tops.length;
  }

  get contentHeight(): number {
    return this.content;
  }

  get maxOffset(): number {
    return Math.max(0, this.content - this.view.h);
  }

  /** True while a pointer is scrolling the list (it has moved past the tap slop). */
  get isDragging(): boolean {
    return this.dragging;
  }

  /** True while the list holds a pointer, dragging or not. */
  get isHeld(): boolean {
    return this.pointerId >= 0;
  }

  get atRest(): boolean {
    return this.pointerId < 0 && this.velocity === 0 && this.offset === this.clamp(this.offset);
  }

  private clamp(o: number): number {
    const max = this.maxOffset;
    return o < 0 ? 0 : o > max ? max : o;
  }

  /** Jumps to `offset`, clamped, and stops any coasting. */
  scrollTo(offset: number): void {
    this.offset = this.clamp(offset);
    this.velocity = 0;
  }

  scrollBy(dy: number): void {
    this.scrollTo(this.clamp(this.offset) + dy);
  }

  /** Scrolls the least distance that brings row `i` wholly into view. */
  ensureVisible(i: number): void {
    if (i < 0 || i >= this.tops.length) return;
    const top = this.tops[i] as number;
    const bottom = top + (this.heights[i] as number);
    const o = this.clamp(this.offset);
    if (top < o) this.scrollTo(top);
    else if (bottom > o + this.view.h) this.scrollTo(bottom - this.view.h);
  }

  /** A wheel event's `deltaY`, in px. */
  wheel(deltaY: number): void {
    this.scrollBy(deltaY);
  }

  /**
   * `KeyboardEvent.key` (or `.code`): the arrows step, PageUp/PageDown move a viewport
   * less one step, Home/End go to the ends. Returns whether the key was one of these.
   */
  key(key: string): boolean {
    const page = Math.max(KEY_STEP, this.view.h - KEY_STEP);
    switch (key) {
      case 'ArrowUp':
        this.scrollBy(-KEY_STEP);
        return true;
      case 'ArrowDown':
        this.scrollBy(KEY_STEP);
        return true;
      case 'PageUp':
        this.scrollBy(-page);
        return true;
      case 'PageDown':
        this.scrollBy(page);
        return true;
      case 'Home':
        this.scrollTo(0);
        return true;
      case 'End':
        this.scrollTo(this.maxOffset);
        return true;
      default:
        return false;
    }
  }

  private inView(x: number, y: number): boolean {
    const v = this.view;
    return x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h;
  }

  /** The row under (x, y) at the current scroll position; -1 outside the viewport or in a gap. */
  rowAt(x: number, y: number): number {
    if (!this.inView(x, y)) return -1;
    const cy = y - this.view.y + Math.round(this.offset);
    let lo = 0;
    let hi = this.tops.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const top = this.tops[mid] as number;
      if (cy < top) hi = mid - 1;
      else if (cy >= top + (this.heights[mid] as number)) lo = mid + 1;
      else return mid;
    }
    return -1;
  }

  /**
   * Feed every pointer event. Returns the row that was tapped when this event completes a
   * tap (down and up on one row without travelling more than `TAP_SLOP`), otherwise -1.
   * A press that stops a coasting list is not a tap.
   */
  pointer(e: ScenePointer): number {
    if (e.type === 'down') {
      if (this.pointerId >= 0 || !this.inView(e.x, e.y)) return -1;
      const wasMoving = this.velocity !== 0;
      this.pointerId = e.id;
      this.dragging = false;
      this.velocity = 0;
      this.pending = 0;
      this.downX = e.x;
      this.downY = e.y;
      this.pressedRow = wasMoving ? -1 : this.rowAt(e.x, e.y);
      return -1;
    }
    if (e.id !== this.pointerId) return -1;
    if (e.type === 'move') {
      if (!this.dragging) {
        const dx = e.x - this.downX;
        const dy = e.y - this.downY;
        if (Math.abs(dx) <= TAP_SLOP && Math.abs(dy) <= TAP_SLOP) return -1;
        this.pressedRow = -1;
        // Sideways travel cancels the tap without taking the list with it.
        if (Math.abs(dy) <= TAP_SLOP) return -1;
        this.dragging = true;
        this.anchorOffset = this.offset + (e.y - this.downY);
      }
      const before = this.offset;
      this.offset = this.banded(this.anchorOffset - (e.y - this.downY));
      this.pending += this.offset - before;
      return -1;
    }
    // up or cancel
    const row = this.pressedRow;
    const dragged = this.dragging;
    this.pointerId = -1;
    this.dragging = false;
    this.pressedRow = -1;
    if (dragged) {
      const v = this.velocity;
      this.velocity = v > MAX_FLING ? MAX_FLING : v < -MAX_FLING ? -MAX_FLING : v;
      return -1;
    }
    if (e.type === 'cancel' || row < 0) return -1;
    return this.rowAt(e.x, e.y) === row ? row : -1;
  }

  /** Past an end the list follows the finger at half speed, up to `OVERSCROLL_MAX`. */
  private banded(raw: number): number {
    const max = this.maxOffset;
    if (raw < 0) return Math.max(-OVERSCROLL_MAX, raw / 2);
    if (raw > max) return Math.min(max + OVERSCROLL_MAX, max + (raw - max) / 2);
    return raw;
  }

  /** Call once a frame: measures the drag's speed, then coasts and springs back from the ends. */
  update(dt: number): void {
    if (dt <= 0) return;
    if (this.dragging) {
      this.velocity = this.velocity * 0.4 + (this.pending / dt) * 0.6;
      this.pending = 0;
      return;
    }
    if (this.pointerId >= 0) return;
    const max = this.maxOffset;
    if (this.velocity !== 0) {
      // Past an end the coast dies quickly, so a flick overshoots only a little.
      const out = this.offset < 0 || this.offset > max;
      this.offset += this.velocity * dt;
      this.velocity *= Math.exp(-(out ? 30 : FRICTION) * dt);
      if (Math.abs(this.velocity) < REST_SPEED) this.velocity = 0;
      if (this.offset < -OVERSCROLL_MAX) this.offset = -OVERSCROLL_MAX;
      else if (this.offset > max + OVERSCROLL_MAX) this.offset = max + OVERSCROLL_MAX;
    }
    const bound = this.clamp(this.offset);
    const over = this.offset - bound;
    if (over !== 0) {
      const next = over * Math.exp(-SPRING * dt);
      this.offset = Math.abs(next) < 0.5 && this.velocity === 0 ? bound : bound + next;
    }
  }

  /** First row with any part in the viewport, or -1 when there are no rows. */
  get first(): number {
    const n = this.tops.length;
    if (n === 0) return -1;
    const o = Math.round(this.offset);
    let lo = 0;
    let hi = n - 1;
    // The first row whose bottom is below the viewport's top.
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((this.tops[mid] as number) + (this.heights[mid] as number) > o) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }

  /** Last row with any part in the viewport, or -1 when there are no rows. */
  get last(): number {
    const n = this.tops.length;
    if (n === 0) return -1;
    const bottom = Math.round(this.offset) + this.view.h;
    let lo = 0;
    let hi = n - 1;
    // The last row whose top is above the viewport's bottom.
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if ((this.tops[mid] as number) < bottom) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  /**
   * Where row `i` is on screen now (it may be partly or wholly outside the viewport). With
   * no `out`, returns a shared scratch rect: read it before the next call.
   */
  rowRect(i: number, out: ScrollRect = this.scratch): ScrollRect {
    out.x = this.view.x;
    out.y = this.view.y + ((this.tops[i] as number) ?? 0) - Math.round(this.offset);
    out.w = this.view.w;
    out.h = (this.heights[i] as number) ?? 0;
    return out;
  }

  /** Clips drawing to the viewport until `end`. */
  begin(r: Renderer): void {
    const v = this.view;
    const ctx = r.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(v.x), Math.round(v.y + r.offsetY), Math.round(v.w), Math.round(v.h));
    ctx.clip();
  }

  /** Lifts the clip and draws the thumb (when there is anything to scroll). */
  end(r: Renderer): void {
    r.ctx.restore();
    const t = this.thumb();
    if (t) r.rect(t.x, t.y, t.w, t.h, this.thumbColor);
  }

  /** The 2 px thumb at the viewport's right edge, or null when everything fits. */
  thumb(out: ScrollRect = this.scratch): ScrollRect | null {
    const v = this.view;
    const max = this.maxOffset;
    if (max <= 0) return null;
    const full = Math.max(THUMB_MIN, Math.round((v.h * v.h) / this.content));
    const o = this.offset;
    // Pulled past an end, the thumb squashes against it.
    const over = o < 0 ? -o : o > max ? o - max : 0;
    const h = Math.max(THUMB_MIN / 2, full - Math.round(over));
    const t = this.clamp(o) / max;
    out.x = v.x + v.w - THUMB_W;
    out.y = v.y + Math.round((v.h - h) * t);
    out.w = THUMB_W;
    out.h = h;
    return out;
  }
}
