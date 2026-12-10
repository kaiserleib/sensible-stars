# Store listing: Sensible Stars

> **DRAFT.** Written at the web release; the user edits it at stage 7, and confirms the bundle id and price before anything is uploaded. Limits are in brackets. `tools/release/asc-listing.mjs` reads the `##` sections by title (Subtitle, Promotional text, Keywords, Description, What's new, Review notes), so keep those headings.

| | |
|---|---|
| Publisher | 302 Comedy LLC |
| Bundle id / application id | `com.comedy302.sensiblestars` (permanent after the first upload: the user confirms it before that) |
| Price | Free. No in-app purchases in 1.0: the chart, the course, people, Tonight's Sky and the journal are all free. |
| Category | **Lifestyle** as the primary category, Entertainment as the secondary. Never Health & Fitness or Medical. See "Category" below. |
| Privacy policy URL | `https://kaiserleib.github.io/sensible-stars/privacy.html` |
| Data collected | None. App Privacy: "Data Not Collected". Play Data safety: no data collected, no data shared. |
| Ads | No |
| Devices | iPhone and iPad (universal; iPad rotates freely and letterboxes); Android phones, portrait |

## Name [30]
Sensible Stars

## Subtitle (App Store) [30]
Your chart, read sensibly

## Short description (Play) [80]
A real birth chart, read by a level-headed astrologer. Free, private, no ads.

## Promotional text (App Store) [170]
Cast your real birth chart, learn to read it in two-minute lessons, and get one small, sensible thing to do today. No predictions. Free, no ads, and it works offline.

## Keywords (App Store) [100]
astrology,birth,natal,chart,horoscope,zodiac,moon,rising,sign,synastry,journal,affirmation,planets

## Description [4000]
Sensible Stars is a birth-chart calculator with a level-headed astrologer in it. Enter when and where you were born and it works out your chart, by astronomy. Then Vesper, a luna moth with a library, reads it with you: what tradition says, something kind to tell yourself, and one small thing to do today.

A REAL CHART
Where the Sun, the Moon and every planet stood when you were born, your rising sign and houses, the aspects between them, and your balance of fire, earth, air and water. More than 10,000 cities are built in. If you do not know your birth time, the chart leaves out what depends on it instead of guessing.

EVERY READING HAS THREE PARTS
Tradition: what astrologers have long said about a placement, as a style or a strength. An affirmation you could actually believe. And a small thing: one action for today that takes under twenty minutes and costs nothing. Go to bed half an hour earlier. Thank someone specifically. Write the worry down and look at it.

LEARN TO READ IT YOURSELF
A course of two-minute lessons takes you from your big three to the sky today: the signs, their rulers, the houses, the aspects. It remembers what you miss and brings it back a few questions later, then tomorrow, then next week. Pass a Checkpoint and a constellation is yours to keep.

THE PEOPLE IN YOUR SKY
Add a partner, a friend, a parent or a colleague. See their chart, and The Two of You: the strongest links between your charts, each read as a skill to practise or something not to take for granted. Nobody here is called incompatible, and no chart is an excuse.

TONIGHT'S SKY
A few minutes each evening: where the Moon is, what the sky is doing to your chart, an affirmation, a small thing, and a short review of whatever is due.

A JOURNAL THAT IS ONLY YOURS
One page a night, under a prompt from the sky, after three slow breaths if you want them. Pages are stored only on your device. The app never reads, analyses or scores what you write, and never sends it anywhere. A page leaves the app only when you use EXPORT, which saves your pages as a text file. DELETE EVERYTHING in Settings removes every page.

WHAT IT WILL NOT DO
- Predict anything.
- Tell you to quit, move, break up, marry or spend.
- Pass a verdict on you, or on a pair.
- Excuse anyone's behaviour, yours included.

PLAIN DEALING
- Free. No ads. No accounts. No tracking. Nothing leaves your device.
- Works offline.
- Portrait, one thumb, about two minutes a lesson.
- Mercury retrograde means: re-read it before you send it.

Sensible Stars is for entertainment and reflection. The positions are astronomy, the meanings are tradition, and the advice is the kind that helps anyone. It is not medical advice and it is not therapy.

## What's new
First release.

## Review notes (App Store)
Purpose and audience: Sensible Stars is a single-player astrology app: a birth-chart calculator, a course that teaches the user to read their own chart, and a private journal. It is for entertainment and reflection. It makes no predictions, and no medical, health or therapeutic claims; its About screen says so and gives an emergency line.

Access: No account or login. On first launch tap through Vesper's two pages, enter any name, birth date, time and place (type the first letters of a city and pick it from the list), and tap through the chart being cast. Then the first lesson of the course: read the card, tap CONTINUE, and tap an answer.

Purchases: none. The app sells nothing and has no in-app purchases.

External services: none. The app makes no network requests. There are no analytics or third-party SDKs. The only link out is About → PRIVACY POLICY, which opens our policy page in the browser.

User data: the names, birth dates, times and places the user types, their progress and their journal pages are stored only on the device, in the app's own storage, and are never transmitted. Settings → DELETE EVERYTHING erases all of it.

Regions: the app works the same in every region. It is in English.

Regulated or third-party material: planet positions are computed with the open-source astronomy-engine library (MIT). The city list is from GeoNames (CC BY 4.0). Both are credited on the About screen. All art, music, sound and text are original; the art and sound are generated in code.

## Category
Recommendation: **Lifestyle** primary, **Entertainment** secondary on the App Store; an app (not a game) under Lifestyle on Play. It is not a game, and it must not be filed under Health & Fitness or Medical: it makes no health claims, and the journal and the breathing are reflection, not treatment.

`tools/release/asc-listing.mjs` still sets Games → Action / Casual from the scaffold: change it before running it.

## No health claims
The listing, the screenshots and any ad for this app make no health claims. In particular:

- Do not use: anxiety, depression, stress relief, therapy, therapeutic, mental health, healing, cure, "clinically", "proven", or mindfulness as a treatment.
- The journal is "a journal" and the breaths are "three slow breaths". Neither is described as improving anything.
- "Affirmation" and "small thing" are fine: they are what the cards are called.
- Do not promise outcomes of any kind (love, money, luck), and do not call any pair compatible or incompatible.
- The same rules bind every line in the app: `docs/design.md` → "Vesper's rules".

## Age rating answers
Expected: everything "none". No violence, no sexual content or nudity, no profanity, no alcohol, tobacco or drugs, no gambling, no contests, no horror, nothing a user writes is shown to anyone else, no web access, no medical or treatment information. Answer the questionnaires truthfully as they stand at stage 7, and check two things first. One card (Uranus in Scorpio) says "money, death, desire" as words only: read it before answering the mature-themes question. And the About screen gives a crisis line (988) as a safety net: that is not medical information, but say so in the review notes if asked.

What is collected: nothing (see the table above).

## Screenshots
`node tools/release/screenshots.mjs` (against `npx vite --port 5141`) writes `store/screenshots/ios` (1290x2796, the 6.9" slot), `store/screenshots/ipad` (2048x2732) and `store/screenshots/android` (1080x1920). Its shot list is still the scaffold's: choose the moments at stage 7 (suggested: the chart wheel with a three-part card open; a question with Vesper beside it; Tonight's Sky; The Two of You; the course path with constellations; the journal's list of pages). Use the dev saves' people, never a real person's details.

## Play feature graphic (1024x500)
`node tools/release/feature-graphic.mjs` composes `store/screenshots/feature-graphic.png` from the Android screenshots.
