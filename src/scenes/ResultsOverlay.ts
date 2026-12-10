import {
  CONSTELLATION_LINES,
  CONSTELLATION_STARS,
  type ConstellationId,
  type ConstellationStar,
} from '../art';
import { playSfx, playSong } from '../audio';
import { measure } from '../gfx/font';
import { GOLD as GOLD_RAMP } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import {
  BANDS_GOLD,
  BANDS_PAPER,
  constellationReveal,
  countUp,
  dim,
  DIM,
  drawBigText,
  drawButton,
  drawPanel,
  formatScore,
  GOLD,
  MenuScene,
  resultsModel,
  sfx,
  TEXT,
  type MenuItem,
  type MoveRow,
  type ResultsModel,
} from '../ui';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import { flow, type ResultsData } from './flow';
import { vesperLine } from './vesperLine';

const LABELS: Readonly<Record<string, string>> = { continue: 'CONTINUE', again: 'AGAIN' };
const COUNT_TIME = 0.8;
/** Each bonus lands this long after the one before, once the XP has counted up. */
const BONUS_STEP = 0.25;
/** The constellation starts to appear once the numbers are in. */
const CON_AT = 1.2;
/** The gold sweep over a newly mastered item: slow, once, one row after another. */
const SWEEP_AT = 1.0;
const SWEEP_TIME = 1.6;
const SWEEP_STAGGER = 0.4;
const SWEEP_BAND = 6;
const BOX_X = 8;
const PAD = 10;
const ROW = 11;
const HEAD_H = 32;
const RANK_H = 13;
const MOVED_HEAD = 14;
const CON_SCALE = 2;
const CON_H = 56;
const VESPER_H = 46;
const BTN_H = 28;
const BUTTONS_H = 38;

/**
 * The reading is over and already saved: how it went, what it earned, what moved up, a
 * constellation if one was earned, and Vesper's last word. CONTINUE goes back to the
 * course; AGAIN, after the book closed, reads it again.
 */
export class ResultsOverlay extends MenuScene {
  private data: ResultsData | null = null;
  private model: ResultsModel | null = null;
  private bubble: BubbleLayout | null = null;
  private boxY = 0;
  private boxH = 0;
  private closing = false;
  private shimmered = false;

  constructor() {
    super();
    this.backdrop = false;
  }

  override enter(data?: unknown): void {
    this.data = (data as ResultsData | undefined) ?? null;
    this.model = this.data ? resultsModel(this.data) : null;
    const set = this.model?.vesperSet;
    this.bubble = set ? layoutBubble(vesperLine(set)) : null;
    playSong('nightcap');
  }

  private contentHeight(m: ResultsModel): number {
    let h = HEAD_H + ROW * 2 + m.bonuses.length * ROW + 4;
    if (m.rankUp) h += RANK_H;
    if (m.moved.length > 0) h += MOVED_HEAD + m.moved.length * ROW + 2;
    if (m.constellation) h += CON_H;
    h += VESPER_H;
    return h + BUTTONS_H;
  }

  protected layout(w: number, h: number): void {
    const m = this.model;
    if (!m) return;
    this.boxH = this.contentHeight(m);
    this.boxY = Math.max(2, Math.floor((h - this.boxH) / 2));
    const by = this.boxY + this.boxH - BUTTONS_H + 4;
    this.menu.setItems(
      m.again
        ? [this.button('again', 22, by, 94, BTN_H), this.button('continue', 124, by, 94, BTN_H)]
        : [this.button('continue', (w - 132) / 2, by, 132, BTN_H)],
      'continue',
    );
  }

  protected override tick(): void {
    if (this.model?.constellation && !this.shimmered && this.t >= CON_AT) {
      this.shimmered = true;
      playSfx('shimmer');
    }
  }

  protected activate(it: MenuItem): void {
    const d = this.data;
    if (!d || this.closing) return;
    this.closing = true;
    sfx('ui_confirm');
    if (it.id === 'again') this.later(() => flow.launch(d.launch));
    else if (d.onDone) this.later(d.onDone);
    // Tonight's review was started from Tonight's Sky, not from the course.
    else if (d.summary.kind === 'tonight') this.later(() => flow.title());
    else this.later(() => flow.course());
  }

  protected override back(): void {
    const it = this.menu.items.find((i) => i.id === 'continue');
    if (it) this.activate(it);
  }

  /** One item that moved up: its strength icon, its name, and the strength it reached. */
  private drawMove(r: Renderer, m: MoveRow, i: number, left: number, right: number, y: number) {
    r.sprite(m.icon, left + 3, y + 4);
    const nameW = measure(m.name, 'small');
    r.text(m.name, right, y + 2, {
      align: 'right',
      font: 'small',
      color: m.sweep ? GOLD : DIM,
    });
    const x = left + 10;
    const room = right - nameW - 6 - x;
    const font = measure(m.label) <= room ? 'ui' : 'small';
    const ty = font === 'ui' ? y : y + 2;
    const st = m.sweep ? (this.t - SWEEP_AT - i * SWEEP_STAGGER) / SWEEP_TIME : -1;
    if (st <= 0) {
      r.text(m.label, x, ty, { color: TEXT, font });
      return;
    }
    if (st >= 1) {
      r.text(m.label, x, ty, { color: GOLD, font });
      return;
    }
    // The sweep: gold behind a bright band that crosses the row once.
    const width = measure(m.label, font);
    const edge = Math.round(x - SWEEP_BAND + st * (width + SWEEP_BAND * 2));
    const ctx = r.ctx;
    const part = (x0: number, x1: number, color: string): void => {
      if (x1 <= x0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y - 1, x1 - x0, ROW + 1);
      ctx.clip();
      r.text(m.label, x, ty, { color, font });
      ctx.restore();
    };
    part(x - 1, edge - SWEEP_BAND, GOLD);
    part(edge - SWEEP_BAND, edge, GOLD_RAMP.hot);
    part(edge, x + width + 2, TEXT);
  }

  /** The constellation drawing itself: stars one by one, then the lines between them. */
  private drawConstellation(r: Renderer, id: string, ox: number, oy: number): void {
    const stars: readonly ConstellationStar[] = CONSTELLATION_STARS[id as ConstellationId] ?? [];
    const lines = CONSTELLATION_LINES[id as ConstellationId] ?? [];
    const k = CON_SCALE;
    const show = constellationReveal(this.t - CON_AT, stars.length, lines.length);
    const px = (x: number, y: number, color: string): void => {
      r.rect(ox + x * k, oy + y * k, k, k, color);
    };
    for (let i = 0; i < lines.length && i < show.lines; i++) {
      const [a, b] = lines[i] as readonly [number, number];
      const p = stars[a];
      const q = stars[b];
      if (!p || !q) continue;
      // Bresenham, as the art kit plots the sprite, so the finished drawing is the sprite.
      const dx = Math.abs(q.x - p.x);
      const dy = -Math.abs(q.y - p.y);
      const sx = p.x < q.x ? 1 : -1;
      const sy = p.y < q.y ? 1 : -1;
      const upTo = Math.floor(Math.max(dx, -dy) * Math.min(1, show.lines - i));
      let x = p.x;
      let y = p.y;
      let err = dx + dy;
      for (let n = 0; n <= upTo; n++) {
        px(x, y, GOLD_RAMP.dark);
        if (x === q.x && y === q.y) break;
        const e2 = err * 2;
        if (e2 >= dy) {
          err += dy;
          x += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y += sy;
        }
      }
    }
    for (let i = 0; i < show.stars; i++) {
      const s = stars[i] as ConstellationStar;
      if (!s.big) {
        px(s.x, s.y, GOLD_RAMP.light);
        continue;
      }
      px(s.x - 1, s.y, GOLD_RAMP.light);
      px(s.x + 1, s.y, GOLD_RAMP.light);
      px(s.x, s.y - 1, GOLD_RAMP.light);
      px(s.x, s.y + 1, GOLD_RAMP.light);
      px(s.x, s.y, GOLD_RAMP.hot);
    }
  }

  protected draw(r: Renderer): void {
    const m = this.model;
    if (!m) return;
    // Fades in, so the last moment of the reading isn't cut off.
    dim(r, Math.min(0.65, this.t * 2));
    const w = r.width;
    const bw = w - BOX_X * 2;
    const left = BOX_X + PAD;
    const right = BOX_X + bw - PAD;
    drawPanel(r, BOX_X, this.boxY, bw, this.boxH);
    const earned = m.outcome === 'lesson' || m.outcome === 'passed';
    drawBigText(r, m.title, w / 2, this.boxY + 10, 2, earned ? BANDS_GOLD : BANDS_PAPER);

    let y = this.boxY + HEAD_H;
    r.text('RIGHT', left, y, { color: DIM });
    r.text(m.score, right, y, { align: 'right', color: TEXT });
    y += ROW;
    r.text('XP', left, y, { color: DIM });
    r.text(`+${formatScore(countUp(m.xp, this.t, COUNT_TIME))}`, right, y, {
      align: 'right',
      color: GOLD,
    });
    y += ROW;
    m.bonuses.forEach((b, i) => {
      if (this.t >= COUNT_TIME + i * BONUS_STEP) {
        r.text(b.label, left + 8, y, { color: DIM });
        r.text(`+${b.xp}`, right, y, { align: 'right', color: DIM });
      }
      y += ROW;
    });
    y += 4;
    if (m.rankUp) {
      r.text(m.rankUp, w / 2, y, { align: 'center', color: GOLD });
      y += RANK_H;
    }

    if (m.moved.length > 0) {
      r.rect(left, y, right - left, 1, GOLD_RAMP.dark);
      r.text('MOVED UP', left, y + 5, { color: DIM, font: 'small' });
      if (m.moreMoved > 0) {
        r.text(`AND ${m.moreMoved} MORE`, right, y + 5, {
          align: 'right',
          color: DIM,
          font: 'small',
        });
      }
      y += MOVED_HEAD;
      m.moved.forEach((row, i) => {
        this.drawMove(r, row, i, left, right, y);
        y += ROW;
      });
      y += 2;
    }

    if (m.constellation) {
      this.drawConstellation(r, m.constellation.sprite, left + 2, y + 4);
      const tx = left + 24 * CON_SCALE + 12;
      r.text('A NEW CONSTELLATION', tx, y + 16, { color: DIM, font: 'small' });
      r.text(m.constellation.name, tx, y + 26, { color: GOLD });
      y += CON_H;
    }

    // Vesper, on the night-dark panel, with her last word beside her.
    r.sprite(`vesper_${m.mood}`, left + 16, y + 22, { frame: Math.floor(this.t / 1.2) % 2 });
    const b = this.bubble;
    if (b) {
      const chars = typedChars(b.chars, this.t - COUNT_TIME);
      if (chars > 0) {
        drawBubble(r, left + 38, y + Math.max(2, Math.round((VESPER_H - 4 - b.h) / 2)), b, {
          chars,
          tail: 'left',
          tailAt: Math.round(b.h / 2),
        });
      }
    }

    for (const it of this.menu.items) {
      drawButton(r, it, LABELS[it.id] ?? it.id, {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }
}
