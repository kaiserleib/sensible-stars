// A short name for an item, for lists (the results screen's "moved up" rows). Pure.
import { SKY_FACTS } from '../../content/skyfacts';
import { ASPECT_FACTS, BODY_FACTS, ORDINALS, SIGN_FACTS } from '../../content/zodiac';
import type { PersonChart } from '../../sim/types';
import { idNumber, isAspectKind, isBody, isSign, pairOf, personOf } from './items';

const SIGN_KINDS: Readonly<Record<string, string>> = {
  element: 'element',
  mode: 'mode',
  ruler: 'ruler',
  glyph: 'glyph',
  season: 'season',
  opposite: 'opposite',
};

const CHART_KINDS: Readonly<Record<string, string>> = {
  sign: 'sign',
  means: 'meaning',
  do: 'in practice',
  house: 'house',
};

/** "Rising" where the full "Rising sign" would crowd a row. */
function bodyName(b: string | undefined): string | null {
  if (!isBody(b)) return null;
  return b === 'asc' ? 'Rising' : BODY_FACTS[b].name;
}

/** "Your", or "Sol's". Null for someone who is not on the list. */
function owner(people: readonly PersonChart[], id: number): string | null {
  if (id === 0) return 'Your';
  const who = personOf(people, id);
  return who ? `${who.name}'s` : null;
}

/**
 * What an item is about, in a few words: "Leo: ruler", "Your Moon: sign", "Sol's Venus:
 * meaning", "Your Mars and Sol's Moon". An id that names nothing comes back as it is.
 */
export function itemLabel(item: string, people: readonly PersonChart[]): string {
  const parts = item.split('.');
  const [ns, a, b, c] = parts;
  if (ns === 'z' && parts.length === 3 && a !== undefined) {
    if (isSign(b) && SIGN_KINDS[a]) return `${SIGN_FACTS[b].name}: ${SIGN_KINDS[a]}`;
    const body = bodyName(b);
    if (a === 'planet' && body) return `${body}: meaning`;
    if (a === 'pglyph' && body) return `${body}: glyph`;
    if (a === 'house') {
      const ord = ORDINALS[idNumber(b) - 1];
      if (ord) return `${ord} house`;
    }
    if (isAspectKind(b) && (a === 'angle' || a === 'feel')) {
      return `${ASPECT_FACTS[b].name}: ${a}`;
    }
    if (a === 'sky') {
      const fact = SKY_FACTS[idNumber(b)];
      if (fact) return fact.title;
    }
    return item;
  }
  const who = owner(people, idNumber(a));
  if (!who) return item;
  if (ns === 'c') {
    if (parts.length === 3 && b === 'element') return `${who} element`;
    if (parts.length === 3 && b === 'ruler') return `${who} chart ruler`;
    if (parts.length !== 4 || b === undefined) return item;
    if (b === 'aspect') {
      const pair = pairOf(c);
      return pair ? `${who} ${bodyName(pair[0])} and ${bodyName(pair[1])}` : item;
    }
    const body = bodyName(c);
    return body && CHART_KINDS[b] ? `${who} ${body}: ${CHART_KINDS[b]}` : item;
  }
  if (ns === 's' && parts.length === 4 && (b === 'is' || b === 'do')) {
    const pair = pairOf(c);
    if (!pair) return item;
    const base = `${bodyName(pair[0])} and ${who} ${bodyName(pair[1])}`;
    return b === 'do' ? `${base}: in practice` : base;
  }
  return item;
}
