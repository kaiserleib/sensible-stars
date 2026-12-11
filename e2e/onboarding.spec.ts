import { expect, test } from '@playwright/test';
import {
  collectErrors,
  fillBirthForm,
  hasItem,
  save,
  scene,
  sceneName,
  tapItem,
  tapUntil,
  waitForScene,
} from './helpers';

// A first launch, by touch: Vesper's two pages, the birth form, the chart being cast, the
// big three, then today's reading, the tour (skipped here; `firstrun.spec.ts` walks it) and
// the title. The course is never pushed.
test("onboarding: Vesper, the form, the cast, the big three, today's reading, the tour, the title", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=fresh');
  await waitForScene(page, 'OnboardingScene');
  expect((await save(page)).people).toEqual([]);

  // A tap finishes the page being typed, the next one turns it; the last opens the form.
  await tapUntil(page, 'next', async () => (await sceneName(page)) === 'BirthFormScene');

  // From 1 January 1990, 12:00 PM: 3 April 1988, 2:05 PM, in Lisbon.
  await fillBirthForm(page, {
    name: 'Ada',
    city: 'Lisbon',
    day: 2,
    month: 3,
    year: -2,
    hour: 2,
    minute: 5,
  });
  await waitForScene(page, 'CastScene');
  const you = (await save(page)).people[0];
  expect(you?.name).toBe('Ada');
  expect(you?.birth).toMatchObject({ year: 1988, month: 4, day: 3, minute: 14 * 60 + 5 });
  expect((you?.birth.place as { name: string }).name).toMatch(/^Lisbon/);
  // Not onboarded until the cast's last button.
  expect((await save(page)).seen.onboarded).toBeUndefined();

  // The cast, then one card each for the Sun, the Moon and the rising sign.
  const steps = new Set<string>();
  await tapUntil(page, 'next', async () => {
    steps.add(await scene<string>(page, 's.step'));
    return hasItem(page, 'begin');
  });
  expect([...steps]).toEqual(expect.arrayContaining(['sun', 'moon', 'rising', 'outro']));

  // TODAY'S READING: onboarded, the first run begun, and straight into the reading.
  await tapItem(page, 'begin', 'CastScene');
  await waitForScene(page, 'TonightScene');
  const begun = await save(page);
  expect(begun.seen.onboarded).toBe(true);
  expect(begun.firstRun.step).toBe('reading');
  expect(begun.firstRun.day).toBeGreaterThan(0);
  expect(await scene<boolean>(page, 's.first')).toBe(true);
  const pages = await scene<string[]>(page, 's.pages');
  expect(pages[0]).toBe('moon');
  expect(pages.at(-1)).toBe('small');
  expect(pages).not.toContain('page');

  // The reading ends on the small thing, which counts the day and moves on to the tour.
  await tapUntil(page, 'next', () => hasItem(page, 'tour'));
  const read = await save(page);
  expect(read.tonight.day).toBe(begun.firstRun.day);
  expect(read.small).toMatchObject({ day: begun.firstRun.day, state: 'open' });
  expect(read.firstRun.step).toBe('tour.journal');
  await tapItem(page, 'tour', 'TonightScene');
  await waitForScene(page, 'FirstRunScene');
  const shown = (): Promise<string | null> => scene(page, 's.shown()');
  expect(await shown()).toBe('tour.journal');

  // SKIP THE TOUR, NOT NOW, LATER TONIGHT: the title, with nothing learned and no lesson begun.
  await tapUntil(page, 'skip', async () => (await shown()) === 'add');
  await tapUntil(page, 'notnow', async () => (await shown()) === 'page');
  await tapUntil(page, 'later', async () => (await sceneName(page)) === 'TitleScene');
  const done = await save(page);
  expect(done.firstRun.step).toBe('done');
  expect(done.progress.finished).toEqual([]);
  expect(done.people).toHaveLength(1);
  expect(errors).toEqual([]);
});
