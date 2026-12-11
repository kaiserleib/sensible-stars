import type { ScenePointer } from '../engine/scene';
import { DUSK, GOLD as GOLD_RAMP, PAPER, PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { journalPromptText } from '../lore';
import { today } from '../meta';
import { exportText, JOURNAL_EXPORT_FILE, type JournalPage } from '../meta/journal';
import { lastJournalError, listPages, loadJournal } from '../meta/journalStore';
import { platform, shareTextFile } from '../platform';
import {
  BANDS_GOLD,
  DIM,
  drawBigText,
  drawButton,
  drawTextBlock,
  ITEM,
  MenuScene,
  ScrollList,
  sfx,
  TEXT,
  type MenuItem,
} from '../ui';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import { flow } from './flow';
import {
  EMPTY_LINE,
  EXPORT_LABEL,
  HEAVY_LINE,
  journalView,
  NO_SHARE_LINE,
  SHARED_EXPORT_LINE,
  STRIP_COLS,
  STRIP_LABEL,
  TONIGHT_LABEL,
  WRITE_LABEL,
  type JournalView,
  type ListRow,
  type StripNight,
} from './journalModel';

const X = 12;
const W = 216;
const TONIGHT_Y = 34;
const TONIGHT_H = 32;
const STRIP_Y = 82;
const CELL_W = 30;
const CELL_H = 26;
const STRIP_X = (240 - CELL_W * STRIP_COLS) / 2;
const LIST_Y = STRIP_Y + CELL_H * 4 + 8;
const ROW_H = 30;
/** How long the line about an export stays up, seconds. */
const NOTE_FOR = 6;

/** Hands `text` to the browser as a download. Does nothing where there is no document. */
function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // The download reads the blob after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * The journal: tonight's page, the last four weeks as a strip of Moons, and every page
 * newest first, with EXPORT and the way to About at the end of the list.
 */
export class JournalScene extends MenuScene {
  private alive = false;
  private now = 0;
  private pages: JournalPage[] = [];
  private view: JournalView | null = null;
  private error: string | null = null;
  private note = '';
  private noteLeft = 0;
  private leaving = false;

  private readonly list = new ScrollList({ x: X, y: LIST_Y, w: W, h: ROW_H });
  private listPointer = -1;
  /** The list row the keys are on. */
  private sel = 0;
  private bubble: BubbleLayout | null = null;

  override enter(): void {
    this.alive = true;
    this.now = today();
    window.addEventListener('wheel', this.onWheel, { passive: true });
    void this.load();
  }

  override exit(): void {
    this.alive = false;
    window.removeEventListener('wheel', this.onWheel);
  }

  private async load(): Promise<void> {
    await loadJournal();
    const pages = await listPages();
    if (!this.alive) return;
    this.pages = pages;
    this.view = journalView(pages, this.now);
    this.error = lastJournalError();
    if (this.error) {
      // With pages on screen, a read problem takes EXPORT's row for a while.
      this.note = this.error;
      this.noteLeft = NOTE_FOR * 2;
    }
    this.bubble = this.view.empty ? layoutBubble(EMPTY_LINE, 150) : null;
    this.relayout();
  }

  /** Pages, then EXPORT, then the line about About. */
  private rowCount(): number {
    return (this.view?.rows.length ?? 0) + 2;
  }

  protected layout(w: number, h: number): void {
    const v = this.view;
    const back = this.button('back', (w - 100) / 2, h - 30, 100, 24);
    if (!v) {
      this.menu.setItems([back]);
      return;
    }
    if (v.empty) {
      this.menu.setItems(
        [
          this.button('tonight', (w - 120) / 2, 190, 120, 24),
          this.button('heavy', X, h - 72, W, 30),
          back,
        ],
        'tonight',
      );
      return;
    }
    const items: MenuItem[] = [this.button('tonight', X, TONIGHT_Y, W, TONIGHT_H)];
    for (let i = 0; i < v.strip.length; i++) {
      const n = v.strip[i] as StripNight;
      // Tonight's cell opens the same page as the row above it.
      if (!n.hasPage) continue;
      const x = STRIP_X + (i % STRIP_COLS) * CELL_W;
      const y = STRIP_Y + Math.floor(i / STRIP_COLS) * CELL_H;
      items.push(this.button(`night.${n.day}`, x, y, CELL_W, CELL_H));
    }
    const listH = Math.max(ROW_H, h - 36 - LIST_Y);
    this.list.setView({ x: X, y: LIST_Y, w: W, h: listH });
    this.list.setRows(this.rowCount(), ROW_H);
    items.push(this.button('list', X, LIST_Y, W, listH));
    items.push(back);
    this.menu.setItems(items);
  }

  // --- Input ---

  private inList(x: number, y: number): boolean {
    const v = this.list.view;
    return x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h;
  }

  override onPointer(e: ScenePointer): void {
    const v = this.view;
    if (!v || v.empty) {
      super.onPointer(e);
      return;
    }
    if (e.type === 'down' && this.listPointer < 0 && this.inList(e.x, e.y)) {
      this.listPointer = e.id;
    }
    if (e.id === this.listPointer) {
      const row = this.list.pointer(e);
      if (e.type === 'up' || e.type === 'cancel') this.listPointer = -1;
      if (row >= 0) {
        this.sel = row;
        this.chooseRow(row);
      }
      return;
    }
    // The list is one item to the keys; a pointer over it belongs to the rows.
    if (this.inList(e.x, e.y)) return;
    super.onPointer(e);
  }

  // Scenes get no wheel events from the input layer.
  private readonly onWheel = (e: WheelEvent): void => {
    if (this.view && !this.view.empty) this.list.wheel(e.deltaY * 0.5);
  };

  protected override nav(dx: number, dy: number): void {
    if (this.focused('list') && dy !== 0) {
      const next = this.sel + dy;
      if (next >= 0 && next < this.rowCount()) {
        this.sel = next;
        this.list.ensureVisible(next);
        sfx('ui_move');
        return;
      }
    }
    super.nav(dx, dy);
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    const id = it.id;
    if (id === 'back') this.back();
    else if (id === 'list') this.chooseRow(this.sel);
    else if (id === 'heavy') this.go(() => flow.about());
    else if (id === 'tonight') this.open(this.now);
    else if (id.startsWith('night.')) this.open(Number(id.slice(6)));
  }

  private chooseRow(row: number): void {
    const rows = this.view?.rows ?? [];
    const page = rows[row];
    if (page) this.open(page.day);
    else if (row === rows.length) this.export();
    else if (row === rows.length + 1) this.go(() => flow.about());
  }

  private go(fn: () => void): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx('ui_confirm');
    this.later(fn);
  }

  private open(day: number): void {
    this.go(() => flow.page(day, () => flow.journal()));
  }

  private export(): void {
    sfx('ui_confirm');
    if (platform.kind === 'native') {
      // The apps have no downloads folder: the pages go to the share sheet, and the
      // person picks where the file lands.
      void shareTextFile(JOURNAL_EXPORT_FILE, exportText(this.pages, journalPromptText)).then(
        (outcome) => {
          if (outcome === 'cancelled') return;
          this.note = outcome === 'shared' ? SHARED_EXPORT_LINE : NO_SHARE_LINE;
          this.noteLeft = NOTE_FOR;
        },
      );
      return;
    }
    this.noteLeft = NOTE_FOR;
    try {
      download(JOURNAL_EXPORT_FILE, exportText(this.pages, journalPromptText));
      this.note = `Your pages are in ${JOURNAL_EXPORT_FILE}.`;
    } catch {
      this.note = "This browser wouldn't take the file just now.";
    }
  }

  protected override back(): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx('ui_back');
    this.later(() => flow.title());
  }

  protected override tick(dt: number): void {
    this.list.update(dt);
    if (this.noteLeft > 0) this.noteLeft -= dt;
  }

  // --- Drawing ---

  protected draw(r: Renderer): void {
    const w = r.width;
    drawBigText(r, 'JOURNAL', w / 2, 10, 2, BANDS_GOLD);
    const v = this.view;
    if (v?.empty) this.drawEmpty(r);
    else if (v) {
      this.drawTonight(r, v);
      r.text(STRIP_LABEL, w / 2, STRIP_Y - 10, { align: 'center', color: DIM });
      for (let i = 0; i < v.strip.length; i++) this.drawNight(r, v.strip[i] as StripNight, i);
      this.drawList(r, v);
    }
    this.plain(r, 'back', 'BACK');
  }

  private item(id: string): MenuItem | undefined {
    const items = this.menu.items;
    for (let i = 0; i < items.length; i++) if (items[i]?.id === id) return items[i];
    return undefined;
  }

  private plain(r: Renderer, id: string, label: string): void {
    const it = this.item(id);
    if (!it) return;
    drawButton(r, it, label, { focused: this.focused(id), pressed: this.pressed(id), t: this.t });
  }

  private drawEmpty(r: Renderer): void {
    r.sprite('vesper_calm', 34, 110, { frame: Math.floor(this.t / 1.2) % 2 });
    const b = this.bubble;
    if (b) {
      drawBubble(r, 56, 110 - Math.floor(b.h / 2), b, {
        chars: typedChars(b.chars, this.t - 0.3),
        tail: 'left',
      });
    }
    if (this.error) drawTextBlock(r, this.error, X, 150, W, { color: DIM, align: 'center' });
    this.plain(r, 'tonight', WRITE_LABEL);
    const heavy = this.item('heavy');
    if (heavy) this.drawHeavy(r, heavy.y, this.focused('heavy'));
  }

  private drawHeavy(r: Renderer, y: number, focused: boolean): void {
    drawTextBlock(r, HEAVY_LINE, X + 8, y + 5, W - 16, {
      color: focused ? TEXT : DIM,
      align: 'center',
      shadow: true,
    });
  }

  private drawTonight(r: Renderer, v: JournalView): void {
    const it = this.item('tonight');
    if (!it) return;
    const focused = this.focused('tonight');
    const pressed = this.pressed('tonight');
    drawButton(r, it, '', { focused, pressed, t: this.t });
    const y = it.y + (pressed ? 1 : 0);
    r.sprite('icon_quill', it.x + 22, y + it.h / 2);
    r.text(TONIGHT_LABEL, it.x + 34, y + 5, { color: focused ? PAPER.hot : ITEM });
    r.text(v.tonight.line, it.x + 34, y + 17, { color: v.tonight.written ? TEXT : DIM });
    r.text(v.tonight.action, it.x + it.w - 8, y + 5, { align: 'right', color: PAPER.hot });
  }

  private drawNight(r: Renderer, n: StripNight, i: number): void {
    const x = STRIP_X + (i % STRIP_COLS) * CELL_W;
    const y = STRIP_Y + Math.floor(i / STRIP_COLS) * CELL_H;
    const id = `night.${n.day}`;
    const focused = n.hasPage && this.focused(id);
    if (focused || (n.hasPage && this.pressed(id))) {
      r.rect(x + 1, y + 1, CELL_W - 2, CELL_H - 2, PLUM.base);
    }
    if (n.tonight) {
      const c = GOLD_RAMP.light;
      r.rect(x + 1, y + 1, CELL_W - 2, 1, c);
      r.rect(x + 1, y + CELL_H - 2, CELL_W - 2, 1, c);
      r.rect(x + 1, y + 1, 1, CELL_H - 2, c);
      r.rect(x + CELL_W - 2, y + 1, 1, CELL_H - 2, c);
    }
    const cy = y + CELL_H / 2;
    const moon = `icon_moon${n.phase}`;
    if (!n.hasPage) {
      r.sprite(moon, x + CELL_W / 2, cy, { alpha: 0.55 });
      return;
    }
    if (n.weather === null) {
      r.sprite(moon, x + 9, cy);
      r.rect(x + 20, cy - 1, 3, 3, PAPER.base);
      return;
    }
    r.sprite(moon, x + 9, cy);
    r.sprite(`icon_w${n.weather}`, x + 21, cy);
  }

  private drawList(r: Renderer, v: JournalView): void {
    const list = this.list;
    const keys = this.focused('list');
    const pages = v.rows.length;
    list.begin(r);
    for (let i = list.first; i >= 0 && i <= list.last; i++) {
      const rect = list.rowRect(i);
      const x = rect.x;
      const y = rect.y;
      const lit = list.pressedRow === i || (keys && this.sel === i);
      if (lit) r.rect(x, y, W - 4, ROW_H - 1, PLUM.base);
      if (i < pages) this.drawRow(r, v.rows[i] as ListRow, x, y, lit);
      else if (i === pages) this.drawExport(r, x, y, lit);
      else this.drawHeavy(r, y, lit);
    }
    list.end(r);
  }

  private drawRow(r: Renderer, row: ListRow, x: number, y: number, lit: boolean): void {
    r.rect(x, y + ROW_H - 1, W - 4, 1, PLUM.dark);
    r.text(row.date, x + 6, y + 4, { color: lit ? PAPER.hot : DUSK.hot });
    const right = x + W - 14;
    if (row.weather !== null) r.sprite(`icon_w${row.weather}`, right, y + 8);
    r.sprite(`icon_moon${row.phase}`, row.weather !== null ? right - 14 : right, y + 8);
    r.text(row.line, x + 6, y + 16, { color: lit ? PAPER.hot : TEXT });
  }

  private drawExport(r: Renderer, x: number, y: number, lit: boolean): void {
    if (this.noteLeft > 0) {
      drawTextBlock(r, this.note, x + 8, y + 5, W - 16, {
        color: TEXT,
        align: 'center',
        shadow: true,
      });
      return;
    }
    const bw = 100;
    const bx = x + (W - bw) / 2;
    if (!lit) {
      r.rect(bx, y + 4, bw, 22, PLUM.light);
      r.rect(bx + 1, y + 5, bw - 2, 20, PLUM.dark);
    }
    r.text(EXPORT_LABEL, x + W / 2, y + 11, { align: 'center', color: lit ? PAPER.hot : ITEM });
  }
}
