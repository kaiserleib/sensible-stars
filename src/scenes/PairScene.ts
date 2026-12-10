import type { BodyId } from '../astro/types';
import { ASPECT_FACTS } from '../content/zodiac';
import { DUSK, GOLD as GOLD_RAMP, PAPER, ROSE, TEAL } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { peopleCharts } from '../meta';
import type { PersonChart } from '../sim/types';
import { DIM, drawTextBlock, sfx, TEXT, wrapRows, type MenuItem, type ScrollRect } from '../ui';
import { drawWheel } from '../ui/wheel';
import { drawRowPlate, HEADER_H, LIST_W, ROW_H, SIDE, WheelScreen } from './chartShared';
import { flow } from './flow';
import {
  missingTimeLine,
  pairHeading,
  pairRows,
  readingFor,
  rowForBody,
  STYLE_LINE,
  type PairRow,
} from './pairModel';

const RADIUS = 96;
const WHEEL_CY = HEADER_H + 2 + RADIUS;
const LIST_TOP = WHEEL_CY + RADIUS + 5;
const TEXT_W = 160;
const FOOT_LINE = 7;
const NO_PAIR = 'Nobody to pair with yet.';

/**
 * The two of you: the player's chart inside, the other person's outside, the lines
 * between them, and a card for each. `data`: the other person's id.
 */
export class PairScene extends WheelScreen {
  private you: PersonChart | null = null;
  private other: PersonChart | null = null;
  private rows: PairRow[] = [];
  /** The selected row, or -1. */
  private sel = -1;
  /** The dim lines under the list: rule 4 always, and what a missing birth time leaves out. */
  private foot = STYLE_LINE;
  private footY = 0;

  override enter(data?: unknown): void {
    super.enter();
    const id = typeof data === 'number' ? data : -1;
    const charts = peopleCharts();
    const you = charts.find((c) => c.id === 0) ?? null;
    const other = id > 0 ? (charts.find((c) => c.id === id) ?? null) : null;
    this.you = you;
    this.other = other;
    // Nobody to pair with (a dev flag on an empty save): an empty screen with BACK.
    if (!you || !other) return;
    this.rows = pairRows(you, other);
    const missing = missingTimeLine(you, other);
    this.foot = missing ? `${STYLE_LINE} ${missing}` : STYLE_LINE;
    const spec = this.spec;
    spec.cy = WHEEL_CY;
    spec.radius = RADIUS;
    spec.chart = you.chart;
    spec.other = other.chart;
    spec.slot = you.slot;
    spec.otherSlot = other.slot;
    spec.aspects = this.rows.map((r) => r.aspect);
  }

  protected leave(): void {
    flow.people();
  }

  protected layout(_w: number, h: number): void {
    const footH = wrapRows(this.foot, LIST_W, 'small').length * FOOT_LINE;
    this.footY = h - footH - 2;
    this.list.setView({
      x: SIDE,
      y: LIST_TOP,
      w: LIST_W,
      h: Math.max(ROW_H, this.footY - 5 - LIST_TOP),
    });
    this.list.setRows(this.rows.length, ROW_H);
    this.menu.setItems(this.withCard([this.backItem()], h), this.card.isOpen ? 'close' : undefined);
  }

  protected activate(it: MenuItem): void {
    if (it.id === 'close') this.back();
    else if (it.id === 'back') {
      sfx('ui_back');
      this.later(() => this.leave());
    }
  }

  // --- Selecting ---

  protected hasSelection(): boolean {
    return this.sel >= 0;
  }

  protected clearSelection(): void {
    this.sel = -1;
    this.spec.focus = null;
    if (this.card.isOpen) {
      this.card.hide();
      this.relayout();
    }
  }

  private select(i: number): void {
    const row = this.rows[i];
    const you = this.you;
    const other = this.other;
    if (!row || !you || !other) return;
    // A second tap on the same aspect puts it down again.
    if (i === this.sel) {
      sfx('ui_back');
      this.clearSelection();
      return;
    }
    sfx('ui_confirm');
    this.sel = i;
    const a = row.aspect;
    this.spec.focus = { bodies: [a.a], otherBodies: [a.b], aspect: a };
    const reading = readingFor(you, other, a);
    const was = this.card.isOpen;
    if (reading) this.card.show(reading, ASPECT_FACTS[a.kind].glyph);
    else this.card.hide();
    if (was || reading) this.relayout();
    this.list.ensureVisible(i);
  }

  protected rowTapped(i: number): void {
    this.select(i);
  }

  /** A glyph stands for the heaviest aspect it is part of. */
  protected glyphTapped(body: BodyId, of: 'chart' | 'other'): void {
    const i = rowForBody(this.rows, body, of);
    if (i >= 0) this.select(i);
  }

  protected step(dir: number): void {
    const n = this.rows.length;
    if (n === 0) return;
    const next = this.sel < 0 ? (dir > 0 ? 0 : n - 1) : (this.sel + (dir > 0 ? 1 : -1) + n) % n;
    if (next !== this.sel) this.select(next);
  }

  protected rowId(i: number): string {
    return this.rows[i]?.id ?? String(i);
  }

  // --- Drawing ---

  protected draw(r: Renderer): void {
    const other = this.other;
    if (!this.you || !other) {
      this.drawHeader(r, 'THE TWO OF YOU');
      r.text(NO_PAIR, r.width / 2, 60, { align: 'center', color: DIM });
      return;
    }
    this.drawHeader(r, pairHeading(other));
    drawWheel(r, this.spec);

    const list = this.list;
    list.begin(r);
    for (let i = list.first; i <= list.last; i++) this.drawRow(r, i, list.rowRect(i));
    list.end(r);
    drawTextBlock(r, this.foot, SIDE, this.footY, LIST_W, {
      color: DIM,
      align: 'center',
      font: 'small',
      lineHeight: FOOT_LINE,
    });
    this.drawCard(r);
  }

  private drawRow(r: Renderer, i: number, rect: Readonly<ScrollRect>): void {
    const row = this.rows[i];
    if (!row) return;
    const selected = i === this.sel;
    const pressed = this.list.pressedRow === i;
    drawRowPlate(r, rect, { selected, pressed });
    const y = rect.y + (pressed ? 1 : 0);
    r.rect(rect.x + 3, y + 5, 2, rect.h - 10, row.tone === 'easy' ? TEAL.base : ROSE.base);
    r.sprite(ASPECT_FACTS[row.aspect.kind].glyph, rect.x + 15, y + 16, {
      tint: selected ? PAPER.hot : PAPER.base,
    });
    const lines = wrapRows(row.text, TEXT_W);
    const two = lines.length > 1;
    const color = selected ? PAPER.hot : TEXT;
    r.text(lines[0] ?? '', rect.x + 28, y + (two ? 6 : 12), { color });
    if (two) r.text(lines[1] ?? '', rect.x + 28, y + 17, { color });
    // How much it weighs among the pair's: one to three dots, and the orb under them.
    const right = rect.x + rect.w - 6;
    for (let d = 0; d < 3; d++) {
      r.rect(right - 14 + d * 5, y + 9, 3, 3, d < row.dots ? GOLD_RAMP.light : DUSK.base);
    }
    r.text(row.orb, right, y + 18, {
      align: 'right',
      color: selected ? PAPER.base : DIM,
      font: 'small',
      shadow: false,
    });
  }
}
