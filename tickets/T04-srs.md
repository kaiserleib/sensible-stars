# T04 — The scheduler
Status: todo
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
- [ ] Every function above is exported and tested
- [ ] No import from the DOM or from other feature folders
- [ ] build, test, lint pass; committed

## Out of scope
Which items exist (T18). The director that calls these (T27).

## Contracts touched
Reads `src/sim/types.ts`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
