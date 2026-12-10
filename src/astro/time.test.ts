import { describe, expect, it } from 'vitest';
import { utcOf } from './time';
import type { Birth, Place } from './types';

const denver: Place = {
  name: 'Denver, CO',
  lat: 39.74,
  lon: -104.99,
  tz: 'America/Denver',
  offsetMin: 0,
};
const at = (y: number, mo: number, d: number, minute: number | null, place = denver): string =>
  new Date(utcOf({ year: y, month: mo, day: d, minute, place } satisfies Birth)).toISOString();

describe('utcOf', () => {
  it('honours daylight saving as it was', () => {
    expect(at(1980, 7, 4, 720)).toBe('1980-07-04T18:00:00.000Z');
    expect(at(1980, 1, 4, 720)).toBe('1980-01-04T19:00:00.000Z');
  });

  it('war time: Denver was on daylight time all through 1943', () => {
    expect(at(1943, 1, 15, 720)).toBe('1943-01-15T18:00:00.000Z');
  });

  it('a skipped hour moves forward an hour', () => {
    // 27 April 1980: 02:00 MST became 03:00 MDT. 02:30 never happened; 03:30 MDT did.
    expect(at(1980, 4, 27, 150)).toBe('1980-04-27T09:30:00.000Z');
    expect(at(1980, 4, 27, 210)).toBe('1980-04-27T09:30:00.000Z');
    expect(at(1980, 4, 27, 119)).toBe('1980-04-27T08:59:00.000Z');
  });

  it('an ambiguous hour takes the earlier instant', () => {
    // 26 October 1980: 02:00 MDT became 01:00 MST, so 01:30 happened twice.
    expect(at(1980, 10, 26, 90)).toBe('1980-10-26T07:30:00.000Z');
    expect(at(1980, 10, 26, 120)).toBe('1980-10-26T09:00:00.000Z');
  });

  it('a zone east of Greenwich and south of the equator', () => {
    expect(at(1995, 1, 10, 0, { ...denver, tz: 'Australia/Sydney' })).toBe(
      '1995-01-09T13:00:00.000Z',
    );
    expect(at(1995, 7, 10, 0, { ...denver, tz: 'Australia/Sydney' })).toBe(
      '1995-07-09T14:00:00.000Z',
    );
  });

  it('a fixed offset when there is no zone, and when the zone is not one the device knows', () => {
    const fixed = { ...denver, tz: null, offsetMin: 330 };
    expect(at(1970, 3, 1, 720, fixed)).toBe('1970-03-01T06:30:00.000Z');
    expect(at(1970, 3, 1, 720, { ...fixed, tz: 'Nowhere/Nothing' })).toBe(
      '1970-03-01T06:30:00.000Z',
    );
  });

  it('an unknown time is noon local', () => {
    expect(at(1980, 7, 4, null)).toBe(at(1980, 7, 4, 720));
  });
});
