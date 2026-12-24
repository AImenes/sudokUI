import { describe, it, expect } from 'vitest';
import { RATING_EXAMPLES, RATING_GUIDE } from '../src/content/ratingGuide';
import { report } from '../src/sudokuiRating';
import { workShares } from '../src/ui/ownRatingText';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';

describe('The interactive example in the rating guide', () => {
  it('changes only the top left cell, preserves the solution and opens a singles path', () => {
    const [original, extra] = RATING_EXAMPLES;
    const solved = (s: string) => gridToString(solve(parseGrid(s)!)!);
    expect(original.grid[0]).toBe('.');
    expect(extra.grid).toBe('2' + original.grid.slice(1));
    expect(solved(original.grid)).toBe(solved(extra.grid));
    expect(report(original.grid).parts?.hardRounds).toBe(1);
    expect(report(extra.grid).parts).toMatchObject({ simpleRounds: 0, hardRounds: 0 });
  });

  it('draws the whole work of each puzzle against the original’s', () => {
    const work = RATING_EXAMPLES.map(({ grid }) => {
      const { answer } = report(grid);
      return answer.status === 'rated' ? answer.work : NaN;
    });
    expect(RATING_EXAMPLES.map((e) => e.work)).toEqual(work.map((w) => Math.round((100 * w) / work[0])));
  });

  it('writes a rating in digits alone, and keeps a mark that follows a space on its line, in every language', () => {
    for (const guide of Object.values(RATING_GUIDE)) {
      for (const text of Object.values(guide).flat()) expect(text).not.toMatch(/\d[,.\s]\d{3}| [?!:;»%]|« /);
    }
  });

  for (const { grid, rating, shares } of RATING_EXAMPLES) {
    it(`shows the preview score of ${rating} and the same breakdown as the card`, () => {
      const { answer, parts } = report(grid);
      expect(answer).toMatchObject({ status: 'rated', rating, estimate: false });
      const { digits, simple, hard } = workShares(parts!);
      expect([digits, simple, hard]).toEqual(shares);
    });
  }
});
