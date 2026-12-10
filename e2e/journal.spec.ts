import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  hasItem,
  itemIds,
  reload,
  save,
  scene,
  storedPlayer,
  tapItem,
  waitForScene,
} from './helpers';

/** A fixed night, so the page has the same date and prompt every run. */
const DAY = 20800;
const FIRST = 'The kettle, the long walk home, and a letter I keep not writing.';
const SECOND = 'Wrote the letter. It took ten minutes.';
const JOURNAL_XP = 20;

interface Listed {
  empty: boolean;
  written: boolean;
  tonight: string;
  rows: { day: number; line: string; weather: number | null }[];
}

/** What the Journal screen lists, once it has read the store. */
async function listed(page: Page): Promise<Listed> {
  await waitForScene(page, 'JournalScene');
  await expect.poll(() => scene<boolean>(page, 's.view !== null')).toBe(true);
  return scene(
    page,
    `({
      empty: s.view.empty,
      written: s.view.tonight.written,
      tonight: s.view.tonight.line,
      rows: s.view.rows.map((r) => ({ day: r.day, line: r.line, weather: r.weather })),
    })`,
  );
}

// On the real store: a page written tonight must still be there after a reload.
test('the journal: write a page, find it after a reload, edit it, delete it', async ({ page }) => {
  const errors = collectErrors(page);
  await storedPlayer(page, `&day=${DAY}`);
  const start = await save(page);

  await tapItem(page, 'journal', 'TitleScene');
  expect(await listed(page)).toMatchObject({ empty: true, written: false, rows: [] });

  // WRITE: the breathing (skipped), the weather, then the page itself.
  await tapItem(page, 'tonight', 'JournalScene');
  await waitForScene(page, 'PageScene');
  expect(await scene<string>(page, 's.mode')).toBe('breath');
  await tapItem(page, 'skip', 'PageScene');
  await expect.poll(() => scene<string>(page, 's.mode')).toBe('weather');
  await tapItem(page, 'weather.2', 'PageScene');
  await expect.poll(() => scene<number | null>(page, 's.m.weather')).toBe(2);
  await tapItem(page, 'write', 'PageScene');
  const field = page.getByTestId('field-page');
  await expect(field).toBeFocused();
  await field.fill(FIRST);
  await tapItem(page, 'done', 'PageScene');
  await expect.poll(() => scene<string>(page, 's.mode')).toBe('finished');
  await expect(field).toHaveCount(0);
  expect((await save(page)).xp).toBe(start.xp + JOURNAL_XP);
  await tapItem(page, 'leave', 'PageScene');

  // Listed under tonight and in the list, with its first line.
  const after = await listed(page);
  expect(after).toMatchObject({ empty: false, written: true });
  expect(after.rows).toHaveLength(1);
  expect(after.rows[0]).toMatchObject({ day: DAY, weather: 2 });
  expect(FIRST.startsWith(after.rows[0]!.line.replace(/\.{3}$/, '').trimEnd())).toBe(true);
  expect(after.rows[0]!.line.length).toBeGreaterThan(10);

  await reload(page);
  await tapItem(page, 'journal', 'TitleScene');
  expect((await listed(page)).rows).toEqual(after.rows);

  // EDIT: a page that exists opens to be read first.
  await tapItem(page, 'tonight', 'JournalScene');
  await waitForScene(page, 'PageScene');
  await expect.poll(() => scene<string>(page, 's.mode')).toBe('read');
  expect(await scene<string>(page, 's.m.text')).toBe(FIRST);
  await tapItem(page, 'edit', 'PageScene');
  await expect(field).toHaveValue(FIRST);
  await field.fill(SECOND);
  await tapItem(page, 'done', 'PageScene');
  await tapItem(page, 'leave', 'PageScene');
  const edited = await listed(page);
  expect(edited.rows).toHaveLength(1);
  expect(SECOND.startsWith(edited.rows[0]!.line.replace(/\.{3}$/, '').trimEnd())).toBe(true);
  // A page earns once a night.
  expect((await save(page)).xp).toBe(start.xp + JOURNAL_XP);

  await reload(page);
  await tapItem(page, 'journal', 'TitleScene');
  expect((await listed(page)).rows).toEqual(edited.rows);

  // DELETE, from the night's cell on the strip: it asks once, and KEEP keeps it.
  expect(await itemIds(page)).toContain(`night.${DAY}`);
  await tapItem(page, `night.${DAY}`, 'JournalScene');
  await waitForScene(page, 'PageScene');
  await tapItem(page, 'ask', 'PageScene');
  await tapItem(page, 'keep', 'PageScene');
  await expect.poll(() => hasItem(page, 'ask')).toBe(true);
  await tapItem(page, 'ask', 'PageScene');
  await tapItem(page, 'delete', 'PageScene');
  expect(await listed(page)).toMatchObject({ empty: true, written: false, rows: [] });

  await reload(page);
  await tapItem(page, 'journal', 'TitleScene');
  expect((await listed(page)).empty).toBe(true);
  expect(errors).toEqual([]);
});
