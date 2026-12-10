import { describe, expect, it } from 'vitest';
import { LIMITS } from '../content/limits';
import { measure } from '../gfx/font';
import { wrapText } from '../gfx/wrap';
import { optionRects, OPTION_H, OPTION_PAD, OPTION_W } from './option';
import {
  CARD_TEXT_INSET,
  CARD_W,
  clampRows,
  layoutReading,
  READING_LABELS,
  rowsHeight,
  wrapRows,
} from './reading';

const WORDS = 'Quietly gym jog and keep a steady pace by the window tonight'.split(' ');

/** Text that wraps to exactly `lines` rows at `width`, each row as full as words allow. */
function fillLines(lines: number, width: number): string {
  let text = '';
  for (let i = 0; ; i++) {
    const next = text.length > 0 ? `${text} ${WORDS[i % WORDS.length]}` : (WORDS[0] as string);
    if (wrapText(next, width).length > lines) return text;
    text = next;
  }
}

const MAX = {
  title: 'Moon in Capricorn, the sixth house',
  body: fillLines(LIMITS.tradition.lines, LIMITS.tradition.width),
  affirmation: fillLines(LIMITS.affirmation.lines, LIMITS.affirmation.width),
  smallThing: fillLines(LIMITS.smallThing.lines, LIMITS.smallThing.width),
};

describe('layoutReading', () => {
  it('wraps at the width the content limits are measured at', () => {
    expect(CARD_W - CARD_TEXT_INSET).toBe(LIMITS.tradition.width);
    expect(layoutReading({ body: 'x' }).textW).toBe(LIMITS.teachBody.width);
    expect(OPTION_W - OPTION_PAD * 2).toBe(LIMITS.option.width);
  });

  it('lays out one short part', () => {
    const l = layoutReading({ body: 'Steady.' });
    expect(l.titleRows).toEqual([]);
    expect(l.sprite).toBeNull();
    expect(l.blocks).toHaveLength(1);
    const b = l.blocks[0]!;
    expect(b).toMatchObject({ part: 'body', label: 'TRADITION SAYS', rows: ['Steady.'], y: 6 });
    // An 8 px label row, then one 8 px row of text.
    expect(b.textY).toBe(14);
    expect(b.h).toBe(16);
    expect(l.height).toBe(6 + 16 + 6);
  });

  it('gives known strings known rows and heights', () => {
    const l = layoutReading({
      title: 'Moon in Capricorn',
      body: 'One\nTwo\nThree',
      affirmation: 'I can rest.',
      smallThing: 'Stop\nearly',
    });
    expect(l.titleRows).toEqual(['Moon in Capricorn']);
    expect(l.blocks.map((b) => b.rows.length)).toEqual([3, 1, 2]);
    expect(l.blocks.map((b) => b.label)).toEqual([
      READING_LABELS.body,
      READING_LABELS.affirmation,
      READING_LABELS.smallThing,
    ]);
    // 10 px a line, the last row 8: 28, 8 and 18, each under an 8 px label.
    expect(l.blocks.map((b) => b.h)).toEqual([36, 16, 26]);
    // Title 8, gap 5; parts 6 apart; 6 px of padding top and bottom.
    expect(l.blocks.map((b) => b.y)).toEqual([19, 61, 83]);
    expect(l.height).toBe(83 + 26 + 6);
    for (const b of l.blocks) {
      for (const row of b.rows) expect(measure(row)).toBeLessThanOrEqual(l.textW);
    }
  });

  it('leaves empty parts out', () => {
    const l = layoutReading({ body: 'Body', affirmation: '', smallThing: '  ' });
    expect(l.blocks.map((b) => b.part)).toEqual(['body']);
    const only = layoutReading({ body: '', smallThing: 'Walk.' });
    expect(only.blocks.map((b) => b.part)).toEqual(['smallThing']);
    expect(only.blocks[0]!.y).toBe(6);
    const none = layoutReading({ title: 'Just a title', body: '' });
    expect(none.blocks).toEqual([]);
    expect(none.height).toBe(6 + 8 + 6);
  });

  it('takes other labels, and drops the label row for an empty one', () => {
    const l = layoutReading({
      body: 'Body',
      smallThing: 'Walk.',
      labels: { body: '', smallThing: 'TRY THIS' },
    });
    expect(l.blocks[0]).toMatchObject({ label: '', y: 6, textY: 6, h: 8 });
    expect(l.blocks[1]!.label).toBe('TRY THIS');
  });

  it('puts a sprite left of the title and centres the title on it', () => {
    const l = layoutReading({ title: 'The Moon', sprite: { id: 'gp_moon', scale: 3 }, body: 'x' });
    expect(l.sprite).toMatchObject({ id: 'gp_moon', scale: 3, box: 27, x: 8, y: 6 });
    expect(l.titleX).toBe(8 + 27 + 6);
    expect(l.titleY).toBe(6 + Math.floor((27 - 8) / 2));
    expect(l.blocks[0]!.y).toBe(6 + 27 + 5);
    // A plain id is a 9 px sprite at 2x.
    expect(layoutReading({ sprite: 'gp_sun', body: 'x' }).sprite).toMatchObject({ box: 18 });
  });

  it('fits a reading at the maximum lengths in 236 px', () => {
    const l = layoutReading(MAX);
    expect(l.blocks.map((b) => b.rows.length)).toEqual([
      LIMITS.tradition.lines,
      LIMITS.affirmation.lines,
      LIMITS.smallThing.lines,
    ]);
    expect(l.height).toBeLessThanOrEqual(236);
    for (const b of l.blocks) {
      for (const row of b.rows) expect(measure(row)).toBeLessThanOrEqual(l.textW);
    }
  });

  it('fits the longest teach card with a large glyph in 236 px', () => {
    const l = layoutReading({
      title: MAX.title,
      sprite: { id: 'gl_capricorn', scale: 3 },
      body: fillLines(LIMITS.teachBody.lines, LIMITS.teachBody.width),
      smallThing: MAX.smallThing,
    });
    expect(l.blocks[0]!.rows).toHaveLength(LIMITS.teachBody.lines);
    expect(l.height).toBeLessThanOrEqual(236);
    // The last row ends inside the bottom padding.
    const last = l.blocks[l.blocks.length - 1]!;
    expect(last.y + last.h).toBe(l.height - 6);
  });
});

describe('text helpers', () => {
  it('rowsHeight is 10 a line with an 8 px last row', () => {
    expect(rowsHeight(0)).toBe(0);
    expect(rowsHeight(1)).toBe(8);
    expect(rowsHeight(4)).toBe(38);
  });

  it('wrapRows remembers its rows', () => {
    const a = wrapRows('The same words twice', 60);
    expect(a).toEqual(wrapText('The same words twice', 60));
    expect(wrapRows('The same words twice', 60)).toBe(a);
    expect(wrapRows('The same words twice', 200)).not.toBe(a);
  });

  it('clampRows keeps short text and marks what it cuts', () => {
    const rows = wrapText(fillLines(4, 196), 196);
    expect(clampRows(rows, 4, 196)).toBe(rows);
    const cut = clampRows(rows, 2, 196);
    expect(cut).toHaveLength(2);
    expect(cut[0]).toBe(rows[0]);
    expect(cut[1]!.endsWith('...')).toBe(true);
    expect(measure(cut[1]!)).toBeLessThanOrEqual(196);
    expect(clampRows(rows, 0, 196)).toEqual([]);
  });
});

describe('optionRects', () => {
  it.each([2, 3, 4])('lays out %i options from the top down', (n) => {
    const rects = optionRects(n, 266);
    expect(rects).toHaveLength(n);
    rects.forEach((r, i) => {
      expect(r).toEqual({ id: `option.${i}`, x: 12, y: 266 + i * 33, w: 216, h: 30 });
    });
    const last = rects[n - 1]!;
    expect(last.y + last.h).toBe(266 + n * OPTION_H + (n - 1) * 3);
  });

  it('ends four rows at 395, as the reading layout says', () => {
    const rects = optionRects(4, 266);
    expect(rects[3]!.y + rects[3]!.h).toBe(395);
    for (let i = 1; i < rects.length; i++) {
      expect(rects[i]!.y - (rects[i - 1]!.y + rects[i - 1]!.h)).toBe(3);
    }
  });

  it('takes another size and gap', () => {
    const rects = optionRects(2, 10, { x: 4, w: 100, h: 20, gap: 5 });
    expect(rects.map((r) => [r.x, r.y, r.w, r.h])).toEqual([
      [4, 10, 100, 20],
      [4, 35, 100, 20],
    ]);
    expect(optionRects(0, 10)).toEqual([]);
  });

  it('an option at the limit is two lines that fit the padding', () => {
    const text = fillLines(LIMITS.option.lines, LIMITS.option.width);
    const rows = wrapText(text, OPTION_W - OPTION_PAD * 2);
    expect(rows).toHaveLength(2);
    expect(rowsHeight(rows.length)).toBeLessThanOrEqual(OPTION_H - 2);
  });
});
