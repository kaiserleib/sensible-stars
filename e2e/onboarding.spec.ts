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
// big three, and BEGIN into the course.
test('onboarding: Vesper, the form, the cast, the big three, the course', async ({ page }) => {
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
  // Not onboarded until BEGIN.
  expect((await save(page)).seen.onboarded).toBeUndefined();

  // The cast, then one card each for the Sun, the Moon and the rising sign.
  const steps = new Set<string>();
  await tapUntil(page, 'next', async () => {
    steps.add(await scene<string>(page, 's.step'));
    return hasItem(page, 'begin');
  });
  expect([...steps]).toEqual(expect.arrayContaining(['sun', 'moon', 'rising', 'outro']));

  await tapItem(page, 'begin', 'CastScene');
  await waitForScene(page, 'CourseScene');
  expect((await save(page)).seen.onboarded).toBe(true);
  // The course opens on the first lesson.
  expect(await scene<string>(page, 's.sel')).toBe('u1.1');
  expect(errors).toEqual([]);
});
