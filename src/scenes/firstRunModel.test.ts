import { describe, expect, it } from 'vitest';
import { JOURNAL_TEXT } from '../content/journal';
import { measure } from '../gfx/font';
import { wrapText } from '../gfx/wrap';
import { FIRST_RUN_STEPS, firstRunAfter, type FirstRunStep } from '../meta';
import { problems } from '../../tests/contentRules';
import { START_OVER, startOverRows } from './aboutModel';
import {
  FIRST_RUN_CARDS,
  firstRunCard,
  firstRunMove,
  isTourStep,
  TOUR_STEPS,
  tourCount,
  type FirstRunCardStep,
} from './firstRunModel';
import { BEGIN_LABEL, OUTRO_LINE } from './onboardingModel';
import { TONIGHT_TEXT } from './tonightModel';

const STEPS = FIRST_RUN_STEPS.filter((s): s is FirstRunCardStep => s !== 'done');
/** A button is 144 px wide on these cards; its label keeps clear of the edges. */
const BUTTON_ROOM = 124;

describe('the cards', () => {
  it('there is one for every step but done', () => {
    expect(Object.keys(FIRST_RUN_CARDS).sort()).toEqual([...STEPS].sort());
  });

  it('the tour is three cards, Journal, People, Learn, counted "1 OF 3"', () => {
    expect(TOUR_STEPS.map((s) => FIRST_RUN_CARDS[s].label)).toEqual([
      'THE JOURNAL',
      'PEOPLE',
      'LEARN',
    ]);
    expect(TOUR_STEPS.map(tourCount)).toEqual(['1 OF 3', '2 OF 3', '3 OF 3']);
    for (const step of TOUR_STEPS) {
      const card = firstRunCard(step);
      expect(card.heading).toBe('A QUICK TOUR');
      expect(card.count).toBe(tourCount(step));
      expect(card.buttons.map((b) => b.label)).toEqual(['TRY IT', 'NEXT', 'SKIP THE TOUR']);
      expect(card.buttons.map((b) => b.quiet === true)).toEqual([false, false, true]);
      expect(card.lines.length).toBeGreaterThanOrEqual(2);
      expect(card.lines.length).toBeLessThanOrEqual(3);
    }
    expect(firstRunCard('add').count).toBe('');
    expect(STEPS.filter(isTourStep)).toEqual([...TOUR_STEPS]);
  });

  it("the last card shows tonight's own prompt", () => {
    const card = firstRunCard('page', 'What went well today?');
    expect(card.lines).toEqual(['What went well today?']);
    expect(card.buttons.map((b) => b.label)).toEqual(['WRITE NOW', 'LATER TONIGHT']);
  });

  it("every word keeps Vesper's rules and fits where it is drawn", () => {
    const bad: string[] = [];
    for (const step of STEPS) {
      const card = firstRunCard(step, 'A prompt.');
      const at = `FIRST_RUN_CARDS.${step}`;
      bad.push(...problems({ path: `${at}.vesper`, text: card.vesper, limit: 'vesper' }));
      bad.push(...problems({ path: `${at}.heading`, text: card.heading, limit: 'title' }));
      bad.push(...problems({ path: `${at}.label`, text: card.label, limit: 'title' }));
      card.lines.forEach((text, i) =>
        bad.push(...problems({ path: `${at}.lines.${i}`, text, limit: 'affirmation' })),
      );
      if (card.note)
        bad.push(...problems({ path: `${at}.note`, text: card.note, limit: 'affirmation' }));
      for (const b of card.buttons) {
        bad.push(...problems({ path: `${at}.${b.id}`, text: b.label, limit: 'short' }));
        if (measure(b.label) > BUTTON_ROOM) bad.push(`${at}.${b.id}: too wide for its button`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the tallest card leaves the buttons room on the shortest screen', () => {
    // FirstRunScene: her row ends at 68, the card starts 8 below; three buttons start at 298.
    const prompts = [
      ...Object.values(JOURNAL_TEXT.phase).flat(),
      ...Object.values(JOURNAL_TEXT.moon).flat(),
    ];
    expect(prompts.length).toBeGreaterThan(80);
    const rows = (text: string): number => wrapText(text, 204).length;
    const height = (lines: readonly string[], note: string): number => {
      let h = 8 + 12 + 9 + (lines.length - 1) * 5;
      for (const line of lines) h += (rows(line) - 1) * 10 + 8;
      return h + (note ? 10 + (rows(note) - 1) * 10 + 8 : 0);
    };
    let tallest = 0;
    for (const step of STEPS) {
      const c = FIRST_RUN_CARDS[step];
      if (step !== 'page') tallest = Math.max(tallest, height(c.lines, c.note));
      else for (const p of prompts) tallest = Math.max(tallest, height([p], c.note));
    }
    expect(76 + tallest).toBeLessThanOrEqual(298 - 10);
  });
});

describe('what the buttons do', () => {
  it('READ IT opens the reading and leaves the step for the reading to move', () => {
    expect(firstRunMove('reading', 'read')).toEqual({ save: null, go: 'reading' });
  });

  it('TRY IT saves the next step first, then opens the screen the card is about', () => {
    expect(firstRunMove('tour.journal', 'try')).toEqual({ save: 'tour.people', go: 'journal' });
    expect(firstRunMove('tour.people', 'try')).toEqual({ save: 'tour.learn', go: 'people' });
    expect(firstRunMove('tour.learn', 'try')).toEqual({ save: 'add', go: 'course' });
  });

  it('NEXT goes on in the saved order; SKIP THE TOUR goes to "add someone"', () => {
    for (const step of TOUR_STEPS) {
      expect(firstRunMove(step, 'next')).toEqual({ save: firstRunAfter(step), go: 'stay' });
      expect(firstRunMove(step, 'skip')).toEqual({ save: 'add', go: 'stay' });
    }
  });

  it('ADD SOMEONE opens the form with the page saved as next; NOT NOW goes on', () => {
    expect(firstRunMove('add', 'add')).toEqual({ save: 'page', go: 'form' });
    expect(firstRunMove('add', 'notnow')).toEqual({ save: 'page', go: 'stay' });
  });

  it('either answer on the last card ends the first run', () => {
    expect(firstRunMove('page', 'write')).toEqual({ save: 'done', go: 'page' });
    // LATER TONIGHT ends it through `leavePageForLater`, which also dots JOURNAL.
    expect(firstRunMove('page', 'later')).toEqual({ save: null, go: 'title' });
  });

  it('a card answers only its own buttons, and no step is saved backwards', () => {
    const order = (s: FirstRunStep): number => FIRST_RUN_STEPS.indexOf(s);
    for (const step of STEPS) {
      const own = new Set(FIRST_RUN_CARDS[step].buttons.map((b) => b.id));
      for (const id of [
        'read',
        'try',
        'next',
        'skip',
        'add',
        'notnow',
        'write',
        'later',
      ] as const) {
        const move = firstRunMove(step, id);
        expect(move !== null, `${step} ${id}`).toBe(own.has(id));
        if (move?.save) expect(order(move.save)).toBeGreaterThan(order(step));
      }
    }
  });
});

describe('the words around the first run', () => {
  it("the cast no longer ends on the course: it goes on to today's reading", () => {
    expect(OUTRO_LINE).not.toMatch(/course/i);
    expect(BEGIN_LABEL).toBe("TODAY'S READING");
    expect(wrapText(OUTRO_LINE, 172).length).toBeLessThanOrEqual(3);
    expect(measure(BEGIN_LABEL)).toBeLessThanOrEqual(112);
  });

  it('the Learn offer is one Vesper line, one line under it and two buttons', () => {
    const T = TONIGHT_TEXT;
    expect([
      ...problems({ path: 'learnVesper', text: T.learnVesper, limit: 'vesper' }),
      ...problems({ path: 'learnLine', text: T.learnLine, limit: 'daily' }),
      ...problems({ path: 'startLesson', text: T.startLesson, limit: 'short' }),
      ...problems({ path: 'notNow', text: T.notNow, limit: 'short' }),
      ...problems({ path: 'toTour', text: T.toTour, limit: 'short' }),
      ...problems({ path: 'firstHeading', text: T.firstHeading, limit: 'title' }),
    ]).toEqual([]);
    expect(T.learnVesper).toMatch(/short lessons on your own chart/);
  });

  it('START OVER names everything that goes, asks once, and KEEP is the safe answer', () => {
    const c = START_OVER.confirm;
    expect(c.body).toMatch(/your chart, your people, your progress and your journal/);
    expect(c.body).toMatch(/from this device/);
    expect([c.keep, c.go]).toEqual(['KEEP', 'START OVER']);
    // The confirmation's window wraps at 188 px.
    expect(wrapText(c.body, 188).length).toBeLessThanOrEqual(5);
    for (const text of [
      START_OVER.heading,
      START_OVER.about,
      START_OVER.button,
      ...Object.values(c),
    ])
      expect(problems({ path: 'START_OVER', text, limit: 'teachBody' })).toEqual([]);
  });

  it('START OVER comes last on the About screen, under its own heading', () => {
    const rows = startOverRows((t) => [t]);
    expect(rows.map((r) => r.kind)).toEqual(['gap', 'gap', 'heading', 'text', 'gap', 'action']);
    expect(rows.at(-1)).toEqual({ kind: 'action', id: 'startover', text: 'START OVER' });
  });
});
