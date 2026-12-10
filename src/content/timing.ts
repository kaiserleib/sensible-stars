// Pacing of a reading, seconds (docs/design.md → "The run: a reading"). Nothing is timed
// against the player: these are only the short locks that stop a double tap skipping a card.

export const TIMING = {
  /** A teach card ignores `next` for this long. */
  teachLock: 0.4,
  /** A question ignores options for this long. */
  askLock: 0.25,
  /** Feedback ignores `next` for this long. */
  feedbackLock: 0.5,
  /** Between one card going and the next arriving. */
  gap: 0.2,
  /** After the last card, before `runOver`. */
  endPause: 0.6,
  /** After `bookClosed`, before `runOver`. */
  closePause: 1.6,
} as const;

/** Tonight's Sky. */
export const TONIGHT = {
  reviewMax: 15,
  /** An open small thing older than this many days is closed without asking. */
  smallExpiryDays: 3,
} as const;

export const LESSON = {
  questions: 10,
  checkpointQuestions: 12,
  checkpointStrikes: 3,
  stargazingStrikes: 3,
  /** A lesson whose pool is smaller than this fills from the review pool. */
  minPool: 4,
} as const;

/** The journal (docs/design.md → "The journal"). */
export const JOURNAL = {
  maxChars: 2000,
  /** The breathing: this many breaths of `inhale` then `exhale` seconds. */
  breaths: 6,
  inhale: 4,
  exhale: 6,
  /** Nights shown in the strip. */
  stripNights: 28,
} as const;
