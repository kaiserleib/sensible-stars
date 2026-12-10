import { describe, expect, it } from 'vitest';
import { measure } from './font';
import { fill, wrapText } from './wrap';

describe('wrapText', () => {
  it('keeps every row within the width', () => {
    const rows = wrapText('You feel safe when things are in order and the list is short.', 100);
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows) expect(measure(row)).toBeLessThanOrEqual(100);
    expect(rows.join(' ')).toBe('You feel safe when things are in order and the list is short.');
  });

  it('breaks on a newline and keeps a long word whole', () => {
    expect(wrapText('one\ntwo', 200)).toEqual(['one', 'two']);
    expect(wrapText('a Supercalifragilistic b', 30)).toEqual(['a', 'Supercalifragilistic', 'b']);
  });

  it('returns one empty row for an empty string', () => {
    expect(wrapText('', 100)).toEqual(['']);
  });
});

describe('fill', () => {
  it('replaces known placeholders only', () => {
    expect(fill('{name} and {other}', { name: 'Sam' })).toBe('Sam and {other}');
  });
});
