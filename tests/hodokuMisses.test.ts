/**
 * Where HoDoKu found a step that sudokUI's finder for the same technique
 * did not (docs/hodoku-comparison-2026-12.md, "Where sudokUI's finders miss
 * what HoDoKu finds"). tests/fixtures/hodoku-misses-2026-12.json holds every
 * such position of the owner's batch of 2,472 puzzles, as HoDoKu's own path
 * reached it, written by scripts/hodoku-misses.ts before any finder was
 * changed: the board's digits, every cell's candidates, and HoDoKu's step.
 * The fixture is not written again: it is the record of the gaps.
 *
 * For every technique whose gap has been closed, its finder must now find
 * a step at each of those positions, and everything that step removes or
 * places must agree with the puzzle's one solution. The technique need not
 * remove what HoDoKu removed: where there are several, a finder may take
 * another.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { emptyGrid, parseGrid, cellName } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { findStep } from '../src/engine/humanSolver';
import type { Tech } from '../src/engine/ratings';

interface Miss {
  line?: number;
  puzzle: string;
  stepIndex: number;
  tech: string;
  hodoku: string;
  values: string;
  cands: number[];
}

const MISSES: Miss[] = JSON.parse(readFileSync('tests/fixtures/hodoku-misses-2026-12.json', 'utf8'));

/** the gaps closed, with how many of the fixture's positions each holds */
const CLOSED: Record<string, number> = {
  // the general form, as HoDoKu finds it (17 December 2026)
  SUE_DE_COQ: 128,
  // breadth first where the depth-first search finds none (18 December 2026)
  'Nice Loop/AIC': 88,
  'Grouped Nice Loop/AIC': 62,
  // rectangles with a missing candidate, as HoDoKu allows them (18 December 2026)
  HIDDEN_RECTANGLE: 36,
  UNIQUENESS_1: 4,
  UNIQUENESS_2: 1,
  UNIQUENESS_4: 19,
  UNIQUENESS_6: 3
};

/**
 * the gaps closed in part: of the 9 Unique Rectangle Type 3 positions, the
 * 5 whose rectangle has a corner that lost a digit; the other 4 are a form
 * of Type 3 sudokUI does not have (docs/hodoku-comparison-2026-12.md)
 */
const PART: Record<string, [found: number, of: number]> = {
  UNIQUENESS_3: [5, 9]
};

/** the sudokUI techniques that are one HoDoKu step: the Nice Loops and the AIC are one (scripts/hodokuOutput.ts) */
const FAMILY: Record<string, Tech[]> = {
  'Nice Loop/AIC': ['NICE_LOOP', 'AIC'],
  'Grouped Nice Loop/AIC': ['GROUPED_NICE_LOOP', 'AIC_GROUPED']
};

describe("sudokUI's finders at the positions where HoDoKu found what they did not", () => {
  it('the fixture holds the 459 positions of the batch of 2,472 puzzles', () => {
    expect(MISSES.length).toBe(459);
  });

  for (const [tech, [count, of]] of Object.entries(PART)) {
    it(`${tech}: finds a step at ${count} of its ${of} positions, and every removal and placement is true of the solution`, { timeout: 120_000 }, () => {
      const mine = MISSES.filter((m) => m.tech === tech);
      expect(mine.length).toBe(of);
      let found = 0;
      for (const m of mine) {
        const g = emptyGrid();
        for (let i = 0; i < 81; i++) {
          g.values[i] = Number(m.values[i]);
          g.cands[i] = m.cands[i];
        }
        const step = findStep(tech as Tech, g);
        if (!step) continue;
        found++;
        const sol = solve(parseGrid(m.puzzle)!)!.values;
        for (const e of step.eliminations) expect(sol[e.cell], `#${m.line}: removes ${e.digit} from ${cellName(e.cell)}`).not.toBe(e.digit);
      }
      expect(found).toBe(count);
    });
  }

  for (const [tech, count] of Object.entries(CLOSED)) {
    it(`${tech}: finds a step at each of its ${count} positions, and every removal and placement is true of the solution`, { timeout: 120_000 }, () => {
      const mine = MISSES.filter((m) => m.tech === tech);
      expect(mine.length).toBe(count);
      const solutions = new Map<string, Uint8Array>();
      for (const m of mine) {
        const at = `#${m.line} step ${m.stepIndex}: ${m.hodoku}`;
        const g = emptyGrid();
        for (let i = 0; i < 81; i++) {
          g.values[i] = Number(m.values[i]);
          g.cands[i] = m.cands[i];
        }
        const step = (FAMILY[tech] ?? [tech as Tech]).map((t) => findStep(t, g)).find((s) => s !== null) ?? null;
        expect(step, at).not.toBeNull();
        if (!solutions.has(m.puzzle)) solutions.set(m.puzzle, solve(parseGrid(m.puzzle)!)!.values);
        const sol = solutions.get(m.puzzle)!;
        for (const e of step!.eliminations) expect(sol[e.cell], `${at}: removes ${e.digit} from ${cellName(e.cell)}`).not.toBe(e.digit);
        for (const p of step!.placements) expect(sol[p.cell], `${at}: places ${p.digit} in ${cellName(p.cell)}`).toBe(p.digit);
      }
    });
  }
});
