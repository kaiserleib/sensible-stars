import { afterEach, describe, expect, it } from 'vitest';
import { LIMITS, type Limit } from '../../content/limits';
import { computeLayout } from '../../engine/display';
import { wrapText } from '../../gfx/wrap';
import { WORLD_W, type Card, type CardPhase, type Choice } from '../../sim/types';
import { createWorld, type World } from '../../sim/world';
import { rowsHeight } from '../../ui';
import { setHudViewport } from '../hud';
import {
  CARD_ASK_BOTTOM,
  CARD_TEACH_BOTTOM,
  CARD_W,
  CARD_X,
  CARD_Y,
  cardLayout,
  cardviewModule,
  choiceAt,
  choiceForKey,
  highlighted,
  layoutCard,
  OPTION_H,
  OPTION_HIT_H,
  optionY,
  viewLayout,
  type CardLayout,
  type Rect,
} from './index';

const HEIGHTS = [400, 460, 520];
const NO_FOCUS = { person: -1, other: -1, bodies: [], sign: null, aspect: null };

function ask(n: number, over: Partial<Card> = {}): Card {
  return {
    kind: 'ask',
    id: 'z.element.leo',
    covers: ['z.element.leo'],
    title: 'THE ELEMENTS',
    focus: NO_FOCUS,
    sprite: null,
    body: '',
    affirmation: '',
    smallThing: '',
    ask: 'What element is Leo?',
    options: ['Fire', 'Earth', 'Air', 'Water'].slice(0, n),
    correct: 0,
    why: 'Leo is a fire sign, with Aries and Sagittarius.',
    ...over,
  };
}

function teach(over: Partial<Card> = {}): Card {
  return {
    kind: 'teach',
    id: 'g.element.fire',
    covers: ['z.element.leo'],
    title: 'THE FIRE SIGNS',
    focus: NO_FOCUS,
    sprite: null,
    body: 'Aries, Leo and Sagittarius are the fire signs.',
    affirmation: 'I can start before I feel ready.',
    smallThing: 'Take a ten minute walk before lunch.',
    ask: '',
    options: [],
    correct: -1,
    why: '',
    ...over,
  };
}

/** A world with `card` on screen in `phase`, as `game/card` would leave it. */
function worldWith(card: Card, phase: CardPhase = card.kind, picked = -1): World {
  const w = createWorld();
  w.card.card = card;
  w.card.phase = phase;
  w.card.picked = picked;
  w.card.right = picked === card.correct;
  return w;
}

/** The longest text that still wraps to `limit.lines` lines at `limit.width`. */
function longest(limit: Limit): string {
  let text = 'mmmm';
  for (;;) {
    const next = `${text} mmmm`;
    if (wrapText(next, limit.width).length > limit.lines) return text;
    text = next;
  }
}

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function bottom(r: Rect): number {
  return r.y + r.h;
}

/** Everything a layout puts on screen, checked against the buffer and each other. */
function expectTidy(l: CardLayout, height: number, top: number): void {
  const rects = [l.card, ...l.options];
  if (l.cont && l.contOver < 0) rects.push(l.cont);
  for (const r of rects) {
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(WORLD_W);
    // Vesper's bubble ends at playfield y 108.
    expect(r.y).toBeGreaterThanOrEqual(top + 108);
    expect(bottom(r)).toBeLessThanOrEqual(height);
  }
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      expect(overlap(rects[i] as Rect, rects[j] as Rect)).toBe(false);
    }
  }
  if (l.cont && l.contOver >= 0) expect(l.cont).toEqual(l.options[l.contOver]);
  for (const o of l.options) expect(o.h).toBe(OPTION_H);
}

afterEach(() => {
  setHudViewport(computeLayout(240, 400, 1, undefined, 400));
});

describe('card layout', () => {
  it('matches the art direction at 400 px', () => {
    const t = layoutCard(teach(), 'teach', -1, 400);
    expect(t.card).toEqual({ x: CARD_X, y: CARD_Y, w: CARD_W, h: CARD_TEACH_BOTTOM - CARD_Y });
    expect(t.cont).toEqual({ x: CARD_X, y: optionY(3), w: CARD_W, h: OPTION_H });
    expect(t.options).toEqual([]);

    const q = layoutCard(ask(4), 'ask', -1, 400);
    expect(q.card).toEqual({ x: CARD_X, y: CARD_Y, w: CARD_W, h: CARD_ASK_BOTTOM - CARD_Y });
    expect(q.options.map((o) => o.y)).toEqual([0, 1, 2, 3].map(optionY));
    expect(q.cont).toBeNull();
    expect(bottom(q.options[3] as Rect)).toBe(395);
  });

  it('lays out a teach card at every height', () => {
    for (const h of HEIGHTS) {
      const l = layoutCard(teach(), 'teach', -1, h);
      expectTidy(l, h, Math.floor((h - 400) / 2));
      expect(l.reading?.blocks.map((b) => b.part)).toEqual(['body', 'affirmation', 'smallThing']);
      expect(l.reading?.height).toBeLessThanOrEqual(l.card.h);
      expect(l.cont).not.toBeNull();
      expect(l.ask).toBeNull();
    }
  });

  it('shows two parts for a facts card with no affirmation', () => {
    const l = layoutCard(teach({ affirmation: '' }), 'teach', -1, 400);
    expect(l.reading?.blocks.map((b) => b.part)).toEqual(['body', 'smallThing']);
  });

  it('lays out a question with 2, 3 and 4 options at every height', () => {
    for (const h of HEIGHTS) {
      for (const n of [2, 3, 4]) {
        const l = layoutCard(ask(n), 'ask', -1, h);
        expectTidy(l, h, Math.floor((h - 400) / 2));
        expect(l.options).toHaveLength(n);
        expect(l.cont).toBeNull();
        expect(l.ask?.whyRows).toEqual([]);
        expect(l.ask?.height).toBeLessThanOrEqual(l.card.h);
      }
    }
  });

  it('keeps everything where it was when feedback comes', () => {
    for (const h of HEIGHTS) {
      for (const n of [2, 3, 4]) {
        const card = ask(n);
        const q = layoutCard(card, 'ask', -1, h);
        const f = layoutCard(card, 'feedback', 1, h);
        expectTidy(f, h, Math.floor((h - 400) / 2));
        expect(f.card).toEqual(q.card);
        expect(f.options).toEqual(q.options);
        expect(f.ask?.askY).toBe(q.ask?.askY);
        expect(f.ask?.whyRows.length).toBeGreaterThan(0);
        expect(f.ask?.whyY).toBeGreaterThan(
          (f.ask?.askY ?? 0) + rowsHeight(f.ask?.askRows.length ?? 0),
        );
        expect(f.cont).not.toBeNull();
      }
    }
  });

  it('puts CONTINUE below the options unless there are four and no room', () => {
    for (const n of [2, 3]) {
      const l = layoutCard(ask(n), 'feedback', 1, 400);
      expect(l.contOver).toBe(-1);
      expect(l.cont?.y).toBe(optionY(3));
    }
    // A fifth row needs 33 px under the playfield: a 466 px buffer or taller.
    for (const h of [466, 480, 520]) {
      const l = layoutCard(ask(4), 'feedback', 1, h);
      expect(l.contOver).toBe(-1);
      expect(l.cont?.y).toBeGreaterThanOrEqual(bottom(l.options[3] as Rect));
    }
    for (const h of [400, 460]) {
      const tight = layoutCard(ask(4), 'feedback', 1, h);
      expect(tight.contOver).toBe(3);
      expect(tight.cont).toEqual(tight.options[3]);
    }
  });

  it('never covers the answer or the pick with CONTINUE', () => {
    for (let correct = 0; correct < 4; correct++) {
      for (let picked = 0; picked < 4; picked++) {
        const l = layoutCard(ask(4, { correct }), 'feedback', picked, 400);
        expect(l.contOver).not.toBe(correct);
        expect(l.contOver).not.toBe(picked);
        expect(l.contOver).toBeGreaterThanOrEqual(1);
      }
    }
    expect(layoutCard(ask(4, { correct: 3 }), 'feedback', 3, 400).contOver).toBe(2);
    expect(layoutCard(ask(4, { correct: 3 }), 'feedback', 2, 400).contOver).toBe(1);
  });

  it('spends extra height under the wheel and under the options', () => {
    const base = layoutCard(ask(3), 'ask', -1, 400);
    for (const h of [440, 480, 520]) {
      const top = Math.floor((h - 400) / 2);
      const l = layoutCard(ask(3), 'ask', -1, h);
      const f = layoutCard(ask(4), 'feedback', 0, h);
      const gap = l.card.y - top - base.card.y;
      expect(gap).toBeGreaterThan(0);
      expect(h - bottom(f.cont as Rect)).toBeGreaterThan(5);
      // The card does not move from one kind of card to the next.
      expect(layoutCard(teach(), 'teach', -1, h).card.y).toBe(l.card.y);
      expect(f.card.y).toBe(l.card.y);
    }
  });

  it('stays in the playfield when the frame ends there', () => {
    const l = layoutCard(ask(4), 'feedback', 1, 520, { top: 60, bottom: 460 });
    expect(l.card.y).toBe(60 + CARD_Y);
    expect(l.options.map((o) => o.y)).toEqual([0, 1, 2, 3].map((i) => 60 + optionY(i)));
    expect(l.contOver).toBe(3);
  });

  it('fits the longest legal question, with a glyph and its why, at 400', () => {
    const option = longest(LIMITS.option);
    expect(wrapText(option, LIMITS.option.width)).toHaveLength(2);
    const card = ask(4, {
      title: 'M'.repeat(30),
      sprite: 'gl_capricorn',
      ask: longest(LIMITS.ask),
      why: longest(LIMITS.why),
      options: [option, option, option, option],
    });
    for (const h of HEIGHTS) {
      const l = layoutCard(card, 'feedback', 1, h);
      expectTidy(l, h, Math.floor((h - 400) / 2));
      const a = l.ask!;
      expect(a.askRows).toHaveLength(LIMITS.ask.lines);
      expect(a.whyRows).toHaveLength(LIMITS.why.lines);
      expect(a.height).toBeLessThanOrEqual(l.card.h);
      // Title, glyph, ask, rule and why, in that order, none touching.
      const s = a.sprite!;
      expect(s.scale).toBe(3);
      expect(s.cy - 14).toBeGreaterThan(a.titleY + 8);
      expect(a.askY).toBeGreaterThan(s.cy + 13);
      expect(a.ruleY).toBeGreaterThan(a.askY + rowsHeight(a.askRows.length));
      expect(a.whyY).toBeGreaterThan(a.ruleY);
      expect(a.textX + LIMITS.ask.width).toBeLessThanOrEqual(CARD_W);
      // Two lines of an option fit its row.
      expect(rowsHeight(2)).toBeLessThan(OPTION_H);
    }
  });

  it('fits the longest legal teach card at 400', () => {
    for (const body of [longest(LIMITS.teachBody), longest(LIMITS.tradition)]) {
      const l = layoutCard(
        teach({
          title: 'M'.repeat(30),
          sprite: 'gp_moon',
          body,
          affirmation: longest(LIMITS.affirmation),
          smallThing: longest(LIMITS.smallThing),
        }),
        'teach',
        -1,
        400,
      );
      expectTidy(l, 400, 0);
      expect(l.reading!.height).toBeLessThanOrEqual(l.card.h);
    }
  });

  it('keeps tap targets at 44 CSS px at the smallest scale the display picks', () => {
    // display.ts takes an integer scale down to 85% of the best fit, so the smallest is
    // 360 CSS px wide at 3x: scale 4, where a bare 30 px row is 40 CSS px. The hit zone
    // takes in the gaps to make up the difference.
    expect(OPTION_HIT_H).toBe(OPTION_H + 3);
    let smallest = Infinity;
    for (const [cssW, cssH] of [
      [360, 640],
      [390, 844],
    ] as const) {
      for (const dpr of [1, 2, 3]) {
        const l = computeLayout(cssW, cssH, dpr);
        smallest = Math.min(smallest, l.scale / l.dpr);
      }
    }
    expect(smallest).toBeCloseTo(4 / 3);
    expect(OPTION_HIT_H * smallest).toBeGreaterThanOrEqual(44 - 1e-9);
  });

  it('gives no layout without a card', () => {
    const w = createWorld();
    expect(cardLayout(w, 400)).toBeNull();
    expect(viewLayout(w)).toBeNull();
    expect(cardLayout(worldWith(ask(3)), 520)?.options).toHaveLength(3);
  });
});

describe('choiceAt', () => {
  const X = 120;

  it('is null with no card on screen', () => {
    const w = createWorld();
    expect(choiceAt(w, X, 280)).toBeNull();
    expect(choiceAt(w, X, 200)).toBeNull();
  });

  it('picks the option under the finger, and nothing else, in a question', () => {
    const w = worldWith(ask(3));
    const opts: Choice[] = ['opt0', 'opt1', 'opt2'];
    opts.forEach((c, i) => {
      expect(choiceAt(w, X, optionY(i))).toBe(c);
      expect(choiceAt(w, X, optionY(i) + OPTION_H - 1)).toBe(c);
      expect(choiceAt(w, CARD_X, optionY(i) + 5)).toBe(c);
      expect(choiceAt(w, CARD_X + CARD_W - 1, optionY(i) + 5)).toBe(c);
    });
    // A gap belongs to the nearest row: 1 px above it, 2 px below.
    expect(choiceAt(w, X, optionY(1) - 1)).toBe('opt1');
    expect(choiceAt(w, X, optionY(1) - 2)).toBe('opt0');
    expect(choiceAt(w, X, optionY(0) - 2)).toBeNull();
    expect(choiceAt(w, X, optionY(2) + OPTION_H + 2)).toBeNull();
    // The margins, the row a fourth option would have, the card, the wheel, the HUD.
    expect(choiceAt(w, CARD_X - 1, optionY(1) + 5)).toBeNull();
    expect(choiceAt(w, CARD_X + CARD_W, optionY(1) + 5)).toBeNull();
    expect(choiceAt(w, X, optionY(3) + 5)).toBeNull();
    expect(choiceAt(w, X, 200)).toBeNull();
    expect(choiceAt(w, 50, 66)).toBeNull();
    expect(choiceAt(w, X, 5)).toBeNull();
    expect(choiceAt(w, X, 398)).toBeNull();
  });

  it('goes on from the card or CONTINUE on a teach card', () => {
    const w = worldWith(teach());
    expect(choiceAt(w, X, CARD_Y)).toBe('next');
    expect(choiceAt(w, X, CARD_TEACH_BOTTOM - 1)).toBe('next');
    expect(choiceAt(w, X, optionY(3) + 10)).toBe('next');
    expect(choiceAt(w, X, CARD_TEACH_BOTTOM + 3)).toBeNull();
    expect(choiceAt(w, X, CARD_Y - 1)).toBeNull();
    expect(choiceAt(w, 4, 200)).toBeNull();
    expect(choiceAt(w, 50, 66)).toBeNull();
    expect(choiceAt(w, X, 5)).toBeNull();
    expect(choiceAt(w, X, 397)).toBeNull();
  });

  it('goes on from the card or CONTINUE in feedback, and the options are dead', () => {
    const w = worldWith(ask(3), 'feedback', 1);
    expect(choiceAt(w, X, 200)).toBe('next');
    expect(choiceAt(w, X, optionY(3) + 10)).toBe('next');
    for (let i = 0; i < 3; i++) expect(choiceAt(w, X, optionY(i) + 10)).toBeNull();
    expect(choiceAt(w, X, CARD_ASK_BOTTOM + 2)).toBeNull();
    expect(choiceAt(w, X, 5)).toBeNull();

    // Four options at 400: CONTINUE is over the bottom row.
    const four = worldWith(ask(4), 'feedback', 1);
    expect(choiceAt(four, X, optionY(3) + 10)).toBe('next');
    expect(choiceAt(four, X, optionY(2) + 10)).toBeNull();
  });

  it('follows the layout onto a taller buffer', () => {
    // 520 px with the HUD's bands: the playfield starts at 60 and the options stay in it.
    setHudViewport(computeLayout(240, 520, 1, undefined, 520));
    const w = worldWith(ask(4));
    const l = viewLayout(w)!;
    expect(l.options[0]?.y).toBe(60 + optionY(0));
    expect(choiceAt(w, X, 60 + optionY(2) + 3)).toBe('opt2');
    expect(choiceAt(w, X, optionY(0) - 20)).toBeNull();

    // 430 px: too short for bands, so the layout has the whole buffer.
    setHudViewport(computeLayout(240, 430, 1, undefined, 430));
    const t = worldWith(teach());
    const tl = viewLayout(t)!;
    expect(tl).toEqual(layoutCard(teach(), 'teach', -1, 430));
    expect(choiceAt(t, X, tl.cont!.y + 1)).toBe('next');
    expect(choiceAt(t, X, tl.card.y - 1)).toBeNull();
  });
});

describe('choiceForKey', () => {
  it('maps the number keys to options that exist', () => {
    const w = worldWith(ask(3));
    expect(choiceForKey(w, 'Digit1')).toBe('opt0');
    expect(choiceForKey(w, 'Digit3')).toBe('opt2');
    expect(choiceForKey(w, 'Numpad2')).toBe('opt1');
    expect(choiceForKey(w, 'Digit4')).toBeNull();
    expect(choiceForKey(w, 'Numpad4')).toBeNull();
    expect(choiceForKey(w, 'Digit5')).toBeNull();
    expect(choiceForKey(w, 'KeyA')).toBeNull();
    expect(choiceForKey(worldWith(ask(4)), 'Numpad4')).toBe('opt3');
  });

  it('does nothing on Space or Enter in a question until the arrows have moved', () => {
    const w = worldWith(ask(3));
    expect(choiceForKey(w, 'Space')).toBeNull();
    expect(choiceForKey(w, 'Enter')).toBeNull();
    expect(highlighted(w)).toBe(-1);

    expect(choiceForKey(w, 'ArrowDown')).toBeNull();
    expect(highlighted(w)).toBe(0);
    expect(choiceForKey(w, 'Enter')).toBe('opt0');
    expect(choiceForKey(w, 'ArrowDown')).toBeNull();
    expect(choiceForKey(w, 'ArrowDown')).toBeNull();
    expect(choiceForKey(w, 'Space')).toBe('opt2');
    expect(choiceForKey(w, 'ArrowDown')).toBeNull();
    expect(highlighted(w)).toBe(0);
    expect(choiceForKey(w, 'ArrowUp')).toBeNull();
    expect(choiceForKey(w, 'NumpadEnter')).toBe('opt2');
  });

  it('starts from the bottom on ArrowUp', () => {
    const w = worldWith(ask(4));
    choiceForKey(w, 'ArrowUp');
    expect(highlighted(w)).toBe(3);
    choiceForKey(w, 'ArrowUp');
    expect(highlighted(w)).toBe(2);
  });

  it('goes on with Space or Enter on a teach card and in feedback', () => {
    for (const w of [worldWith(teach()), worldWith(ask(4), 'feedback', 2)]) {
      expect(choiceForKey(w, 'Space')).toBe('next');
      expect(choiceForKey(w, 'Enter')).toBe('next');
      expect(choiceForKey(w, 'NumpadEnter')).toBe('next');
      expect(choiceForKey(w, 'Digit1')).toBeNull();
      expect(choiceForKey(w, 'ArrowDown')).toBeNull();
      expect(highlighted(w)).toBe(-1);
    }
  });

  it('is null with no card', () => {
    const w = createWorld();
    expect(choiceForKey(w, 'Enter')).toBeNull();
    expect(choiceForKey(w, 'Digit1')).toBeNull();
    expect(choiceForKey(w, 'ArrowDown')).toBeNull();
  });

  it('forgets the highlight when the next card comes', () => {
    const w = worldWith(ask(4));
    cardviewModule.init?.(w);
    choiceForKey(w, 'ArrowDown');
    choiceForKey(w, 'ArrowDown');
    expect(highlighted(w)).toBe(1);
    w.card.card = ask(4, { id: 'z.element.aries' });
    w.events.emit('cardShown', { kind: 'ask', id: 'z.element.aries' });
    expect(highlighted(w)).toBe(-1);
    expect(choiceForKey(w, 'Enter')).toBeNull();

    // And without the module wired, a different card is enough.
    const bare = worldWith(ask(4));
    choiceForKey(bare, 'ArrowDown');
    bare.card.card = ask(4);
    expect(highlighted(bare)).toBe(-1);
  });
});
