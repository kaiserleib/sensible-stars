import { afterEach, describe, expect, it } from 'vitest';
import {
  createDefaultSave,
  getSave,
  isOnboarded,
  resetSaveForTests,
  SAVE_KEY,
  useMemorySave,
} from '../meta';
import {
  listPages,
  pageCount,
  pageFor,
  resetJournalForTests,
  useMemoryJournal,
} from '../meta/journalStore';
import { platform } from '../platform';
import { debugJournal, debugSave } from '../ui/debugSaves';
import { startOver } from './startOver';
import { titleRoute } from './titleModel';

const DAY = 20800;

afterEach(() => {
  resetSaveForTests();
  resetJournalForTests();
});

describe('START OVER', () => {
  it('leaves a first launch: no player, no progress, no settings, no first run', async () => {
    useMemorySave(debugSave('all', DAY));
    useMemoryJournal(debugJournal('all', DAY));
    expect(getSave().people).toHaveLength(3);
    expect(isOnboarded()).toBe(true);

    await startOver();
    expect(getSave()).toEqual(createDefaultSave());
    expect(isOnboarded()).toBe(false);
    expect(titleRoute(isOnboarded(), getSave().firstRun.step === 'done')).toBe('onboarding');
  });

  it('clears the journal, which is stored apart from the save', async () => {
    useMemorySave(debugSave('all', DAY));
    useMemoryJournal(debugJournal('all', DAY));
    expect(pageCount()).toBe(6);
    expect(pageFor(DAY - 1)).not.toBeNull();

    await startOver();
    expect(pageCount()).toBe(0);
    expect(pageFor(DAY - 1)).toBeNull();
    expect(await listPages()).toEqual([]);
  });

  it('never touches what is stored when the save is a throwaway one', async () => {
    useMemorySave(debugSave('mid', DAY));
    useMemoryJournal(debugJournal('mid', DAY));
    await startOver();
    expect(await platform.storage.get(SAVE_KEY)).toBeNull();
  });
});
