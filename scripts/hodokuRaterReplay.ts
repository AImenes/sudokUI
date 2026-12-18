// HoDoKu's paths replayed through the HoDoKu-compatible rater's own state
// (src/rater/), for scripts/hodoku-rater-singles.ts and the rater's tests
// (docs/hodoku-rater.md).
import { HodokuSudoku, type Single } from '../src/rater/hodokuSudoku';
import { cellName } from '../src/engine/board';
import { SINGLES, cellIndex, type Puzzle } from './hodokuOutput';

export interface SinglesMismatch {
  label: string;
  /** the step's number on HoDoKu's path, from 1 */
  step: number;
  hodoku: string;
  rater: string;
}
export interface SinglesReplay {
  puzzles: number;
  positions: number;
  mismatches: SinglesMismatch[];
}

const name = (s: Single | null) => (s ? `${s.tech} ${cellName(s.cell)}=${s.digit}` : 'none');

/**
 * At each step of each HoDoKu path, the single the rater takes there, asked
 * as HoDoKu's solver asks (Full House, Naked Single, Hidden Single), against
 * HoDoKu's step: its single, or none where HoDoKu took another technique.
 * Then HoDoKu's step is played, its removals in the order HoDoKu prints them.
 */
export function replaySingles(puzzles: Puzzle[]): SinglesReplay {
  let positions = 0;
  const mismatches: SinglesMismatch[] = [];
  for (const p of puzzles) {
    const s = HodokuSudoku.fromString(p.givens);
    p.steps.forEach((h, k) => {
      const ours = name(s.findFullHouse() ?? s.findNakedSingle() ?? s.findHiddenSingle());
      const theirs = SINGLES.has(h.tech) ? `${h.tech} ${h.place[0]}` : 'none';
      positions++;
      if (ours !== theirs)
        mismatches.push({
          label: p.label,
          step: k + 1,
          hodoku: h.raw,
          rater: ours
        });
      for (const e of h.elim) s.delCandidate(cellIndex(e), Number(e.slice(-1)));
      for (const e of h.place) s.setCell(cellIndex(e), Number(e.slice(-1)));
    });
  }
  return { puzzles: puzzles.length, positions, mismatches };
}
