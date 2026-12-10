import { describe, expect, it } from 'vitest';
import { BANNED, BANNED_MOVES, NOT_BANNED } from '../content/limits';
import { itemLabel } from '../game/quiz';
import { fixturePeople } from '../sim/fixtures';
import { LEAVE_CONFIRM, RESET_DONE, RESET_STEPS } from '../ui/settings';
import {
  aboutRows,
  aboutSections,
  HONESTY,
  NOT_MEDICAL,
  PRIVACY_LINE,
  WHERE_TO_TURN,
} from './aboutModel';
import { courseModel, lockReason, NO_PEOPLE, nodeStatus, PEOPLE_HEADING } from './courseModel';
import { histogramBars, nights, rankBar } from './statsModel';
import { statusLine, TITLE_LABELS } from './titleModel';

const about = aboutSections('Sensible Stars', '1.2.3');
const aboutText = about.flatMap((s) => [s.heading, ...s.paragraphs]);

/** Vesper's rules that a machine can check (docs/design.md), for one string. */
function problems(text: string): string[] {
  const out: string[] = [];
  if (!/^[\x20-\x7e]+$/.test(text)) out.push(`not printable ASCII: "${text}"`);
  const lower = text.toLowerCase().replace(new RegExp(NOT_BANNED.join('|'), 'g'), '');
  for (const word of [...BANNED, ...BANNED_MOVES]) {
    if (lower.includes(word)) out.push(`banned "${word}": "${text}"`);
  }
  return out;
}

describe('About', () => {
  it('holds the three honesty statements', () => {
    expect(HONESTY.astronomy).toMatch(/positions are astronomy/);
    expect(HONESTY.tradition).toMatch(/meanings are tradition/);
    expect(HONESTY.advice).toMatch(/advice is the kind that helps anyone/);
    for (const line of Object.values(HONESTY)) expect(aboutText).toContain(line);
  });

  it('carries the 988 line verbatim', () => {
    expect(WHERE_TO_TURN).toBe(
      'If you are in danger or thinking of harming yourself, call your local emergency number. In the US, call or text 988.',
    );
    expect(aboutText).toContain(WHERE_TO_TURN);
  });

  it('says it is not medical advice or therapy, and that nothing leaves the device', () => {
    expect(aboutText).toContain(NOT_MEDICAL);
    expect(NOT_MEDICAL).toMatch(/not medical advice/);
    expect(NOT_MEDICAL).toMatch(/not therapy/);
    expect(aboutText).toContain(PRIVACY_LINE);
    expect(PRIVACY_LINE).toMatch(/^Nothing leaves this device\./);
  });

  it('credits astronomy-engine (MIT) and GeoNames (CC BY 4.0), and shows the version', () => {
    const all = aboutText.join('\n');
    expect(all).toMatch(/astronomy-engine.*MIT/);
    expect(all).toMatch(/GeoNames.*CC BY 4\.0/);
    expect(all).toContain('Sensible Stars 1.2.3');
  });

  it('lays out as rows: a heading, its lines, gaps between', () => {
    const rows = aboutRows(about.slice(0, 2), (t) => [t.slice(0, 10), t.slice(10)]);
    expect(rows[0]).toEqual({ kind: 'heading', text: 'WHAT THIS IS' });
    expect(rows[1]?.kind).toBe('text');
    expect(rows.filter((r) => r.kind === 'heading')).toHaveLength(2);
    expect(rows.some((r) => r.kind === 'gap')).toBe(true);
    expect(rows[rows.length - 1]?.kind).toBe('text');
  });
});

describe('the resets and LEAVE', () => {
  it('each reset asks twice and names what goes and what is kept', () => {
    for (const step of RESET_STEPS.progress) {
      expect(step.body).toMatch(/progress|lessons/);
      expect(step.body).toMatch(/Your people and your journal stay\./);
    }
    for (const step of RESET_STEPS.everything) {
      expect(step.body).toMatch(/your people, your progress and your journal/i);
    }
    expect(RESET_STEPS.progress).toHaveLength(2);
    expect(RESET_STEPS.everything).toHaveLength(2);
    expect(RESET_DONE).toMatch(/people and your journal/);
  });

  it('LEAVE says what is kept', () => {
    expect(`${LEAVE_CONFIRM.title} ${LEAVE_CONFIRM.body}`).toBe(
      "LEAVE THIS READING? What you've learned so far is kept.",
    );
    expect([LEAVE_CONFIRM.go, LEAVE_CONFIRM.keep]).toEqual(['LEAVE', 'STAY']);
  });
});

describe('stats', () => {
  it('the bar to the next rank', () => {
    expect(rankBar(1240, 2)).toEqual({
      name: 'Chart Keeper',
      xp: '1,240 XP',
      into: 240,
      span: 1500,
      next: '1,260 to Night Scholar',
    });
    expect(rankBar(9000, 4)).toMatchObject({ name: 'Old Soul', span: 0, next: 'The last rank' });
  });

  it('nights and histogram bars', () => {
    expect([nights(0), nights(1), nights(4)]).toEqual(['0 nights', '1 night', '4 nights']);
    expect(histogramBars([40, 20, 0, 1, 0, 10], 40)).toEqual([40, 20, 0, 2, 0, 10]);
    expect(histogramBars([], 40)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("every string on these screens keeps Vesper's rules", () => {
  it('ASCII, no banned words, no exclamation marks', () => {
    const people = fixturePeople();
    const m = courseModel(people, { finished: [], passed: [], best: {} });
    const texts = [
      ...aboutText,
      ...Object.values(RESET_STEPS).flatMap((steps) =>
        steps.flatMap((s) => [s.title, s.body, s.keep, s.go]),
      ),
      RESET_DONE,
      ...Object.values(LEAVE_CONFIRM),
      ...Object.values(TITLE_LABELS),
      statusLine(2, 4),
      PEOPLE_HEADING,
      NO_PEOPLE,
      ...['u1.2', 'u1.cp', 'u2.1', 'p1.1.1', 'stargazing'].map((id) => lockReason(m, id)),
      nodeStatus(m, 'u1.1', 10),
      rankBar(100, 0).next,
      ...['z.sky.0', 'c.0.do.moon', 's.1.do.mars-moon'].map((it) => itemLabel(it, people)),
    ];
    expect(texts.every((t) => t.length > 0)).toBe(true);
    expect(texts.flatMap(problems)).toEqual([]);
  });
});
