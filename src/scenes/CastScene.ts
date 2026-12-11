import { playSfx, stopSfx, type PlayOpts } from '../audio';
import type { BodyId } from '../astro/types';
import { SIGN_FACTS } from '../content/zodiac';
import { flags } from '../debug/flags';
import { PAPER, PLUM } from '../gfx/palette';
import type { Renderer, TextOpts } from '../gfx/renderer';
import { readPlacement } from '../lore';
import {
  beginFirstRun,
  createDefaultSave,
  firstRun,
  peopleCharts,
  today,
  useMemorySave,
  type SaveData,
} from '../meta';
import { useMemoryJournal } from '../meta/journalStore';
import type { PersonChart } from '../sim/types';
import { DIM, drawButton, drawReading, layoutReading, MenuScene, sfx } from '../ui';
import type { ButtonOpts, MenuItem, ReadingLayout, ReadingOpts } from '../ui';
import {
  drawBubble,
  layoutBubble,
  typedChars,
  type BubbleLayout,
  type BubbleOpts,
} from '../ui/bubble';
import { drawWheel, type WheelFocus, type WheelSpec } from '../ui/wheel';
import { flow } from './flow';
import {
  acceptsTap,
  BEGIN_LABEL,
  CAST,
  CAST_ROW_H,
  CAST_STRIP_H,
  castAdvance,
  castFinish,
  castLayout,
  castLine,
  castProgress,
  castTap,
  createCast,
  currentStep,
  dropPitch,
  hasButton,
  NO_TIME_LATER,
  NO_TIME_TITLE,
  noTimeBody,
  stepBody,
  stepCount,
  type CastLayout,
  type CastMood,
  type CastState,
  type CastStep,
} from './onboardingModel';

/** What the cast is opened with (`flow.cast`). */
export interface CastData {
  personId: number;
  /**
   * After the last button. Default: today's reading (the first run's second step) for the
   * player, People for anyone else.
   */
  onDone?: () => void;
}

const CARD_X = 12;
const CARD_W = 216;
/** The strip under a card's words: which card this is, and the hint. */
const STRIP_H = CAST_STRIP_H;
const ROW_H = CAST_ROW_H;
const VESPER_X = 22;
const BUBBLE_X = 44;
const BUBBLE_W = 172;
const GLYPH_ON_PAPER = PLUM.dark;

const HINT: TextOpts = { align: 'center', color: DIM, font: 'small', shadow: false };
const STRIP_LEFT: TextOpts = { color: PLUM.base, font: 'small', shadow: false };
const STRIP_RIGHT: TextOpts = { align: 'right', color: PAPER.dark, font: 'small', shadow: false };
const TAP = 'TAP TO GO ON';
const SKIP = 'TAP TO SKIP';
const SPRITES: Readonly<Record<CastMood, string>> = {
  calm: 'vesper_calm',
  pleased: 'vesper_pleased',
  thinking: 'vesper_thinking',
};

// Scratch, so a frame allocates nothing.
const drop: PlayOpts = { pan: 0, pitch: 1 };
const bubbleOpts: BubbleOpts = { chars: 0, tail: 'left' };
const readingOpts: ReadingOpts = { reveal: 1, height: 0 };
const buttonOpts: ButtonOpts = { focused: true, pressed: false, t: 0 };
const frameOpts = { frame: 0 };

// `?scene=cast` runs on a save that is thrown away, set up once per page load.
let devSave = false;

/** The fictional player `?scene=cast` casts; `?scene=cast&notime` leaves the birth time out. */
function devCastSave(): SaveData {
  const s = createDefaultSave();
  const notime = typeof location !== 'undefined' && /[?&]notime\b/.test(location.search);
  s.people = [
    {
      id: 0,
      name: 'Juniper',
      kind: 'friend',
      birth: {
        year: 1990,
        month: 7,
        day: 2,
        minute: notime ? null : 845,
        place: { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 },
      },
    },
  ];
  s.nextPersonId = 1;
  return s;
}

/**
 * A chart being cast: the wheel sweeps in, the planets land one by one, and for the player
 * the big three are named, a card a tap, before TODAY'S READING. For anyone else it is the
 * animation and CONTINUE. A tap during the animation jumps to the finished wheel.
 */
export class CastScene extends MenuScene {
  private person: PersonChart | null = null;
  private full = false;
  private s: CastState | null = null;
  private done: () => void = toReading;
  private leaving = false;
  /** The clock the wheel and the cast's sounds run on; a skip jumps it to the end. */
  private castT = 0;

  private readonly cards = new Map<CastStep, ReadingLayout>();
  private readonly focus = new Map<CastStep, WheelFocus>();
  private readonly spec: WheelSpec = { cx: 120, cy: 100, radius: 92, chart: null, t: 0 };

  private step: CastStep = 'cast';
  private count = '';
  /** Vesper's line now, and when she started saying it. */
  private bubble: BubbleLayout | null = null;
  private mood: CastMood = 'thinking';
  private lineText = '';
  private lineAt = 0;

  private readonly at: CastLayout = { radius: 88, cy: 96, rowY: 0, cardY: 0, cardRoom: 0 };
  private rowY = 0;
  private cardY = 0;

  override enter(data?: unknown): void {
    if (flags.scene === 'cast' && flags.save === null && !devSave) {
      devSave = true;
      useMemorySave(devCastSave());
      useMemoryJournal();
    }
    const d = (data ?? { personId: 0 }) as CastData;
    const p = peopleCharts().find((c) => c.id === d.personId) ?? null;
    this.full = d.personId === 0;
    this.done = d.onDone ?? (this.full ? toReading : () => flow.people());
    this.person = p;
    if (!p) {
      // Nobody to cast (a person deleted on the way here): go on as if it had been seen.
      this.leaving = true;
      this.later(this.done);
      return;
    }
    this.s = createCast(p.chart, this.full);
    this.spec.chart = p.chart;
    this.spec.aspects = p.chart.aspects;
    this.spec.signs = 'all';
    this.prepare(p);
    this.say('cast', 0);
    playSfx('cast');
  }

  /** The cards and the wheel's focus for every step, made once. */
  private prepare(p: PersonChart): void {
    if (!this.s) return;
    for (const step of this.s.steps) {
      const body = stepBody(step);
      if (body) {
        const reading = readPlacement(p, body, 'self');
        if (!reading) continue;
        const sign = p.chart.placements[body].sign;
        this.cards.set(
          step,
          layoutReading(
            {
              title: reading.title,
              sprite: { id: SIGN_FACTS[sign].glyph, tint: GLYPH_ON_PAPER },
              body: reading.tradition,
              affirmation: reading.affirmation,
              smallThing: reading.smallThing,
            },
            CARD_W,
          ),
        );
        this.focus.set(step, { bodies: [body] satisfies BodyId[], sign });
      } else if (step === 'noTime') {
        this.cards.set(
          step,
          layoutReading(
            {
              title: NO_TIME_TITLE,
              body: noTimeBody(p.chart),
              smallThing: NO_TIME_LATER,
              labels: { body: '', smallThing: 'LATER' },
            },
            CARD_W,
          ),
        );
      }
    }
  }

  /** Vesper's line for a moment; an empty one leaves her quiet. */
  private say(step: CastStep, t: number): void {
    const line = castLine(step, t, this.full, this.person?.name ?? '');
    this.mood = line.mood;
    if (line.text === this.lineText) return;
    this.lineText = line.text;
    this.lineAt = this.t;
    this.bubble = line.text.length > 0 ? layoutBubble(line.text, BUBBLE_W) : null;
  }

  protected layout(w: number, h: number): void {
    const l = castLayout(h, this.at);
    this.spec.cx = w / 2;
    this.spec.cy = l.cy;
    this.spec.radius = l.radius;
    this.rowY = l.rowY;
    this.cardY = l.cardY;
    this.arrange();
  }

  /** The step's one item: its button, or the whole screen. */
  private arrange(): void {
    const w = this.width;
    const items: MenuItem[] = [];
    if (hasButton(this.step)) {
      items.push(
        this.button(this.step === 'outro' ? 'begin' : 'continue', 54, this.cardY + 14, 132, 26),
      );
    } else items.push(this.button('next', 0, 0, w, this.height));
    this.menu.setItems(items);
  }

  protected activate(it: MenuItem): void {
    const s = this.s;
    if (!s || this.leaving) return;
    if (it.id === 'next') {
      const tap = castTap(s);
      if (tap === 'skipped') {
        // The rise stops with the wheel it was rising under.
        stopSfx('cast');
        // One planet's sound for all of them: the top of the scale.
        drop.pitch = dropPitch(s.bodies - 1);
        playSfx('drop', drop);
      }
      if (tap !== 'ignored') this.arrive();
      return;
    }
    if (!castFinish(s)) return;
    sfx('ui_confirm');
    this.leaving = true;
    // Saved before leaving: a reload from here on resumes the first run, not the chart.
    if (this.full) beginFirstRun(today());
    this.later(this.done);
  }

  /** The model has moved to a new step: the scene catches up. */
  private arrive(): void {
    const s = this.s;
    if (!s) return;
    const step = currentStep(s);
    if (step === this.step) return;
    this.step = step;
    this.count = stepCount(s);
    this.say(step, 0);
    if (this.cards.has(step)) playSfx('page');
    if (this.height > 0) this.arrange();
  }

  protected override tick(dt: number): void {
    const s = this.s;
    if (!s || this.leaving) return;
    const was = s.t;
    const landed = s.landed;
    const fresh = castAdvance(s, dt);
    for (let k = 0; k < fresh; k++) {
      drop.pitch = dropPitch(landed + k);
      playSfx('drop', drop);
    }
    if (this.step === 'cast') {
      this.castT = currentStep(s) === 'cast' ? s.t : Infinity;
      if (was < CAST.rings && s.t >= CAST.rings) this.say('cast', s.t);
    }
    this.arrive();
  }

  protected draw(r: Renderer): void {
    const s = this.s;
    if (!s) return;
    const step = this.step;
    const spec = this.spec;
    spec.t = this.t;
    spec.progress = step === 'cast' ? castProgress(this.castT, s.bodies) : 1;
    spec.focus = this.focus.get(step) ?? null;
    drawWheel(r, spec);

    frameOpts.frame = Math.floor(this.t / 1.2) % 2;
    r.sprite(SPRITES[this.mood], VESPER_X, this.rowY + ROW_H / 2, frameOpts);
    const b = this.bubble;
    if (b) {
      bubbleOpts.chars = typedChars(b.chars, this.t - this.lineAt);
      drawBubble(r, BUBBLE_X, this.rowY + Math.floor((ROW_H - b.h) / 2), b, bubbleOpts);
    }

    const ready = acceptsTap(s);
    const card = this.cards.get(step);
    if (card) {
      const rise = Math.round((1 - Math.min(1, s.t / CAST.cardTime)) * CAST.cardRise);
      const y = this.cardY + rise;
      readingOpts.reveal = Math.min(1, s.t / CAST.cardTime);
      readingOpts.height = card.height + STRIP_H;
      drawReading(r, CARD_X, y, card, readingOpts);
      const sy = y + card.height;
      r.text(this.count, CARD_X + card.textX, sy, STRIP_LEFT);
      if (ready) r.text(TAP, CARD_X + CARD_W - 6, sy, STRIP_RIGHT);
    } else if (step === 'cast') {
      if (s.t > 0.8) r.text(SKIP, r.width / 2, this.cardY + 20, HINT);
    } else if (step === 'ready') {
      if (ready) r.text(TAP, r.width / 2, this.cardY + 20, HINT);
    } else {
      const it = this.menu.items[0];
      if (it) {
        buttonOpts.pressed = this.pressed(it.id);
        buttonOpts.t = this.t;
        drawButton(r, it, it.id === 'begin' ? BEGIN_LABEL : 'CONTINUE', buttonOpts);
      }
    }
  }
}

/** The player's cast ends here: the reading, or wherever the first run has got to. */
function toReading(): void {
  if (firstRun().step === 'reading') flow.tonight({ firstRun: true });
  else flow.firstRun();
}
