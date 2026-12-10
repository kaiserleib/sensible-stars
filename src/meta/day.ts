/** Local calendar day as an integer: days since the epoch in the device's time zone. */
export function dayNumber(date: Date = new Date()): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

/** The instant of 12:00 local time on a day number, ms since the epoch. */
export function noonMs(day: number): number {
  return new Date(1970, 0, 1 + day, 12, 0, 0, 0).getTime();
}

let override: number | null = null;

/** `?day=N`: every `today()` answers N from now on. null goes back to the clock. */
export function setDayOverride(day: number | null): void {
  override = day;
}

/** Today's day number: what the app passes to the sim, the streak and the daily sky. */
export function today(): number {
  return override ?? dayNumber();
}
