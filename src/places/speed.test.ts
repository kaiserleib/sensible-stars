import { expect, it } from 'vitest';
import { searchCities } from './index';

// Its own file, so this really is the first search: Vitest gives each file fresh modules.
// The bounds are loose on purpose: this runs beside a hundred other test files and on CI.
// Alone it measures about 10 ms and 0.1 ms; the phone-side budget is checked in e2e.
it('parses the table quickly, then searches much faster', () => {
  const t0 = performance.now();
  const first = searchCities('san');
  const firstMs = performance.now() - t0;
  expect(first).toHaveLength(6);
  expect(firstMs).toBeLessThan(400);

  const queries = ['sa', 'new', 'hel', 'lo', 'st', 'ch', 'ma', 'port', 'zz', 'san francisco'];
  let worst = 0;
  for (let round = 0; round < 20; round++) {
    for (const q of queries) {
      const t = performance.now();
      searchCities(q);
      worst = Math.max(worst, performance.now() - t);
    }
  }
  expect(worst).toBeLessThan(50);
});
