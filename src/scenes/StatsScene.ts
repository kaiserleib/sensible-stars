import { playSong } from '../audio';
import { STRENGTH_NAMES } from '../content/srs';
import { allItems } from '../game/quiz';
import { histogram } from '../game/srs';
import { DUSK, GOLD as GOLD_RAMP, STRENGTH_TINTS } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { drawBar } from '../gfx/ui';
import {
  bestStreak,
  getSave,
  journalNights,
  keptTotal,
  peopleCharts,
  rank,
  stargazingBest,
  streak,
  today,
  totalXp,
} from '../meta';
import {
  BANDS_GOLD,
  DIM,
  drawBigText,
  drawButton,
  drawPanel,
  GOLD,
  MenuScene,
  sfx,
  TEXT,
  type MenuItem,
} from '../ui';
import { courseModel } from './courseModel';
import { flow } from './flow';
import {
  constellations,
  histogramBars,
  nights,
  rankBar,
  type Earned,
  type RankBar,
} from './statsModel';

const LEFT = 18;
const RIGHT = 222;
const ROW = 12;
const BAR_MAX = 34;
const BAR_W = 22;
const BAR_PITCH = 34;

/** Where the player stands: rank, streak, what was kept and written, what is known. */
export class StatsScene extends MenuScene {
  private bar: RankBar = rankBar(0, 0);
  private rows: [string, string][] = [];
  private counts: number[] = [];
  private bars: number[] = [];
  private cons: { main: Earned[]; people: Earned[] } = { main: [], people: [] };
  private leaving = false;

  override enter(): void {
    playSong('theme');
    const save = getSave();
    const people = peopleCharts();
    const day = today();
    this.bar = rankBar(totalXp(), rank());
    this.rows = [
      ['Streak', nights(streak(day))],
      ['Best streak', nights(bestStreak())],
      ['Small things kept', String(keptTotal())],
      ['Nights with a journal page', String(journalNights())],
      ['Stargazing best', stargazingBest() > 0 ? `${stargazingBest()} right` : '-'],
    ];
    this.counts = histogram(save.memory, allItems(people));
    this.bars = histogramBars(this.counts, BAR_MAX);
    this.cons = constellations(courseModel(people, save.progress, save.stargazingBest));
  }

  protected layout(w: number, h: number): void {
    this.menu.setItems([this.button('back', (w - 100) / 2, h - 36, 100, 28)]);
  }

  protected activate(): void {
    this.back();
  }

  protected override back(): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx('ui_back');
    this.later(() => flow.title());
  }

  private drawConstellations(r: Renderer, list: readonly Earned[], y: number): void {
    if (list.length === 0) return;
    // Up to ten in a row: the people's sit a little closer than the main eight.
    const pitch = Math.min(26, Math.floor((RIGHT - LEFT) / list.length));
    const x0 = Math.round(r.width / 2 - ((list.length - 1) * pitch) / 2);
    list.forEach((c, i) => {
      r.sprite(c.earned ? c.sprite : 'con_empty', x0 + i * pitch, y);
    });
  }

  protected draw(r: Renderer): void {
    const w = r.width;
    // On a taller screen the extra height goes between the blocks.
    const slack = Math.floor((r.height - 400) / 4);
    drawBigText(r, 'STATS', w / 2, 8, 2, BANDS_GOLD);
    drawPanel(r, 8, 30, w - 16, r.height - 30 - 42);

    let y = 38;
    const b = this.bar;
    r.text(b.name, LEFT, y, { color: GOLD });
    r.text(b.xp, RIGHT, y, { align: 'right', color: TEXT });
    y += ROW;
    if (b.span > 0) drawBar(r, LEFT, y, RIGHT - LEFT, 6, b.into, b.span);
    else drawBar(r, LEFT, y, RIGHT - LEFT, 6, 1, 1);
    r.text(b.next, RIGHT, y + 9, { align: 'right', color: DIM, font: 'small' });
    y += 20 + slack;

    for (const [label, value] of this.rows) {
      r.text(label, LEFT, y, { color: DIM });
      r.text(value, RIGHT, y, { align: 'right', color: TEXT });
      y += ROW;
    }
    y += 4 + slack;

    // What is known: six bars, NEW to MASTERED, pale to gold as on the chart.
    r.rect(LEFT, y, RIGHT - LEFT, 1, GOLD_RAMP.dark);
    r.text('WHAT YOU KNOW', LEFT, y + 5, { color: DIM, font: 'small' });
    y += 14;
    const x0 = Math.round(w / 2 - ((STRENGTH_NAMES.length - 1) * BAR_PITCH) / 2);
    const base = y + 8 + BAR_MAX;
    STRENGTH_NAMES.forEach((_, i) => {
      const cx = x0 + i * BAR_PITCH;
      const bh = this.bars[i] ?? 0;
      r.text(String(this.counts[i] ?? 0), cx, base - bh - 8, {
        align: 'center',
        color: TEXT,
        font: 'small',
      });
      r.rect(cx - BAR_W / 2, base, BAR_W, 1, DUSK.base);
      if (bh > 0) r.rect(cx - BAR_W / 2, base - bh, BAR_W, bh, STRENGTH_TINTS[i] ?? DUSK.base);
      r.sprite(`icon_s${i}`, cx, base + 6);
    });
    y = base + 14 + slack;

    r.rect(LEFT, y, RIGHT - LEFT, 1, GOLD_RAMP.dark);
    r.text('CONSTELLATIONS', LEFT, y + 5, { color: DIM, font: 'small' });
    const got = [...this.cons.main, ...this.cons.people].filter((c) => c.earned).length;
    r.text(`${got} of ${this.cons.main.length + this.cons.people.length}`, RIGHT, y + 5, {
      align: 'right',
      color: DIM,
      font: 'small',
    });
    y += 26;
    this.drawConstellations(r, this.cons.main, y);
    this.drawConstellations(r, this.cons.people, y + 26);

    const it = this.menu.items[0] as MenuItem | undefined;
    if (it) {
      drawButton(r, it, 'BACK', {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }
}
