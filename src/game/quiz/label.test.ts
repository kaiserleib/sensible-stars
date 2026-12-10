import { describe, expect, it } from 'vitest';
import { fixturePeople } from '../../sim/fixtures';
import { allItems, itemLabel } from './index';

const people = fixturePeople();

describe('itemLabel', () => {
  it('names zodiac items', () => {
    expect(itemLabel('z.element.leo', people)).toBe('Leo: element');
    expect(itemLabel('z.ruler.aries', people)).toBe('Aries: ruler');
    expect(itemLabel('z.planet.venus', people)).toBe('Venus: meaning');
    expect(itemLabel('z.planet.asc', people)).toBe('Rising: meaning');
    expect(itemLabel('z.pglyph.mars', people)).toBe('Mars: glyph');
    expect(itemLabel('z.house.4', people)).toBe('4th house');
    expect(itemLabel('z.angle.square', people)).toBe('Square: angle');
    expect(itemLabel('z.feel.trine', people)).toBe('Trine: feel');
    expect(itemLabel('z.sky.0', people)).toBe('What a transit is');
  });

  it('names chart items by whose they are', () => {
    expect(itemLabel('c.0.sign.moon', people)).toBe('Your Moon: sign');
    expect(itemLabel('c.0.means.asc', people)).toBe('Your Rising: meaning');
    expect(itemLabel('c.0.do.mars', people)).toBe('Your Mars: in practice');
    expect(itemLabel('c.0.house.venus', people)).toBe('Your Venus: house');
    expect(itemLabel('c.0.aspect.sun-saturn', people)).toBe('Your Sun and Saturn');
    expect(itemLabel('c.0.element', people)).toBe('Your element');
    expect(itemLabel('c.0.ruler', people)).toBe('Your chart ruler');
    expect(itemLabel('c.1.sign.moon', people)).toBe("Sol's Moon: sign");
  });

  it('names synastry items: the player first, then the other person', () => {
    expect(itemLabel('s.1.is.mars-moon', people)).toBe("Mars and Sol's Moon");
    expect(itemLabel('s.1.do.mars-moon', people)).toBe("Mars and Sol's Moon: in practice");
  });

  it('hands back an id it cannot name', () => {
    expect(itemLabel('z.nothing.here', people)).toBe('z.nothing.here');
    expect(itemLabel('c.9.sign.moon', people)).toBe('c.9.sign.moon');
    expect(itemLabel('nonsense', people)).toBe('nonsense');
  });

  it('has a name for every item that exists', () => {
    for (const item of allItems(people)) {
      const label = itemLabel(item, people);
      expect(label, item).not.toBe(item);
      expect(label.length, item).toBeLessThanOrEqual(34);
    }
  });
});
