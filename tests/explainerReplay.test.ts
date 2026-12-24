/**
 * The Explainer-compatible rater (src/explainer/, docs/se-rating.md) against
 * Sudoku Explainer's own paths (tests/explainerReplay.ts): what the answer key
 * holds, and the first of three shares of its puzzles. Then the rater must
 * stay apart from the engine and the app, and keep its notices.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { keyKind, keyRule } from '../scripts/explainerKey';
import { SHARES, holdReplay, key, shareOf } from './explainerReplay';

describe('the rater against Sudoku Explainer', () => {
  it('the key is the one that was measured', () => {
    expect(key.length).toBe(2322);
    expect(key.reduce((sum, p) => sum + p.steps.length, 0)).toBe(134250);
    expect(new Set(key.flatMap((p) => p.steps.map(keyKind))).size).toBe(125);
    expect(new Set(key.flatMap((p) => p.steps.map(keyRule))).size).toBe(48);
  });

  it('the shares are the whole key, each puzzle once, and each has its test file', () => {
    const shares = SHARES.map(shareOf);
    expect(shares.map((share) => share.length)).toEqual([2, 1160, 1160]);
    expect(new Set(shares.flat()).size).toBe(key.length);
    for (const share of SHARES) {
      const file = `tests/explainerReplay${share === 1 ? '' : `.${share}`}.test.ts`;
      expect([file, existsSync(file) && readFileSync(file, 'utf8').includes(`\nholdReplay(${share});`)]).toEqual([
        file,
        true
      ]);
    }
  });
});

holdReplay(1);

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []
  );
const FOLDER = join('src', 'explainer');

describe('the rater stands apart', () => {
  /** the paths a file imports, whichever way it does; of a path with `${}` in it, the part before */
  const imports = (file: string) => {
    const code = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
    const paths: string[] = [];
    const walk = (node: ts.Node, inImport: boolean): void => {
      if (inImport && (ts.isStringLiteralLike(node) || ts.isTemplateHead(node))) paths.push(node.text);
      const isImport =
        ts.isImportDeclaration(node) ||
        ts.isExportDeclaration(node) ||
        ts.isImportTypeNode(node) ||
        ((ts.isCallExpression(node) || ts.isNewExpression(node)) &&
          /^(import|import\.meta\.glob|URL)$/.test(node.expression.getText(code)));
      ts.forEachChild(node, (child) => walk(child, inImport || isImport));
    };
    walk(code, false);
    return paths;
  };

  it("uses nothing but its own files and the board tables, so a change to the engine's finders cannot change it", () => {
    const files = sources(FOLDER);
    expect(files.length).toBeGreaterThan(20);
    for (const file of files)
      for (const from of imports(file))
        expect([file, from]).toEqual([file, expect.stringMatching(/^(\.\/\w+|\.\.\/engine\/board)$/)]);
  });

  it('reaches the app through one module only, src/state/seRatingWorker.ts', () => {
    const worker = join('src', 'state', 'seRatingWorker.ts');
    const outside = [...sources('src'), ...sources('worker')].filter((f) => !f.startsWith(FOLDER));
    expect(outside.length).toBeGreaterThan(100);
    // parsing every file takes seconds, and one without the word cannot import it
    const importers = outside
      .filter((file) => readFileSync(file, 'utf8').includes('explainer'))
      .filter((file) => imports(file).some((from) => /\bexplainer(\/|$)/.test(from)));
    expect(importers).toEqual(existsSync(worker) ? [worker] : []);
  });

  // that engine may later come under other terms than the GPL, which both raters are under
  it("nothing of it, nor of HoDoKu's rater, is in the sudokUI rating's engine", () => {
    const files = sources(join('src', 'sudokuiRating'));
    expect(files.length).toBeGreaterThan(5);
    for (const file of files)
      expect([file, imports(file).filter((from) => /\b(explainer|rater)(\/|$)/.test(from))]).toEqual([file, []]);
  });
});

describe('the notices', () => {
  const ORIGINAL = (years: string) => [
    'Project: Sudoku Explainer',
    `Copyright (C) ${years} Nicolas Juillerat`,
    'Available under the terms of the GNU General Public License, version 3'
  ];
  const USUAL = ORIGINAL('2006-2007');
  const LATER = ORIGINAL('2006-2009');
  /** the files ported from a Java file with another notice than the usual one, or from two with different ones */
  const OTHERS: Record<string, string[][]> = {
    'grid.ts': [USUAL, LATER],
    'hint.ts': [USUAL, [...LATER, "this entry point by gsf @ www.sudoku.com/boards (The Player's Forum)"]],
    'rate.ts': [LATER, USUAL]
  };
  /** what a Java file without a notice says of where it comes from */
  const EXTRA: Record<string, string> = {
    'alignedExclusion.ts': 'Code adapted from "Hacker\'s Delight" by Henry S. Warren, ISBN 0-201-91465-4',
    'tuples.ts': 'Code adapted from "Hacker\'s Delight" by Henry S. Warren, ISBN 0-201-91465-4',
    'visible.ts': 'Mladen Dobrichev, 2019'
  };
  /** the files that hold nothing of the original */
  const FRESH = ['clock.ts', 'javaOrder.ts', 'marks.ts', 'solutions.ts'];

  /** a file's opening comment, by its paragraphs; `as`: how the lines of each are put together */
  const opening = (file: string, as: string) => {
    const lines = readFileSync(join(FOLDER, file), 'utf8').split('\n');
    return lines
      .slice(
        0,
        lines.findIndex((line) => !line.startsWith('//'))
      )
      .map((line) => line.slice(3))
      .join('\n')
      .split('\n\n')
      .map((paragraph) => paragraph.replaceAll('\n', as));
  };
  const names = sources(FOLDER).map((file) => file.slice(FOLDER.length + 1));

  it('the files with a notice of their own are there', () => {
    expect(names).toEqual(expect.arrayContaining([...FRESH, ...Object.keys(OTHERS), ...Object.keys(EXTRA)]));
  });

  it.each(names.filter((name) => !FRESH.includes(name)))(
    "%s opens with the original's notice, the GPL in the LGPL's place, and then says who changed it and when",
    (name) => {
      const notices = OTHERS[name] ?? [USUAL];
      expect(opening(name, '\n').slice(0, notices.length)).toEqual(notices.map((lines) => lines.join('\n')));
      const ours = opening(name, ' ')[notices.length];
      expect(ours).toMatch(
        /^Ported to TypeScript and changed for sudokUI \(github\.com\/AImenes\/sudokUI\) in December 2026, from SukakuExplainer 1\.18\.1 \(commit 362854e\), class(es)? [A-Z]\w+[,.: ]/
      );
      expect(ours).toMatch(
        /The notices? named the Lesser General Public License \(LGPL\)\. Section 3 of the LGPL 2\.1 allows the GNU General Public License, version 3, in its place, and this copy is under that one: see LICENSE\. No warranty\.$/
      );
      if (EXTRA[name]) expect(ours).toContain(EXTRA[name]);
      expect(opening(name, ' ').slice(notices.length + 1).join(' ')).toMatch(/Explainer-compatible rater.*Frozen/);
    }
  );

  it.each(FRESH)('%s was written for sudokUI, and says so', (name) => {
    expect(opening(name, ' ')[0]).toBe(
      "Written for sudokUI in December 2026. It holds nothing of Sudoku Explainer's code. " +
        'Part of sudokUI, under the GNU General Public License, version 3: see LICENSE. No warranty.'
    );
    expect(opening(name, ' ').join(' ')).not.toMatch(/Copyright \(C\)/);
  });
});
