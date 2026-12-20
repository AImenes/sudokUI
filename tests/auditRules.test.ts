import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EXAMPLES } from '../src/content/examples';
import { INTUITION_SECTIONS, LEARN_SOURCES } from '../src/content/intuition';
import { exampleGrid, exampleSource } from '../src/content/learnLocale';
import { bit, digitsOf, emptyGrid, hasCand, parseGrid, UNITS } from '../src/engine/board';
import { countSolutions, hasUniqueSolution, solve } from '../src/engine/bruteForce';
import { collectAls } from '../src/engine/techniques/als';
import { findXYChain } from '../src/engine/techniques/chains';
import { findExocet } from '../src/engine/techniques/exocet';
import { digitTemplates } from '../src/engine/techniques/templates';
import { findHiddenRectangle, findUniqueness } from '../src/engine/techniques/uniqueness';

const rc = (r: number, c: number) => (r - 1) * 9 + c - 1;

it('Exocet requires the particular targets to catch each base digit', () => {
  // Multi Colors, just before step 28. In the two other boxes the base
  // digits are confined to rows 1 and 3, but these targets cannot take any.
  const g = exampleGrid(EXAMPLES.MULTI_COLORS!);
  const base = g.cands[rc(2, 1)] | g.cands[rc(2, 2)];
  expect(digitsOf(base)).toEqual([4, 8, 9]);
  expect(UNITS[1].slice(3).every(c => !(g.cands[c] & base))).toBe(true);
  expect((g.cands[rc(1, 8)] | g.cands[rc(3, 4)]) & base).toBe(0);
  expect(digitTemplates(g, 4)!.some(t => t.includes(rc(2, 1)) || t.includes(rc(2, 2)))).toBe(true);

  const ex = exampleGrid(EXAMPLES.EXOCET!);
  const candidates = ex.cands[rc(4, 7)] | ex.cands[rc(4, 9)];
  for (const d of digitsOf(candidates)) {
    const paths = digitTemplates(ex, d)!.filter(t => t.includes(rc(4, 7)) || t.includes(rc(4, 9)));
    expect(paths.every(t => t.includes(rc(5, 2)) || t.includes(rc(6, 5)))).toBe(true);
  }
  expect(findExocet(ex)?.eliminations).toEqual(EXAMPLES.EXOCET!.step.eliminations);
});

it('Hidden Rectangle removes 3 where both links on 5 meet, opposite the bivalue cell', () => {
  const g = exampleGrid(EXAMPLES.HIDDEN_RECTANGLE!);
  expect(hasUniqueSolution(g)).toBe(true);
  expect(digitsOf(g.cands[rc(9, 6)])).toEqual([3, 5]);
  const fives = (unit: number) => UNITS[unit].filter(c => hasCand(g.cands[c], 5));
  expect(fives(5)).toEqual([rc(6, 5), rc(6, 6)]);
  expect(fives(9 + 4)).toEqual([rc(6, 5), rc(9, 5)]);
  expect(findHiddenRectangle(g)?.eliminations).toEqual([{ cell: rc(6, 5), digit: 3 }]);
});

it('the two digit-presence statements in the ALS lesson have a strong but no weak link', () => {
  const g = emptyGrid();
  g.cands[0] = bit(1) | bit(2);
  g.cands[1] = bit(2) | bit(3);
  expect(collectAls(g, 2)).toContainEqual({ cells: [0, 1], unit: 0, mask: bit(1) | bit(2) | bit(3) });
  const fills = digitsOf(g.cands[0]).flatMap(a => digitsOf(g.cands[1]).filter(b => a !== b).map(b => [a, b]));
  expect(fills.every(pair => pair.includes(1) || pair.includes(3))).toBe(true);
  expect(fills).toContainEqual([1, 3]);
});

it('an XY-Chain needs the same unused candidate at each end', () => {
  // Joins 2 then 3 leave 1 and 2 free. A cell seeing both ends can be 2.
  const g = emptyGrid();
  g.cands[rc(1, 1)] = bit(1) | bit(2);
  g.cands[rc(1, 4)] = bit(2) | bit(3);
  g.cands[rc(4, 4)] = bit(3) | bit(2);
  expect(findXYChain(g)).toBeNull();
  g.cands[rc(4, 1)] = bit(2);
  expect(solve(g)).not.toBeNull();

  // In the published chain the joins are 3, 1 and 6, leaving 4 at both ends.
  const step = findXYChain(exampleGrid(EXAMPLES.XY_CHAIN!));
  expect(step?.eliminations).toEqual([{ cell: rc(1, 9), digit: 4 }]);
});

it('sudokUI calls two diagonal extras Type 2 and three matching extras Type 5', () => {
  const g = emptyGrid();
  const pair = bit(1) | bit(2);
  g.cands[rc(1, 1)] = g.cands[rc(2, 4)] = pair | bit(3);
  g.cands[rc(1, 4)] = g.cands[rc(2, 1)] = pair;
  const removal = { cell: rc(1, 5), digit: 3 };
  expect(findUniqueness(g, 2)?.eliminations).toContainEqual(removal);
  expect(findUniqueness(g, 5)).toBeNull();
  g.cands[rc(1, 4)] |= bit(3);
  expect(findUniqueness(g, 5)?.eliminations).toContainEqual(removal);
});

it('a swappable rectangle proves at least two completions, without fixing the total', () => {
  // In rows 1 and 2, the 1/6 rectangle in columns 2 and 8 and the 2/4
  // rectangle in columns 3 and 5 can each swap independently.
  const g = parseGrid('7..3.85.98..5.93.7359671248681937425543182976927465831135794682498216753276853194')!;
  expect(countSolutions(g, 5)).toBe(4);
});

it('keeps the source note tied to the exact Exocet grid and references real guide sections', () => {
  const note = new TextDecoder().decode(readFileSync('docs/learn-sources.md'));
  const ex = EXAMPLES.EXOCET!;
  expect(note).toContain(ex.puzzle.replace(/\./g, '0'));
  expect(exampleSource(ex)).toBe(LEARN_SOURCES + '#exocet');
  expect(exampleSource({ ...ex, puzzle: EXAMPLES.XY_CHAIN!.puzzle })).toBeUndefined();
  const headings = [...note.matchAll(/^## (.+)$/gm)].map(m => m[1].toLowerCase().replace(/ /g, '-'));
  for (const id of ['history', 'see']) {
    const url = INTUITION_SECTIONS.find(s => s.id === id)?.source?.url;
    expect(headings.map(h => LEARN_SOURCES + '#' + h)).toContain(url);
  }
});
