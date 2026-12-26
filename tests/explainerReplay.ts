/**
 * The Explainer-compatible rater (src/explainer/) against Sudoku Explainer's
 * own paths, for the tests explainerReplay.test.ts, .2 and .3, which take a
 * share of the puzzles each, so that Vitest can run them side by side. The
 * rater solves each puzzle on its own, and every step must be Explainer's:
 * the same rule, rating, cells and values, in the same order. ER, EP and ED
 * then have to be the same, and are compared too.
 *
 * The answer key was printed by SukakuExplainer 1.18.1 set to the rules and
 * ratings of Sudoku Explainer 1.2.1. It holds
 *   1,533 puzzles, all of the Cloud Sudoku data set (CC0);
 *     778 made by sudokUI's own generator, from the three
 *         hodoku-batch-2026-12*.txt: a sample with every kind of step (a rule
 *         and its rating) that occurs in any of the 12,472 of the key;
 *      11 much harder ones, ER 9.4 to 10.9, with nested chains. One is a
 *         well-known puzzle, David Filmer's "Unsolveable" no. 28 (2011). Ten
 *         are made from well-known puzzles, by one to three clues added,
 *         moved or left out: five from that one, two from AI Escargot, and
 *         one each from Arto Inkala's of 2010, Easter Monster and Fata
 *         Morgana.
 * Six of these are there because next to no puzzle depends on some order or
 * tie-break of Explainer's, and they do: for the third cell of an aligned
 * triplet it is one puzzle in 14,005. Do not thin the fixture by hand.
 * scripts/build-explainer-key.ts built it. The whole key of 14,005 puzzles was
 * measured with scripts/explainer-compare.ts: all the same, 24 December 2026.
 */
import { it, expect } from 'vitest';
import { firstDifference, printPath, readKeyFile, type KeyPuzzle } from '../scripts/explainerKey';
import { rateExplainer } from '../src/explainer/rate';

export const key = readKeyFile('tests/fixtures/explainer-key-2026-12.txt.gz');

/** the shares, one for each test file */
export const SHARES = [1, 2, 3];

/**
 * The puzzles of a share. The two hardest, rated 10.5 and 10.9, take a third
 * of the time: they are the first share, and the others come by turns in the
 * second and the third.
 */
export const shareOf = (share: number): KeyPuzzle[] =>
  key.filter(({ er }, i) => share === (Number(er) >= 10.5 ? 1 : 2 + (i % 2)));

export function holdReplay(share: number): void {
  const puzzles = shareOf(share);

  it(`share ${share}, ${puzzles.length} puzzles: every step of the path, ER, EP and ED are the same`, () => {
    const wrong: string[] = [];
    for (const { label, puzzle, steps, er, ep, ed } of puzzles) {
      const ours = rateExplainer(puzzle)!;
      const path = printPath(ours);
      const at = firstDifference(path, steps);
      if (at >= 0) wrong.push(`${label} ${puzzle} step ${at + 1}: Explainer ${steps[at]}, ours ${path[at]}`);
      const ratings = [ours.er, ours.ep, ours.ed].map((rating) => rating.toFixed(1)).join(' ');
      if (ratings !== `${er} ${ep} ${ed}`)
        wrong.push(`${label} ${puzzle}: Explainer ${er} ${ep} ${ed}, ours ${ratings}`);
      if (ours.atLeast) wrong.push(`${label} ${puzzle}: not finished`);
    }
    expect(wrong).toEqual([]);
  }, 240000);
}
