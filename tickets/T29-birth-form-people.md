# T29 — The birth form and the People screen
Status: done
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
- [x] You filled the form in a browser for a new person, with a searched city and with manual entry, and saw them on the People screen (rule 12)
- [x] Editing only a name asks nothing; editing a birth asks first
- [x] A phone-sized viewport (390×844) shows the focused field above where a keyboard would be (in Chromium, with the keyboard stood in for by a shrunken `visualViewport`; not on a real phone: see Notes)
- [x] build, test, lint pass; committed

## Out of scope
Onboarding's use of the form and the cast animation (T32). The chart and pair screens (T31).

## Contracts touched
Adds scene classes to `src/scenes/flow.ts` only by filling the stubs already routed there.

## Contract changes
- `src/scenes/flow.ts`, `BirthFormData` (additive, all optional): `personId` may also be `null`; new `isPlayer?: boolean` and `onDone?: (personId: number | null) => void`. This is the shape requirement 2 asks for. `onboarding?` is still there and still unread: T32 passes `onDone` instead (or removes the field).
- New file outside Owns: `tools/sections/people.ts`, the gallery section the definition of done asks for.
- No signature in `tests/wave0.test.ts` changed.

## Notes

**What is where**
- `birthFormModel.ts` (pure): `FormModel`, `newModel`, `fromPerson`, `toPerson`, `birthOf`, `placeIn`, `problem` (the first of "Add a name", "Choose a date up to today", "Choose a place"), `setDate` (clamps the day), `to12` / `to24`, `minuteOfDay`, `changed`, `hasLessons`, `resultLabels`, `manualOf`, `splitCoord` / `joinCoord`, `formatOffset`, `restartQuestion`.
- `peopleModel.ts` (pure): `peopleRows(charts)`, `personActions(id)`, `canAdd(count)`, the labels and `removeQuestion(name)`.
- Item ids for e2e. Form: `name`, `kind.0`..`kind.3` (partner, friend, family, colleague), `day.plus` / `day.minus` and the same for `month`, `year`, `hour`, `minute`, `ampm.0` / `ampm.1`, `unknown`, `place`, `result.0`..`result.5`, `change`, `manual`, `save`, `cancel`; in manual entry `lat`, `lat10`, `lon`, `lon10`, `offset` (each `.plus` / `.minus`), `lath.0|1` (N, S), `lonh.0|1` (E, W), `search`; the confirmation is `keepBirth` / `changeBirth`. People: `person.<id>`, `add`, `back`; a person's menu is `chart`, `pair`, `edit`, `delete`, `close`; the removal is `keep` / `remove`. Tap `name` or `place` before filling `field-name` / `field-place`: the DOM input exists only while its field is open.

**Calls made while the user was away**
- **Defaults.** A new form is 1 January 1990, 12:00 PM, time known, no place. `flow.birthForm()` with no data adds the player when there is none, otherwise a new person; `onDone` defaults to `flow.people()`. The player is saved with kind `friend` (a person needs one; nothing shows it).
- **KEEP** on "Changing the birth details starts {name}'s lessons again" saves nothing and stays on the form, so the edit can be undone or cancelled. For the player the line reads "starts your lessons again". It is asked only when there is something to lose: the same items and branch `withPersonEdited` removes (for the player, every `c.` and `s.` item).
- **The year stepper** goes by 1, and by 10 a step once held past 2 s; so do the whole-degree steppers. `Stepper` (T12) only speeds up, so the scene stops calling its `update` after 2 s and steps by ten itself.
- **Manual entry** is whole degrees, tenths and a hemisphere toggle per coordinate (N/S, E/W) rather than one signed stepper: 0.1 degrees is about 7 miles, and one stepper from 0 to 112.0 would be a long hold. The design's "+ north, + east" is what gets saved. The line under the offset: "This offset stays fixed. If clocks were set forward for summer at the birth, add that hour here." A manually entered person reopens in manual entry.
- **The date** may not be after today (`today()`, so `?day=` moves it); the year stepper stops at this year, and a later day this year shows "Choose a date up to today" with SAVE off.
- **Twins in the results** ("Newport, GB" twice) get coordinates: "Newport, GB (51.6, -3.0)". The saved place name stays "Newport, GB". A search with no match shows "No city by that name here." Enter in the place field closes the keyboard; it does not pick the first result.
- **I DON'T KNOW** keeps the hour and minute it greys, so ticking it by mistake loses nothing.
- **The keyboard.** With a touch as the last input, opening the place field scrolls its row to the top of the screen whether or not the browser reports a keyboard, which leaves room for six results above any keyboard. The scroll stays there after the field closes, until a city is chosen or manual entry is opened: letting it spring back moved the result rows out from under the finger between press and release. With a mouse or keys it scrolls only as far as needed.
- **The limit line** replaces ADD at six people. Before there is a player (only reachable by dev flags), ADD reads ADD YOUR CHART and makes the player.
- **Glyphs on People** are the signs of the Sun, Moon and rising, tinted by element, each in a fixed column; one whose sign depends on an unknown birth time is left out (the Moon on a day it changes sign, as well as the rising sign).
- The city table is its own chunk (`places-*.js`, 172 KB gzipped) and is requested only when the place field is first opened; checked in the network log. `manualOf` repeats `manualPlace`'s shape so manual entry never loads it, and a test holds the two equal.

**Looked at** (Chromium, 390×844 and 360×600 with touch, 700×500 with mouse and keys, `deviceScaleFactor: 1`): the empty People screen; the player's form with a searched city; a second person by manual entry with time unknown; both on People; a person's menu; a name-only edit (no question); a birth edit with memory (asks; KEEP stays, CHANGE clears the items); DELETE (asks once); six people; the 24-hour form; the gallery section. No console errors. `npm run e2e` passes (8 tests).

**Not verified**
- **No real phone.** The keyboard was a `visualViewport` that shrinks by 336 px while an input has focus. Whether iOS Safari, Android Chrome and the Capacitor shells raise the keyboard on the tap, and where the field lands when they do, is untested. Android resizes the window instead of the visual viewport, which re-lays out the display under the form.
- Nobody has heard the form (`?mute` throughout).
- `flow.chart(id)` and `flow.pair(id)` from a person's menu go to T31's stubs.

**For later tickets**
- **T32:** `flow.birthForm({ personId: null, isPlayer: true, onDone })`; `onDone(null)` is CANCEL, which onboarding may not want to offer. The form does not mark `onboarded`.
- **T31 / T30:** People returns to `flow.title()` on BACK.
- **T36:** the ids above; a stepper steps on pointer-down, so one tap is one step.
- The form's heading is BIRTH DETAILS for everyone; `stubScene.ts` is no longer used by these two scenes.
