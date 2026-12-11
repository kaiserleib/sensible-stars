import { playSong } from '../audio';
import { STARGAZING_ID } from '../content/course';
import { LESSON } from '../content/timing';
import type { ScenePointer } from '../engine/scene';
import { measure } from '../gfx/font';
import { DUSK, GOLD as GOLD_RAMP, NIGHT, PAPER, PLUM, SLOT_TINTS } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { getSave, markSeen, peopleCharts, player, SEEN_LEARN_OPENED } from '../meta';
import type { UiEvent } from '../input';
import {
  BANDS_GOLD,
  DIM,
  drawBigText,
  drawButton,
  drawPanel,
  GOLD,
  MenuScene,
  ScrollList,
  sfx,
  TEXT,
  type MenuItem,
} from '../ui';
import {
  courseModel,
  courseRows,
  findNode,
  nextUp,
  nodeStatus,
  nodeTitle,
  rowNodes,
  type CourseModel,
  type CourseRow,
  type LessonNode,
  type UnitNode,
} from './courseModel';
import { flow } from './flow';

const VIEW_X = 8;
const VIEW_TOP = 30;
const VIEW_W = 224;
const ROW_X = 12;
const ROW_W = 212;
const ROW_GAP = 4;
const FOOTER_H = 76;
/** A lesson's tap target: 44 CSS px on a 360 px wide phone is 33 buffer px. */
const CELL = 34;
const PLATE = 26;
const ROW_H: Readonly<Record<CourseRow['kind'], number>> = {
  unit: 52,
  header: 24,
  branch: 66,
  note: 20,
  stargazing: 42,
};
/** Where a row's cells start, from the row's top. */
const CELL_Y: Readonly<Record<CourseRow['kind'], number>> = {
  unit: 16,
  header: 0,
  branch: 30,
  note: 0,
  stargazing: 4,
};
/** A gap between a person's two units. */
const BRANCH_GAP = 6;

interface Cell {
  id: string;
  row: number;
  /** From the row's left edge and top. */
  dx: number;
  dy: number;
  w: number;
  h: number;
}

/**
 * Learn, the course path: a scrolling column of units, each with its lessons, its Checkpoint
 * and its constellation; then the people's branches; then Stargazing. Tapping a reading
 * selects it, and the footer says what it is and starts it.
 */
export class CourseScene extends MenuScene {
  private model: CourseModel = courseModel([], { finished: [], passed: [], best: {} });
  private rows: CourseRow[] = [];
  private cells: Cell[] = [];
  private readonly scroll = new ScrollList(
    { x: VIEW_X, y: VIEW_TOP, w: VIEW_W, h: 100 },
    { gap: ROW_GAP },
  );
  private sel: string | null = null;
  private placed = false;
  private leaving = false;
  // Nothing ever opens over this screen, so while it is entered the wheel is its own.
  private readonly onWheel = (e: WheelEvent): void => {
    this.scroll.wheel(e.deltaY);
  };

  override enter(): void {
    playSong('theme');
    if (player() === null) {
      this.leaving = true;
      this.later(() => flow.onboarding());
      return;
    }
    // Found: the title's LEARN no longer needs its dot.
    markSeen(SEEN_LEARN_OPENED);
    const save = getSave();
    this.model = courseModel(peopleCharts(), save.progress, save.stargazingBest);
    this.rows = courseRows(this.model);
    this.cells = [];
    this.rows.forEach((row, i) => {
      const ids = rowNodes(row);
      if (row.kind === 'stargazing') {
        this.cells.push({ id: STARGAZING_ID, row: i, dx: 0, dy: 0, w: ROW_W, h: ROW_H[row.kind] });
        return;
      }
      // A person's second unit sits a little apart from the first.
      const split = row.kind === 'branch' ? (row.branch.units[0]?.lessons.length ?? 0) + 1 : -1;
      ids.forEach((id, n) => {
        this.cells.push({
          id,
          row: i,
          dx: 4 + n * CELL + (split >= 0 && n >= split ? BRANCH_GAP : 0),
          dy: CELL_Y[row.kind],
          w: CELL,
          h: CELL,
        });
      });
    });
    this.scroll.setRows(this.rows.map((row) => ROW_H[row.kind]));
    this.sel = nextUp(this.model) ?? this.cells[0]?.id ?? null;
    this.placed = false;
    // Scenes get no wheel events of their own.
    if (typeof window !== 'undefined') window.addEventListener('wheel', this.onWheel);
  }

  override exit(): void {
    if (typeof window !== 'undefined') window.removeEventListener('wheel', this.onWheel);
  }

  /** The footer's buttons and, for the dev hooks and e2e, every reading on screen. */
  override menuItems(): readonly MenuItem[] {
    const v = this.scroll.view;
    const out: MenuItem[] = [...this.menu.items];
    for (const c of this.cells) {
      const rect = this.scroll.rowRect(c.row);
      const x = ROW_X + c.dx;
      const y = rect.y + c.dy;
      const cy = y + c.h / 2;
      if (cy >= v.y && cy < v.y + v.h) out.push({ id: c.id, x, y, w: c.w, h: c.h });
    }
    return out;
  }

  private open(id: string | null): boolean {
    if (id === null) return false;
    if (id === STARGAZING_ID) return this.model.stargazing.open;
    const node = findNode(this.model, id);
    return node !== null && node.state !== 'locked';
  }

  protected layout(w: number, h: number): void {
    this.scroll.setView({ x: VIEW_X, y: VIEW_TOP, w: VIEW_W, h: h - VIEW_TOP - FOOTER_H });
    if (!this.placed) {
      this.placed = true;
      this.reveal(true);
    }
    const y = h - 34;
    const items = [this.button('back', 14, y, 70, 28)];
    if (this.open(this.sel)) items.push(this.button('start', 92, y, w - 92 - 14, 28));
    this.menu.setItems(items, items.length > 1 ? 'start' : 'back');
  }

  /** Brings the selected reading's row into view; `centre` puts it mid-screen. */
  private reveal(centre: boolean): void {
    const cell = this.cells.find((c) => c.id === this.sel);
    if (!cell) return;
    if (!centre) {
      this.scroll.ensureVisible(cell.row);
      return;
    }
    const rect = this.scroll.rowRect(cell.row);
    const top = rect.y - this.scroll.view.y + this.scroll.offset;
    this.scroll.scrollTo(top - Math.max(0, (this.scroll.view.h - rect.h) / 2));
  }

  private select(id: string): void {
    if (id === this.sel) return;
    this.sel = id;
    sfx('ui_move');
    this.relayout();
  }

  override onPointer(e: ScenePointer): void {
    super.onPointer(e);
    const row = this.scroll.pointer(e);
    if (row < 0 || this.leaving) return;
    const rect = this.scroll.rowRect(row);
    const x = e.x - ROW_X;
    const y = e.y - rect.y;
    // The nearest cell in the row wins: a tap between two dots still lands on one.
    let best: Cell | null = null;
    let bestD = Infinity;
    for (const c of this.cells) {
      if (c.row !== row) continue;
      const dx = Math.max(c.dx - x, 0, x - (c.dx + c.w));
      const dy = Math.max(c.dy - y, 0, y - (c.dy + c.h));
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    if (best && bestD <= 12 * 12) this.select(best.id);
  }

  /** Arrows walk the readings: sideways along the path, up and down by row. */
  protected override nav(dx: number, dy: number): void {
    const i = this.cells.findIndex((c) => c.id === this.sel);
    if (i < 0) return;
    const cur = this.cells[i] as Cell;
    let next: Cell | undefined;
    if (dx !== 0) next = this.cells[i + dx];
    else {
      const inRow = this.cells.filter((c) => c.row === cur.row).indexOf(cur);
      // The next row that holds readings, in that direction.
      for (let r = cur.row + dy; r >= 0 && r < this.rows.length && !next; r += dy) {
        const row = this.cells.filter((c) => c.row === r);
        next = row[Math.min(inRow, row.length - 1)];
      }
    }
    if (!next) return;
    this.select(next.id);
    this.reveal(false);
  }

  /**
   * Enter starts the selected reading whatever the footer's focus is (the arrows move the
   * selection, not the focus); a locked one does nothing. Esc is BACK.
   */
  override onUi(e: UiEvent): void {
    if (e.kind === 'confirm') this.start();
    else super.onUi(e);
  }

  protected override tick(dt: number): void {
    this.scroll.update(dt);
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    if (it.id === 'back') {
      this.back();
      return;
    }
    if (it.id === 'start') this.start();
  }

  private start(): void {
    const id = this.sel;
    if (this.leaving || id === null || !this.open(id)) return;
    this.leaving = true;
    sfx('ui_confirm');
    this.later(() => flow.launch({ lessonId: id }));
  }

  protected override back(): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx('ui_back');
    this.later(() => flow.title());
  }

  private drawCell(r: Renderer, node: LessonNode, x: number, y: number): void {
    const px = x + (CELL - PLATE) / 2;
    const py = y + (CELL - PLATE) / 2;
    const cx = x + CELL / 2;
    const cy = y + CELL / 2;
    if (node.id === this.sel) r.rect(px - 2, py - 2, PLATE + 4, PLATE + 4, GOLD_RAMP.light);
    const [edge, body] =
      node.state === 'locked'
        ? [DUSK.base, DUSK.dark]
        : node.state === 'done'
          ? [GOLD_RAMP.dark, NIGHT.dark]
          : [PLUM.light, PLUM.dark];
    r.rect(px, py, PLATE, PLATE, edge);
    r.rect(px + 1, py + 1, PLATE - 2, PLATE - 2, body);
    if (node.state === 'locked') r.sprite('icon_lock', cx, cy);
    else if (node.state === 'done') r.sprite('icon_check', cx, cy);
    else {
      r.text(node.checkpoint ? 'CP' : String(node.n), cx, cy - 4, {
        align: 'center',
        color: PAPER.light,
      });
    }
  }

  private drawUnitCells(r: Renderer, u: UnitNode, x: number, y: number): number {
    let cx = x;
    for (const node of [...u.lessons, u.checkpoint]) {
      this.drawCell(r, node, cx, y);
      cx += CELL;
    }
    return cx;
  }

  private drawPlate(r: Renderer, y: number, h: number, lit: boolean): void {
    r.rect(ROW_X, y, ROW_W, h, lit ? PLUM.base : DUSK.dark);
    r.rect(ROW_X + 1, y + 1, ROW_W - 2, h - 2, NIGHT.dark);
  }

  private drawRow(r: Renderer, row: CourseRow, y: number): void {
    const h = ROW_H[row.kind];
    const mid = r.width / 2;
    switch (row.kind) {
      case 'header':
        r.text(row.text, mid, y + 10, { align: 'center', color: GOLD });
        break;
      case 'note':
        r.text(row.text, mid, y + 4, { align: 'center', color: DIM });
        break;
      case 'unit': {
        const u = row.unit;
        this.drawPlate(r, y, h, u.open);
        r.text(`${u.unit}  ${u.title}`, ROW_X + 8, y + 5, {
          color: u.earned ? GOLD : u.open ? TEXT : DIM,
        });
        this.drawUnitCells(r, u, ROW_X + 4, y + CELL_Y.unit);
        r.sprite(u.earned ? u.sprite : 'con_empty', ROW_X + ROW_W - 22, y + CELL_Y.unit + 17);
        break;
      }
      case 'branch': {
        const b = row.branch;
        const open = b.units[0]?.open ?? false;
        this.drawPlate(r, y, h, open);
        r.rect(ROW_X + 8, y + 9, 3, 9, SLOT_TINTS[b.slot] ?? DUSK.hot);
        r.text(b.name, ROW_X + 16, y + 10, { color: open ? TEXT : DIM });
        let x = ROW_X + 4;
        b.units.forEach((u, i) => {
          x = this.drawUnitCells(r, u, x, y + CELL_Y.branch) + BRANCH_GAP;
          r.sprite(u.earned ? u.sprite : 'con_empty', ROW_X + ROW_W - 42 + i * 26, y + 15);
        });
        break;
      }
      case 'stargazing': {
        const sel = this.sel === STARGAZING_ID;
        if (sel) r.rect(ROW_X - 1, y - 1, ROW_W + 2, h + 2, GOLD_RAMP.light);
        this.drawPlate(r, y, h, true);
        r.text('STARGAZING', ROW_X + 10, y + 9, { color: GOLD });
        const best = this.model.stargazing.best;
        r.text(
          best > 0 ? `Best run: ${best} right` : 'Everything you know, shuffled',
          ROW_X + 10,
          y + 22,
          {
            color: DIM,
            font: 'small',
          },
        );
        r.sprite('icon_s5', ROW_X + ROW_W - 16, y + h / 2);
        break;
      }
    }
  }

  private drawFooter(r: Renderer): void {
    const w = r.width;
    const y = r.height - FOOTER_H + 2;
    drawPanel(r, 6, y, w - 12, FOOTER_H - 4);
    const id = this.sel;
    if (id !== null) {
      const [unit, part] = nodeTitle(this.model, id).split(': ');
      const open = this.open(id);
      r.text(unit ?? '', w / 2, y + 6, { align: 'center', color: open ? GOLD : DIM });
      const questions = findNode(this.model, id)?.checkpoint
        ? LESSON.checkpointQuestions
        : LESSON.questions;
      const status = nodeStatus(this.model, id, questions);
      const line = part ? `${part} - ${status}` : status;
      const small = measure(line) > w - 28;
      r.text(line, w / 2, y + (small ? 20 : 18), {
        align: 'center',
        color: open ? TEXT : DIM,
        font: small ? 'small' : 'ui',
      });
    }
    for (const it of this.menu.items) {
      const done = id !== null && findNode(this.model, id)?.state === 'done';
      drawButton(r, it, it.id === 'back' ? 'BACK' : done ? 'READ AGAIN' : 'START', {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }

  protected draw(r: Renderer): void {
    drawBigText(r, 'LEARN', r.width / 2, 8, 2, BANDS_GOLD);
    const s = this.scroll;
    s.begin(r);
    for (let i = s.first; i >= 0 && i <= s.last; i++) {
      const row = this.rows[i];
      if (row) this.drawRow(r, row, s.rowRect(i).y);
    }
    s.end(r);
    this.drawFooter(r);
  }
}
