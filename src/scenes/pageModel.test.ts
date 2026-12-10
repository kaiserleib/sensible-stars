import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JOURNAL_TEXT } from '../content/journal';
import { JOURNAL } from '../content/timing';
import { XP } from '../content/xp';
import { measure } from '../gfx/font';
import { journalPrompt, journalPromptText, nextJournalPrompt } from '../lore';
import {
  createDefaultSave,
  journalNights,
  recordJournal,
  resetSaveForTests,
  streak,
  totalXp,
  useMemorySave,
} from '../meta';
import type { JournalPage } from '../meta/journal';
import {
  deletePage,
  pageFor,
  resetJournalForTests,
  savePage,
  useMemoryJournal,
} from '../meta/journalStore';
import { fixturePeople, fixtureSky } from '../sim/fixtures';
import type { PersonChart } from '../sim/types';
import {
  afterBreathLine,
  chooseWeather,
  done,
  endBreath,
  newPageModel,
  newPrompt,
  pageRows,
  pageSteps,
  resave,
  startWriting,
  typed,
  weatherLine,
  writeRects,
  xpLabel,
  type PageIO,
  type PageSetup,
} from './pageModel';

const TODAY = 20_797;
const you = fixturePeople()[0] as PersonChart;
const sky = fixtureSky();

function setup(over: Partial<PageSetup> = {}): PageSetup {
  return { day: TODAY, today: TODAY, page: null, sky, you, ...over };
}

function stored(day: number, text: string, over: Partial<JournalPage> = {}): JournalPage {
  return { day, weather: 2, promptId: 'phase.full.3', text, updated: 1, ...over };
}

/** A store and a save that only remember what was asked of them. */
function fake(): PageIO & { saved: JournalPage[]; deleted: number[]; recorded: number[] } {
  const io = {
    saved: [] as JournalPage[],
    deleted: [] as number[],
    recorded: [] as number[],
    savePage(p: Parameters<PageIO['savePage']>[0]) {
      const page = { ...p, updated: 1 };
      io.saved.push(page);
      return page;
    },
    deletePage(day: number) {
      io.deleted.push(day);
    },
    recordJournal(today: number) {
      io.recorded.push(today);
      return { xp: io.recorded.length === 1 ? XP.journal : 0 };
    },
  };
  return io;
}

describe('a new page', () => {
  it('goes through the breathing, the weather and the writing', () => {
    expect(pageSteps(false)).toEqual(['breath', 'weather', 'write']);
    const m = newPageModel(setup());
    expect(m).toMatchObject({ existing: false, step: 'breath', weather: null, text: '' });
    endBreath(m, false);
    expect(m.step).toBe('weather');
    chooseWeather(m, 3);
    expect(m.weather).toBe(3);
    expect(weatherLine(m)).toBe(JOURNAL_TEXT.weatherLine[3]);
    startWriting(m);
    expect(m.step).toBe('write');
  });

  it("takes the day's prompt from the sky and the player's chart", () => {
    const m = newPageModel(setup());
    const want = journalPrompt(sky, you, TODAY);
    expect(m.promptId).toBe(want.id);
    expect(m.prompt).toBe(want.text);
    expect(m.prompt).not.toBe('');
    const odd = newPageModel(setup({ day: TODAY - 1 }));
    expect(odd.promptId).toBe(journalPrompt(sky, you, TODAY - 1).id);
    expect(odd.promptId).not.toBe(m.promptId);
  });

  it('has a phase prompt even before there is a player', () => {
    for (const day of [TODAY, TODAY - 1]) {
      const m = newPageModel(setup({ day, you: null }));
      expect(m.promptId.startsWith('phase.')).toBe(true);
      expect(m.prompt).toBe(journalPromptText(m.promptId));
      expect(m.prompt).not.toBe('');
    }
  });

  it('skipping the breathing has its own line; skipping the weather has none', () => {
    const m = newPageModel(setup());
    endBreath(m, true);
    expect(afterBreathLine(m)).toBe(JOURNAL_TEXT.skipLine);
    chooseWeather(m, null);
    expect(m.weather).toBeNull();
    expect(weatherLine(m)).toBe('');
    const sat = newPageModel(setup());
    endBreath(sat, false);
    expect(JOURNAL_TEXT.vesper.start).toContain(afterBreathLine(sat));
  });

  it('nothing reacts differently to a storm than to a clear sky, but the one line', () => {
    const a = newPageModel(setup());
    const b = newPageModel(setup());
    endBreath(a, false);
    endBreath(b, false);
    chooseWeather(a, 0);
    chooseWeather(b, 4);
    expect({ ...a, weather: null }).toEqual({ ...b, weather: null });
    expect(weatherLine(a)).not.toBe(weatherLine(b));
  });

  it('NEW PROMPT steps through the same set and comes round', () => {
    // An even day draws on the Moon's phase (twelve prompts), an odd one on the natal Moon (three).
    for (const [day, size] of [
      [TODAY - 1, 12],
      [TODAY, 3],
    ] as const) {
      const m = newPageModel(setup({ day }));
      const first = m.promptId;
      const seen = new Set([first]);
      newPrompt(m);
      expect(m.promptId).toBe(nextJournalPrompt(first).id);
      expect(m.prompt).toBe(journalPromptText(m.promptId));
      for (let i = 0; i < 40 && m.promptId !== first; i++) {
        seen.add(m.promptId);
        newPrompt(m);
      }
      expect(m.promptId).toBe(first);
      expect(seen.size).toBe(size);
      expect([...seen].every((id) => id.split('.')[1] === first.split('.')[1])).toBe(true);
    }
  });

  it('a day after today is today', () => {
    expect(newPageModel(setup({ day: TODAY + 3 })).day).toBe(TODAY);
  });
});

describe('an existing page', () => {
  it('opens on the writing, with its own weather, prompt and words', () => {
    expect(pageSteps(true)).toEqual(['write']);
    const m = newPageModel(setup({ page: stored(TODAY, 'Soup.') }));
    expect(m).toMatchObject({
      existing: true,
      step: 'write',
      weather: 2,
      promptId: 'phase.full.3',
      prompt: JOURNAL_TEXT.phase.full[3],
      text: 'Soup.',
    });
  });

  it("is offered the day's prompt when its own is gone", () => {
    for (const promptId of ['', 'phase.full.99', 'nope']) {
      const m = newPageModel(setup({ page: stored(TODAY, 'Soup.', { promptId }) }));
      expect(m.promptId).toBe(journalPrompt(sky, you, TODAY).id);
      expect(m.prompt).not.toBe('');
    }
  });

  it("ignores a page that is some other day's", () => {
    const m = newPageModel(setup({ page: stored(TODAY - 1, 'Yesterday.') }));
    expect(m).toMatchObject({ existing: false, text: '', step: 'breath' });
  });
});

describe('typing', () => {
  it('saves every change, with the weather and the prompt', () => {
    const io = fake();
    const m = newPageModel(setup());
    endBreath(m, true);
    chooseWeather(m, 1);
    startWriting(m);
    typed(m, 'T', io);
    typed(m, 'To', io);
    expect(io.saved).toHaveLength(2);
    expect(io.saved[1]).toMatchObject({ day: TODAY, weather: 1, promptId: m.promptId, text: 'To' });
    expect(io.recorded).toEqual([]);
  });

  it('a page typed empty is not kept', () => {
    const io = fake();
    const m = newPageModel(setup({ page: stored(TODAY, 'Soup.') }));
    typed(m, '  \n ', io);
    expect(io.saved).toEqual([]);
    expect(io.deleted).toEqual([TODAY]);
  });

  it('stops at the limit', () => {
    const io = fake();
    const m = newPageModel(setup());
    typed(m, 'x'.repeat(JOURNAL.maxChars + 50), io);
    expect(m.text).toHaveLength(JOURNAL.maxChars);
  });

  it('a new prompt reaches a page with words on it, and leaves an empty one alone', () => {
    const io = fake();
    const m = newPageModel(setup());
    newPrompt(m);
    resave(m, io);
    expect(io.saved).toEqual([]);
    typed(m, 'Words.', io);
    newPrompt(m);
    resave(m, io);
    expect(io.saved[1]?.promptId).toBe(m.promptId);
  });
});

describe('DONE', () => {
  it('saves the page and gives the XP the first time today', () => {
    const io = fake();
    const m = newPageModel(setup());
    typed(m, 'Three good things.', io);
    const first = done(m, io);
    expect(first.saved).toBe(true);
    expect(first.xp).toBe(XP.journal);
    expect(xpLabel(first)).toBe('+20');
    expect(JOURNAL_TEXT.vesper.done).toContain(first.line);
    const again = done(m, io);
    expect(again.xp).toBe(0);
    expect(xpLabel(again)).toBe('');
    expect(io.recorded).toEqual([TODAY, TODAY]);
  });

  it('an empty page is not saved, and gets the quiet line', () => {
    const io = fake();
    const m = newPageModel(setup());
    typed(m, '   ', io);
    const res = done(m, io);
    expect(res).toMatchObject({ saved: false, xp: 0 });
    expect(JOURNAL_TEXT.vesper.empty).toContain(res.line);
    expect(io.saved).toEqual([]);
    expect(io.recorded).toEqual([]);
  });

  it("an earlier day's page is saved with no XP and no streak", () => {
    const io = fake();
    const m = newPageModel(setup({ day: TODAY - 3 }));
    typed(m, 'Late, but written.', io);
    const res = done(m, io);
    expect(res).toMatchObject({ saved: true, xp: 0 });
    expect(io.saved.at(-1)?.day).toBe(TODAY - 3);
    expect(io.recorded).toEqual([]);
  });
});

describe('with the real stores, in memory', () => {
  const io: PageIO = { savePage, deletePage, recordJournal };

  beforeEach(() => {
    useMemorySave(createDefaultSave());
    useMemoryJournal();
  });
  afterEach(() => {
    resetSaveForTests();
    resetJournalForTests();
  });

  it('a page written today counts once, however many times it is edited', () => {
    const m = newPageModel(setup());
    typed(m, 'First draft.', io);
    expect(totalXp()).toBe(0);
    expect(done(m, io).xp).toBe(XP.journal);
    expect(pageFor(TODAY)?.text).toBe('First draft.');

    for (const text of ['Second draft.', 'Third draft, longer.']) {
      const edit = newPageModel(setup({ page: pageFor(TODAY) }));
      expect(edit.step).toBe('write');
      typed(edit, text, io);
      expect(done(edit, io).xp).toBe(0);
    }
    expect(pageFor(TODAY)?.text).toBe('Third draft, longer.');
    expect(totalXp()).toBe(XP.journal);
    expect(journalNights()).toBe(1);
    expect(streak(TODAY)).toBe(1);
  });

  it('typing without DONE keeps the page and gives nothing yet', () => {
    const m = newPageModel(setup());
    typed(m, 'Mid-sentence and', io);
    expect(pageFor(TODAY)?.text).toBe('Mid-sentence and');
    expect(totalXp()).toBe(0);
    // Reopened later, DONE on the edit is the day's first.
    const edit = newPageModel(setup({ page: pageFor(TODAY) }));
    expect(done(edit, io).xp).toBe(XP.journal);
  });

  it('DONE on a page emptied out removes it', () => {
    savePage(stored(TODAY, 'Soup.'));
    const m = newPageModel(setup({ page: pageFor(TODAY) }));
    m.text = '';
    expect(done(m, io).saved).toBe(false);
    expect(pageFor(TODAY)).toBeNull();
    expect(totalXp()).toBe(0);
  });
});

describe('the page drawn', () => {
  it('keeps line breaks and wraps to the width', () => {
    const rows = pageRows(
      'One.\n\nTwo words here that go on and on past the edge of the row.',
      100,
    );
    expect(rows[0]).toBe('One.');
    expect(rows[1]).toBe('');
    expect(rows.length).toBeGreaterThan(3);
    for (const row of rows) expect(measure(row)).toBeLessThanOrEqual(100);
  });

  it('splits a word wider than the row instead of running off the paper', () => {
    const word = 'w'.repeat(120);
    const rows = pageRows(`a ${word} b`, 100);
    for (const row of rows) expect(measure(row)).toBeLessThanOrEqual(100);
    expect(rows.join('').replace(/ /g, '')).toBe(`a${word}b`);
  });

  it('remembers the last text it wrapped', () => {
    expect(pageRows('Same text.', 80)).toBe(pageRows('Same text.', 80));
  });
});

describe('the writing layout', () => {
  it('fills the screen above DONE', () => {
    const p = writeRects(240, 400);
    expect(p.done.y + p.done.h).toBeLessThanOrEqual(400);
    expect(p.panel.y + p.panel.h).toBeLessThan(p.done.y);
    expect(p.field.h).toBeGreaterThan(200);
  });

  it('keeps the field and DONE above a keyboard', () => {
    // 390 x 480 CSS px is 295 buffer px; an iPhone with its keyboard up leaves about 310.
    for (const visible of [295, 310, 240]) {
      const p = writeRects(240, visible);
      expect(p.done.y + p.done.h).toBeLessThanOrEqual(visible);
      expect(p.field.h).toBeGreaterThanOrEqual(60);
      expect(p.field.y).toBeGreaterThan(p.again.y + p.again.h);
    }
  });

  it('never squeezes the field to nothing', () => {
    const p = writeRects(240, 60);
    expect(p.field.h).toBeGreaterThan(10);
    expect(p.done.y).toBeGreaterThan(p.panel.y + p.panel.h);
  });
});
