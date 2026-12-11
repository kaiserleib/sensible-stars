import { describe, expect, it } from 'vitest';
import { RANKS, rankFor } from '../content/xp';
import { allItems, lessonSpec, tonightSpec, unitLessons } from '../game/quiz';
import { journalPromptText } from '../lore';
import { castPeople, normalize, openSmall, streakOn } from '../meta';
import { normalizePage } from '../meta/journal';
import { searchCities } from '../places';
import { DEBUG_PEOPLE, debugFirstRun, debugJournal, debugSave } from './debugSaves';

const DAY = 20_800;

describe('the dev saves', () => {
  it('fresh has nobody in it', () => {
    const s = debugSave('fresh', DAY);
    expect(s.people).toEqual([]);
    expect(s.seen.onboarded).toBeUndefined();
    expect(debugJournal('fresh', DAY)).toEqual([]);
  });

  it('survive the loader unchanged', () => {
    for (const id of ['mid', 'all'] as const) {
      const s = debugSave(id, DAY);
      expect(normalize(JSON.parse(JSON.stringify(s))), id).toEqual(s);
    }
  });

  it('mid: unit 3, one person, a mixed memory, a streak of 4, yesterday’s small thing open', () => {
    const s = debugSave('mid', DAY);
    expect(s.people.map((p) => p.name)).toEqual(['Juniper', 'Sol']);
    expect(s.progress.passed).toEqual(['u1.cp', 'u2.cp']);
    expect(s.progress.finished).toContain('u3.1');
    expect(s.progress.finished).not.toContain('u3.2');
    expect(streakOn(s.streak, DAY)).toBe(4);
    expect(openSmall(s, DAY)).toMatchObject({ day: DAY - 1, state: 'open' });
    const strengths = new Set(Object.values(s.memory).map((m) => m.s));
    expect(strengths.size).toBeGreaterThanOrEqual(4);
    expect(tonightSpec(castPeople(s.people), s.memory, DAY)?.pool.length).toBeGreaterThan(3);
    // Nothing is remembered that no finished lesson taught.
    const charts = castPeople(s.people);
    const taught = new Set(s.progress.finished.flatMap((id) => lessonSpec(id, charts)?.pool ?? []));
    expect(Object.keys(s.memory).filter((it) => !taught.has(it))).toEqual([]);
  });

  it('all: two people, everything passed, mostly strong, some due today', () => {
    const s = debugSave('all', DAY);
    expect(s.people).toHaveLength(3);
    const charts = castPeople(s.people);
    const ids = [...unitLessons(charts), ...unitLessons(charts, 1), ...unitLessons(charts, 2)];
    expect(ids.length).toBeGreaterThan(30);
    for (const id of ids) {
      const list = id.endsWith('.cp') ? s.progress.passed : s.progress.finished;
      expect(list, id).toContain(id);
    }
    const items = allItems(charts);
    expect(Object.keys(s.memory).sort()).toEqual([...items].sort());
    const strong = items.filter((it) => s.memory[it]!.s >= 4).length;
    expect(strong / items.length).toBeGreaterThan(0.7);
    const due = items.filter((it) => s.memory[it]!.due <= DAY).length;
    expect(due).toBeGreaterThan(5);
    expect(due / items.length).toBeLessThan(0.25);
    expect(rankFor(s.xp)).toBe(RANKS.length - 1);
  });

  it('mid and all are past the first run; fresh has not begun it', () => {
    expect(debugSave('mid', DAY).firstRun.step).toBe('done');
    expect(debugSave('all', DAY).firstRun.step).toBe('done');
    expect(debugSave('fresh', DAY).firstRun).toEqual({ step: 'reading', day: -1, later: -1 });
  });

  it('?scene=firstrun: a player with a chart, onboarded today, at the step asked for', () => {
    const s = debugFirstRun('tour.people', DAY);
    expect(s.people.map((p) => p.name)).toEqual(['Juniper']);
    expect(s.seen).toEqual({ onboarded: true });
    expect(s.firstRun).toEqual({ step: 'tour.people', day: DAY, later: -1 });
    expect(normalize(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('is the same save every time, and moves with the day', () => {
    expect(debugSave('all', DAY)).toEqual(debugSave('all', DAY));
    expect(debugSave('mid', DAY + 7).streak.day).toBe(DAY + 6);
  });

  it('the sample people live in real cities from the table', () => {
    for (const p of DEBUG_PEOPLE) {
      const [name = '', region = ''] = p.birth.place.name.split(', ');
      const city = searchCities(name, 6).find((c) => c.region === region);
      expect(city, p.birth.place.name).toBeDefined();
      expect(p.birth.place).toMatchObject({ lat: city!.lat, lon: city!.lon, tz: city!.tz });
    }
  });

  it('the journal pages are real pages under real prompts, none of them tonight’s', () => {
    expect(debugJournal('mid', DAY)).toHaveLength(3);
    const pages = debugJournal('all', DAY);
    expect(pages.length).toBeGreaterThanOrEqual(5);
    for (const p of pages) {
      expect(normalizePage(p)).toEqual(p);
      expect(journalPromptText(p.promptId), p.promptId).not.toBe('');
      expect(p.day).toBeLessThan(DAY);
    }
  });
});
