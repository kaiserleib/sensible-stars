import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { platform, setPlatform } from '../platform';
import type { Lifecycle, StorageAdapter } from '../platform/platform';
import { MemoryStorage } from '../platform/web/storage';
import { setDayOverride } from './day';
import { JOURNAL_ERRORS, JOURNAL_INDEX_KEY, type JournalPage } from './journal';
import {
  JournalStore,
  clearJournal,
  deletePage,
  flushJournal,
  lastJournalError,
  listPages,
  loadJournal,
  loadPage,
  onJournalChange,
  pageCount,
  pageFor,
  recentPages,
  resetJournalForTests,
  savePage,
  useMemoryJournal,
} from './journalStore';
import { SAVE_DEBOUNCE_MS } from './save';

const day = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / 86_400_000;
const NOV_30 = day(2026, 11, 30);
const DEC_1 = day(2026, 12, 1);
const DEC_10 = day(2026, 12, 10);
const JAN_2 = day(2027, 1, 2);

function page(d: number, text: string, extra: Partial<JournalPage> = {}): JournalPage {
  return { day: d, weather: 1, promptId: 'phase.new.0', text, updated: 1000, ...extra };
}

// Drains the write chain's microtasks (setTimeout is faked in these tests).
async function drain(): Promise<void> {
  for (let i = 0; i < 50; i++) await Promise.resolve();
}

/** Memory storage that counts what it is asked, and can be told to refuse writes. */
class SpyStorage extends MemoryStorage {
  sets: string[] = [];
  removes: string[] = [];
  gets: string[] = [];
  full = false;

  override async get(key: string): Promise<string | null> {
    this.gets.push(key);
    return super.get(key);
  }

  override async set(key: string, value: string): Promise<void> {
    if (this.full) throw new Error('QuotaExceededError');
    this.sets.push(key);
    return super.set(key, value);
  }

  override async remove(key: string): Promise<void> {
    this.removes.push(key);
    return super.remove(key);
  }

  touched(): string[] {
    return [...new Set([...this.sets, ...this.removes])].sort();
  }

  forget(): void {
    this.sets = [];
    this.removes = [];
    this.gets = [];
  }
}

function fakeLifecycle(): Lifecycle & { pause(): void } {
  const cbs = new Set<() => void>();
  return {
    pause: () => cbs.forEach((cb) => cb()),
    onPause(cb) {
      cbs.add(cb);
      return () => cbs.delete(cb);
    },
    onResume: () => () => {},
  };
}

async function opened(storage: StorageAdapter, today = DEC_10): Promise<JournalStore> {
  const store = new JournalStore(storage);
  await store.load(today);
  return store;
}

function stored(mem: MemoryStorage, key: string): unknown {
  const raw = mem.data.get(key);
  return raw === undefined ? undefined : JSON.parse(raw);
}

describe('JournalStore', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => vi.useRealTimers());

  it('opens an empty journal without writing', async () => {
    const mem = new SpyStorage();
    const store = await opened(mem);
    expect(store.pageFor(DEC_10)).toBeNull();
    expect(store.pageCount()).toBe(0);
    expect(await store.listPages()).toEqual([]);
    expect(mem.data.size).toBe(0);
    expect(mem.touched()).toEqual([]);
    expect(store.pending).toBe(false);
    expect(store.lastError).toBeNull();
  });

  it('reads back a saved and flushed page in a new store', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    expect(a.savePage(page(DEC_10, 'A quiet day.'))).toEqual(page(DEC_10, 'A quiet day.'));
    await a.flush();

    const b = await opened(mem);
    expect(b.pageFor(DEC_10)).toEqual(page(DEC_10, 'A quiet day.'));
    expect(b.pageCount()).toBe(1);
  });

  it('touches exactly one month key and the index when a page is written', async () => {
    const mem = new SpyStorage();
    const a = await opened(mem);
    a.savePage(page(NOV_30, 'November.'));
    a.savePage(page(JAN_2, 'January.'));
    await a.flush();
    mem.forget();

    a.savePage(page(DEC_10, 'December.'));
    await a.flush();
    expect(mem.touched()).toEqual(['journal.2026-12', JOURNAL_INDEX_KEY]);

    // A second page in a month already listed still changes that month's count.
    mem.forget();
    a.savePage(page(DEC_1, 'Also December.'));
    await a.flush();
    expect(mem.touched()).toEqual(['journal.2026-12', JOURNAL_INDEX_KEY]);

    // Rewriting a page leaves the index and every other month alone.
    mem.forget();
    a.savePage(page(DEC_10, 'December, again.'));
    await a.flush();
    expect(mem.touched()).toEqual(['journal.2026-12']);
  });

  it('files pages under their months and keeps the index true', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    a.savePage(page(NOV_30, 'n'));
    a.savePage(page(DEC_1, 'd1'));
    a.savePage(page(DEC_10, 'd10'));
    a.savePage(page(JAN_2, 'j'));
    await a.flush();

    expect([...mem.data.keys()].sort()).toEqual([
      'journal.2026-11',
      'journal.2026-12',
      'journal.2027-01',
      JOURNAL_INDEX_KEY,
    ]);
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_1, 'd1'), page(DEC_10, 'd10')]);
    expect(stored(mem, 'journal.2026-11')).toEqual([page(NOV_30, 'n')]);
    expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({
      v: 1,
      months: { '2026-11': 1, '2026-12': 2, '2027-01': 1 },
    });

    a.deletePage(NOV_30);
    await a.flush();
    expect(mem.data.has('journal.2026-11')).toBe(false);
    expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({
      v: 1,
      months: { '2026-12': 2, '2027-01': 1 },
    });
  });

  it('replaces a page for the same day', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    a.savePage(page(DEC_10, 'First go.'));
    a.savePage(page(DEC_10, 'Second go.', { weather: 4, updated: 2000 }));
    await a.flush();
    expect(a.pageCount()).toBe(1);
    expect(stored(mem, 'journal.2026-12')).toEqual([
      page(DEC_10, 'Second go.', { weather: 4, updated: 2000 }),
    ]);
  });

  it('stamps the time when a page comes without one', async () => {
    const a = await opened(new MemoryStorage());
    const before = Date.now();
    const kept = a.savePage({ day: DEC_10, weather: null, promptId: '', text: 'x' });
    expect(kept?.updated).toBeGreaterThanOrEqual(before);
  });

  it('deletes a page, and a blank text deletes too', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    a.savePage(page(DEC_1, 'one'));
    a.savePage(page(DEC_10, 'two'));
    await a.flush();

    a.deletePage(DEC_1);
    expect(a.pageFor(DEC_1)).toBeNull();
    expect(a.savePage(page(DEC_10, '   \n'))).toBeNull();
    expect(a.pageFor(DEC_10)).toBeNull();
    await a.flush();
    expect(mem.data.size).toBe(0);

    const b = await opened(mem);
    expect(await b.listPages()).toEqual([]);
  });

  it('does nothing for a page that never existed or a day that is not one', async () => {
    const mem = new SpyStorage();
    const a = await opened(mem);
    a.deletePage(DEC_1);
    a.deletePage(NaN);
    a.deletePage(-4);
    expect(a.savePage(page(1e12, 'x'))).toBeNull();
    expect(a.savePage(page(1.5, 'x'))).toBeNull();
    expect(a.pageFor(NaN)).toBeNull();
    expect(await a.loadPage(1e12)).toBeNull();
    await a.flush();
    expect(a.pending).toBe(false);
    expect(mem.touched()).toEqual([]);
  });

  it('reads other months only when asked', async () => {
    const mem = new SpyStorage();
    const a = await opened(mem);
    a.savePage(page(NOV_30, 'n'));
    a.savePage(page(DEC_10, 'd'));
    await a.flush();
    mem.forget();

    const b = await opened(mem);
    expect(mem.gets.sort()).toEqual(['journal.2026-12', JOURNAL_INDEX_KEY]);
    expect(b.pageFor(DEC_10)?.text).toBe('d');
    expect(b.pageFor(NOV_30)).toBeNull();
    expect(b.pageCount()).toBe(2);
    expect((await b.loadPage(NOV_30))?.text).toBe('n');
    expect(b.pageFor(NOV_30)?.text).toBe('n');
    expect(mem.touched()).toEqual([]);
  });

  it('lists every page newest first across months', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    for (const d of [DEC_1, JAN_2, NOV_30, DEC_10]) a.savePage(page(d, `day ${d}`));
    await a.flush();

    const b = await opened(mem);
    expect((await b.listPages()).map((p) => p.day)).toEqual([JAN_2, DEC_10, DEC_1, NOV_30]);
    expect(b.pageCount()).toBe(4);
  });

  it('gives the pages in a span of days, reading only the months it crosses', async () => {
    const mem = new SpyStorage();
    const a = await opened(mem);
    for (const d of [day(2026, 10, 5), NOV_30, DEC_1, DEC_10, JAN_2]) a.savePage(page(d, 'x'));
    await a.flush();

    const b = await opened(mem);
    mem.forget();
    const recent = await b.recentPages(DEC_10 - 27, DEC_10);
    expect(recent.map((p) => p.day)).toEqual([DEC_10, DEC_1, NOV_30]);
    expect(mem.gets).toEqual(['journal.2026-11']);
    expect(await b.recentPages(DEC_10, DEC_1)).toEqual([]);
    expect(await b.recentPages(NaN, DEC_1)).toEqual([]);
    expect((await b.recentPages(DEC_1, DEC_1)).map((p) => p.day)).toEqual([DEC_1]);
  });

  it('keeps a page written to a month that has not been read yet', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    a.savePage(page(NOV_30, 'kept'));
    a.savePage(page(NOV_30 - 1, 'also kept'));
    await a.flush();

    const b = await opened(mem);
    b.savePage(page(NOV_30, 'rewritten'));
    expect(b.pageFor(NOV_30)?.text).toBe('rewritten');
    await b.flush();
    expect(stored(mem, 'journal.2026-11')).toEqual([
      page(NOV_30 - 1, 'also kept'),
      page(NOV_30, 'rewritten'),
    ]);
  });

  it('keeps pages written before the journal is opened', async () => {
    const mem = new MemoryStorage();
    await mem.set('journal.2026-12', JSON.stringify([page(DEC_1, 'old')]));
    await mem.set(JOURNAL_INDEX_KEY, JSON.stringify({ v: 1, months: { '2026-12': 1 } }));
    const a = new JournalStore(mem);
    a.savePage(page(DEC_10, 'early'));
    await a.flush();
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_1, 'old'), page(DEC_10, 'early')]);
  });

  it('removes every journal key on clear', async () => {
    const mem = new MemoryStorage();
    await mem.set('sensible-stars.save', '{}');
    await mem.set('journal.2026-10', 'not json');
    await mem.set(
      JOURNAL_INDEX_KEY,
      JSON.stringify({ v: 1, months: { '2026-10': 1, '2026-11': 1 } }),
    );
    await mem.set('journal.2026-11', JSON.stringify([page(NOV_30, 'n')]));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const a = await opened(mem);
    a.savePage(page(DEC_10, 'd'));
    a.savePage(page(JAN_2, 'j'));
    await a.flush();
    await a.listPages();
    expect(mem.data.has('journal.2026-10.corrupt')).toBe(true);
    a.savePage(page(DEC_1, 'not flushed'));

    await a.clear();
    warn.mockRestore();
    expect([...mem.data.keys()]).toEqual(['sensible-stars.save']);
    expect(a.pageCount()).toBe(0);
    expect(a.pageFor(DEC_10)).toBeNull();
    expect(a.pending).toBe(false);
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS * 2);
    await drain();
    expect([...mem.data.keys()]).toEqual(['sensible-stars.save']);

    // And it can be written in again.
    a.savePage(page(DEC_10, 'fresh'));
    await a.flush();
    expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({ v: 1, months: { '2026-12': 1 } });
  });

  it('clears a journal it never opened', async () => {
    const mem = new MemoryStorage();
    const a = await opened(mem);
    a.savePage(page(NOV_30, 'n'));
    a.savePage(page(DEC_10, 'd'));
    await a.flush();
    await new JournalStore(mem).clear();
    expect(mem.data.size).toBe(0);
  });

  it('backs up a corrupt month and treats it as empty', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const bad of ['{{{ not json', '{"pages":1}', '"text"', 'null']) {
      const mem = new MemoryStorage();
      await mem.set('journal.2026-12', bad);
      await mem.set('journal.2026-11', JSON.stringify([page(NOV_30, 'fine')]));
      await mem.set(
        JOURNAL_INDEX_KEY,
        JSON.stringify({ v: 1, months: { '2026-11': 1, '2026-12': 3 } }),
      );
      const a = new JournalStore(mem);
      await expect(a.load(DEC_10)).resolves.toBeUndefined();
      expect(a.pageFor(DEC_10)).toBeNull();
      expect(mem.data.get('journal.2026-12.corrupt')).toBe(bad);
      expect(a.recovered).toEqual(['journal.2026-12']);
      expect((await a.listPages()).map((p) => p.text)).toEqual(['fine']);

      a.savePage(page(DEC_10, 'new'));
      await a.flush();
      expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'new')]);
      expect(mem.data.get('journal.2026-12.corrupt')).toBe(bad);
      expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({
        v: 1,
        months: { '2026-11': 1, '2026-12': 1 },
      });
    }
    warn.mockRestore();
  });

  it('drops malformed, misfiled and doubled pages inside a readable month', async () => {
    const mem = new MemoryStorage();
    await mem.set(
      'journal.2026-12',
      JSON.stringify([
        page(DEC_1, 'first'),
        null,
        { day: 'x', text: 'bad' },
        page(NOV_30, 'wrong month'),
        page(DEC_1, 'second'),
        page(DEC_10, ''),
      ]),
    );
    const a = await opened(mem);
    expect((await a.listPages()).map((p) => p.text)).toEqual(['second']);
    expect(a.recovered).toEqual([]);
  });

  it('finds the months again when the index is unreadable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mem = new MemoryStorage();
    await mem.set('journal.2026-11', JSON.stringify([page(NOV_30, 'n')]));
    await mem.set('journal.2025-03', JSON.stringify([page(day(2025, 3, 3), 'm')]));
    await mem.set(JOURNAL_INDEX_KEY, '[[[');
    const a = await opened(mem);
    expect(a.pageCount()).toBe(2);
    expect((await a.listPages()).map((p) => p.text)).toEqual(['n', 'm']);
    await a.flush();
    expect(mem.data.get(`${JOURNAL_INDEX_KEY}.corrupt`)).toBe('[[[');
    expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({
      v: 1,
      months: { '2025-03': 1, '2026-11': 1 },
    });
    warn.mockRestore();
  });

  it('lists this month again when the index missed it', async () => {
    const mem = new MemoryStorage();
    await mem.set('journal.2026-12', JSON.stringify([page(DEC_1, 'unlisted')]));
    const a = await opened(mem);
    expect(a.pageCount()).toBe(1);
    await a.flush();
    expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({ v: 1, months: { '2026-12': 1 } });
  });

  it('reports a refused write, keeps the page, and saves it once there is room', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mem = new SpyStorage();
    const a = await opened(mem);
    a.savePage(page(DEC_1, 'stored'));
    await a.flush();

    mem.full = true;
    a.savePage(page(DEC_10, 'typed while full'));
    await expect(a.flush()).rejects.toThrow('QuotaExceededError');
    expect(a.lastError).toBe(JOURNAL_ERRORS.write);
    expect(a.pageFor(DEC_10)?.text).toBe('typed while full');
    expect(a.pending).toBe(true);
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_1, 'stored')]);

    // The debounced path fails quietly: no unhandled rejection, still in memory.
    a.savePage(page(DEC_10, 'typed some more'));
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS);
    await drain();
    expect(warn).toHaveBeenCalled();
    expect(a.lastError).toBe(JOURNAL_ERRORS.write);
    await expect(a.flush()).rejects.toThrow();

    mem.full = false;
    await expect(a.flush()).resolves.toBeUndefined();
    expect(a.lastError).toBeNull();
    expect(a.pending).toBe(false);
    expect(stored(mem, 'journal.2026-12')).toEqual([
      page(DEC_1, 'stored'),
      page(DEC_10, 'typed some more'),
    ]);
    expect(stored(mem, JOURNAL_INDEX_KEY)).toEqual({ v: 1, months: { '2026-12': 2 } });
    warn.mockRestore();
  });

  it('treats storage that fell back to memory as a failed write', async () => {
    const mem = Object.assign(new MemoryStorage(), { volatile: false });
    const a = await opened(mem);
    a.savePage(page(DEC_10, 'x'));
    mem.volatile = true;
    await expect(a.flush()).rejects.toThrow();
    expect(a.lastError).toBe(JOURNAL_ERRORS.write);
    expect(a.pending).toBe(true);
    mem.volatile = false;
    await a.flush();
    expect(a.lastError).toBeNull();
    expect(a.pending).toBe(false);
  });

  it('survives storage that cannot be read, without overwriting what is there', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mem = new MemoryStorage();
    await mem.set('journal.2026-12', JSON.stringify([page(DEC_1, 'old')]));
    await mem.set(JOURNAL_INDEX_KEY, JSON.stringify({ v: 1, months: { '2026-12': 1 } }));
    let broken = true;
    const flaky: StorageAdapter = {
      get: (k) => (broken ? Promise.reject(new Error('read failed')) : mem.get(k)),
      set: (k, v) => mem.set(k, v),
      remove: (k) => mem.remove(k),
    };
    const a = new JournalStore(flaky);
    await expect(a.load(DEC_10)).resolves.toBeUndefined();
    expect(a.lastError).toBe(JOURNAL_ERRORS.read);
    a.savePage(page(DEC_10, 'new'));
    expect(a.pageFor(DEC_10)?.text).toBe('new');
    await expect(a.flush()).rejects.toThrow('read failed');
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_1, 'old')]);

    broken = false;
    await a.flush();
    expect(a.lastError).toBeNull();
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_1, 'old'), page(DEC_10, 'new')]);
    warn.mockRestore();
  });

  it('debounces writes by the same delay as the main save', async () => {
    const mem = new SpyStorage();
    const a = await opened(mem);
    a.savePage(page(DEC_10, 'T'));
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    a.savePage(page(DEC_10, 'To'));
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    await drain();
    expect(mem.data.size).toBe(0);
    expect(a.pending).toBe(true);

    vi.advanceTimersByTime(1);
    await drain();
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'To')]);
    expect(mem.sets.filter((k) => k === 'journal.2026-12')).toHaveLength(1);
    expect(a.pending).toBe(false);
  });

  it('flush writes at once, and only when something is waiting', async () => {
    const mem = new SpyStorage();
    const a = await opened(mem);
    await a.flush();
    expect(mem.touched()).toEqual([]);
    a.savePage(page(DEC_10, 'now'));
    await a.flush();
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'now')]);
    mem.forget();
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS * 2);
    await drain();
    await a.flush();
    expect(mem.touched()).toEqual([]);
  });

  it('writes a page being typed when the app is hidden or the page goes away', async () => {
    const mem = new MemoryStorage();
    const life = fakeLifecycle();
    const a = await opened(mem);
    const off = a.bindLifecycle(life);
    a.savePage(page(DEC_10, 'half a senten'));
    life.pause();
    await drain();
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'half a senten')]);

    off();
    a.savePage(page(DEC_10, 'unbound'));
    life.pause();
    await drain();
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'half a senten')]);
  });

  it('does not land an older page after a newer one on a slow adapter', async () => {
    const mem = new MemoryStorage();
    const slow: StorageAdapter = {
      get: (k) => mem.get(k),
      set: async (k, v) => {
        await new Promise((r) => setTimeout(r, v.includes('older') ? 50 : 5));
        await mem.set(k, v);
      },
      remove: (k) => mem.remove(k),
    };
    const a = await opened(slow);
    a.savePage(page(DEC_10, 'older'));
    const first = a.flush();
    a.savePage(page(DEC_10, 'newer'));
    const second = a.flush();
    for (let i = 0; i < 10; i++) {
      await drain();
      vi.advanceTimersByTime(50);
    }
    await Promise.all([first, second]);
    expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'newer')]);
    expect(a.pending).toBe(false);
  });

  it('tells listeners about loads and changes', async () => {
    const a = new JournalStore(new MemoryStorage());
    const cb = vi.fn();
    const off = a.onChange(cb);
    await a.load(DEC_10);
    expect(cb).toHaveBeenCalledTimes(1);
    a.savePage(page(DEC_10, 'x'));
    a.deletePage(DEC_10);
    a.deletePage(DEC_10);
    expect(cb).toHaveBeenCalledTimes(3);
    off();
    a.savePage(page(DEC_10, 'y'));
    expect(cb).toHaveBeenCalledTimes(3);
  });
});

describe('the app-wide journal', () => {
  beforeEach(() => resetJournalForTests());
  afterEach(() => resetJournalForTests());

  it('works in memory before boot', async () => {
    expect(pageFor(DEC_10)).toBeNull();
    expect(savePage(page(DEC_10, 'x'))?.text).toBe('x');
    expect(pageFor(DEC_10)?.text).toBe('x');
    expect(pageCount()).toBe(1);
    await flushJournal();
    expect(lastJournalError()).toBeNull();
  });

  it('a memory journal holds the pages it is given and ignores loadJournal', async () => {
    const cb = vi.fn();
    onJournalChange(cb);
    useMemoryJournal([page(NOV_30, 'n'), page(DEC_10, 'd'), page(DEC_1, '   ')]);
    expect(cb).toHaveBeenCalledTimes(1);
    await loadJournal();
    expect(cb).toHaveBeenCalledTimes(2);
    expect(pageCount()).toBe(2);
    expect(pageFor(NOV_30)?.text).toBe('n');
    expect((await listPages()).map((p) => p.day)).toEqual([DEC_10, NOV_30]);
    expect((await recentPages(DEC_1, DEC_10)).map((p) => p.day)).toEqual([DEC_10]);
    expect((await loadPage(NOV_30))?.text).toBe('n');

    deletePage(NOV_30);
    savePage(page(JAN_2, 'j'));
    expect(cb).toHaveBeenCalledTimes(4);
    await flushJournal();
    expect((await listPages()).map((p) => p.day)).toEqual([JAN_2, DEC_10]);

    await clearJournal();
    expect(pageCount()).toBe(0);
    expect(await listPages()).toEqual([]);
  });

  it('boots from platform storage, flushes on pause, and reads it back next time', async () => {
    const real = platform;
    const mem = new MemoryStorage();
    const life = fakeLifecycle();
    setPlatform({ ...real, storage: mem, lifecycle: life });
    setDayOverride(DEC_10);
    try {
      await loadJournal();
      savePage(page(DEC_10, 'tonight'));
      life.pause();
      await drain();
      expect(stored(mem, 'journal.2026-12')).toEqual([page(DEC_10, 'tonight')]);

      resetJournalForTests();
      expect(pageFor(DEC_10)).toBeNull();
      await loadJournal();
      expect(pageFor(DEC_10)).toEqual(page(DEC_10, 'tonight'));
      await clearJournal();
      expect(mem.data.size).toBe(0);
    } finally {
      setDayOverride(null);
      setPlatform(real);
    }
  });

  it('listeners survive a swap of journals and can unsubscribe', () => {
    const cb = vi.fn();
    const off = onJournalChange(cb);
    useMemoryJournal();
    savePage(page(DEC_10, 'x'));
    expect(cb).toHaveBeenCalledTimes(2);
    off();
    savePage(page(DEC_10, 'y'));
    expect(cb).toHaveBeenCalledTimes(2);
  });
});
