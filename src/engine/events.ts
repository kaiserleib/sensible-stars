type Listener<P> = (payload: P) => void;
type ListenerMap<E> = { [K in keyof E]?: Listener<E[K]>[] };

/**
 * Synchronous typed event bus. Listener arrays are copy-on-write, so `emit`
 * doesn't allocate and listeners may subscribe or unsubscribe mid-dispatch
 * (the change takes effect on the next emit).
 */
export class EventBus<E extends object> {
  private listeners: ListenerMap<E> = {};

  on<K extends keyof E>(type: K, fn: Listener<E[K]>): () => void {
    this.listeners[type] = [...(this.listeners[type] ?? []), fn];
    return () => this.off(type, fn);
  }

  off<K extends keyof E>(type: K, fn: Listener<E[K]>): void {
    const list = this.listeners[type];
    if (!list) return;
    const i = list.indexOf(fn);
    if (i < 0) return;
    this.listeners[type] = list.length === 1 ? undefined : list.filter((_, j) => j !== i);
  }

  emit<K extends keyof E>(type: K, payload: E[K]): void {
    const list = this.listeners[type];
    if (!list) return;
    for (let i = 0; i < list.length; i++) (list[i] as Listener<E[K]>)(payload);
  }

  /** Removes listeners for one event type, or all of them. */
  clear(type?: keyof E): void {
    if (type === undefined) this.listeners = {};
    else this.listeners[type] = undefined;
  }
}

/** Payload for events that carry no data; emit them with `{}`. */
export type NoPayload = Record<string, never>;

export type VesperMood = 'calm' | 'pleased' | 'thinking' | 'sleepy';

/**
 * Everything modules say to each other. Add events at the end; never change a payload.
 * Positions are playfield px.
 */
export interface GameEvents {
  // --- Run flow ---
  /** A reading began (or was skipped `time` questions in by a dev flag). */
  runStarted: { time: number };
  /** XP changed. `x`, `y`: where a popup may rise from. */
  scoreChanged: { score: number; delta: number; x: number; y: number };
  /** A miss that counts (Checkpoint, Stargazing). */
  lifeLost: { livesLeft: number };
  /** The reading is over. `victory` is false when the book was closed. */
  runOver: { victory: boolean };
  // --- Cards (emitted by game/card) ---
  /** A card came up. */
  cardShown: { kind: 'teach' | 'ask'; id: string };
  /** A question was answered. The card is still on screen, in feedback. */
  cardGraded: { item: string; right: boolean; picked: number; correct: number };
  /** The card has gone; the director may show the next. */
  cardOver: { kind: 'teach' | 'ask'; id: string };
  // --- Lesson (emitted by game/lesson) ---
  /** An item's strength changed (a teach card or an answer). */
  itemGraded: { item: string; right: boolean; from: number; to: number };
  /** `done` of `total` questions (`total` 0 = endless). */
  lessonProgress: { done: number; total: number };
  /** Vesper has something to say. `text` is ready to draw. */
  vesperSays: { text: string; mood: VesperMood };
  /** The last allowed miss: the book closes, then `runOver { victory: false }`. */
  bookClosed: NoPayload;
  // --- Presentation ---
  songRequested: { id: string };
  /** `pitch` multiplies the preset's frequencies (1 = as written). */
  sfx: { id: string; x?: number; pitch?: number };
  /** Never emitted in this game (docs/art-direction.md: no shake); kept for the scaffold's fx. */
  shake: { mag: number; dur: number };
  /** Never emitted in this game. */
  hitstop: { dur: number };
  haptic: { kind: 'light' | 'medium' | 'heavy' };
  toast: { text: string };
  pauseRequested: NoPayload;
}
