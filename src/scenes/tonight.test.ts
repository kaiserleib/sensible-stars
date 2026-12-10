import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TONIGHT } from '../content/timing';
import { XP } from '../content/xp';
import type { ScenePointer } from '../engine/scene';
import { tonightReading } from '../lore';
import {
  addPerson,
  createDefaultSave,
  getSave,
  openSmall,
  recordTonight,
  resetSaveForTests,
  setDayOverride,
  smallOpen,
  streak,
  totalXp,
  recordLesson,
  useMemorySave,
  type SaveData,
} from '../meta';
import { resetJournalForTests, savePage, useMemoryJournal } from '../meta/journalStore';
import { fixturePeople, fixtureSky } from '../sim/fixtures';
import type { PersonChart } from '../sim/types';
import { problems } from '../../tests/contentRules';
import { TonightScene } from './TonightScene';
import {
  checkinWhen,
  resumeIndex,
  retroHeading,
  reviewLabel,
  streakLabel,
  TONIGHT_TEXT,
  tonightPages,
  xpLabel,
  type TonightView,
} from './tonightModel';

const flow = vi.hoisted(() => ({
  title: vi.fn(),
  launch: vi.fn(),
  page: vi.fn(),
  tonight: vi.fn(),
}));
vi.mock('./flow', () => ({ flow }));

const DAY = 20800;
const [JUNIPER] = fixturePeople() as [PersonChart];
/** A transit to Juniper's Sun and Mercury retrograde. */
const BUSY = tonightReading(fixtureSky(), JUNIPER, DAY);
const QUIET = { transit: null, retro: null };

function view(over: Partial<TonightView> = {}): TonightView {
  return { open: null, read: false, hasPage: false, due: 0, ...over };
}

describe('the pages of a night', () => {
  it('has a transit and a retrograde in the fixture sky', () => {
    expect(BUSY.transit).not.toBeNull();
    expect(BUSY.retro?.planet).toBe('mercury');
  });

  it('a first visit with nothing open and nothing due', () => {
    expect(tonightPages(view(), { transit: BUSY.transit, retro: null })).toEqual([
      'moon',
      'transit',
      'affirmation',
      'small',
      'page',
      'done',
    ]);
  });

  it('starts with the check-in when a small thing is open', () => {
    const open = { day: DAY - 1, id: 'rest.0', state: 'open' } as const;
    expect(tonightPages(view({ open }), BUSY)[0]).toBe('checkin');
  });

  it('a retrograde night has its note after the transit', () => {
    expect(tonightPages(view({ due: 4 }), BUSY)).toEqual([
      'moon',
      'transit',
      'retro',
      'affirmation',
      'small',
      'page',
      'review',
    ]);
  });

  it('a quiet sky has the quiet page in the place of the transit', () => {
    expect(tonightPages(view(), QUIET)).toEqual([
      'moon',
      'quiet',
      'affirmation',
      'small',
      'page',
      'done',
    ]);
  });

  it('leaves the journal offer out once tonight has a page', () => {
    expect(tonightPages(view({ hasPage: true }), QUIET)).not.toContain('page');
  });

  it('ends on the review only when something is due', () => {
    expect(tonightPages(view({ due: 1 }), QUIET).at(-1)).toBe('review');
    expect(tonightPages(view({ due: 0 }), QUIET).at(-1)).toBe('done');
  });

  it('already read today: opens on the Moon, with no check-in', () => {
    const open = { day: DAY - 1, id: 'rest.0', state: 'open' } as const;
    const pages = tonightPages(view({ open, read: true }), BUSY);
    expect(pages[0]).toBe('moon');
    expect(pages).not.toContain('checkin');
    expect(pages).toContain('small');
  });

  it('an expired small thing produces no check-in', () => {
    const save: SaveData = {
      ...createDefaultSave(),
      small: { day: DAY - TONIGHT.smallExpiryDays - 1, id: 'rest.0', state: 'open' },
    };
    expect(tonightPages(view({ open: openSmall(save, DAY) }), BUSY)).not.toContain('checkin');
    save.small = { day: DAY - TONIGHT.smallExpiryDays, id: 'rest.0', state: 'open' };
    expect(tonightPages(view({ open: openSmall(save, DAY) }), BUSY)[0]).toBe('checkin');
  });

  it('resumes on the last page', () => {
    expect(resumeIndex(['moon', 'quiet', 'affirmation', 'small', 'done'])).toBe(4);
    expect(resumeIndex([])).toBe(0);
  });
});

describe('the words the screen adds', () => {
  it('pass the content rules', () => {
    const made = [
      xpLabel(30),
      streakLabel(1),
      streakLabel(12),
      reviewLabel(15),
      checkinWhen(1),
      checkinWhen(3),
      retroHeading('mercury'),
    ];
    const all = [...Object.values(TONIGHT_TEXT), ...made];
    const bad = all.flatMap((text) => problems({ path: text, text, limit: 'daily' }));
    expect(bad).toEqual([]);
  });

  it('labels', () => {
    expect(xpLabel(XP.tonight)).toBe('+30 XP');
    expect(reviewLabel(7)).toBe('REVIEW (7)');
    expect(checkinWhen(1)).toBe('FROM YESTERDAY');
    expect(checkinWhen(2)).toBe('FROM 2 DAYS AGO');
    expect(retroHeading('venus')).toBe('VENUS RETROGRADE');
    expect(streakLabel(3)).toBe('3 nights in a row');
  });
});

// --- The scene, on a memory save ---

const PLACE = { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 };

function open(day: number): TonightScene {
  setDayOverride(day);
  const s = new TonightScene();
  s.enter();
  return s;
}

/** Runs the scene's deferred scene change. */
function settle(s: TonightScene): void {
  s.update(1 / 60);
}

function press(s: TonightScene, id: string): void {
  const it = s.menuItems().find((m) => m.id === id);
  if (!it) throw new Error(`no ${id} on ${s.page()}: ${s.menuItems().map((m) => m.id)}`);
  const at = { id: 1, pointerType: 'touch', x: it.x + it.w / 2, y: it.y + it.h / 2 };
  s.onPointer({ ...at, type: 'down' } satisfies ScenePointer);
  s.onPointer({ ...at, type: 'up' } satisfies ScenePointer);
  settle(s);
}

/** A tap on the sky, clear of every button. */
function tapSky(s: TonightScene): void {
  s.update(0.5);
  s.onPointer({ id: 2, pointerType: 'touch', x: 120, y: 50, type: 'down' });
  s.onPointer({ id: 2, pointerType: 'touch', x: 120, y: 50, type: 'up' });
  settle(s);
}

/** Turns pages with NEXT (and NOT TONIGHT) until `page` shows. */
function goTo(s: TonightScene, page: string): void {
  for (let i = 0; i < 12 && s.page() !== page; i++) {
    press(s, s.page() === 'page' ? 'nottonight' : 'next');
  }
  expect(s.page()).toBe(page);
}

describe('TonightScene', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSaveForTests();
    resetJournalForTests();
    useMemorySave();
    useMemoryJournal();
    addPerson({
      name: 'Juniper',
      kind: 'friend',
      birth: { year: 1990, month: 7, day: 4, minute: 615, place: { ...PLACE } },
    });
  });

  afterEach(() => setDayOverride(null));

  it('shows one page and a way back when there is no player', () => {
    useMemorySave();
    const s = open(DAY);
    expect(s.page()).toBeNull();
    press(s, 'back');
    expect(flow.title).toHaveBeenCalledTimes(1);
    expect(totalXp()).toBe(0);
  });

  it('counts the day once, when the small thing is reached', () => {
    const s = open(DAY);
    expect(s.page()).toBe('moon');
    tapSky(s);
    expect(s.page()).not.toBe('moon');
    expect(totalXp()).toBe(0);
    goTo(s, 'small');
    expect(totalXp()).toBe(XP.tonight);
    expect(streak(DAY)).toBe(1);
    expect(getSave().small).toMatchObject({ day: DAY, state: 'open' });
    // On through the journal offer to the end: nothing more is given.
    goTo(s, 'done');
    press(s, 'done');
    expect(flow.title).toHaveBeenCalledTimes(1);
    expect(totalXp()).toBe(XP.tonight);
  });

  it('gives nothing the second time in a day, and shows the same small thing', () => {
    goTo(open(DAY), 'small');
    const given = getSave().small;
    const s = open(DAY);
    expect(s.page()).toBe('moon');
    goTo(s, 'small');
    goTo(s, 'done');
    expect(totalXp()).toBe(XP.tonight);
    expect(getSave().small).toEqual(given);
  });

  it('leaving before the small thing does not count the day', () => {
    const s = open(DAY);
    press(s, 'next');
    press(s, 'back');
    expect(flow.title).toHaveBeenCalledTimes(1);
    expect(totalXp()).toBe(0);
    expect(streak(DAY)).toBe(0);
    // A second BACK in the same breath does not leave twice.
    s.onUi({ kind: 'pause' });
    settle(s);
    expect(flow.title).toHaveBeenCalledTimes(1);
  });

  it('checks in yesterday, kept: XP, and on to tonight', () => {
    recordTonight(DAY - 1, 'rest.0');
    const s = open(DAY);
    expect(s.page()).toBe('checkin');
    // The check-in is a choice: a tap on the sky does not answer it.
    tapSky(s);
    expect(s.page()).toBe('checkin');
    press(s, 'did');
    expect(s.page()).toBe('checkin');
    expect(totalXp()).toBe(XP.tonight + XP.kept);
    expect(getSave().kept).toBe(1);
    expect(smallOpen(DAY)).toBeNull();
    goTo(s, 'small');
    expect(totalXp()).toBe(2 * XP.tonight + XP.kept);
    expect(streak(DAY)).toBe(2);
  });

  it('checks in yesterday, not this time: no XP and no fuss', () => {
    recordTonight(DAY - 1, 'rest.0');
    const s = open(DAY);
    press(s, 'not');
    expect(totalXp()).toBe(XP.tonight);
    expect(getSave().kept).toBe(0);
    expect(getSave().small?.state).toBe('skipped');
    press(s, 'next');
    expect(s.page()).toBe('moon');
  });

  it('asks nothing about a small thing that is too old', () => {
    recordTonight(DAY - TONIGHT.smallExpiryDays - 1, 'rest.0');
    expect(open(DAY).page()).toBe('moon');
  });

  it("WRITE opens tonight's page and comes back to the last page", () => {
    const s = open(DAY);
    goTo(s, 'page');
    press(s, 'write');
    expect(flow.page).toHaveBeenCalledTimes(1);
    const [day, onDone] = flow.page.mock.calls[0] as [number, () => void];
    expect(day).toBe(DAY);
    savePage({ day: DAY, weather: null, promptId: '', text: 'A page.' });
    onDone();
    expect(flow.tonight).toHaveBeenCalledTimes(1);
    const back = open(DAY);
    expect(back.page()).toBe('done');
    expect(totalXp()).toBeGreaterThanOrEqual(XP.tonight);
    // The next visit starts from the top again, without the offer.
    const again = open(DAY);
    expect(again.page()).toBe('moon');
    goTo(again, 'small');
    press(again, 'next');
    expect(again.page()).toBe('done');
  });

  it('REVIEW comes back to the last page, not to the Moon all over again', () => {
    // Something due tonight: a fact met and never yet got right.
    recordLesson(
      {
        lessonId: 'u1.1',
        kind: 'lesson',
        completed: false,
        passed: false,
        asked: 0,
        right: 0,
        misses: 0,
        bestStreak: 0,
        xp: 0,
        bonuses: [],
        moved: [],
      },
      { 'z.planet.sun': { s: 1, due: DAY, seen: 1, wrong: 0 } },
      DAY,
    );
    const s = open(DAY);
    goTo(s, 'review');
    press(s, 'review');
    expect(flow.launch).toHaveBeenCalledTimes(1);
    const [data] = flow.launch.mock.calls[0] as [{ lessonId: string; onDone: () => void }];
    expect(data.lessonId).toBe('tonight');
    data.onDone();
    expect(flow.tonight).toHaveBeenCalledTimes(1);
    // The mock played nothing, so the review is still on offer: that page, not the first.
    expect(open(DAY).page()).toBe('review');
    expect(open(DAY).page()).toBe('moon');
  });

  it('different nights give different small things and affirmations', () => {
    const texts = [0, 1, 2].map((d) => tonightReading(fixtureSky(), JUNIPER, DAY + d));
    expect(new Set(texts.map((t) => t.small.id)).size).toBe(3);
    expect(new Set(texts.map((t) => t.affirmation)).size).toBe(3);
  });
});
