/**
 * The Explainer-compatible rater (src/explainer/) against Sudoku Explainer's
 * own paths. The fixture holds three puzzles as SukakuExplainer 1.18.1, set
 * to 1.2.1's rules, printed them (scripts/explainerKey.ts); between them they
 * use every rule that rates 2.5 or less and can come first. All three are from
 * sudokUI's own generator (hodoku-batch-2026-12-18-10k.txt). The larger key is
 * in explainerReplay.ts.
 */
import { describe, it, expect, vi } from 'vitest';
import { keyRule, readKeyFile } from '../scripts/explainerKey';
import { parseGrid } from '../src/engine/board';
import { countSolutions as engineCount } from '../src/engine/bruteForce';
import { Clock, OutOfTime } from '../src/explainer/clock';
import { EXPLAINER_RULES, rateExplainer } from '../src/explainer/rate';
import { ExplainerGrid, REGION_CELLS } from '../src/explainer/grid';
import { applyHint, formatTenths, tenthsOf, type ExplainerHint } from '../src/explainer/hint';
import { hashOrder } from '../src/explainer/javaOrder';
import { Marks } from '../src/explainer/marks';
import { countSolutions } from '../src/explainer/solutions';

const key = readKeyFile('tests/fixtures/explainer-direct-paths.txt');

describe("the direct rules, on Explainer's own paths", () => {
  it('the fixture uses each of them', () => {
    expect(new Set(key.flatMap((p) => p.steps.map(keyRule)))).toEqual(
      new Set(['Hidden Single', 'Direct Pointing', 'Direct Hidden Pair', 'Naked Single', 'Direct Hidden Triplet'])
    );
  });

  it.each(key)('$label: every step, ER, EP and ED', ({ puzzle, steps, er, ep, ed }) => {
    const ours = rateExplainer(puzzle)!;
    expect(ours.steps.map((s) => `${formatTenths(s.tenths)}|${s.text}`)).toEqual(steps);
    expect([ours.er, ours.ep, ours.ed]).toEqual([er, ep, ed].map(Number));
    expect(ours.atLeast).toBe(false);
  });
});

describe('the limit and the time budget', () => {
  it('a limit never changes a rating given as final, and a bound is never too high', () => {
    for (const { puzzle } of key) {
      const full = rateExplainer(puzzle)!;
      for (let tenths = 5; tenths <= 30; tenths++) {
        const ours = rateExplainer(puzzle, { limit: tenths / 10 })!;
        expect(ours.atLeast).toBe(full.er > tenths / 10);
        if (!ours.atLeast) expect(ours).toEqual(full);
        else {
          expect(ours.er).toBeGreaterThan(tenths / 10);
          expect(ours.er).toBeLessThanOrEqual(full.er);
          expect(ours.steps).toEqual(full.steps.slice(0, ours.steps.length));
        }
      }
    }
  });

  it('a spent budget gives a lower bound', () => {
    const ours = rateExplainer(key[0].puzzle, { budgetMs: 0 })!;
    expect(ours.atLeast).toBe(true);
    expect(ours.er).toBeLessThanOrEqual(Number(key[0].er));
  });

  it('the time a phone was away is not taken from the budget, and work is', () => {
    const now = vi.spyOn(performance, 'now');
    try {
      now.mockReturnValue(0);
      const clock = new Clock(6000);
      for (const at of [1500, 3000, 3_600_000, 3_601_500]) {
        now.mockReturnValue(at);
        expect(() => clock.checkNow()).not.toThrow();
      }
      now.mockReturnValue(3_603_100);
      expect(() => clock.checkNow()).toThrow(OutOfTime);
    } finally {
      now.mockRestore();
    }
  });

  it('a budget covers the check for one solution too', () => {
    // no solution, and few enough clues to keep a brute force busy
    const puzzle = '.....5.8....6.1.43..........1.5........1.6...3.......553.....61........4.........';
    expect(rateExplainer(puzzle, { budgetMs: 10 })).toEqual({ er: 1, ep: 0, ed: 0, steps: [], atLeast: true });
    expect(rateExplainer(puzzle)).toBeNull();
  });

  it('the rules come in the order of their lowest ratings, which the bound relies on', () => {
    const floors = EXPLAINER_RULES.map((r) => r.floor);
    expect(floors).toEqual([...floors].sort((a, b) => a - b));
  });
});

it("the rules, in the order of Solver's constructor, with what the cheapest hint of each rates", () => {
  // written out, as no known puzzle shows some of the pairs the other way round
  expect(EXPLAINER_RULES.map((r) => `${formatTenths(r.floor)} ${r.technique}`)).toEqual([
    '1.0 HiddenSingle',
    '1.7 DirectPointing',
    '2.0 DirectHiddenPair',
    '2.3 NakedSingle',
    '2.5 DirectHiddenTriplet',
    '2.6 PointingClaiming',
    '3.0 NakedPair',
    '3.2 XWing',
    '3.4 HiddenPair',
    '3.6 NakedTriplet',
    '3.8 Swordfish',
    '4.0 HiddenTriplet',
    '4.2 XYWing',
    '4.4 XYZWing',
    '4.5 UniqueLoop',
    '5.0 NakedQuad',
    '5.2 Jellyfish',
    '5.4 HiddenQuad',
    '5.6 BivalueUniversalGrave',
    '6.2 AlignedPairExclusion',
    '6.5 ForcingChainCycle',
    '7.5 AlignedTripletExclusion',
    '7.5 NishioForcingChain',
    '8.0 MultipleForcingChain',
    '8.5 DynamicForcingChain',
    '9.0 DynamicForcingChainPlus',
    '9.5 NestedForcingChain 2',
    '10.0 NestedForcingChain 3',
    '10.5 NestedForcingChain 4',
    '10.5 NestedForcingChain 4.1',
    '10.5 NestedForcingChain 4.2',
    '10.5 NestedForcingChain 4.3'
  ]);
});

describe("a puzzle's text", () => {
  const { puzzle } = key[0];
  const rated = rateExplainer(puzzle);
  const rows = puzzle.match(/.{9}/g)!;

  it.each(['0', '*', '-', '_', 'x', ' '])('"%s" for an empty cell, as Explainer takes it', (blank) => {
    expect(rateExplainer(puzzle.replaceAll('.', blank))).toEqual(rated);
  });

  it('what follows the 81 cells is left out', () => {
    for (const more of [' ; ED=1.2/1.2/1.2', '.', '123', ';' + '123456789'.repeat(9)])
      expect(rateExplainer(puzzle + more), more).toEqual(rated);
  });

  it('nine lines, or a drawn grid', () => {
    expect(rateExplainer(rows.join('\n') + '\n')).toEqual(rated);
    expect(rateExplainer(rows.join('\r\n').replaceAll('.', '*'))).toEqual(rated);
    const drawn = rows.map((r) => `|${r.slice(0, 3)}|${r.slice(3, 6)}|${r.slice(6)}|`);
    expect(rateExplainer(drawn.join('\n+---+---+---+\n'))).toEqual(rated);
  });

  it('a full grid: nothing to rate', () => {
    const full = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
    expect(rateExplainer(full)).toEqual({ er: 0, ep: 0, ed: 0, steps: [], atLeast: false });
  });

  it('not a puzzle with one solution: no rating', () => {
    expect(rateExplainer('.'.repeat(81))).toBeNull();
    expect(rateExplainer('11' + '.'.repeat(79))).toBeNull();
    expect(rateExplainer('123')).toBeNull();
    expect(rateExplainer(puzzle.slice(1))).toBeNull();
  });
});

describe('the check for one solution', () => {
  const count = (puzzle: string) => countSolutions(ExplainerGrid.fromString(puzzle), 2, new Clock());

  it("counts as the engine's solver does", () => {
    const seen = new Set<number>();
    for (const { puzzle } of key)
      for (let cell = 0; cell < 81; cell++)
        for (const digit of ['.', '1', '5', '9']) {
          // one clue less, one changed or one more
          const other = puzzle.slice(0, cell) + digit + puzzle.slice(cell + 1);
          const ours = count(other);
          seen.add(ours);
          expect(ours, other).toBe(engineCount(parseGrid(other)!, 2));
        }
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });

  it('leaves the grid as it was, counts no further than asked, and stops when the budget is spent', () => {
    const grid = ExplainerGrid.fromString('.'.repeat(81));
    for (const limit of [1, 2, 100]) expect(countSolutions(grid, limit, new Clock())).toBe(limit);
    expect(grid.equals(ExplainerGrid.fromString('.'.repeat(81)))).toBe(true);
    expect(() => countSolutions(grid, 1000, new Clock(0))).toThrow(OutOfTime);
  });
});

it('a set of marks still works when its counter has run through 32 bits', () => {
  const marks = new Marks(3, 0xffffffff - 2);
  for (let round = 0; round < 5; round++) {
    const now = marks.next();
    expect([...marks.at]).not.toContain(now);
    marks.at[round % 3] = now;
    expect(marks.at[round % 3]).toBe(now);
  }
});

describe('the grid and the hints', () => {

  it('the positions follow the candidates', () => {
    const grid = ExplainerGrid.fromString(key[0].puzzle);
    for (let i = 0; i < 300; i++) {
      if (i % 30 === 0) {
        const cell = grid.values.findIndex((v, c) => v === 0 && grid.candidates[c] !== 0 && c > i / 4);
        if (cell >= 0) grid.setValue(cell, 32 - Math.clz32(grid.candidates[cell]));
      } else grid.removeCandidates((i * 37) % 81, (i * 53) % 512);
      for (let region = 0; region < 27; region++)
        for (let value = 1; value <= 9; value++) {
          const mask = REGION_CELLS[region].reduce((m, cell, k) => (grid.has(cell, value) ? m | (1 << k) : m), 0);
          expect(grid.positionsOf(region, value)).toBe(mask);
        }
    }
  });

  it('a hint is played as the Java plays it: the removals, then the cell', () => {
    const grid = ExplainerGrid.fromString('.'.repeat(81));
    const hint: ExplainerHint = {
      difficulty: 7,
      cell: 0,
      value: 4,
      removals: [
        { cell: 0, values: 0b111110111 },
        { cell: 80, values: 0b1 }
      ],
      text: () => ''
    };
    applyHint(grid, hint);
    expect(grid.values[0]).toBe(4);
    expect(grid.candidates[0]).toBe(0);
    expect(grid.has(1, 4)).toBe(false);
    expect(grid.candidates[80]).toBe(0b111111110);
  });

  it("ratings print as Explainer's do", () => {
    expect(tenthsOf(7 + 0.1)).toBe(71);
    expect(tenthsOf(7 + 0.1 + 0.1 + 0.1)).toBe(73);
    expect(formatTenths(100)).toBe('10.0');
  });

  it("a HashMap's order is Java's (printed by a HashMap<Cell, ...>)", () => {
    expect(hashOrder([33, 40, 64, 28, 2], (c) => c)).toEqual([64, 33, 2, 40, 28]);
    // 30 cells: the table has grown to 64 slots
    const cells = '36 78 66 33 57 43 37 49 69 54 45 52 74 18 61 80 23 34 30 68 16 47 39 60 53 77 48 9 40 67'
      .split(' ')
      .map(Number);
    expect(hashOrder(cells, (c) => c).join(' ')).toBe(
      '66 67 68 69 9 74 77 78 80 16 18 23 30 33 34 36 37 39 40 43 45 47 48 49 52 53 54 57 60 61'
    );
  });
});
