import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  collectErrors,
  pausePoint,
  probe,
  tapItem,
  tapNext,
  waitForPhase,
  waitForScene,
  type WorldProbe,
} from './helpers';

// Title → THE COURSE → a reading → an answer → pause and resume → the reading ends →
// results, all by touch. `?mute` keeps it silent, `?save=` plays on a crafted save with a
// player in it (and keeps off the stored one), `?seed=` makes every run ask the same
// questions. `mid` is a player in unit 3, whose next lesson the course opens on; `all`
// has passed everything, and its course opens at the far end, on Stargazing.
// The e2e ticket rewrites the middle for the finished app.
const URL = '/?mute&save=all&seed=e2e';
const MID_URL = '/?mute&save=mid&seed=e2e';
/** The lesson `mid` is up to. */
const NEXT = 'u3.2';

/** Reads on through any teach cards until a question is up. */
async function reachQuestion(page: Page): Promise<void> {
  for (let i = 0; i < 8; i++) {
    await expect
      .poll(async () => (await probe(page))?.card ?? '', { timeout: 10_000 })
      .toMatch(/^(ask|teach)$/);
    if ((await probe(page))?.card === 'ask') return;
    await tapNext(page);
    await page.waitForTimeout(300);
  }
  throw new Error('no question after eight cards');
}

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

test('title to the course to a reading: answer, pause and resume', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(MID_URL);
  await tapItem(page, 'TitleScene', 'course');
  // Tapping a lesson selects it; START in the footer begins it.
  await tapItem(page, 'CourseScene', NEXT);
  await tapItem(page, 'CourseScene', 'start');
  await waitForScene(page, 'GameScene');

  await reachQuestion(page);
  const start = (await probe(page)) as WorldProbe;
  expect(start.phase).toBe('play');
  expect(start.lesson).toBe(NEXT);
  expect(start.asked).toBe(0);

  // The right option, by touch: feedback, XP, one question answered.
  await answer(page, true);
  await waitForPhase(page, 'feedback');
  const graded = (await probe(page)) as WorldProbe;
  expect(graded.asked).toBe(1);
  expect(graded.right).toBe(1);
  expect(graded.xp).toBeGreaterThan(0);

  // Pause from the HUD button: the sim stops. Resume: it runs again.
  const pause = await pausePoint(page);
  await page.touchscreen.tap(pause.x, pause.y);
  await waitForScene(page, 'PauseOverlay');
  const frozen = (await probe(page)) as WorldProbe;
  await page.waitForTimeout(400);
  expect(((await probe(page)) as WorldProbe).tick).toBe(frozen.tick);
  expect(((await probe(page)) as WorldProbe).card).toBe('feedback');
  await tapItem(page, 'PauseOverlay', 'resume');
  await waitForScene(page, 'GameScene');
  await expect
    .poll(async () => ((await probe(page)) as WorldProbe).tick, { timeout: 5000 })
    .toBeGreaterThan(frozen.tick + 10);

  // On from the feedback: the next question arrives.
  const before = ((await probe(page)) as WorldProbe).cards;
  await tapNext(page);
  await page.waitForTimeout(300);
  await reachQuestion(page);
  expect(((await probe(page)) as WorldProbe).cards).toBeGreaterThan(before);

  expect(errors).toEqual([]);
});

test('?lesson= and ?t= jump into a reading; finishing shows results, and CONTINUE goes to the course', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto(`${URL}&lesson=u1.cp&t=11`);
  await waitForScene(page, 'GameScene');
  const w = (await probe(page)) as WorldProbe;
  expect(w.lesson).toBe('u1.cp');
  expect(w.asked).toBe(11);
  expect(w.lives).toBe(3);

  // The last question, wrong: a miss, but not the third, so the Checkpoint still ends.
  await waitForPhase(page, 'ask');
  await answer(page, false);
  await waitForPhase(page, 'feedback');
  expect(((await probe(page)) as WorldProbe).lives).toBe(2);
  await tapNext(page);
  await waitForScene(page, 'ResultsOverlay', 15_000);
  expect(((await probe(page)) as WorldProbe).phase).toBe('over');

  await tapItem(page, 'ResultsOverlay', 'continue');
  await waitForScene(page, 'CourseScene');
  expect(errors).toEqual([]);
});

test('?scene= boots to a screen, and BACK leaves it', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=all&scene=chart');
  await tapItem(page, 'ChartScene', 'back');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});
