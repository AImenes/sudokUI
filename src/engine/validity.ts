// Why a puzzle cannot be played, checked in the one order the app checks
// it: too few givens, two givens that clash, a string that is no grid, no
// solution, more than one. The store puts the fault into words for the
// player (src/state/gameStore.ts, validatePuzzle, which every import,
// custom entry and link goes through); the worker checks a puzzle the same
// way before it rates one for the Import dialog's preview (worker.ts,
// previewRating), so the preview refuses exactly what Load refuses. Counting
// the solutions can take seconds on a sparse grid, which is why the
// preview does it off the main thread.
import { parseGrid, UNITS } from './board';
import { countSolutions } from './bruteForce';

export type PuzzleFault =
  | { fault: 'few'; givens: number }
  | { fault: 'clash'; digit: string }
  | { fault: 'unreadable' }
  | { fault: 'none' }
  | { fault: 'several' };

/** fewer givens than this and no sudoku has a unique solution */
export const MIN_GIVENS = 17;

/** what stops the puzzle (81 characters, digits with dots or zeros) from being played; null when nothing does */
export function puzzleFault(puzzle: string): PuzzleFault | null {
  const givens = [...puzzle].filter((ch) => ch >= '1' && ch <= '9').length;
  if (givens < MIN_GIVENS) return { fault: 'few', givens };
  for (const unit of UNITS) {
    const seen = new Set<string>();
    for (const c of unit) {
      const ch = puzzle[c];
      if (ch < '1' || ch > '9') continue;
      if (seen.has(ch)) return { fault: 'clash', digit: ch };
      seen.add(ch);
    }
  }
  const g = parseGrid(puzzle);
  if (!g) return { fault: 'unreadable' };
  const solutions = countSolutions(g, 2);
  if (solutions === 0) return { fault: 'none' };
  if (solutions > 1) return { fault: 'several' };
  return null;
}
