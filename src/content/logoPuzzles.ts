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
