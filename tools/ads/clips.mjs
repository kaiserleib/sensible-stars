// Ad clip definitions for capture.mjs, which boots every clip on `?save=all`.
//
// A reading: `lesson` is the `?lesson=` reading (default `u1.1`) and `t` the `?t=` skip, in
// questions already answered ("jump to moment"), `pre` the seconds played unrecorded after
// it, `len` the seconds recorded (a reading that ends sooner stops the clip). The god bot
// plays, so every answer filmed is a right one. `cues` run in the page at `at` seconds
// after the skip with the `__ad` handle (world, log): e.g.
//   cues: [{ at: 3, run: '(ad) => { console.log(ad.world().lesson.asked); }' }]
//
// A screen: `scene` is the class name `__scene.name()` must report, filmed from its first
// frame for `len` seconds, with nobody at the controls. capture.mjs has no field for the
// flag that boots to a screen, and it writes `seed` into the URL as it stands, so the
// `?scene=` flag rides in on the seed (`seed: 'ad&scene=pair'`). The ad ticket may give
// capture.mjs a `query` field of its own and move these there.
//
// A music bed: `song`, from its first beat, no other sounds (`audio.wav` only).
//
// The app's moments, for the ad ticket to cut from:
export const CLIPS = {
  // Right answers on the player's own chart: the option turns gold, the `why` follows,
  // the glyph on the small wheel steps up a tint.
  answer: { lesson: 'u2.1', t: 0, pre: 1, len: 9 },
  // The end of a Checkpoint: the last three questions with all three candles lit.
  checkpoint: { lesson: 'u2.cp', t: 9, pre: 1, len: 12 },
  // Tonight's short review, as the nightly habit looks.
  review: { lesson: 'tonight', t: 0, pre: 1, len: 10 },
  // The cast: the rings turn, thirteen bodies land one by one, the wheel is finished.
  cast: { scene: 'CastScene', seed: 'ad&scene=cast', len: 8 },
  // My Chart: the large wheel at rest.
  chart: { scene: 'ChartScene', seed: 'ad&scene=chart', len: 5 },
  // The two of you: the bi-wheel, two charts and the lines between them.
  pair: { scene: 'PairScene', seed: 'ad&scene=pair', len: 5 },
  // Every constellation earned, on the Stats screen. (The moment one is earned is on the
  // results overlay, after the reading ends, where capture.mjs stops filming.)
  constellations: { scene: 'StatsScene', seed: 'ad&scene=stats', len: 5 },
  // The title screen from its first frame, for the end card (frames only).
  title: { scene: 'TitleScene', len: 6 },
  bed: { song: 'theme', len: 30 },
};
