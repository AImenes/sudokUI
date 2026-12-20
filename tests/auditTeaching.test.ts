import { expect, it } from 'vitest';
import { EXAMPLES } from '../src/content/examples';
import { EN, exampleGrid } from '../src/content/learnLocale';
import { buildLearnPages } from '../src/content/learnPages';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import de from '../src/content/locales/de';
import fr from '../src/content/locales/fr';
import { bit, digitsOf, emptyGrid, hasCand, parseGrid, popcount, sees, UNITS } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { findEmptyRectangle } from '../src/engine/techniques/singleDigit';
import { withoutTags } from './htmlText';

const rc = (row: number, column: number) => 9 * (row - 1) + column - 1;

it('distinguishes the open Turbot Fish chain and all three loop outcomes in every language', () => {
  const fish = exampleGrid(EXAMPLES.TURBOT_FISH!);
  const twos = (u: number) => UNITS[u].filter(c => hasCand(fish.cands[c], 2));
  expect(twos(9 + 6)).toEqual([rc(5, 7), rc(9, 7)]);
  expect(twos(18 + 7)).toEqual([rc(7, 6), rc(9, 5)]);
  expect(sees(rc(5, 7), rc(7, 6))).toBe(false);
  for (const locale of [EN, nb, es, de, fr]) {
    const point = locale.intuition.sections.history.points!.find(p => p.what.includes('Turbot Fish'));
    expect(point?.what).toMatch(/X-Chain|cadena X|chaîne X/);
    expect(point?.what).not.toContain('X-Cycles');
    for (const key of ['GROUPED_NICE_LOOP', 'GROUPED_X_CYCLES', 'NICE_LOOP'] as const) {
      expect(locale.techDocs[key].why.split(/\.\s+/), key).toHaveLength(3);
    }
  }
});

it('requires a plain fish target as well as visibility of every fin', () => {
  const ex = EXAMPLES.FINNED_FRANKEN_SWORDFISH!;
  const solution = solve(parseGrid(ex.puzzle)!)!;
  expect(ex.step.fins).toEqual([{ cell: rc(4, 2), digit: 5 }]);
  expect(ex.step.eliminations).toEqual([{ cell: rc(7, 2), digit: 5 }]);
  // All three see the same fin, but none is a plain fish target.
  for (const cell of [rc(1, 2), rc(4, 5), rc(5, 1)]) {
    expect(sees(cell, rc(4, 2))).toBe(true);
    expect(solution.values[cell]).toBe(5);
  }
  expect(ex.step.description).toContain('The plain fish excludes 5 at r7c2');
});

it('counts distinct digits in the Sue de Coq intersection and checks the disjoint outside pairs', () => {
  const { cands } = exampleGrid(EXAMPLES.SUE_DE_COQ!);
  const marks = [7, 8, 9].flatMap(c => digitsOf(cands[rc(9, c)]));
  expect(marks).toHaveLength(8);
  expect([...new Set(marks)].sort()).toEqual([2, 4, 6, 7, 8]);
  expect(digitsOf(cands[rc(9, 4)])).toEqual([2, 6]);
  expect(digitsOf(cands[rc(7, 7)])).toEqual([4, 7]);
});

it('transposes the Empty Rectangle target with its conjugate pair', () => {
  const g = exampleGrid(EXAMPLES.EMPTY_RECTANGLE!);
  const transpose = emptyGrid();
  for (let i = 0; i < 81; i++) {
    const j = 9 * (i % 9) + Math.floor(i / 9);
    transpose.values[j] = g.values[i];
    transpose.cands[j] = g.cands[i];
  }
  expect(findEmptyRectangle(g)?.eliminations).toEqual([{ cell: rc(6, 2), digit: 5 }]);
  // Several rectangles work here. Transposition changes their search order.
  const flipped = findEmptyRectangle(transpose, moves => moves.some(m => m.cell === rc(2, 6)));
  expect(flipped?.eliminations).toEqual([{ cell: rc(2, 6), digit: 5 }]);
});

it('preserves both row triples only when all three box pairs swap together', () => {
  // Hypothetical placement of the Extended Rectangle trio before uniqueness.
  const top = [2, 4, 9];
  const bottom = [4, 9, 2];
  for (let mask = 1; mask <= 7; mask++) {
    const switched = top.map((digit, i) => mask & (1 << i) ? bottom[i] : digit);
    expect(new Set(switched).size === 3).toBe(mask === 7);
  }
});

it('checks the hypothetical BUG in every cell and all 27 units', () => {
  const { cands, values } = exampleGrid(EXAMPLES.BUG_PLUS_1!);
  cands[rc(5, 6)] &= ~bit(3);
  for (const unit of UNITS) {
    for (const cell of unit) if (!values[cell]) expect(popcount(cands[cell])).toBe(2);
    for (let d = 1; d <= 9; d++) {
      if (!unit.some(c => values[c] === d)) expect(unit.filter(c => hasCand(cands[c], d))).toHaveLength(2);
    }
  }
});

it('keeps the worked examples and local terminology consistent in the rendered lessons', () => {
  const pages = new Map(buildLearnPages().map(p => [p.url, p.html]));
  const read = (url: string) => withoutTags(pages.get(url)!).replaceAll('\u00ad', '');
  expect(read('/learn/aic-with-als/')).toContain('AIC with an ALS: 6@r2c1');
  expect(read('/learn/intuition/')).toContain('Each middle domino');
  expect(read('/nb/learn/intuition/')).toContain('De gjør det lettere å huske mønsteret.');
  for (const slug of ['glossary', 'xy-wing', 'xyz-wing']) {
    const page = read(`/de/learn/${slug}/`);
    expect(page).toContain('Pivotfeld');
    expect(page).not.toMatch(/\bPivots?\b/);
  }
  for (const slug of ['swordfish', 'jellyfish', 'squirmbag', 'whale', 'leviathan']) {
    const page = read(`/es/learn/${slug}/`);
    expect(page).toContain('Cada fila coloca la X en una de esas');
    expect(page).not.toContain('una columna distinta de las');
  }
});
