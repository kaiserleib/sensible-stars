import { playSong } from '../audio';
import { flags } from '../debug/flags';
import type { Renderer, TextOpts } from '../gfx/renderer';
import { player, useMemorySave } from '../meta';
import { useMemoryJournal } from '../meta/journalStore';
import { DIM, drawSpriteScaled, MenuScene, sfx } from '../ui';
import {
  drawBubble,
  layoutBubble,
  TYPE_RATE,
  typedChars,
  type BubbleLayout,
  type BubbleOpts,
} from '../ui/bubble';
import { flow } from './flow';
import {
  bubbleStart,
  entryStep,
  ONBOARDING_PAGES,
  pagesBack,
  pagesTap,
  pageTime,
  type PagesState,
} from './onboardingModel';

const HINT: TextOpts = { align: 'center', color: DIM, font: 'small', shadow: false };
const COUNT: TextOpts = { align: 'right', color: DIM, font: 'small', shadow: false };
const HINT_NEXT = 'TAP TO GO ON';
const HINT_FORM = 'TAP TO ENTER YOUR BIRTH DETAILS';
const BUBBLE_GAP = 7;
const VESPER_SCALE = 2;
/** `vesper_full` is 48×56. */
const VESPER_H = 56 * VESPER_SCALE;
const VESPER_GAP = 10;

interface Page {
  bubbles: BubbleLayout[];
  chars: number[];
  /** Seconds to type the whole page. */
  time: number;
  /** All the bubbles and the gaps between them, and the widest. */
  height: number;
  width: number;
  count: string;
}

function layoutPage(lines: readonly string[], i: number, all: readonly unknown[]): Page {
  const bubbles = lines.map((line) => layoutBubble(line));
  const chars = bubbles.map((b) => b.chars);
  let height = (bubbles.length - 1) * BUBBLE_GAP;
  let width = 0;
  for (const b of bubbles) {
    height += b.h;
    width = Math.max(width, b.w);
  }
  const count = `${i + 1} / ${all.length}`;
  return { bubbles, chars, time: pageTime(chars, TYPE_RATE), height, width, count };
}

const bubbleOpts: BubbleOpts = { chars: 0, tail: 'up', tailAt: 0 };

// `?scene=onboarding` runs on a save that is thrown away, set up once per page load.
let devSave = false;
// Set by the form's CANCEL: the next entry opens on her second page, already typed in.
let resume = false;

/**
 * The first launch: Vesper says what this is and what she needs, in two pages turned by a
 * tap, then the birth form, then the cast. CANCEL in the form comes back to her second
 * page. A player saved on an earlier launch skips all of it and goes to their cast.
 */
export class OnboardingScene extends MenuScene {
  private readonly pages: Page[] = ONBOARDING_PAGES.map(layoutPage);
  private readonly s: PagesState = { page: 0, t: 0 };
  private leaving = false;
  /** Nothing is drawn while a saved player is on the way to the cast. */
  private blank = false;
  private vesperY = 0;
  private bubbleY = 0;
  private hintY = 0;

  override enter(): void {
    if (flags.scene === 'onboarding' && flags.save === null && !devSave) {
      devSave = true;
      useMemorySave();
      useMemoryJournal();
    }
    // The title's song starts here on a first launch, and carries on into the title.
    playSong('theme');
    if (entryStep(player() !== null) === 'cast') {
      this.leaving = true;
      this.blank = true;
      this.later(() => flow.cast(0));
    } else if (resume) {
      this.s.page = this.pages.length - 1;
      this.s.t = Infinity;
    }
    resume = false;
  }

  protected layout(w: number, h: number): void {
    let tallest = 0;
    for (const p of this.pages) tallest = Math.max(tallest, p.height);
    // Her, the tallest page and the hint's strip, centred as one block.
    const block = VESPER_H + VESPER_GAP + tallest;
    const top = Math.max(12, Math.floor((h - 24 - block) / 2));
    this.vesperY = top + VESPER_H / 2;
    this.bubbleY = top + VESPER_H + VESPER_GAP;
    this.hintY = this.bubbleY + tallest + 12;
    // The whole screen is the button.
    this.menu.setItems([this.button('next', 0, 0, w, h)]);
  }

  protected activate(): void {
    if (this.leaving) return;
    const page = this.pages[this.s.page] as Page;
    const tap = pagesTap(this.s, page.time, this.pages.length);
    if (tap === 'turned') sfx('ui_confirm');
    else if (tap === 'form') {
      sfx('ui_confirm');
      this.leaving = true;
      this.later(toForm);
    }
  }

  protected override back(): void {
    if (this.leaving) return;
    if (pagesBack(this.s)) sfx('ui_back');
  }

  protected override tick(dt: number): void {
    this.s.t += dt;
  }

  protected draw(r: Renderer): void {
    if (this.blank) return;
    const w = r.width;
    const page = this.pages[this.s.page] as Page;
    drawSpriteScaled(r, 'vesper_full', w / 2, this.vesperY, VESPER_SCALE, Math.floor(this.t / 1.2));

    const x = Math.floor((w - page.width) / 2);
    let y = this.bubbleY;
    for (let i = 0; i < page.bubbles.length; i++) {
      const b = page.bubbles[i] as BubbleLayout;
      const chars = typedChars(b.chars, this.s.t - bubbleStart(page.chars, i, TYPE_RATE));
      if (chars <= 0) break;
      bubbleOpts.chars = chars;
      bubbleOpts.tail = i === 0 ? 'up' : 'none';
      // One left edge for the page; the tail points up at her from the middle of the screen.
      bubbleOpts.tailAt = w / 2 - x;
      drawBubble(r, x, y, b, bubbleOpts);
      y += b.h + BUBBLE_GAP;
    }

    r.text(page.count, w - 6, 6, COUNT);
    if (this.s.t >= page.time) {
      const last = this.s.page === this.pages.length - 1;
      r.text(last ? HINT_FORM : HINT_NEXT, w / 2, this.hintY, HINT);
    }
  }
}

function toForm(): void {
  flow.birthForm({
    personId: null,
    isPlayer: true,
    onboarding: true,
    onDone: (id) => {
      if (id === null) {
        resume = true;
        flow.onboarding();
      } else flow.cast(id);
    },
  });
}
