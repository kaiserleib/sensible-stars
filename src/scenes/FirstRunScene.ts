import { skyAt } from '../astro';
import { playSong } from '../audio';
import { flags } from '../debug/flags';
import { PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { journalPrompt } from '../lore';
import {
  FIRST_RUN_STEPS,
  firstRun,
  firstRunShown,
  isOnboarded,
  leavePageForLater,
  noonMs,
  people,
  peopleCharts,
  setFirstRunStep,
  today,
  useMemorySave,
  type FirstRunStep,
} from '../meta';
import { pageFor, useMemoryJournal } from '../meta/journalStore';
import {
  debugFirstRun,
  DIM,
  drawButton,
  drawCardSprite,
  drawPaper,
  drawTextBlock,
  GOLD,
  MenuScene,
  rowsHeight,
  sfx,
  wrapRows,
  type MenuItem,
} from '../ui';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import {
  firstRunCard,
  firstRunMove,
  type FirstRunButtonId,
  type FirstRunCard,
  type FirstRunCardStep,
} from './firstRunModel';
import { flow } from './flow';

const CARD_X = 12;
const CARD_W = 216;
const TEXT_X = 18;
const TEXT_W = 204;
const HEAD_Y = 8;
/** Vesper's row: her bust, and a bubble of up to three lines beside it. */
const ROW_TOP = 28;
const ROW_H = 40;
const CARD_GAP = 8;
const CARD_PAD_TOP = 8;
const LABEL_H = 12;
const LINE_GAP = 5;
const CARD_PAD_BOTTOM = 9;
const NOTE_GAP = 10;
const BTN_X = 48;
const BTN_H = 24;
/** Stacked buttons sit this far apart, so their grown tap targets don't overlap. */
const BTN_STEP = 34;
const BTN_BOTTOM = 34;
/** A card ignores its buttons this soon after it arrived, so one tap is one card. */
const TAP_GUARD = 0.25;
/** Her bubble starts typing once the card has settled. */
const SPEAK_AT = 0.2;

const HEADING = { align: 'center', color: GOLD } as const;
const COUNT = { align: 'right', color: DIM, font: 'small', shadow: false } as const;
const LABEL = { color: PLUM.base, shadow: false, font: 'small' } as const;
const NOTE = { color: DIM, align: 'center', shadow: true } as const;

// `?scene=firstrun` runs on a save that is thrown away, set up once per page load.
let devSave = false;

function devStep(): FirstRunStep {
  const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
  const step = q?.get('step') ?? '';
  return (FIRST_RUN_STEPS as readonly string[]).includes(step) ? (step as FirstRunStep) : 'reading';
}

/**
 * The first run after the chart, one card at a time, at the step the save says: the way
 * into today's reading, three tour cards (Journal, People, Learn) each with TRY IT, the
 * offer to add someone, and tonight's page. Every button saves the step it leads to before
 * anything else, so BACK from a detour (which lands on the title, which sends the player
 * here) and a reload both carry on from the right card.
 */
export class FirstRunScene extends MenuScene {
  private day = 0;
  private step: FirstRunCardStep | null = null;
  private card: FirstRunCard | null = null;
  private bubble: BubbleLayout | null = null;
  private cardT = 0;
  private cardH = 0;
  private noteH = 0;
  /** How far the block is moved down on a taller screen. */
  private shift = 0;
  private leaving = false;

  /** The step whose card is showing (dev `window.__scene` hook, tests). */
  shown(): FirstRunCardStep | null {
    return this.step;
  }

  override enter(): void {
    if (flags.scene === 'firstrun' && flags.save === null && !devSave) {
      devSave = true;
      useMemorySave(debugFirstRun(devStep(), today()));
      useMemoryJournal();
    }
    playSong('theme');
    this.day = today();
    if (!isOnboarded()) {
      // No chart yet: the first run starts after it.
      this.leave(() => flow.onboarding());
      return;
    }
    this.show();
  }

  /** Puts up the card for the saved step, passing over a step with nothing left to offer. */
  private show(): void {
    const saved = firstRun().step;
    const step = firstRunShown(saved, {
      hasOthers: people().length > 1,
      hasPage: pageFor(this.day) !== null,
    });
    if (step !== saved) setFirstRunStep(step);
    if (step === 'done') {
      this.step = null;
      this.card = null;
      this.leave(() => flow.title());
      return;
    }
    let prompt = '';
    if (step === 'page') {
      const you = peopleCharts().find((p) => p.id === 0);
      if (you) prompt = journalPrompt(skyAt(noonMs(this.day)), you, this.day).text;
    }
    const card = firstRunCard(step, prompt);
    this.step = step;
    this.card = card;
    this.bubble = layoutBubble(card.vesper);
    let lines = 0;
    for (const line of card.lines) lines += rowsHeight(wrapRows(line, TEXT_W).length);
    this.cardH =
      CARD_PAD_TOP +
      LABEL_H +
      lines +
      Math.max(0, card.lines.length - 1) * LINE_GAP +
      CARD_PAD_BOTTOM;
    this.noteH = card.note ? NOTE_GAP + rowsHeight(wrapRows(card.note, TEXT_W).length) : 0;
    this.cardT = 0;
    // Laid out now, not at the next frame: a key can arrive before it.
    this.layout(this.width, this.height || 400);
  }

  protected layout(w: number, h: number): void {
    const card = this.card;
    if (!card) {
      this.menu.setItems([]);
      return;
    }
    const n = card.buttons.length;
    const top = h - BTN_BOTTOM - (n - 1) * BTN_STEP;
    this.menu.setItems(
      card.buttons.map((b, i) =>
        this.button(b.id, BTN_X, top + i * BTN_STEP, w - BTN_X * 2, BTN_H),
      ),
      card.buttons[0]?.id,
    );
    // On a taller screen the block sits a third of the way down the spare room.
    const bottom = ROW_TOP + ROW_H + CARD_GAP + this.cardH + this.noteH;
    this.shift = Math.max(0, Math.floor((top - 10 - bottom) / 3));
  }

  protected override tick(dt: number): void {
    this.cardT += dt;
  }

  private leave(go: () => void): void {
    this.leaving = true;
    this.later(go);
  }

  protected activate(it: MenuItem): void {
    const step = this.step;
    if (this.leaving || step === null || this.cardT < TAP_GUARD) return;
    const move = firstRunMove(step, it.id as FirstRunButtonId);
    if (!move) return;
    sfx('ui_confirm');
    // Saved first: whatever happens next, the first run resumes from the right card.
    if (move.save) setFirstRunStep(move.save);
    const day = this.day;
    switch (move.go) {
      case 'stay':
        this.show();
        break;
      case 'reading':
        this.leave(() => flow.tonight({ firstRun: true }));
        break;
      case 'journal':
        this.leave(() => flow.journal());
        break;
      case 'people':
        this.leave(() => flow.people());
        break;
      case 'course':
        this.leave(() => flow.course());
        break;
      case 'form':
        this.leave(toForm);
        break;
      case 'page':
        this.leave(() => flow.page(day, () => flow.title()));
        break;
      case 'title':
        leavePageForLater(day);
        this.leave(() => flow.title());
        break;
    }
  }

  protected draw(r: Renderer): void {
    const card = this.card;
    if (!card) return;
    const w = r.width;
    r.text(card.heading, w / 2, HEAD_Y, HEADING);
    if (card.count) r.text(card.count, w - 8, HEAD_Y + 1, COUNT);

    // Vesper faces left, so she stands on the right with her words beside her.
    const rowTop = ROW_TOP + this.shift;
    const vx = w - 30;
    const vy = rowTop + ROW_H / 2;
    r.sprite(`vesper_${card.mood}`, vx, vy, { frame: Math.floor(this.t / 1.2) % 2 });
    const b = this.bubble;
    if (b) {
      drawBubble(r, vx - 22 - b.w, vy - Math.floor(b.h / 2), b, {
        chars: typedChars(b.chars, this.cardT - SPEAK_AT),
        tail: 'right',
      });
    }

    let y = rowTop + ROW_H + CARD_GAP;
    drawPaper(r, CARD_X, y, CARD_W, this.cardH);
    r.text(card.label, TEXT_X, y + CARD_PAD_TOP, LABEL);
    drawCardSprite(r, card.icon, CARD_X + CARD_W - 12, y + CARD_PAD_TOP + 3);
    let ty = y + CARD_PAD_TOP + LABEL_H;
    for (const line of card.lines) ty += drawTextBlock(r, line, TEXT_X, ty, TEXT_W) + LINE_GAP;
    y += this.cardH;
    if (card.note) drawTextBlock(r, card.note, TEXT_X, y + NOTE_GAP, TEXT_W, NOTE);

    for (let i = 0; i < this.menu.items.length; i++) {
      const it = this.menu.items[i] as MenuItem;
      const quiet = card.buttons[i]?.quiet === true;
      const focused = this.focused(it.id);
      drawButton(r, it, card.buttons[i]?.label ?? '', {
        focused,
        pressed: this.pressed(it.id),
        t: this.t,
        bare: quiet,
        color: quiet && !focused ? DIM : undefined,
      });
    }
  }
}

/** ADD SOMEONE: the birth form for a new person, their short cast, then back here. */
function toForm(): void {
  flow.birthForm({
    personId: null,
    isPlayer: false,
    onDone: (id) => {
      if (id === null) {
        // CANCEL in the form is not an answer: the question is asked again.
        setFirstRunStep('add');
        flow.firstRun();
      } else flow.cast(id, () => flow.firstRun());
    },
  });
}
