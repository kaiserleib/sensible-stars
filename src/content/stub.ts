// STUB helpers for the wave-0 text tables. Every table built with these has every key
// and nothing worth reading: each string starts with `STUB `, which
// `tests/content-rules.test.ts` skips while BUILDING and rejects afterwards. The
// integration ticket (T34) deletes this file once no table imports it.

export function stub(...parts: (string | number)[]): string {
  return `STUB ${parts.join(' ')}`;
}

/** An object with one entry per key. */
export function table<K extends string, V>(keys: readonly K[], make: (key: K) => V): Record<K, V> {
  const out = {} as Record<K, V>;
  for (const k of keys) out[k] = make(k);
  return out;
}

/** `n` values, made from their index. */
export function list<V>(n: number, make: (i: number) => V): V[] {
  return Array.from({ length: n }, (_, i) => make(i));
}
