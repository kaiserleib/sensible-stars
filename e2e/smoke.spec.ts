import { expect, test } from '@playwright/test';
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
// results, all by touch. `?mute` keeps it silent, `?save=fresh` keeps it off the stored
// save, `?seed=` makes every run ask the same questions.
// STUB expectations (wave 0: the stub course lists two readings, the stub director only
// asks questions): the e2e ticket rewrites the middle for the real app.
const URL = '/?mute&save=fresh&seed=e2e';

test('boots to the title without errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});

test('title to the course to a reading: answer, pause and resume', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(URL);
  await tapItem(page, 'TitleScene', 'course');
  await tapItem(page, 'CourseScene', 'u1.1');
  await waitForScene(page, 'GameScene');

  // The director teaches before it asks: send each teach card on until a question is up.
  for (let shown = 0; ;) {
    await expect
      .poll(async () => (await probe(page))?.cards ?? 0, { message: 'the next card' })
      .toBeGreaterThan(shown);
    const now = (await probe(page)) as WorldProbe;
    if (now.card !== 'teach') break;
    shown = now.cards;
    await tapNext(page);
  }
  await waitForPhase(page, 'ask');
  const start = (await probe(page)) as WorldProbe;
  expect(start.phase).toBe('play');
  expect(start.lesson).toBe('u1.1');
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

  // On from the feedback: the next card arrives (a question, or the next teach card).
  await tapNext(page);
  await expect
    .poll(async () => ((await probe(page)) as WorldProbe).cards, { message: 'the next card' })
    .toBe(start.cards + 1);

  expect(errors).toEqual([]);
});

test('?lesson= and ?t= jump into a reading; finishing shows results, and RETRY starts over', async ({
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

  await tapItem(page, 'ResultsOverlay', 'retry');
  await waitForScene(page, 'GameScene');
  const again = (await probe(page)) as WorldProbe;
  expect(again.lesson).toBe('u1.cp');
  expect(again.asked).toBe(0);
  expect(errors).toEqual([]);
});

test('?scene= boots to a screen, and BACK leaves it', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=fresh&scene=chart');
  await tapItem(page, 'ChartScene', 'back');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});
