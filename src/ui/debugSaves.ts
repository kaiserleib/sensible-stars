import type { DebugSaveId } from '../debug/flags';
import { createDefaultSave, type SaveData } from '../meta';

/**
 * Crafted saves for `?save=`: `fresh` is a new player, `all` is a player who has seen
 * everything. STUB (T34): the integration ticket fills `all` (two people, everything passed, a
 * mixed memory) and adds `mid`, so store screenshots and ad capture can reach any screen.
 */
export function debugSave(id: DebugSaveId): SaveData {
  const s = createDefaultSave();
  if (id === 'all') {
    s.progress.highScore = 9990;
    s.stats.runs = 42;
  }
  return s;
}
