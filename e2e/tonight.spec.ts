import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  hasItem,
  playReading,
  save,
  scene,
  tapItem,
  waitForScene,
  world,
} from './helpers';

/** A fixed night, so the sky, the small thing and what is due are the same every run. */
const DAY = 20800;
const URL = `/?mute&save=mid&day=${DAY}&seed=e2e`;
const KEPT_XP = 15;
const TONIGHT_XP = 30;

const pageNow = (page: Page): Promise<string | null> => scene(page, 's.page()');

/** NEXT until `stop` is the page showing; returns the pages passed on the way. */
async function readOnTo(page: Page, stop: string): Promise<string[]> {
  const seen: string[] = [];
  for (let i = 0; i < 10; i++) {
    const now = await pageNow(page);
    if (now === stop) return seen;
    if (now) seen.push(now);
    await tapItem(page, 'next', 'TonightScene');
    await expect.poll(() => pageNow(page)).not.toBe(now);
  }
  throw new Error(`Tonight's Sky never reached "${stop}"`);
}

test("Tonight's Sky: the check-in, the night, the review, and no second reward", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto(URL);
  await waitForScene(page, 'TitleScene');
  const start = await save(page);
  expect(start.small).toMatchObject({ day: DAY - 1, state: 'open' });

  // Yesterday's small thing first: DID IT.
  await tapItem(page, 'tonight', 'TitleScene');
  await waitForScene(page, 'TonightScene');
  expect(await pageNow(page)).toBe('checkin');
  await tapItem(page, 'did', 'TonightScene');
  await expect.poll(async () => (await save(page)).xp).toBe(start.xp + KEPT_XP);
  expect((await save(page)).kept).toBe(start.kept + 1);

  // The Moon, the transit (or a quiet sky), the affirmation, tonight's small thing.
  const read = await readOnTo(page, 'small');
  expect(read).toEqual(expect.arrayContaining(['checkin', 'moon', 'affirmation']));
  const counted = await save(page);
  expect(counted.xp).toBe(start.xp + KEPT_XP + TONIGHT_XP);
  expect(counted.tonight.day).toBe(DAY);
  expect(counted.streak).toMatchObject({ day: DAY, length: start.streak.length + 1 });
  expect(counted.small).toMatchObject({ day: DAY, state: 'open' });

  // The page is offered; NOT TONIGHT moves on to the review.
  await readOnTo(page, 'page');
  await tapItem(page, 'nottonight', 'TonightScene');
  await expect.poll(() => pageNow(page)).toBe('review');
  const due = await scene<number>(page, 's.due');
  expect(due).toBeGreaterThan(0);

  await tapItem(page, 'review', 'TonightScene');
  await waitForScene(page, 'GameScene');
  expect((await world(page)).lesson).toBe('tonight');
  const end = await playReading(page);
  expect(end.right).toBe(end.asked);
  expect(end.asked).toBeGreaterThan(0);
  expect(await scene<string>(page, 's.model.title')).toBe('REVIEW DONE');
  // CONTINUE comes back to the end of the night, not to the Moon again.
  await tapItem(page, 'continue', 'ResultsOverlay');
  await waitForScene(page, 'TonightScene');
  await expect.poll(() => hasItem(page, 'done')).toBe(true);
  await tapItem(page, 'done', 'TonightScene');
  await waitForScene(page, 'TitleScene');

  // The same night again: no check-in, the same small thing, and nothing more earned.
  const after = await save(page);
  expect(after.xp).toBeGreaterThan(counted.xp);
  await tapItem(page, 'tonight', 'TitleScene');
  await waitForScene(page, 'TonightScene');
  expect(await pageNow(page)).toBe('moon');
  await readOnTo(page, 'small');
  await readOnTo(page, 'page');
  const again = await save(page);
  expect(again.xp).toBe(after.xp);
  expect(again.kept).toBe(after.kept);
  expect(again.streak).toEqual(after.streak);
  expect(again.small).toEqual(after.small);
  await tapItem(page, 'back', 'TonightScene');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});

test("Tonight's Sky: WRITE opens tonight's page and comes back to the night", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`${URL}&scene=tonight`);
  await waitForScene(page, 'TonightScene');
  await tapItem(page, 'not', 'TonightScene');
  await readOnTo(page, 'page');
  const before = await save(page);

  await tapItem(page, 'write', 'TonightScene');
  await waitForScene(page, 'PageScene');
  await tapItem(page, 'skip', 'PageScene');
  await tapItem(page, 'weather.3', 'PageScene');
  await tapItem(page, 'write', 'PageScene');
  await page.getByTestId('field-page').fill('Wrote this from the end of the night.');
  await tapItem(page, 'done', 'PageScene');
  await tapItem(page, 'leave', 'PageScene');

  // Back on the last page of the night, with the page written and the offer gone.
  await waitForScene(page, 'TonightScene');
  expect(await pageNow(page)).toBe('review');
  expect(await scene<string[]>(page, 's.pages')).not.toContain('page');
  expect((await save(page)).xp).toBeGreaterThan(before.xp);
  await tapItem(page, 'done', 'TonightScene');
  await waitForScene(page, 'TitleScene');

  // And the journal has it.
  await tapItem(page, 'journal', 'TitleScene');
  await waitForScene(page, 'JournalScene');
  await expect.poll(() => scene<boolean>(page, 's.view?.tonight.written ?? false')).toBe(true);
  expect(await scene<string>(page, 's.view.rows[0].line')).toContain('Wrote this');
  expect(errors).toEqual([]);
});
