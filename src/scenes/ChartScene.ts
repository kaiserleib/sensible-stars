import type { BodyId } from '../astro/types';
import { pickLine } from '../content/vesper';
import { createRng } from '../engine/rng';
import { DUSK, GOLD as GOLD_RAMP, PAPER, ROSE, TEAL } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { fill } from '../gfx/wrap';
import { getMemory, hasSeen, markSeen, peopleCharts, today } from '../meta';
import type { PersonChart } from '../sim/types';
import {
  DIM,
  drawPanel,
  drawTextBlock,
  GOLD,
  sfx,
  TEXT,
  wrapRows,
  type MenuItem,
  type ScrollRect,
} from '../ui';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import { drawWheel, MAX_ASPECT_LINES } from '../ui/wheel';
import {
  aspectRows,
  bodyTints,
  cardGlyph,
  chartHeading,
  focusBodies,
  placementRows,
  readingFor,
  sameSelection,
  stepRow,
  summaryRows,
  type ChartRow,
  type ChartSelection,
} from './chartModel';
import {
  drawRowMark,
  drawRowPlate,
  HEADER_H,
  LIST_W,
  ROW_H,
  SIDE,
  WheelScreen,
} from './chartShared';
import { flow } from './flow';

type Tab = 'placements' | 'aspects';

const RADIUS = 100;
const WHEEL_CY = HEADER_H + 1 + RADIUS;
const UNDER_WHEEL = WHEEL_CY + RADIUS + 4;
const TAB_H = 20;
const TAB_GAP = 4;
const LINK_W = 132;
const LINK_H = 16;
const INTRO_H = 62;
const NO_CHART = 'No chart to show yet.';
const NO_ASPECTS = 'Nothing within orb. A quiet chart is still a chart.';

/**
 * A person's chart: the large wheel, with PLACEMENTS and ASPECTS listed under it. A tap on
 * a glyph or a row focuses it on the wheel and slides its three-part card up. `data`: the
 * person id (default 0, the player).
 */
export class ChartScene extends WheelScreen {
  private person: PersonChart | null = null;
  private tab: Tab = 'placements';
  private placements: ChartRow[] = [];
  private aspects: ChartRow[] = [];
  private rows: ChartRow[] = [];
  private sel: ChartSelection | null = null;
  /** Vesper's line under a chart with no birth time; empty when the time is known. */
  private note = '';
  /** Her hello the first time someone else's chart opens. */
  private intro: BubbleLayout | null = null;
  private introT = 0;
  private listTop = 0;

  override enter(data?: unknown): void {
    super.enter();
    const id = typeof data === 'number' ? data : 0;
    const p = peopleCharts().find((c) => c.id === id) ?? null;
    this.person = p;
    // Nobody to show (a dev flag on an empty save): an empty screen with BACK.
    if (!p) return;
    const memory = getMemory();
    const placed = placementRows(p, memory);
    // The ones that need a birth time go under everything that can be read.
    this.placements = [
      ...placed.filter((r) => r.sel !== null),
      ...summaryRows(p),
      ...placed.filter((r) => r.sel === null),
    ];
    this.aspects = aspectRows(p);
    this.rows = this.placements;
    const spec = this.spec;
    spec.cy = WHEEL_CY;
    spec.radius = RADIUS;
    spec.chart = p.chart;
    spec.tints = bodyTints(p, memory);
    spec.aspects = p.chart.aspects.slice(0, MAX_ASPECT_LINES);

    // One line a day per person, so she doesn't change her mind between visits.
    const rng = createRng(`chart.${p.id}.${today()}`);
    this.note = p.chart.timeKnown ? '' : pickLine('unknownTime', rng);
    const flag = `aboutPerson.${p.id}`;
    if (p.id !== 0 && !hasSeen(flag)) {
      markSeen(flag);
      this.intro = layoutBubble(fill(pickLine('aboutPerson', rng), { name: p.name }));
    }
  }

  protected leave(): void {
    if (this.person && this.person.id !== 0) flow.people();
    else flow.title();
  }

  protected override blocked(): boolean {
    return this.intro !== null;
  }

  protected override dismiss(): void {
    this.intro = null;
    sfx('ui_confirm');
  }

  protected layout(w: number, h: number): void {
    const items: MenuItem[] = [this.backItem()];
    if (!this.person) {
      this.menu.setItems(items);
      return;
    }
    let y = UNDER_WHEEL;
    if (this.note) {
      y += wrapRows(this.note, LIST_W, 'small').length * 7 + 2;
      items.push(this.button('addTime', Math.floor((w - LINK_W) / 2), y, LINK_W, LINK_H));
      y += LINK_H + 4;
    }
    const tw = (LIST_W - TAB_GAP) / 2;
    items.push(this.button('tab.placements', SIDE, y, tw, TAB_H));
    items.push(this.button('tab.aspects', SIDE + tw + TAB_GAP, y, tw, TAB_H));
    y += TAB_H + 3;
    this.listTop = y;
    // On a tall screen the list takes all the extra height.
    this.list.setView({ x: SIDE, y, w: LIST_W, h: Math.max(ROW_H, h - y - 2) });
    this.list.setRows(this.rows.length, ROW_H);
    this.menu.setItems(this.withCard(items, h), this.card.isOpen ? 'close' : undefined);
  }

  protected activate(it: MenuItem): void {
    if (it.id === 'back') {
      sfx('ui_back');
      this.later(() => this.leave());
      return;
    }
    const p = this.person;
    if (!p) return;
    switch (it.id) {
      case 'close':
        this.back();
        break;
      case 'tab.placements':
      case 'tab.aspects':
        this.showTab(it.id === 'tab.aspects' ? 'aspects' : 'placements');
        sfx('ui_confirm');
        break;
      case 'addTime':
        sfx('ui_confirm');
        this.later(() =>
          flow.birthForm({
            personId: p.id,
            isPlayer: p.id === 0,
            onDone: () => flow.chart(p.id),
          }),
        );
        break;
    }
  }

  private showTab(tab: Tab): void {
    if (tab === this.tab) return;
    this.tab = tab;
    this.rows = tab === 'aspects' ? this.aspects : this.placements;
    this.list.setRows(this.rows.length, ROW_H);
    this.list.scrollTo(0);
  }

  // --- Selecting ---

  protected hasSelection(): boolean {
    return this.sel !== null;
  }

  protected clearSelection(): void {
    this.sel = null;
    this.spec.focus = null;
    if (this.card.isOpen) {
      this.card.hide();
      this.relayout();
    }
  }

  private select(sel: ChartSelection): void {
    const p = this.person;
    if (!p) return;
    // A second tap on the same thing puts it down again.
    if (sameSelection(this.sel, sel)) {
      sfx('ui_back');
      this.clearSelection();
      return;
    }
    sfx('ui_confirm');
    this.sel = sel;
    this.spec.focus = {
      bodies: focusBodies(p, sel),
      aspect: sel.kind === 'aspect' ? sel.aspect : null,
    };
    const reading = readingFor(p, sel);
    const was = this.card.isOpen;
    if (reading) this.card.show(reading, cardGlyph(p, sel));
    else this.card.hide();
    if (was || reading) this.relayout();
    const i = this.rows.findIndex((r) => sameSelection(r.sel, sel));
    if (i >= 0) this.list.ensureVisible(i);
  }

  protected rowTapped(i: number): void {
    const sel = this.rows[i]?.sel;
    if (sel) this.select(sel);
  }

  protected glyphTapped(body: BodyId): void {
    this.select({ kind: 'body', body });
  }

  protected step(dir: number): void {
    const i = stepRow(this.rows, this.sel, dir);
    const sel = this.rows[i]?.sel;
    if (sel && !sameSelection(sel, this.sel)) this.select(sel);
  }

  protected rowId(i: number): string {
    const row = this.rows[i];
    return row?.sel ? row.id : '';
  }

  protected override tick(dt: number): void {
    super.tick(dt);
    if (this.intro) this.introT += dt;
  }

  // --- Drawing ---

  protected draw(r: Renderer): void {
    const p = this.person;
    if (!p) {
      this.drawHeader(r, 'MY CHART');
      r.text(NO_CHART, r.width / 2, 60, { align: 'center', color: DIM });
      return;
    }
    this.drawHeader(r, chartHeading(p), p.id === 0 ? '' : p.kind.toUpperCase());
    drawWheel(r, this.spec);

    if (this.note) {
      drawTextBlock(r, this.note, SIDE, UNDER_WHEEL, LIST_W, {
        color: DIM,
        align: 'center',
        font: 'small',
      });
      this.plain(r, 'addTime', 'ADD A BIRTH TIME');
    }
    this.drawTab(r, 'tab.placements', 'PLACEMENTS', this.tab === 'placements');
    this.drawTab(r, 'tab.aspects', 'ASPECTS', this.tab === 'aspects');

    const list = this.list;
    if (this.rows.length === 0) {
      drawTextBlock(r, NO_ASPECTS, SIDE, this.listTop + 10, LIST_W, {
        color: DIM,
        align: 'center',
        shadow: true,
      });
    } else {
      list.begin(r);
      for (let i = list.first; i <= list.last; i++) this.drawRow(r, i, list.rowRect(i));
      list.end(r);
    }
    this.drawCard(r);
    if (this.intro) this.drawIntro(r, this.intro);
  }

  private drawTab(r: Renderer, id: string, label: string, on: boolean): void {
    const it = this.menu.items.find((i) => i.id === id);
    if (!it) return;
    const focused = this.focused(id);
    const y = it.y + (this.pressed(id) ? 1 : 0);
    r.rect(it.x, y, it.w, it.h, on ? GOLD_RAMP.base : focused ? PAPER.base : DUSK.base);
    r.rect(it.x + 1, y + 1, it.w - 2, it.h - 2, on ? GOLD_RAMP.outline : DUSK.outline);
    r.text(label, it.x + it.w / 2, y + 6, {
      align: 'center',
      color: on ? GOLD : focused ? TEXT : DIM,
    });
  }

  private drawRow(r: Renderer, i: number, rect: Readonly<ScrollRect>): void {
    const row = this.rows[i];
    if (!row) return;
    const selected = row.sel !== null && sameSelection(row.sel, this.sel);
    const pressed = row.sel !== null && this.list.pressedRow === i;
    drawRowPlate(r, rect, { selected, pressed, flat: row.sel === null });
    const y = rect.y + (pressed ? 1 : 0);
    const gx = rect.x + 15;
    if (row.tone) {
      r.rect(rect.x + 3, y + 5, 2, rect.h - 10, row.tone === 'easy' ? TEAL.base : ROSE.base);
    }
    if (row.glyph) {
      r.sprite(row.glyph, gx, y + 16, row.tint ? { tint: row.tint } : undefined);
    } else if (row.sel?.kind === 'house') {
      r.text(String(row.sel.house), gx, y + 12, { align: 'center', color: row.tint });
    }
    const flat = row.sel === null;
    r.text(row.title, rect.x + 28, y + 6, { color: flat ? DIM : selected ? PAPER.hot : TEXT });
    r.text(row.line, rect.x + 28, y + 18, { color: selected ? PAPER.base : DIM });
    if (row.card) drawRowMark(r, rect, selected);
  }

  /** Vesper and her line on a dark window, so her antennae read. Any tap puts it away. */
  private drawIntro(r: Renderer, bubble: BubbleLayout): void {
    const top = r.height - INTRO_H - 6;
    drawPanel(r, 6, top, r.width - 12, INTRO_H);
    r.sprite('vesper_calm', 30, top + INTRO_H / 2, { frame: Math.floor(this.t / 1.2) % 2 });
    drawBubble(r, 56, top + Math.floor((INTRO_H - bubble.h) / 2), bubble, {
      chars: typedChars(bubble.chars, this.introT),
      tail: 'left',
    });
  }
}
