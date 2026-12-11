import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { BANNED, BANNED_MOVES, NOT_BANNED } from '../src/content/limits';
import { JOURNAL_ERRORS } from '../src/meta/journal';

// The text tables in src/content are walked by content-rules.test.ts. But a player also
// reads words that live in code: button labels, headings, error lines, and the sentences
// the question maker and the lore composer put together. This reads the source of every
// folder that draws or composes text and holds each string literal in it to Vesper's
// machine-checkable rules: printable ASCII (the font has nothing else) and no banned word.

const DIRS = ['src/scenes', 'src/ui', 'src/game', 'src/lore', 'src/meta'];

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sources(path, out);
    else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) out.push(path);
  }
  return out;
}

interface Literal {
  where: string;
  text: string;
}

/** Every string a file could put on screen: plain literals and the fixed parts of templates. */
function literals(path: string): Literal[] {
  const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  const out: Literal[] = [];
  const add = (node: ts.Node, text: string): void => {
    const { line } = file.getLineAndCharacterOfPosition(node.getStart());
    out.push({ where: `${path}:${line + 1}`, text });
  };
  const visit = (node: ts.Node): void => {
    // Module names and type-level strings are never drawn.
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    if (ts.isTypeNode(node)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) add(node, node.text);
    else if (ts.isTemplateExpression(node)) {
      add(node.head, node.head.text);
      for (const span of node.templateSpans) add(span.literal, span.literal.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out;
}

const ALL = DIRS.flatMap((d) => sources(d)).flatMap(literals);
const PRINTABLE = /^[\x20-\x7e\n]*$/;
const NOT_BANNED_RE = new RegExp(NOT_BANNED.join('|'), 'g');

/** Words, not an id, a key code, a CSS rule or a color: something a person could read. */
function isProse(text: string): boolean {
  return /[A-Za-z]{2}/.test(text) && (text.includes(' ') || /^[A-Z][A-Z' ]+$/.test(text));
}

function banned(text: string): string[] {
  const lower = text.toLowerCase().replace(NOT_BANNED_RE, '');
  return [...BANNED, ...BANNED_MOVES].filter((w) => lower.includes(w));
}

describe('text that lives in code', () => {
  it('finds the screens', () => {
    const prose = ALL.filter((l) => isProse(l.text));
    expect(prose.length).toBeGreaterThan(300);
    expect(prose.some((l) => l.text === 'CONTINUE')).toBe(true);
    expect(prose.some((l) => l.text.includes('Vesper suggests'))).toBe(true);
    // The first run's cards, the Learn offer and START OVER live in scene models.
    for (const text of ['SKIP THE TOUR', 'Who would you like to see beside you?', 'START OVER?'])
      expect(
        prose.some((l) => l.text === text),
        text,
      ).toBe(true);
    expect(prose.some((l) => l.text.includes('short lessons on your own chart'))).toBe(true);
  });

  it('is printable ASCII wherever it could be drawn', () => {
    const bad = ALL.filter((l) => isProse(l.text) && !PRINTABLE.test(l.text));
    expect(bad.map((l) => `${l.where}: "${l.text}"`)).toEqual([]);
  });

  it('uses no banned word', () => {
    const bad = ALL.filter((l) => isProse(l.text)).flatMap((l) =>
      banned(l.text).map((w) => `${l.where}: banned "${w}": "${l.text}"`),
    );
    expect(bad).toEqual([]);
  });

  it('the journal errors obey the same rules', () => {
    for (const text of Object.values(JOURNAL_ERRORS)) {
      expect(PRINTABLE.test(text), text).toBe(true);
      expect(banned(text), text).toEqual([]);
    }
  });
});
