import { afterEach, describe, expect, it } from 'vitest';
import { dayNumber, noonMs, setDayOverride, today } from './day';

afterEach(() => setDayOverride(null));

describe('day numbers', () => {
  it('counts local calendar days', () => {
    const d = dayNumber(new Date(2026, 11, 10, 9, 30));
    expect(dayNumber(new Date(2026, 11, 10, 23, 59))).toBe(d);
    expect(dayNumber(new Date(2026, 11, 11, 0, 0))).toBe(d + 1);
  });

  it('noonMs is 12:00 local on that day', () => {
    const d = dayNumber(new Date(2026, 5, 21, 3, 0));
    const noon = new Date(noonMs(d));
    expect(noon.getHours()).toBe(12);
    expect(noon.getDate()).toBe(21);
    expect(dayNumber(noon)).toBe(d);
  });

  it('today() follows the clock unless overridden', () => {
    expect(today()).toBe(dayNumber());
    setDayOverride(12345);
    expect(today()).toBe(12345);
  });
});
