import { describe, expect, it } from 'vitest';
import { likelyHasKeyboard, openExternal, shareTextFile } from './external';

const media = (coarse: boolean) => ({
  matchMedia: (q: string) => ({ matches: q === '(pointer: coarse)' && coarse }),
});

describe('likelyHasKeyboard', () => {
  it('is false in the apps and on touch-first browsers', () => {
    expect(likelyHasKeyboard(true, media(false))).toBe(false);
    expect(likelyHasKeyboard(false, media(true))).toBe(false);
  });

  it('is true on a desktop browser, and where it cannot tell', () => {
    expect(likelyHasKeyboard(false, media(false))).toBe(true);
    expect(likelyHasKeyboard(false, {})).toBe(true);
  });
});

describe('openExternal', () => {
  it('opens a new browsing context and survives a refusal', () => {
    const calls: string[][] = [];
    openExternal('https://example.test/p', {
      open: (u: string, t: string, f: string) => calls.push([u, t, f]),
    });
    expect(calls).toEqual([['https://example.test/p', '_blank', 'noopener']]);
    expect(() =>
      openExternal('https://example.test/p', {
        open: () => {
          throw new Error('blocked');
        },
      }),
    ).not.toThrow();
  });
});

describe('shareTextFile', () => {
  it('hands the share sheet one text file with the given name', async () => {
    const seen: File[] = [];
    const g = {
      navigator: {
        canShare: () => true,
        share: (d: { files: File[] }) => {
          seen.push(...d.files);
          return Promise.resolve();
        },
      },
    };
    expect(await shareTextFile('pages.txt', 'one\ntwo', g)).toBe('shared');
    expect(seen.length).toBe(1);
    expect(seen[0]?.name).toBe('pages.txt');
    expect(seen[0]?.type).toBe('text/plain');
    expect(await seen[0]?.text()).toBe('one\ntwo');
  });

  it('tells a closed sheet from a device that cannot share', async () => {
    const rejecting = (name: string) => ({
      navigator: { share: () => Promise.reject(Object.assign(new Error('no'), { name })) },
    });
    expect(await shareTextFile('p.txt', 'x', rejecting('AbortError'))).toBe('cancelled');
    expect(await shareTextFile('p.txt', 'x', rejecting('NotAllowedError'))).toBe('unavailable');
    expect(await shareTextFile('p.txt', 'x', {})).toBe('unavailable');
    const refuses = { navigator: { canShare: () => false, share: () => Promise.resolve() } };
    expect(await shareTextFile('p.txt', 'x', refuses)).toBe('unavailable');
  });

  it("uses the Android shell's own plugin where the web view cannot share", async () => {
    const calls: unknown[][] = [];
    const shell = (available: boolean, fails = false) => ({
      Capacitor: {
        isPluginAvailable: (n: string) => available && n === 'ShareFile',
        nativePromise: (...a: unknown[]) => {
          calls.push(a);
          return fails ? Promise.reject(new Error('no')) : Promise.resolve();
        },
      },
    });
    expect(await shareTextFile('p.txt', 'x', shell(true))).toBe('shared');
    expect(calls).toEqual([['ShareFile', 'share', { name: 'p.txt', text: 'x' }]]);
    expect(await shareTextFile('p.txt', 'x', shell(false))).toBe('unavailable');
    expect(calls.length).toBe(1);
    expect(await shareTextFile('p.txt', 'x', shell(true, true))).toBe('unavailable');
  });
});
