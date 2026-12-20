import type { Level } from '../engine/ratings';
import { FIRST_PUZZLE } from './firstPuzzle';
import puzzles from './logoPuzzles.json';

// Only the givens, in reading order, and the published score vary. Keep
// the rated digits intact. Renumbering them can change the solver's path.
export const LOGO_COUNT = puzzles.Easy.length;

export function logoPuzzle(level: Level, index: number) {
  const [digits, score] = puzzles[level][index] as [string, number];
  let i = 0;
  const puzzle = FIRST_PUZZLE.puzzle.replace(/[1-9]/g, () => digits[i++]);
  return { puzzle, score, level };
}

// Permanent S1 numbers, initially ordered by HoDoKu score (ties by source
// index). Never renumber a saved personal best when a rating changes.
// The random draw history uses the original JSON indices, not these numbers.
const order: Record<Level, number[]> = {
  Easy: [5, 21, 38, 16, 35, 15, 30, 46, 0, 34, 49, 10, 27, 39, 8, 26, 47, 17, 32, 45, 14, 24, 41, 3, 28, 43, 11, 31, 42, 6, 22, 40, 13, 23, 18, 37, 2, 29, 48, 12, 36, 7, 33, 44, 19, 4, 25, 9, 20, 1],
  Medium: [17, 47, 10, 46, 18, 0, 37, 23, 40, 26, 12, 27, 43, 28, 7, 49, 24, 15, 13, 33, 29, 45, 3, 25, 21, 34, 35, 11, 44, 32, 5, 48, 19, 16, 20, 42, 2, 41, 14, 38, 8, 39, 9, 30, 31, 22, 4, 6, 36, 1],
  Hard: [23, 21, 7, 19, 46, 0, 36, 43, 10, 38, 30, 6, 13, 28, 37, 8, 11, 45, 27, 44, 3, 12, 47, 31, 33, 17, 41, 35, 5, 22, 34, 25, 2, 29, 24, 40, 42, 15, 26, 18, 39, 4, 48, 49, 32, 16, 20, 9, 1, 14],
  Unfair: [23, 36, 1, 44, 28, 17, 45, 40, 10, 35, 13, 33, 3, 29, 34, 46, 18, 20, 39, 5, 19, 16, 43, 42, 25, 32, 2, 41, 30, 48, 12, 38, 9, 14, 11, 27, 37, 4, 24, 6, 21, 7, 31, 15, 22, 47, 0, 49, 8, 26],
  Extreme: [22, 31, 44, 42, 2, 39, 14, 7, 15, 13, 30, 27, 47, 5, 19, 41, 8, 18, 49, 40, 23, 38, 0, 43, 9, 45, 33, 20, 21, 32, 4, 25, 46, 11, 34, 24, 10, 29, 48, 16, 28, 26, 3, 35, 12, 37, 6, 17, 1, 36]
};

export const numberedLogoPuzzle = (level: Level, number: number) => logoPuzzle(level, order[level][number - 1]);
export const logoKey = (level: Level, number: number) => `s1-${level}-${number}`;

const shape = FIRST_PUZZLE.puzzle.replace(/[1-9]/g, '#');

/** Match the original givens, so the opening puzzle and a resumed game
 * belong to the same collection as a puzzle picked by number. */
export function logoNumber(level: Level, puzzle: string): number | undefined {
  if (puzzle.replace(/[1-9]/g, '#') !== shape) return;
  const digits = puzzle.replaceAll('.', '');
  const index = puzzles[level].findIndex(([d]) => d === digits);
  if (index >= 0) return order[level].indexOf(index) + 1;
}
