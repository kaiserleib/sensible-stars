import type { SongDef } from '../song';
import { nightcap } from './nightcap';
import { reading } from './reading';
import { theme } from './theme';

/** Every song, by id. Add a file per song and register it here. */
export const SONGS: Record<string, SongDef> = { theme, reading, nightcap };
export const SONG_IDS = Object.keys(SONGS);
