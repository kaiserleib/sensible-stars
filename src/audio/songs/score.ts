/**
 * Song-authoring helper for slow tunes. Writes a step string from tokens that carry
 * their own length: `F#5*3` is a note held for three units, `.*2` two units of rest,
 * and a bare token lasts one unit. `|` bar lines pass through, so a test can count
 * every bar.
 */
export function score(stepsPerUnit: number, src: string): string {
  return src
    .split('|')
    .map((bar) =>
      bar
        .trim()
        .split(/\s+/)
        .map((tok) => {
          const [head, n = '1'] = tok.split('*');
          const steps = Number(n) * stepsPerUnit;
          if (!head || !Number.isInteger(steps) || steps < 1) {
            throw new Error(`bad score token "${tok}"`);
          }
          const fill = head === '.' ? '.' : '-';
          return [head, ...new Array<string>(steps - 1).fill(fill)].join(' ');
        })
        .join(' '),
    )
    .join(' | ');
}

/** A soft tick on beat one of each bar and nothing else. */
export function ticks(bars: number, stepsPerBar: number): string {
  const bar = ['h', ...new Array<string>(stepsPerBar - 1).fill('.')].join(' ');
  return new Array<string>(bars).fill(bar).join(' | ');
}
