# T04 — The scheduler
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18, T27

## Goal
The pure spaced-repetition functions: how an item's memory changes on a teach card and an answer, which item to draw next, and the queue that brings a miss back a few cards later.

## Owns
- `src/game/srs/**`

Everything else is read-only.

## Read first
- `docs/design.md` → "Spaced repetition" and "The run: a reading"
- `src/content/srs.ts`, `src/sim/types.ts` (`Memory`, `ItemMem`, `ItemMove`)
- `../spotter-school/src/game/srs/index.ts` and its test: port from it. The difference: items here are string ids and `Memory` is a map with missing = new.

## Requirements
1. Keep the stub's exports: `memOf(m, item)` (a copy of the entry or the zero entry), `applyTeach(m, item, today) → ItemMove | null` (0 → 1 due today; no change and null if already ≥ 1), `applyGrade(m, item, right, today) → ItemMove`, `isDue(m, item, today)` (strength ≥ 1 and due ≤ today), `isNew`, `dueItems(m, items, today)`, `histogram(m, items) → number[6]`, `averageStrength(m, items)`.
2. `drawItem(m, pool, asked, today, rng, opts?)`: weighted draw per the design (`weightNew`, `weightSeen` for strength ≥ 1 not yet answered right in this reading, `weightDue`, `weightNotDue`; `repeatFactor` if in `asked`); `opts.help` multiplies items at strength ≥ `helpMinStrength` by `helpFactor`; `opts.exclude` (the item just asked) is never drawn unless it is the only one. `asked` is a `Map<string, number>` of times asked this reading, with `rightThisReading` a `Set<string>`; define a small `Asked` type and helpers (`createAsked`, `noteAsked`).
3. The requeue queue: `createQueue()`, `requeue(q, item, atCard, rng)` (due `requeueMin`..`requeueMax` cards later; an item already queued is not queued twice), `dueRequeue(q, card) → string | null` (the oldest that has come due, removed), `clearQueue`.
4. All randomness through the `rng` argument. No allocation concerns here: clarity first.

## Tests
Port the sibling's tests and adapt: every strength transition and due date; wrong → 1 and due today; a missing item behaves as new; draw weights measured over 20,000 draws within 10%; `repeatFactor`, `help` and `exclude`; requeue timing bounds and no duplicates; determinism for a seed.

## Acceptance criteria
- [x] Every function above is exported and tested
- [x] No import from the DOM or from other feature folders
- [x] build, test, lint pass; committed

## Out of scope
Which items exist (T18). The director that calls these (T27).

## Contracts touched
Reads `src/sim/types.ts`.

## Contract changes
None. Every export of the stub keeps its name and signature; `tests/wave0.test.ts` passes unchanged. Added: `weightOf(m, item, asked, today, help?)`, exported so that T27 and the tests can read one item's draw weight.

## Notes
- **`weightSeen` is for strength exactly 1, not "strength ≥ 1".** Requirement 2 says `weightSeen` applies to "strength ≥ 1 not yet answered right in this reading". Read literally, every item that is not new would weigh 10 until it is answered right in the reading: a mastered item not due for three weeks would be drawn more often than a new one (8), and `weightDue` would almost never apply (an item answered right in a reading is nearly always not due afterwards). I read the design's "seen" as the strength name SEEN (1): just taught, or just missed. So: strength 0 → `weightNew`; strength 1 and not yet right in this reading → `weightSeen`; otherwise `weightDue` or `weightNotDue` by the due day. `../book-smart-blackjack` does the same. If the literal reading was meant, it is a one-line change in `weightOf` (`s === SEEN` → `s >= SEEN`) and two tests.
- **`Asked` keeps the stub's field names**, `counts` and `right` (the ticket calls the set `rightThisReading`), since the wave notes say the stub's exports win.
- **Not ported from the sibling: "right again before it was due stays where it is".** The design here says right is always +1, and the wave-0 test expects it, so a right answer always moves up. In a lesson this means an item taught and answered right twice on one day reaches strength 3. T34 may want to look at that when balancing.
- `applyTeach` does not count as an answer (`seen` stays 0). `isNew` is strength 0, so a taught item is no longer new.
- `drawItem` spends exactly one rng value for any pool that is not empty, and none for an empty one. `requeue` spends none when the item is already queued.
- `dueRequeue` returns the longest-queued item that has come due (queue order), not the one with the smallest `at`.
- `histogram` clamps a strength outside 0..5 into the nearest bucket, so a damaged save cannot make it throw.
- The weight tests draw 20,000 times with a fixed seed and check each share within 10%. The not-due share uses two not-due items, since one alone is 1 part in 25 and too noisy for 10%.
- No dev server, browser or e2e was needed: nothing here is visual.
