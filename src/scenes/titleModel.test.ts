import { describe, expect, it } from 'vitest';
import {
  rankName,
  statusLine,
  streakLine,
  TITLE_ITEMS,
  TITLE_LABELS,
  titleSet,
  tonightUnread,
} from './titleModel';

describe('titleSet', () => {
  it('greets on the day itself and for a new player', () => {
    expect(titleSet(0)).toBe('greet');
  });

  it('picks the set by days away', () => {
    expect(titleSet(1)).toBe('back1');
    expect(titleSet(2)).toBe('back1');
    expect(titleSet(3)).toBe('back3');
    expect(titleSet(6)).toBe('back3');
    expect(titleSet(7)).toBe('back7');
    expect(titleSet(400)).toBe('back7');
  });
});

describe('the line under the logo', () => {
  it('says the streak in words, with no flame', () => {
    expect(streakLine(0)).toBe('');
    expect(streakLine(1)).toBe('1 night so far');
    expect(streakLine(4)).toBe('4 nights running');
  });

  it('names the rank, and the streak when there is one', () => {
    expect(rankName(0)).toBe('Stargazer');
    expect(rankName(99)).toBe('Old Soul');
    expect(statusLine(1, 0)).toBe('Sky Reader');
    expect(statusLine(1, 4)).toBe('Sky Reader - 4 nights running');
  });
});

describe('the menu', () => {
  it("is in the design's order, with a label each", () => {
    expect(TITLE_ITEMS).toEqual([
      'tonight',
      'course',
      'journal',
      'chart',
      'people',
      'stats',
      'settings',
      'about',
    ]);
    for (const id of TITLE_ITEMS) expect(TITLE_LABELS[id]).toMatch(/^[A-Z' ]+$/);
  });

  it("dots TONIGHT'S SKY until it has been read today", () => {
    expect(tonightUnread(false)).toBe(true);
    expect(tonightUnread(true)).toBe(false);
  });
});
