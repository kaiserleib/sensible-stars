// Local civil time to UTC, through the device's own time-zone data.
import { DAY_MS } from './math';
import type { Birth } from './types';

const formatters = new Map<string, Intl.DateTimeFormat | null>();

function formatterFor(tz: string): Intl.DateTimeFormat | null {
  let f = formatters.get(tz);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hourCycle: 'h23',
        era: 'short',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      });
    } catch {
      // A zone this device doesn't know: the caller falls back to the fixed offset.
      f = null;
    }
    formatters.set(tz, f);
  }
  return f;
}

/** Milliseconds the zone's clocks are ahead of UTC at an instant. */
function offsetAt(f: Intl.DateTimeFormat, utcMs: number): number {
  // Old zones have offsets with odd seconds (local mean time), never odd milliseconds.
  const whole = Math.floor(utcMs / 1000) * 1000;
  let y = 0;
  let mo = 1;
  let d = 1;
  let h = 0;
  let mi = 0;
  let s = 0;
  let bc = false;
  for (const part of f.formatToParts(whole)) {
    if (part.type === 'year') y = Number(part.value);
    else if (part.type === 'month') mo = Number(part.value);
    else if (part.type === 'day') d = Number(part.value);
    else if (part.type === 'hour') h = Number(part.value) % 24;
    else if (part.type === 'minute') mi = Number(part.value);
    else if (part.type === 'second') s = Number(part.value);
    else if (part.type === 'era') bc = part.value.startsWith('B');
  }
  const wall = new Date(0);
  wall.setUTCFullYear(bc ? 1 - y : y, mo - 1, d);
  wall.setUTCHours(h, mi, s, 0);
  return wall.getTime() - whole;
}

function zonedToUtc(f: Intl.DateTimeFormat, wallMs: number): number {
  // No zone is more than a day from UTC, so these two instants sit either side of the
  // wall time and their offsets are the only two it can have.
  const before = offsetAt(f, wallMs - DAY_MS);
  const after = offsetAt(f, wallMs + DAY_MS);
  const first = wallMs - Math.max(before, after);
  const second = wallMs - Math.min(before, after);
  // Earliest first, so an ambiguous hour (clocks going back) takes the earlier instant.
  if (wallMs - offsetAt(f, first) === first) return first;
  if (wallMs - offsetAt(f, second) === second) return second;
  // Neither reads back as this wall time: the hour was skipped. Using the offset from
  // before the jump lands the same distance past it, which is the wall time moved forward.
  return wallMs - before;
}

/** The wall-clock reading of a birth as if it were UTC. `minute` may run past the day. */
function wallMs(birth: Birth, minute: number): number {
  const wall = new Date(0);
  wall.setUTCFullYear(birth.year, birth.month - 1, birth.day);
  return wall.getTime() + minute * 60_000;
}

/** The UTC instant of `minute` minutes after local midnight on the birth's date. */
export function utcAtLocal(birth: Birth, minute: number): number {
  const wall = wallMs(birth, minute);
  const f = birth.place.tz === null ? null : formatterFor(birth.place.tz);
  if (!f) return wall - birth.place.offsetMin * 60_000;
  return zonedToUtc(f, wall);
}

/** The UTC instant of a birth. An unknown time is 12:00 local. */
export function utcOf(birth: Birth): number {
  return utcAtLocal(birth, birth.minute ?? 720);
}
