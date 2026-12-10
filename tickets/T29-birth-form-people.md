# T29 — The birth form and the People screen
Status: todo
Wave: 2 · Depends on: T01, T02, T05, T10, T12 · Blocks: T31, T32

## Goal
Where a chart begins: the form that takes a name, a date, a time and a place, and the People screen where the player adds, edits and removes the people in their life.

## Owns
- `src/scenes/BirthFormScene.ts`, `src/scenes/birthFormModel.ts`, `src/scenes/PeopleScene.ts`, `src/scenes/peopleModel.ts` and tests

Everything else is read-only.

## Read first
- `docs/design.md` → "People", "Places", "Screens and flow" (Birth form, People), "Controls", "The chart calculator" (time, unknown birth time, years)
- `docs/art-direction.md` → UI
- `tickets/WAVE2-NOTES.md`: how wave 1's APIs landed
- `src/ui/textField.ts`, `src/ui/stepper.ts`, `src/ui/toggle.ts` (T12), `src/places` (T02), `src/meta` (T05), `src/scenes/flow.ts`
- `../spotter-school/src/scenes/RifleScene.ts`: a sibling's many-field form on this scaffold

## Requirements
1. `birthFormModel.ts`, pure: the form's state (`name`, `kind`, `day`, `month`, `year`, `hour`, `minute`, `timeKnown`, `place: Place | null`, manual-entry fields) with `fromPerson`, `toPerson`, validation (name non-empty after trimming; a real date, clamping the day when month or year changes; year within `BIRTH_YEAR_MIN..MAX` and not after today; a place chosen), 12/24-hour conversion, and `changed(model, person)` → `{ birth: boolean, other: boolean }`.
2. `BirthFormScene`, opened through `flow.birthForm({ personId: number | null, isPlayer, onDone(personId | null) })`. Rows, top to bottom: NAME (text field; for the player the label is YOUR NAME), KIND (a toggle of the four kinds; hidden for the player), BORN (three steppers: day, month as a three-letter name, year; year defaults to 1990 and steps by 1, by 10 when held past 2 s), TIME (hour and minute steppers and AM/PM unless `clock24`; and an I DON'T KNOW checkbox that greys them), PLACE (a text field; as the player types, up to 6 results from `searchCities` appear as rows beneath: tap one to choose it; the chosen place shows as "Helena, MT" with CHANGE), "MY TOWN ISN'T HERE" → manual latitude, longitude and UTC offset steppers, and the line "Pick the nearest city. A few miles won't change a chart." At the bottom SAVE (disabled until valid, with the first problem named in dim text: "Add a name", "Choose a place") and CANCEL.
3. The form scrolls if the keyboard or a short screen needs it (`ScrollList` from T11 is in the same wave: use the scaffold's menu and a simple manual offset instead, and keep the focused row in view).
4. Saving: a new person → `addPerson`; an existing one → `updatePerson`; if the birth changed and that person has memory, ask first: "Changing the birth details starts {name}'s lessons again. CHANGE / KEEP". Then `onDone(id)`.
5. `PeopleScene` (`flow.people()`): the player first ("YOU"), then each person: slot color marker, name, kind icon, and the Sun, Moon and rising glyphs from `peopleCharts()` (rising left out when unknown). ADD SOMEONE (hidden at `MAX_PEOPLE`, with "Six charts is the limit for now." in its place). Selecting a person opens a small menu: CHART (`flow.chart(id)`), THE TWO OF YOU (`flow.pair(id)`; not for the player), EDIT, DELETE (not for the player; asks "Remove {name} and their lessons? REMOVE / KEEP").
6. Dev hooks: both scenes expose their items through `__scene.items()` like every menu, and the text fields carry `data-testid` `field-name` and `field-place`, so e2e can fill the form.
7. Every label and message obeys Vesper's rules (no exclamation marks, nothing alarming about deleting).

## Tests
The model: validation for each field, day clamping (31 → 30 → 28/29), 12/24-hour round trips including 12 AM and 12 PM, unknown time, manual place, `changed`. `peopleModel`: the rows and the per-person menu for the player and for others, at the limit of six.

## Acceptance criteria
- [ ] You filled the form in a browser for a new person, with a searched city and with manual entry, and saw them on the People screen (rule 12)
- [ ] Editing only a name asks nothing; editing a birth asks first
- [ ] A phone-sized viewport (390×844) shows the focused field above where a keyboard would be
- [ ] build, test, lint pass; committed

## Out of scope
Onboarding's use of the form and the cast animation (T32). The chart and pair screens (T31).

## Contracts touched
Adds scene classes to `src/scenes/flow.ts` only by filling the stubs already routed there.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
