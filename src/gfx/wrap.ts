import { measure, type FontId } from './font';

/**
 * Greedy word wrap by pixel width. Returns the rows; an explicit `\n` always breaks.
 * A single word wider than `width` gets a row to itself (it is never split).
 */
export function wrapText(text: string, width: number, font: FontId = 'ui'): string[] {
  const rows: string[] = [];
  for (const para of text.split('\n')) {
    let row = '';
    for (const word of para.split(/\s+/)) {
      if (word.length === 0) continue;
      const next = row.length > 0 ? row + ' ' + word : word;
      if (row.length > 0 && measure(next, font) > width) {
        rows.push(row);
        row = word;
      } else {
        row = next;
      }
    }
    rows.push(row);
  }
  return rows;
}

/** Replaces each `{key}` that `vars` has. Unknown placeholders are left as they are. */
export function fill(text: string, vars: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.hasOwn(vars, key) ? String(vars[key]) : whole,
  );
}
