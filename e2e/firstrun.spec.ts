import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  fillBirthForm,
  hasItem,
  itemIds,
  reload,
  save,
  scene,
  sceneName,
  storedFirstRun,
  storedPlayer,
  tapItem,
  tapUntil,
  waitForScene,
} from './helpers';

/** A fixed night, so the sky, the small thing and the prompt are the same every run. */
const DAY = 20800;

/** The first-run card showing, or null on any other screen. */
const shown = (page: Page): Promise<string | null> =>
  scene(page, `typeof s.shown === 'function' ? s.shown() : null`);

/** Taps a card's button until the first run is showing `step` (a card ignores an early tap). */
async function tapTo(page: Page, id: string, step: string): Promise<void> {
  await tapUntil(page, id, async () => (await shown(page)) === step);
}

// The whole first run after the chart, by touch: today's reading, the tour with one TRY IT
// detour and back, NOT NOW, LATER TONIGHT, and the title with JOURNAL dotted.
test('the first run: the reading, the tour with a detour, add someone, the page, the title', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto(`/?mute&scene=firstrun&day=${DAY}`);
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('reading');
  expect((await save(page)).firstRun).toEqual({ step: 'reading', day: DAY, later: -1 });

  // Today's reading: the Moon to the small thing, with no check-in and no offers.
  await tapUntil(page, 'read', async () => (await sceneName(page)) === 'TonightScene');
  const pages = await scene<string[]>(page, 's.pages');
  expect(pages[0]).toBe('moon');
  expect(pages.at(-1)).toBe('small');
  for (const not of ['checkin', 'learn', 'page', 'review', 'done'])
    expect(pages).not.toContain(not);
  await tapUntil(page, 'next', () => hasItem(page, 'tour'));
  const read = await save(page);
  expect(read.xp).toBe(30);
  expect(read.tonight.day).toBe(DAY);
  expect(read.streak).toMatchObject({ day: DAY, length: 1 });
  expect(read.small).toMatchObject({ day: DAY, state: 'open' });
  expect(read.firstRun.step).toBe('tour.journal');
  await tapItem(page, 'tour', 'TonightScene');

  // The tour, card one: TRY IT opens the Journal, and BACK continues with card two.
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('tour.journal');
  expect(await itemIds(page)).toEqual(['next', 'skip', 'try']);
  expect(await scene<string>(page, 's.card.count')).toBe('1 OF 3');
  await tapUntil(page, 'try', async () => (await sceneName(page)) === 'JournalScene');
  expect((await save(page)).firstRun.step).toBe('tour.people');
  await tapItem(page, 'back', 'JournalScene');
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('tour.people');
  expect(await scene<string>(page, 's.card.count')).toBe('2 OF 3');

  // NEXT to Learn, NEXT to "add someone": the quiz was never pushed.
  await tapTo(page, 'next', 'tour.learn');
  expect(await scene<string>(page, 's.card.label')).toBe('LEARN');
  await tapTo(page, 'next', 'add');
  expect(await itemIds(page)).toEqual(['add', 'notnow']);
  await tapTo(page, 'notnow', 'page');

  // Tonight's page: the real prompt for tonight, and LATER TONIGHT ends the first run.
  const prompt = await scene<string>(page, 's.card.lines[0]');
  expect(prompt.length).toBeGreaterThan(20);
  expect(prompt).toMatch(/\?$/);
  await tapUntil(page, 'later', async () => (await sceneName(page)) === 'TitleScene');
  const done = await save(page);
  expect(done.firstRun).toEqual({ step: 'done', day: DAY, later: DAY });
  expect(done.people).toHaveLength(1);
  expect(done.progress.finished).toEqual([]);

  // The title: JOURNAL wears the dot, Tonight's Sky (read today) and LEARN do not.
  expect(await itemIds(page)).toContain('course');
  expect(await scene<Record<string, boolean>>(page, 's.dots')).toEqual({
    readToday: true,
    journal: true,
    learn: false,
  });

  // Tonight's Sky still offers the page, as it does on any night without one.
  await tapItem(page, 'tonight', 'TitleScene');
  await waitForScene(page, 'TonightScene');
  expect(await scene<boolean>(page, 's.first')).toBe(false);
  expect(await scene<string[]>(page, 's.pages')).toContain('page');
  await tapItem(page, 'back', 'TonightScene');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});

// On the real store: a reload in the middle of the first run comes back to the same card.
test('the first run survives a reload: the reading, then the same tour card', async ({ page }) => {
  const errors = collectErrors(page);
  await storedFirstRun(page, `&day=${DAY}`);
  expect(await shown(page)).toBe('reading');

  // Reloaded before the reading is had: the reading is still ahead.
  await reload(page);
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('reading');

  // Reloaded on the small thing, the last page of the reading: on to the tour.
  await tapUntil(page, 'read', async () => (await sceneName(page)) === 'TonightScene');
  await tapUntil(page, 'next', () => hasItem(page, 'tour'));
  await reload(page);
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('tour.journal');
  expect((await save(page)).tonight.day).toBe(DAY);

  // Mid-tour: the second card, reloaded, is the second card.
  await tapTo(page, 'next', 'tour.people');
  await reload(page);
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('tour.people');
  expect(await scene<string>(page, 's.card.count')).toBe('2 OF 3');

  // A detour and a reload inside it: TRY IT saved the next card before leaving.
  await tapUntil(page, 'try', async () => (await sceneName(page)) === 'PeopleScene');
  await reload(page);
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('tour.learn');
  expect(errors).toEqual([]);
});

// "Add someone" by touch: CANCEL in the form asks again, a person added goes through the
// short cast and on to tonight's page, and WRITE NOW opens it.
test('the first run: ADD SOMEONE opens the form and the short cast, then WRITE NOW the page', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto(`/?mute&scene=firstrun&step=add&day=${DAY}`);
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('add');

  await tapUntil(page, 'add', async () => (await sceneName(page)) === 'BirthFormScene');
  await tapItem(page, 'cancel', 'BirthFormScene');
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('add');

  await tapUntil(page, 'add', async () => (await sceneName(page)) === 'BirthFormScene');
  await fillBirthForm(page, { name: 'Robin', city: 'Galway', kind: 0 });
  await waitForScene(page, 'CastScene');
  await tapUntil(page, 'next', () => hasItem(page, 'continue'));
  await tapItem(page, 'continue', 'CastScene');
  await waitForScene(page, 'FirstRunScene');
  expect(await shown(page)).toBe('page');
  expect((await save(page)).people.map((p) => p.name)).toEqual(['Juniper', 'Robin']);

  await tapUntil(page, 'write', async () => (await sceneName(page)) === 'PageScene');
  const done = await save(page);
  expect(done.firstRun).toEqual({ step: 'done', day: DAY, later: -1 });
  expect(errors).toEqual([]);
});

// On the real store: START OVER, at the end of About, asks once and leaves a first launch.
test('START OVER from About clears the save and the journal and lands on onboarding', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await storedPlayer(page, `&day=${DAY}`);
  await page.evaluate(`(async () => {
    const journal = await import('/src/meta/journalStore.ts');
    journal.savePage({ day: ${DAY}, weather: 1, promptId: 'phase.new.0', text: 'A page to lose.' });
    await journal.flushJournal();
  })()`);
  const keys = (): Promise<string[]> => page.evaluate(() => Object.keys(localStorage));
  expect((await keys()).some((k) => k.startsWith('journal.'))).toBe(true);

  await tapItem(page, 'about', 'TitleScene');
  await waitForScene(page, 'AboutScene');
  // The button is at the very end of the text: not listed until it is scrolled into view.
  expect(await hasItem(page, 'startover')).toBe(false);
  const size = page.viewportSize() ?? { width: 390, height: 844 };
  await page.mouse.move(size.width / 2, size.height / 2);
  for (let i = 0; i < 60 && !(await hasItem(page, 'startover')); i++) {
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(60);
  }

  // It asks once, naming what goes; KEEP changes nothing.
  await tapItem(page, 'startover', 'AboutScene');
  await expect.poll(() => itemIds(page)).toEqual(['go', 'keep']);
  expect((await scene<string[]>(page, 's.askRows')).join(' ')).toContain(
    'your chart, your people, your progress and your journal from this device',
  );
  await tapItem(page, 'keep', 'AboutScene');
  await expect.poll(() => hasItem(page, 'startover')).toBe(true);
  expect((await save(page)).people).toHaveLength(1);

  await tapItem(page, 'startover', 'AboutScene');
  await expect.poll(() => hasItem(page, 'go')).toBe(true);
  await tapItem(page, 'go', 'AboutScene');
  await waitForScene(page, 'OnboardingScene');
  const wiped = await save(page);
  expect(wiped.people).toEqual([]);
  expect(wiped.seen).toEqual({});
  expect(wiped.firstRun.step).toBe('reading');

  // Gone from storage too: no journal keys, no player in the stored save, a first launch.
  await reload(page);
  await waitForScene(page, 'OnboardingScene');
  const left = await keys();
  expect(left.filter((k) => k.startsWith('journal.'))).toEqual([]);
  const stored = await page.evaluate(() =>
    Object.keys(localStorage).map((k) => localStorage.getItem(k) ?? ''),
  );
  for (const blob of stored) {
    expect(blob).not.toContain('Juniper');
    expect(blob).not.toContain('A page to lose.');
  }
  expect((await save(page)).people).toEqual([]);
  expect(errors).toEqual([]);
});
