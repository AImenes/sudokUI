/**
 * The chaining rules of the Explainer-compatible rater (src/explainer/),
 * against Sudoku Explainer itself (SukakuExplainer 1.18.1 set to 1.2.1's
 * rules):
 *
 *   explainer-chain-paths.txt      whole paths it printed, which between them
 *     hold every kind of chain it uses up to dynamic chains (9.2)
 *   explainer-chain-positions.txt  positions, each with the first hint its
 *     Chaining class gives there: from the paths of puzzles rated 10.5 to
 *     10.9, and for the last levels from positions put to it directly
 *   explainer-nested-hints.txt     positions where a chain has taken some
 *     candidates away, each with all that a chain of every level then takes
 *     over from other rules. Next to no first hint shows in which order equal
 *     ones come, or what sets levels 4.1 to 4.3 apart: where those three would
 *     come first they take from 20 seconds to over 10 minutes.
 *
 * Where the grids come from: the paths are of five puzzles made by sudokUI's
 * own generator (the hodoku-batch-2026-12*.txt). The positions of the second
 * file lie on the paths of well-known puzzles (AI Escargot, Arto Inkala's of
 * 2010 and 2012, David Filmer's "Unsolveable" no. 28, Fata Morgana and Easter
 * Monster, some with a clue added) and, the last ones, of a generated one.
 * Those of the third are made from twelve positions of puzzles by sudokUI's
 * own generator, turned, reordered and relabelled, some with more candidates
 * gone.
 *
 * The full key is measured by scripts/explainer-compare.ts.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { keyRule, readKeyFile } from '../scripts/explainerKey';
import { advanced, dynamicChains, forcingChainsAndCycles } from '../src/explainer/chaining';
import { Clock, OutOfTime } from '../src/explainer/clock';
import { ExplainerGrid, REGION_CELLS } from '../src/explainer/grid';
import { formatTenths, tenthsOf, type ExplainerHint, type HintProducer } from '../src/explainer/hint';
import { CELL_OF, DIGIT_OF, lengthDifficulty } from '../src/explainer/potential';
import { EXPLAINER_RULES, rateExplainer } from '../src/explainer/rate';
import { removalKey } from '../src/explainer/singleChains';

const paths = readKeyFile('tests/fixtures/explainer-chain-paths.txt');

describe("the chains, on Explainer's own paths", () => {
  it('the fixture holds every kind', () => {
    const kinds = new Set(paths.flatMap((p) => p.steps.map(keyRule)));
    for (const kind of [
      'Bidirectional X-Cycle',
      'Bidirectional Y-Cycle',
      'Bidirectional Cycle',
      'Turbot Fish',
      'Forcing X-Chain',
      'Forcing Chain',
      'Nishio Forcing Chain',
      'Cell Forcing Chains',
      'Region Forcing Chains',
      'Contradiction Forcing Chain',
      'Double Forcing Chain'
    ])
      expect(kinds, kind).toContain(kind);
  });

  it.each(paths)('$label: every step, ER, EP and ED', ({ puzzle, steps, er, ep, ed }) => {
    const ours = rateExplainer(puzzle)!;
    expect(ours.steps.map((s) => `${formatTenths(s.tenths)}|${s.text}`)).toEqual(steps);
    expect([ours.er, ours.ep, ours.ed]).toEqual([er, ep, ed].map(Number));
  });
});

/** a grid from its values and its candidates, nine places a cell */
function gridOf(values: string, marks: string): ExplainerGrid {
  const grid = new ExplainerGrid();
  for (let i = 0; i < 81 * 9; i++) {
    const cell = Math.floor(i / 9);
    if (values[cell] !== '.') grid.values[cell] = Number(values[cell]);
    else if (marks[i] !== '.') grid.candidates[cell] |= 1 << (i % 9);
  }
  REGION_CELLS.forEach((cells, region) =>
    cells.forEach((cell, i) => {
      for (let v = 0; v < 9; v++) if (grid.candidates[cell] & (1 << v)) grid.positions[region * 9 + v] |= 1 << i;
    })
  );
  return grid;
}

const firstOf = (rule: HintProducer, grid: ExplainerGrid) => {
  let first = null as ExplainerHint | null;
  rule(grid, (hint) => {
    first = hint;
    return true;
  });
  return first;
};

const positions = readFileSync('tests/fixtures/explainer-chain-positions.txt', 'utf8')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const [technique, values, marks, ...hint] = line.split(' ');
    return { technique, values, marks, hint: hint.join(' ') };
  });

describe('one rule at one position', () => {
  // the last levels take seconds, more on a busy machine
  it.each(positions)('$technique: $hint', { timeout: 60_000 }, ({ technique, values, marks, hint }) => {
    const grid = gridOf(values, marks);
    const before = new ExplainerGrid();
    grid.copyTo(before);
    const rule = EXPLAINER_RULES.find((r) => r.technique.replace(' ', '_') === technique)!.make(new Clock());
    // twice where that is quick: the rules keep their work space between steps
    for (let i = technique.startsWith('Nested') ? 1 : 0; i < 2; i++) {
      const ours = firstOf(rule, grid);
      expect(ours && `${formatTenths(tenthsOf(ours.difficulty))}|${ours.text()}`).toBe(hint);
      expect(grid.equals(before) && grid.positions.join() === before.positions.join()).toBe(true);
    }
  });

  it('nothing to find on an empty grid or a filled one', () => {
    const empty = ExplainerGrid.fromString('.'.repeat(81));
    for (const rule of [forcingChainsAndCycles(new Clock()), dynamicChains(new Clock(), 1)]) {
      expect(firstOf(rule, empty)).toBeNull();
      expect(firstOf(rule, new ExplainerGrid())).toBeNull();
    }
  });

  it('a spent budget stops a rule', () => {
    const { values, marks } = positions[0];
    const rule = dynamicChains(new Clock(0), 3);
    expect(() => firstOf(rule, gridOf(values, marks))).toThrow(OutOfTime);
  });
});

describe('what a chain takes over from the rules it leans on', () => {
  const states = readFileSync('tests/fixtures/explainer-nested-hints.txt', 'utf8').split('\nSTATE ').slice(1);

  it.each(states.map((text, i) => ({ text, i: i + 1 })))('at every level, position $i', ({ text }) => {
    const [head, ...expected] = text.trimEnd().split('\n');
    const [marks, ...gone] = head.split(' ');
    const source = gridOf('.'.repeat(81), marks);
    const grid = gridOf('.'.repeat(81), marks);
    for (const candidate of gone.map((potential) => Number(potential) >> 1))
      grid.removeCandidates(CELL_OF[candidate], 1 << DIGIT_OF[candidate]);
    const found = ['1', '2', '3', '4', '4.1', '4.2', '4.3'].flatMap((name) => {
      const [level, nestingLimit] = name.split('.').map(Number);
      return advanced(new Clock(), level, nestingLimit)(grid, source).map(({ potential, parents, nested }) =>
        [name, nested?.complexity ?? 0, potential, parents.join(' ')].join('|')
      );
    });
    expect(found).toEqual(expected);
  });
});

it("a chain's length adds to its rating as in Explainer's table of steps", () => {
  // ChainingHint.getLengthDifficulty, the table the Java keeps as a comment
  const steps = [4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024];
  for (let complexity = 0; complexity <= 1200; complexity++) {
    let added = 0;
    for (const step of steps) if (complexity - 2 > step) added += 0.1;
    expect(lengthDifficulty(complexity)).toBe(added);
  }
});

it('equal removals are one hint only when the Java gives them one hash code', () => {
  const of = (...cells: number[]) => cells.map((cell) => ({ cell, values: 1 }));
  expect(removalKey(of(1, 2, 3))).toBe(removalKey(of(3, 1, 2)));
  expect(removalKey(of(0, 16, 32, 48))).not.toBe(removalKey(of(48, 0, 16, 32)));
});
