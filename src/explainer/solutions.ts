// Written for sudokUI in December 2026. It holds nothing of Sudoku Explainer's
// code. Part of sudokUI, under the GNU General Public License, version 3: see
// LICENSE. No warranty.
//
// The check for one solution, for the Explainer-compatible rater. Sudoku
// Explainer has one of its own that this one does not follow: this one looks
// at the time, as a grid with few clues and no solution can keep a brute force
// busy for long.
import { ALL_CANDS } from '../engine/board';
import type { Clock } from './clock';
import { COUNT, ExplainerGrid, LOWEST, REGION_CELLS } from './grid';

/** the grids of the search, one for each depth, for all the counts */
const levels: ExplainerGrid[] = [];

/**
 * The number of solutions of a grid with these candidates, counted up to
 * `limit`. The grid is left as it was. Throws OutOfTime when the clock's
 * budget is spent.
 */
export function countSolutions(grid: ExplainerGrid, limit: number, clock: Clock): number {
  // two clues that clash: the search below never puts one there, and does not look for it
  for (const cells of REGION_CELLS) {
    let seen = 0;
    for (const cell of cells) {
      const value = grid.values[cell] && 1 << (grid.values[cell] - 1);
      if (seen & value) return 0;
      seen |= value;
    }
  }
  return search(grid, 0, limit, clock);
}

function search(from: ExplainerGrid, depth: number, limit: number, clock: Clock): number {
  clock.check();
  const grid = (levels[depth] ??= new ExplainerGrid());
  from.copyTo(grid);
  if (!placeSingles(grid)) return 0;
  // the fewest ways on: a cell's candidates, or the places a region has for a value
  let ways: number[] = [];
  let fewest = 10;
  for (let cell = 0; cell < 81 && fewest > 2; cell++) {
    const candidates = grid.candidates[cell];
    if (candidates === 0 || COUNT[candidates] >= fewest) continue;
    fewest = COUNT[candidates];
    ways = [];
    for (let m = candidates; m; m &= m - 1) ways.push(cell * 9 + LOWEST[m]);
  }
  if (ways.length === 0) return 1;
  for (let at = 0; at < 27 * 9 && fewest > 2; at++) {
    const positions = grid.positions[at];
    if (positions === 0 || COUNT[positions] >= fewest) continue;
    fewest = COUNT[positions];
    ways = [];
    for (let m = positions; m; m &= m - 1) ways.push(REGION_CELLS[Math.floor(at / 9)][LOWEST[m]] * 9 + (at % 9));
  }
  let count = 0;
  const next = (levels[depth + 1] ??= new ExplainerGrid());
  for (let i = 0; i < ways.length && count < limit; i++) {
    grid.copyTo(next);
    next.setValue(Math.floor(ways[i] / 9), (ways[i] % 9) + 1);
    count += search(next, depth + 1, limit - count, clock);
  }
  return count;
}

/**
 * Fills every cell with one candidate and every last place of a value, until
 * there are none. False when a cell or a value has nothing left.
 */
function placeSingles(grid: ExplainerGrid): boolean {
  for (let changed = true; changed; ) {
    changed = false;
    for (let cell = 0; cell < 81; cell++) {
      if (grid.values[cell] !== 0) continue;
      const candidates = grid.candidates[cell];
      if (candidates === 0) return false;
      if (COUNT[candidates] > 1) continue;
      grid.setValue(cell, LOWEST[candidates] + 1);
      changed = true;
    }
    for (let region = 0; region < 27; region++) {
      const cells = REGION_CELLS[region];
      let left = ALL_CANDS;
      for (let i = 0; i < 9; i++) if (grid.values[cells[i]] !== 0) left &= ~(1 << (grid.values[cells[i]] - 1));
      for (; left; left &= left - 1) {
        const value = LOWEST[left] + 1;
        const positions = grid.positionsOf(region, value);
        if (positions === 0) return false;
        if (COUNT[positions] > 1) continue;
        grid.setValue(cells[LOWEST[positions]], value);
        changed = true;
      }
    }
  }
  return true;
}
