import { expect, test } from '@playwright/test';
import {
  answer,
  collectErrors,
  reachQuestion,
  tapItem,
  tapNext,
  waitForPhase,
  waitForScene,
  world,
} from './helpers';

// The short way round, on both phone sizes: it boots, a reading starts from the course by
// touch, an answer is graded, a reading ends on its results. `?mute` keeps it silent,
// `?save=` plays on a crafted in-memory save (and keeps off the stored one), `?seed=`
// makes every run ask the same questions. The other specs go through each screen.

test('a first launch boots to onboarding without errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute');
  await waitForScene(page, 'OnboardingScene');
  expect(errors).toEqual([]);
});

test('with a player, boots to the title', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=all');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});

test('title to the course to a reading, and an answer by touch', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=mid&seed=e2e');
  await tapItem(page, 'course', 'TitleScene');
  // The course opens with the next lesson selected; START in the footer begins it.
  await tapItem(page, 'start', 'CourseScene');
  await waitForScene(page, 'GameScene');
  await reachQuestion(page);
  await answer(page, true);
  await waitForPhase(page, 'feedback');
  const w = await world(page);
  expect(w.asked).toBe(1);
  expect(w.right).toBe(1);
  expect(w.xp).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('?lesson= and ?t= jump into a reading; its end shows the results', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=all&seed=e2e&lesson=u1.cp&t=11');
  await waitForScene(page, 'GameScene');
  const w = await world(page);
  expect(w.lesson).toBe('u1.cp');
  expect(w.asked).toBe(11);
  expect(w.lives).toBe(3);

  // The last question, wrong: a miss, but not the third, so the Checkpoint still ends.
  await answer(page, false);
  await waitForPhase(page, 'feedback');
  expect((await world(page)).lives).toBe(2);
  await tapNext(page);
  await waitForScene(page, 'ResultsOverlay');
  expect((await world(page)).phase).toBe('over');
  await tapItem(page, 'continue', 'ResultsOverlay');
  await waitForScene(page, 'CourseScene');
  expect(errors).toEqual([]);
});

test('?scene= boots to a screen, and BACK leaves it', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=all&scene=chart');
  await tapItem(page, 'back', 'ChartScene');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});
