import { playSong } from '../audio';
import { GOLD as GOLD_RAMP } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import {
  daysAway,
  firstRun,
  isOnboarded,
  journalDot,
  learnDot,
  onSaveChange,
  rank,
  streak,
  today,
  tonightRead,
} from '../meta';
import { pageFor } from '../meta/journalStore';
import { DIM, drawButton, drawLogo, drawSill, MenuScene, sfx, SILL_H, type MenuItem } from '../ui';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import { flow } from './flow';
import {
  statusLine,
  streakLine,
  TITLE_ITEMS,
  TITLE_LABELS,
  titleDot,
  titleRoute,
  titleSet,
  type TitleDots,
  type TitleItem,
} from './titleModel';
import { vesperLine } from './vesperLine';

const ROUTES: Readonly<Record<TitleItem, () => void>> = {
  tonight: () => flow.tonight(),
  course: () => flow.course(),
  journal: () => flow.journal(),
  chart: () => flow.chart(),
  people: () => flow.people(),
  stats: () => flow.stats(),
  settings: () => flow.settings(),
  about: () => flow.about(),
};

const LOGO_Y = 6;
const STATUS_Y = 64;
/**
 * Two columns of four: eight rows a full tap target apart (34 px) do not fit under the
 * logo and Vesper at 400 px tall. The design's order reads across, then down.
 */
const COLS = 2;
const BTN_W = 108;
const BTN_H = 30;
const COL_GAP = 8;
const ROW = 34;
/** Vesper's bubble starts typing once the screen has settled. */
const SPEAK_AT = 0.4;
const VESPER_X = 36;
const BUBBLE_X = 68;

/** The way in: the logo, Vesper with a word, the streak and rank, and the menu. */
export class TitleScene extends MenuScene {
  private leaving = false;
  /** On the way to onboarding or the first run: nothing of the title is drawn. */
  private away = false;
  private status = '';
  private lit = false;
  private readonly dots: TitleDots = { readToday: false, journal: false, learn: false };
  private bubble: BubbleLayout | null = null;
  private menuTop = 0;
  private offSave: (() => void) | null = null;

  override enter(): void {
    // Before the first gesture this is remembered and starts on unlock.
    playSong('theme');
    const route = titleRoute(isOnboarded(), firstRun().step === 'done');
    if (route !== 'title') {
      // Nobody to greet yet: the first launch belongs to onboarding. And until the first
      // run is done every way back here (BACK from a detour, a reload) returns to it.
      this.leaving = true;
      this.away = true;
      this.later(route === 'onboarding' ? () => flow.onboarding() : () => flow.firstRun());
      return;
    }
    const day = today();
    this.bubble = layoutBubble(vesperLine(titleSet(daysAway(day))));
    this.refresh();
    // A reset in Settings, over this screen, changes the line under the logo.
    this.offSave = onSaveChange(() => this.refresh());
  }

  override exit(): void {
    this.offSave?.();
    this.offSave = null;
  }

  private refresh(): void {
    const day = today();
    const nights = streak(day);
    this.status = statusLine(rank(), nights);
    this.lit = streakLine(nights) !== '';
    this.dots.readToday = tonightRead(day);
    this.dots.journal = journalDot(day, pageFor(day) !== null);
    this.dots.learn = learnDot(day);
  }

  protected layout(w: number, h: number): void {
    const rows = Math.ceil(TITLE_ITEMS.length / COLS);
    this.menuTop = h - SILL_H - 8 - ((rows - 1) * ROW + BTN_H);
    const x0 = (w - (COLS * BTN_W + (COLS - 1) * COL_GAP)) / 2;
    this.menu.setItems(
      TITLE_ITEMS.map((id, i) =>
        this.button(
          id,
          x0 + (i % COLS) * (BTN_W + COL_GAP),
          this.menuTop + Math.floor(i / COLS) * ROW,
          BTN_W,
          BTN_H,
        ),
      ),
    );
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    sfx('ui_confirm');
    const go = ROUTES[it.id as TitleItem];
    if (!go) return;
    // Settings opens over the title; everything else replaces it.
    if (it.id !== 'settings') this.leaving = true;
    this.later(go);
  }

  protected draw(r: Renderer): void {
    if (this.away) return;
    drawSill(r, this.t);
    // The logo settles into place over the first half second.
    const drop = Math.max(0, 1 - this.t / 0.5);
    drawLogo(r, r.width / 2, LOGO_Y - Math.round(drop * drop * 6));
    // Gold is for what has been earned: a streak is, a bare rank is not yet.
    r.text(this.status, r.width / 2, STATUS_Y, {
      align: 'center',
      color: this.lit ? GOLD_RAMP.light : DIM,
    });

    // Vesper stands between the logo and the menu, her words beside her.
    const top = STATUS_Y + 12;
    const mid = Math.round((top + this.menuTop) / 2);
    r.sprite('vesper_full', VESPER_X, mid, { frame: Math.floor(this.t / 1.2) % 2 });
    const b = this.bubble;
    if (b) {
      const chars = typedChars(b.chars, this.t - SPEAK_AT);
      if (chars > 0) {
        drawBubble(r, BUBBLE_X, mid - Math.round(b.h / 2) - 6, b, {
          chars,
          tail: 'left',
          tailAt: Math.round(b.h / 2),
        });
      }
    }

    for (const it of this.menu.items) {
      drawButton(r, it, TITLE_LABELS[it.id as TitleItem] ?? it.id, {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
      if (titleDot(it.id as TitleItem, this.dots)) {
        r.sprite('icon_new', it.x + it.w - 7, it.y + 6 + (this.pressed(it.id) ? 1 : 0));
      }
    }
  }
}
