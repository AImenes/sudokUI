import { expect, it } from 'vitest';
import { FIRST_PUZZLE } from '../src/content/firstPuzzle';
import { parseGrid } from '../src/engine/board';
import { countSolutions } from '../src/engine/bruteForce';
import { hodokuFigure } from '../src/engine/published';

it('the printed board is a unique Easy puzzle with its published score', () => {
  const { puzzle, score, level } = FIRST_PUZZLE;
  expect(puzzle.replaceAll('.', '')).toHaveLength(30);
  expect(countSolutions(parseGrid(puzzle)!, 2)).toBe(1);
  expect(hodokuFigure(puzzle)).toMatchObject({ score, level });
});
