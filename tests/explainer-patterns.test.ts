/**
 * The pattern rules of the Explainer-compatible rater (src/explainer/), all
 * but the direct ones and the chains, against Sudoku Explainer itself:
 * whole paths printed by it (SukakuExplainer 1.18.1 set to 1.2.1's rules),
 * and every hint its rules give at positions chosen, or made up, to have
 * each kind and each rating of them. A chain that leans on a rule walks all
 * of its hints, removals and parents, so their order is compared too.
 *
 * Where the grids come from: 13 of the 14 paths, and 9 of the 18 positions,
 * are of puzzles made by sudokUI's own generator (the
 * hodoku-batch-2026-12*.txt), one of each is of the Cloud Sudoku data set
 * (CC0), and eight positions are made up and come from no puzzle.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { keyRule, readKeyFile } from '../scripts/explainerKey';
import { digitsOf } from '../src/engine/board';
import { alignedPairExclusion, alignedTripletExclusion } from '../src/explainer/alignedExclusion';
import { bivalueGrave } from '../src/explainer/bivalueGrave';
import { fish } from '../src/explainer/fish';
import { ExplainerGrid } from '../src/explainer/grid';
import { hiddenSet } from '../src/explainer/hiddenSet';
import { formatTenths, type ExplainerHint, type HintProducer } from '../src/explainer/hint';
import { locking } from '../src/explainer/locking';
import { nakedSet } from '../src/explainer/nakedSet';
import { rateExplainer } from '../src/explainer/rate';
import { uniqueLoops } from '../src/explainer/uniqueLoops';
import { xyWing } from '../src/explainer/wings';

const key = readKeyFile('tests/fixtures/explainer-pattern-paths.txt');

describe("the pattern rules, on Explainer's own paths", () => {
  it('the paths use every kind of them that Explainer used on 6,140 puzzles without chains', () => {
    const used = new Set(key.flatMap((p) => p.steps.map(keyRule)));
    for (const rule of [
      ...['Pointing', 'Claiming', 'Naked Pair', 'Naked Triplet', 'Naked Quad'],
      ...['Hidden Pair', 'Hidden Triplet', 'Hidden Quad', 'X-Wing', 'Swordfish', 'Jellyfish', 'XY-Wing', 'XYZ-Wing'],
      ...[1, 2, 3, 4].map((type) => `Unique Rectangle type ${type}`),
      ...['6 type 1', '6 type 2', '6 type 3', '8 type 1', '8 type 2', '10 type 2'].map((loop) => `Unique Loop ${loop}`),
      ...[1, 2, 3, 4].map((type) => `BUG type ${type}`),
      'Aligned Pair Exclusion'
    ])
      expect(used).toContain(rule);
  });

  it.each(key)('$label: every step, ER, EP and ED', ({ puzzle, steps, er, ep, ed }) => {
    const ours = rateExplainer(puzzle)!;
    expect(ours.steps.map((s) => `${formatTenths(s.tenths)}|${s.text}`)).toEqual(steps);
    expect([ours.er, ours.ep, ours.ed]).toEqual([er, ep, ed].map(Number));
  });
});

/** in the order of the numbers in the fixture; true for the rules that a chain can lean on, and their like */
const RULES: [HintProducer, boolean][] = [
  [locking, true],
  [nakedSet(2), true],
  [fish(2), true],
  [hiddenSet(2), true],
  [nakedSet(3), true],
  [fish(3), true],
  [hiddenSet(3), true],
  [xyWing(false), false],
  [xyWing(true), false],
  [uniqueLoops, false],
  [nakedSet(4), true],
  [fish(4), true],
  [hiddenSet(4), true],
  [bivalueGrave, false],
  [alignedPairExclusion, false],
  [alignedTripletExclusion, false]
];

/** candidates as nine places a cell: "1.3......" */
function load(values: string, marks: string): ExplainerGrid {
  const grid = ExplainerGrid.fromString('.'.repeat(81));
  for (let cell = 0; cell < 81; cell++) {
    for (let v = 1; v <= 9; v++) if (marks[cell * 9 + v - 1] === '.') grid.removeCandidate(cell, v);
    if (values[cell] !== '.') grid.values[cell] = Number(values[cell]);
  }
  return grid;
}

/** a hint as the fixture has it; removals in the Java's order where a chain can walk them, else in cell order */
function line(rule: number, hint: ExplainerHint, ordered: boolean, earlier: ExplainerGrid, grid: ExplainerGrid) {
  const removals = ordered ? hint.removals : [...hint.removals].sort((a, b) => a.cell - b.cell);
  // a Java double always prints with a decimal
  const rating = Number.isInteger(hint.difficulty) ? hint.difficulty.toFixed(1) : String(hint.difficulty);
  const parts = [
    rule,
    rating,
    hint.text().replaceAll(', ', ','),
    removals.map(({ cell, values }) => `${cell}{${digitsOf(values).join()}}`).join(' ')
  ];
  if (ordered) parts.push(hint.ruleParents!(earlier, grid).join(' '));
  return parts.join('|');
}

describe("every hint of the pattern rules, in Explainer's order", () => {
  const positions = readFileSync('tests/fixtures/explainer-pattern-hints.txt', 'utf8').split('\nSTATE ').slice(1);

  it.each(positions.map((text, i) => ({ text, i: i + 1 })))('position $i', ({ text }) => {
    const [head, ...expected] = text.trimEnd().split('\n');
    const [values, marks, earlierMarks] = head.split(' ');
    const grid = load(values, marks);
    const before = load(values, marks);
    const earlier = load(values, earlierMarks);
    const found = RULES.flatMap(([rule, ordered], i) => {
      const hints: ExplainerHint[] = [];
      expect(rule(grid, (hint) => (hints.push(hint), false))).toBe(false);
      // IndirectHint.isWorth
      expect(hints.every((hint) => hint.removals.length > 0)).toBe(true);
      // asked to stop at the first hint, a rule stops there and says so
      let first = 0;
      expect(rule(grid, () => (first++, true))).toBe(hints.length > 0);
      expect(first).toBe(Math.min(1, hints.length));
      return hints.map((hint) => line(i, hint, ordered, earlier, grid));
    });
    expect(found).toEqual(expected);
    expect(grid.equals(before)).toBe(true);
  });
});
