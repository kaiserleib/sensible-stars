import { skyAt } from '../astro';
import { playSfx, playSong } from '../audio';
import { TONIGHT_ID } from '../content/course';
import { pickLineAvoiding } from '../content/vesper';
import { XP } from '../content/xp';
import { SIGN_FACTS } from '../content/zodiac';
import type { ScenePointer } from '../engine/scene';
import { createRng } from '../engine/rng';
import { tonightSpec } from '../game/quiz';
import { DUSK, ELEMENT_RAMPS, GOLD as GOLD_RAMP, PAPER, PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { journalPrompt, smallThingText, tonightReading, type TonightReading } from '../lore';
import {
  checkInSmall,
  firstRun,
  getMemory,
  getSave,
  learnOffer,
  markSeen,
  noonMs,
  peopleCharts,
  recordTonight,
  SEEN_LEARN_OFFER,
  setFirstRunStep,
  smallOpen,
  today,
  tonightRead,
  type DayResult,
  type Small,
} from '../meta';
import { pageFor } from '../meta/journalStore';
import type { PersonChart } from '../sim/types';
import {
  BANDS_PAPER,
  DIM,
  drawBigText,
  drawButton,
  drawCardSprite,
  drawPaper,
  drawTextBlock,
  GOLD,
  hitTest,
  MenuScene,
  rowsHeight,
  sfx,
  TEXT,
  wrapRows,
  type MenuItem,
} from '../ui';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import { courseModel, nextUp } from './courseModel';
import { flow } from './flow';
import {
  checkinWhen,
  resumeIndex,
  retroHeading,
  reviewLabel,
  streakLabel,
  tonightPages,
  TONIGHT_TEXT as T,
  xpLabel,
  type TonightPage,
} from './tonightModel';

const CARD_X = 12;
const CARD_W = 216;
const TEXT_X = 18;
const TEXT_W = 204;
const ICON_CY = 40;
const TOP = 66;
const BTN_H = 24;
/** Stacked buttons sit this far apart, so their grown tap targets don't overlap. */
const BTN_STEP = 34;
/** A page ignores a loose tap this soon after it arrived, so one tap is one page. */
const TAP_GUARD = 0.25;
/** The affirmation is drawn at twice the size, so it wraps at half the width. */
const BIG = 2;
const BIG_WRAP = 104;
const BIG_ROW = 22;
const KEPT_XP = xpLabel(XP.kept);

interface SkyText {
  color: string;
  align: 'center';
  shadow: true;
}
const SKY: SkyText = { color: TEXT, align: 'center', shadow: true };
const SKY_DIM: SkyText = { ...SKY, color: DIM };
const SKY_GOLD: SkyText = { ...SKY, color: GOLD };
const LABEL = { color: PLUM.base, shadow: false, font: 'small' } as const;

/**
 * The day the journal page was opened from here. `flow.page` replaces this scene, so the
 * way back is a fresh `flow.tonight()` that picks up on the last page.
 */
let resumeDay: number | null = null;

interface Said {
  layout: BubbleLayout;
  sprite: string;
}

/** What Tonight's Sky is opened with (`flow.tonight`). */
export interface TonightData {
  /**
   * The first run's reading, straight after the chart: the same night under the heading
   * TODAY'S READING, ending on the small thing and going on to the tour.
   */
  firstRun?: boolean;
}

const LEARN: Said = { layout: layoutBubble(T.learnVesper), sprite: 'vesper_pleased' };

/**
 * Tonight's Sky: one page at a time over the night sky. The day counts (XP, the streak,
 * the new small thing) when the small-thing page is reached, once.
 */
export class TonightScene extends MenuScene {
  private day = 0;
  private reading: TonightReading | null = null;
  private pages: TonightPage[] = [];
  private index = 0;
  private pageT = 0;
  private due = 0;
  private prompt = '';
  private smallText = '';
  // Headings and sprite ids are made once a night, not once a frame.
  private phaseHead = '';
  private transitHead = '';
  private retroHead = '';
  private moonIcon = '';
  private moonGlyph = '';
  private reviewText = '';
  private when = '';
  private rewardXp = '';
  private rewardStreak = '';
  /** The small thing being checked in, and how it was answered. */
  private open: Readonly<Small> | null = null;
  private answer: 'kept' | 'skipped' | null = null;
  private said: Said | null = null;
  private quiet: Said | null = null;
  private recorded = false;
  private first = false;
  /** Tonight's reward, the first time today the small thing is reached. */
  private reward: DayResult | null = null;
  private leaving = false;
  /** The pointer that went down on no button: its release turns the page. */
  private loose = -1;

  /** The page showing (dev `window.__scene` hook, tests). */
  page(): TonightPage | null {
    return this.pages[this.index] ?? null;
  }

  override enter(data?: unknown): void {
    this.first = (data as TonightData | undefined)?.firstRun === true;
    playSong('nightcap');
    this.day = today();
    const day = this.day;
    const resumed = resumeDay === day;
    resumeDay = null;

    const people = peopleCharts();
    const you: PersonChart | undefined = people.find((p) => p.id === 0);
    if (!you) {
      this.reading = null;
      this.pages = [];
      this.place();
      return;
    }

    const sky = skyAt(noonMs(day));
    const reading = tonightReading(sky, you, day);
    this.reading = reading;
    this.due = tonightSpec(people, getMemory(), day)?.questions ?? 0;
    this.prompt = journalPrompt(sky, you, day).text;
    this.phaseHead = reading.phaseName.toUpperCase();
    this.transitHead = reading.transitLine.toUpperCase();
    this.retroHead = reading.retro ? retroHeading(reading.retro.planet) : '';
    this.moonIcon = `icon_moon${reading.phase}`;
    this.moonGlyph = `gl_${reading.moonSign}`;
    this.reviewText = reviewLabel(this.due);
    const read = tonightRead(day);
    this.open = read ? null : smallOpen(day);
    this.when = this.open ? checkinWhen(day - this.open.day) : '';
    this.pages = tonightPages(
      {
        open: this.open,
        read,
        hasPage: pageFor(day) !== null,
        due: this.due,
        firstRun: this.first,
        learn: learnOffer(day),
      },
      reading,
    );
    // Read again later the same day, the small thing is the one already given.
    const given = getSave().small;
    this.smallText =
      (read && given?.day === day ? smallThingText(given.id) : '') || reading.small.text;
    if (!reading.transit) {
      const rng = createRng(`tonight.quiet.${day}`);
      this.quiet = {
        layout: layoutBubble(pickLineAvoiding('quiet', rng)),
        sprite: 'vesper_sleepy',
      };
    }
    this.show(resumed ? resumeIndex(this.pages) : 0);
  }

  private show(index: number): void {
    this.index = index;
    this.pageT = 0;
    if (this.page() === 'small' && !this.recorded && this.reading) {
      this.recorded = true;
      const result = recordTonight(this.day, this.reading.small.id);
      this.reward = result.xp > 0 ? result : null;
      this.rewardXp = xpLabel(result.xp);
      this.rewardStreak = streakLabel(result.streak);
      // The reading is had: from here BACK, the button and a reload all go on to the tour.
      if (this.first && firstRun().step === 'reading') setFirstRunStep('tour.journal');
    }
    // Offered once, whatever the answer.
    if (this.page() === 'learn') markSeen(SEEN_LEARN_OFFER);
    this.place();
  }

  /** Lays the buttons out now, not at the next frame: a key can arrive before it. */
  private place(): void {
    this.layout(this.width, this.height || 400);
  }

  protected layout(w: number, h: number): void {
    const by = h - 36;
    const wide = (id: string, row: number): MenuItem =>
      this.button(id, 48, by - row * BTN_STEP, w - 96, BTN_H);
    const page = this.page();
    if (page === null) {
      this.menu.setItems([wide('back', 0)], 'back');
    } else if (page === 'checkin' && this.answer === null) {
      this.menu.setItems([wide('did', 2), wide('not', 1), wide('back', 0)], 'did');
    } else if (page === 'page') {
      this.menu.setItems([wide('write', 2), wide('nottonight', 1), wide('back', 0)], 'write');
    } else if (page === 'learn') {
      this.menu.setItems([wide('lesson', 2), wide('notnow', 1), wide('back', 0)], 'lesson');
    } else if (page === 'small' && this.first) {
      this.menu.setItems(
        [this.button('back', CARD_X, by, 64, BTN_H), this.button('tour', 84, by, w - 96, BTN_H)],
        'tour',
      );
    } else if (page === 'review') {
      this.menu.setItems([wide('review', 1), wide('done', 0)], 'review');
    } else if (page === 'done') {
      this.menu.setItems([wide('done', 0)], 'done');
    } else {
      this.menu.setItems(
        [this.button('back', CARD_X, by, 64, BTN_H), this.button('next', 84, by, w - 96, BTN_H)],
        'next',
      );
    }
  }

  protected override tick(dt: number): void {
    this.pageT += dt;
  }

  override onPointer(e: ScenePointer): void {
    super.onPointer(e);
    const onButton = hitTest(this.menu.items, e.x, e.y) >= 0;
    if (e.type === 'down') {
      this.loose = onButton ? -1 : e.id;
    } else if (e.type === 'cancel') {
      if (e.id === this.loose) this.loose = -1;
    } else if (e.type === 'up' && e.id === this.loose) {
      this.loose = -1;
      // Only pages whose one way on is NEXT turn on a tap anywhere.
      if (onButton || this.leaving || this.pageT < TAP_GUARD) return;
      if (!this.menu.items.some((it) => it.id === 'next')) return;
      sfx('ui_confirm');
      this.advance();
    }
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    switch (it.id) {
      case 'back':
        this.back();
        return;
      case 'did':
        this.checkIn(true);
        return;
      case 'not':
        this.checkIn(false);
        return;
      case 'write': {
        sfx('ui_confirm');
        const day = this.day;
        this.leave(() =>
          flow.page(day, () => {
            resumeDay = day;
            flow.tonight();
          }),
        );
        return;
      }
      case 'review': {
        sfx('ui_confirm');
        const day = this.day;
        this.leave(() =>
          flow.launch({
            lessonId: TONIGHT_ID,
            // Back to the last page, as from the journal: not to the Moon all over again.
            onDone: () => {
              resumeDay = day;
              flow.tonight();
            },
          }),
        );
        return;
      }
      case 'done':
        sfx('ui_confirm');
        this.leave(() => flow.title());
        return;
      case 'tour':
        sfx('ui_confirm');
        this.leave(() => flow.firstRun());
        return;
      case 'lesson': {
        sfx('ui_confirm');
        const save = getSave();
        const next = nextUp(courseModel(peopleCharts(), save.progress, save.stargazingBest));
        // The reading comes back to Learn, as one started there does.
        this.leave(() => (next ? flow.launch({ lessonId: next }) : flow.course()));
        return;
      }
      default:
        // NEXT, and NOT TONIGHT and NOT NOW, which move on with no comment at all.
        sfx('ui_confirm');
        this.advance();
    }
  }

  protected override back(): void {
    if (this.leaving) return;
    sfx('ui_back');
    // In the first run, back to it at its saved step.
    this.leave(this.first ? () => flow.firstRun() : () => flow.title());
  }

  private leave(go: () => void): void {
    this.leaving = true;
    this.later(go);
  }

  private advance(): void {
    if (this.index < this.pages.length - 1) this.show(this.index + 1);
  }

  private checkIn(kept: boolean): void {
    if (this.answer !== null) return;
    this.answer = kept ? 'kept' : 'skipped';
    checkInSmall(kept, this.day);
    if (kept) playSfx('kept');
    else sfx('ui_confirm');
    const rng = createRng(`tonight.${this.answer}.${this.day}`);
    this.said = {
      layout: layoutBubble(pickLineAvoiding(this.answer, rng)),
      sprite: kept ? 'vesper_pleased' : 'vesper_calm',
    };
    this.pageT = 0;
    this.place();
  }

  // --- Drawing ---

  /** A paper card with a small label and wrapped text; returns the y just below it. */
  private card(r: Renderer, y: number, label: string, text: string): number {
    const rows = wrapRows(text, TEXT_W);
    const h = 8 + 11 + rowsHeight(rows.length) + 9;
    drawPaper(r, CARD_X, y, CARD_W, h);
    r.text(label, TEXT_X, y + 8, LABEL);
    drawTextBlock(r, text, TEXT_X, y + 19, TEXT_W);
    return y + h;
  }

  /** Text straight on the sky, centred; returns the y just below it. */
  private sky(r: Renderer, y: number, text: string, opts: SkyText = SKY): number {
    return y + drawTextBlock(r, text, TEXT_X, y, TEXT_W, opts);
  }

  /** Vesper under the page's words, her bubble to her left, typed in. `top` is her head. */
  private vesper(r: Renderer, said: Said, top: number): void {
    const vx = r.width - 30;
    const vy = top + 16;
    r.sprite(said.sprite, vx, vy, { frame: Math.floor(this.t / 1.2) % 2 });
    const l = said.layout;
    drawBubble(r, vx - 22 - l.w, vy - Math.floor(l.h / 2), l, {
      chars: typedChars(l.chars, this.pageT - 0.2),
      tail: 'right',
    });
  }

  private header(r: Renderer, reading: TonightReading): void {
    const cx = r.width / 2;
    r.text(this.first ? T.firstHeading : T.heading, cx, 8, SKY_GOLD);
    drawCardSprite(r, this.moonIcon, cx - 16, ICON_CY, 3);
    const tint = ELEMENT_RAMPS[SIGN_FACTS[reading.moonSign].element].light;
    drawCardSprite(r, this.moonGlyph, cx + 22, ICON_CY, 2, tint);
  }

  protected draw(r: Renderer): void {
    const reading = this.reading;
    const page = this.page();
    if (!reading || page === null) {
      r.text(T.heading, r.width / 2, 8, SKY_GOLD);
      this.sky(r, 120, T.needsChart);
    } else {
      this.header(r, reading);
      this.drawPage(r, page, reading);
    }
    for (const it of this.menu.items) {
      drawButton(r, it, this.labelOf(it.id), {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }

  private labelOf(id: string): string {
    switch (id) {
      case 'back':
        return T.back;
      case 'did':
        return T.didIt;
      case 'not':
        return T.notThisTime;
      case 'write':
        return T.write;
      case 'nottonight':
        return T.notTonight;
      case 'review':
        return this.reviewText;
      case 'done':
        return T.done;
      case 'tour':
        return T.toTour;
      case 'lesson':
        return T.startLesson;
      case 'notnow':
        return T.notNow;
      default:
        return T.next;
    }
  }

  private drawPage(r: Renderer, page: TonightPage, reading: TonightReading): void {
    const cx = r.width / 2;
    // Everything sits above the buttons.
    let bottom = r.height;
    for (const it of this.menu.items) bottom = Math.min(bottom, it.y);
    bottom -= 8;
    let y = TOP;
    switch (page) {
      case 'checkin': {
        const open = this.open;
        if (!open) break;
        r.text(this.when, cx, y, SKY_DIM);
        y = this.card(r, y + 14, T.checkinLabel, smallThingText(open.id));
        if (this.answer === null) {
          r.text(T.checkinAsk, cx, y + 12, SKY);
        } else {
          if (this.answer === 'kept') r.text(KEPT_XP, cx, y + 12, SKY_GOLD);
          if (this.said) this.vesper(r, this.said, y + 32);
        }
        break;
      }
      case 'moon':
        r.text(this.phaseHead, cx, y, SKY_GOLD);
        y = this.card(r, y + 14, T.moonLabel, reading.moonLine);
        this.sky(r, y + 12, reading.phaseNote);
        break;
      case 'transit': {
        const tr = reading.transit;
        if (tr) {
          drawCardSprite(r, `gp_${tr.planet}`, cx - 26, y + 9, 2, GOLD_RAMP.light);
          drawCardSprite(r, `ga_${tr.kind}`, cx, y + 9, 2, DUSK.hot);
          drawCardSprite(r, `gp_${tr.natal}`, cx + 26, y + 9, 2, PAPER.light);
        }
        y = this.sky(r, y + 28, this.transitHead, SKY_GOLD);
        this.card(r, y + 8, T.transitLabel, reading.transitText);
        break;
      }
      case 'quiet':
        r.text(T.quietHeading, cx, y, SKY_GOLD);
        y = this.sky(r, y + 20, reading.transitText);
        if (this.quiet) this.vesper(r, this.quiet, y + 18);
        break;
      case 'retro':
        if (!reading.retro) break;
        r.text(this.retroHead, cx, y, SKY_GOLD);
        drawCardSprite(r, `gp_${reading.retro.planet}`, cx, y + 26, 2, GOLD_RAMP.light);
        this.card(r, y + 44, T.retroLabel, reading.retro.text);
        break;
      case 'affirmation': {
        r.text(T.sayIt, cx, y, SKY_GOLD);
        const rows = wrapRows(reading.affirmation, BIG_WRAP);
        // Alone on the page: centred in what is left of it.
        const space = bottom - (y + 16);
        let ry = y + 16 + Math.max(0, Math.floor((space - rows.length * BIG_ROW) / 2));
        for (let i = 0; i < rows.length; i++) {
          drawBigText(r, rows[i] as string, cx, ry, BIG, BANDS_PAPER);
          ry += BIG_ROW;
        }
        break;
      }
      case 'small':
        y = this.card(r, y + 6, T.smallLabel, this.smallText);
        r.text(T.smallAfter, cx, y + 12, SKY);
        if (this.reward) {
          r.text(this.rewardXp, cx, y + 40, SKY_GOLD);
          r.text(this.rewardStreak, cx, y + 54, SKY_GOLD);
        }
        break;
      case 'learn':
        r.text(T.learnHeading, cx, y, SKY_GOLD);
        this.vesper(r, LEARN, y + 20);
        this.sky(r, y + 20 + Math.max(32, LEARN.layout.h) + 14, T.learnLine);
        break;
      case 'page':
        y = this.sky(r, y + 6, T.pageOffer);
        this.card(r, y + 12, T.promptLabel, this.prompt);
        break;
      case 'review':
        this.sky(r, y + 30, T.reviewLine);
        break;
      case 'done':
        this.sky(r, y + 30, T.doneLine);
        break;
    }
  }
}
