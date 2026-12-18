/**
 * Finned Franken X-Wing and Swordfish (src/engine/techniques/finnedFranken.ts),
 * held to HoDoKu itself and to the truth (docs/hodoku-comparison-2026-12.md):
 *
 * - at each of the 10 positions where HoDoKu's own paths of the owner's
 *   batch took a Finned Franken Swordfish
 *   (tests/fixtures/hodoku-finned-franken-2026-12.json,
 *   scripts/hodoku-finned-franken.ts), sudokUI's finder finds a fish that
 *   removes exactly what HoDoKu's removed;
 * - every step either finder gives, at those positions and along the solve
 *   paths of the stored practice puzzles, removes only candidates the
 *   solution does not hold, and the hint says so: its fins see every
 *   removal, its base and cover sets are as it names them.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { emptyGrid, parseGrid, cloneGrid, cellName, sees, UNITS, bit, isSolved } from '../src/engine/board';
import type { Grid } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { findStep, findNextStep, applyStep } from '../src/engine/humanSolver';
import { walkFrames } from '../src/engine/hintFrames';
import type { Step } from '../src/engine/steps';
import practice from '../src/content/practicePuzzles.json';

interface Position {
  line: number;
  puzzle: string;
  stepIndex: number;
  tech: string;
  hodoku: string;
  elim: string[];
  values: string;
  cands: number[];
}

const POSITIONS: Position[] = JSON.parse(readFileSync('tests/fixtures/hodoku-finned-franken-2026-12.json', 'utf8'));
const gridOf = (p: Position): Grid => {
  const g = emptyGrid();
  for (let i = 0; i < 81; i++) {
    g.values[i] = Number(p.values[i]);
    g.cands[i] = p.cands[i];
  }
  return g;
};
const removals = (s: Step) => s.eliminations.map((e) => `${cellName(e.cell)}<>${e.digit}`).sort();

/** a step's own claims: true of the solution, its fins seeing every removal, its sets in the cells it names */
function claims(step: Step, g: Grid, sol: ArrayLike<number>, at: string) {
  expect(step.placements, at).toEqual([]);
  expect(step.eliminations.length, at).toBeGreaterThan(0);
  for (const e of step.eliminations) expect(sol[e.cell], `${at}: removes ${e.digit} from ${cellName(e.cell)}`).not.toBe(e.digit);
  const d = step.eliminations[0].digit;
  expect(step.fins!.length, at).toBeGreaterThan(0);
  for (const e of step.eliminations) for (const f of step.fins!) expect(sees(e.cell, f.cell), `${at}: ${cellName(e.cell)} sees the fin ${cellName(f.cell)}`).toBe(true);
  // the base sets hold every candidate of the fish and the fins, and nothing else of the digit
  const base = step.units!.filter((u) => u.role === 'primary').map((u) => u.unit);
  const inBase = new Set(base.flatMap((u) => UNITS[u].filter((c) => g.values[c] === 0 && g.cands[c] & bit(d))));
  expect([...inBase].sort((a, b) => a - b), at).toEqual([...new Set([...step.primary!, ...step.fins!].map((x) => x.cell))].sort((a, b) => a - b));
  // a box takes part, else it is a basic finned fish
  expect(step.units!.some((u) => u.unit >= 18), at).toBe(true);
  // the walk: the base, the covers, the fins, then the conclusion
  expect(walkFrames(step).length, at).toBe(4);
}

describe('Finned Franken fish at the positions where HoDoKu took one', () => {
  it('the fixture holds the 10 Finned Franken Swordfish of the batch of 2,472 puzzles', () => {
    expect(POSITIONS.length).toBe(10);
    expect(new Set(POSITIONS.map((p) => p.tech))).toEqual(new Set(['FINNED_FRANKEN_SWORDFISH']));
  });

  it("removes exactly what HoDoKu's removed, and every claim of its hint is true", () => {
    for (const p of POSITIONS) {
      const at = `#${p.line} step ${p.stepIndex}: ${p.hodoku}`;
      const g = gridOf(p);
      const step = findStep('FINNED_FRANKEN_SWORDFISH', g);
      expect(step, at).not.toBeNull();
      expect(removals(step!), at).toEqual([...p.elim].sort());
      claims(step!, g, solve(parseGrid(p.puzzle)!)!.values, at);
      // the X-Wing finder, where it fires here, is as true
      const xw = findStep('FINNED_FRANKEN_X_WING', g);
      if (xw) claims(xw, g, solve(parseGrid(p.puzzle)!)!.values, `${at} (X-Wing)`);
    }
  });
});

describe('Finned Franken fish along the solve paths of the stored practice puzzles', () => {
  it('finds them where the solver does, each true and as its hint says', { timeout: 300_000 }, () => {
    const pool = (practice as Record<string, { puzzle: string }[]>).FINNED_FRANKEN_SWORDFISH;
    expect(pool.length).toBeGreaterThan(0);
    let taken = 0;
    for (const { puzzle } of pool) {
      const g = parseGrid(puzzle)!;
      const sol = solve(cloneGrid(g))!.values;
      for (let s = 0; s < 400 && !isSolved(g); s++) {
        const next = findNextStep(g)!;
        if (next.tech === 'FINNED_FRANKEN_SWORDFISH' || next.tech === 'FINNED_FRANKEN_X_WING') {
          taken++;
          claims(next, g, sol, `${puzzle} step ${s}: ${next.description}`);
        }
        applyStep(g, next);
      }
    }
    // every practice puzzle needs one
    expect(taken).toBeGreaterThanOrEqual(pool.length);
  });
});
