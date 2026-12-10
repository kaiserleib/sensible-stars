// The checks every player-facing string must pass (docs/design.md → "Vesper's rules"),
// shared by tests/content-rules.test.ts so a content ticket sees its failures by table.
// No Vitest imports here: `problems()` returns strings, the test asserts on them.
import {
  BANNED,
  BANNED_MOVES,
  LIMITS,
  NAME_PROBE,
  NATAL_PROBE,
  NOT_BANNED,
  type LimitId,
} from '../src/content/limits';
import { fill, wrapText } from '../src/gfx/wrap';

/**
 * While the content tickets are in flight, a string that starts with `STUB` is skipped.
 * The integration ticket turns this off: after that a `STUB` anywhere fails.
 */
export const BUILDING = true;

export interface TextEntry {
  /** Where it lives: `INNER.moon.capricorn.tradition`. */
  path: string;
  text: string;
  limit: LimitId;
  /** The unhelpful pools: allowed to name a big move. */
  unhelpful?: boolean;
}

const NOT_BANNED_RE = new RegExp(NOT_BANNED.join('|'), 'g');

const PROBES = { name: NAME_PROBE, natal: NATAL_PROBE };
const PRINTABLE = /^[\x20-\x7e]*$/;

export function isStub(text: string): boolean {
  return text.startsWith('STUB');
}

/** What is wrong with one string; empty when it is fine. */
export function problems(e: TextEntry, building = BUILDING): string[] {
  if (isStub(e.text)) return building ? [] : [`${e.path}: still a STUB`];
  const out: string[] = [];
  if (e.text.trim().length === 0) out.push(`${e.path}: empty`);
  if (!PRINTABLE.test(e.text)) out.push(`${e.path}: not printable ASCII: "${e.text}"`);
  const limit = LIMITS[e.limit];
  const rows = wrapText(fill(e.text, PROBES), limit.width).length;
  if (rows > limit.lines) {
    out.push(`${e.path}: ${rows} lines, ${e.limit} allows ${limit.lines}: "${e.text}"`);
  }
  const lower = e.text.toLowerCase().replace(NOT_BANNED_RE, '');
  for (const word of BANNED) {
    if (lower.includes(word)) out.push(`${e.path}: banned "${word}": "${e.text}"`);
  }
  if (!e.unhelpful) {
    for (const word of BANNED_MOVES) {
      if (lower.includes(word)) out.push(`${e.path}: big move "${word}": "${e.text}"`);
    }
  }
  return out;
}

/** Every problem in a table's entries. */
export function check(entries: readonly TextEntry[], building = BUILDING): string[] {
  return entries.flatMap((e) => problems(e, building));
}

/** Entries for the named string fields of `obj` (missing optional fields are skipped). */
export function fields(
  path: string,
  obj: object,
  limits: Readonly<Record<string, LimitId>>,
): TextEntry[] {
  const rec = obj as Record<string, unknown>;
  const out: TextEntry[] = [];
  for (const [key, limit] of Object.entries(limits)) {
    const text = rec[key];
    if (typeof text === 'string') out.push({ path: `${path}.${key}`, text, limit });
  }
  return out;
}

/** Entries for a list of strings. */
export function each(
  path: string,
  list: readonly string[],
  limit: LimitId,
  unhelpful = false,
): TextEntry[] {
  return list.map((text, i) => ({ path: `${path}[${i}]`, text, limit, unhelpful }));
}
