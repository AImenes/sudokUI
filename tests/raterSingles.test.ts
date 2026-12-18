/**
 * The HoDoKu-compatible rater takes singles as HoDoKu does
 * (docs/hodoku-rater.md, part 2): from the queues HoDoKu's Sudoku2 fills as
 * cells are set and candidates removed, Full House first, then the oldest
 * Naked Single, then the oldest Hidden Single. HoDoKu's own paths for the
 * owner's batches are replayed through the rater's port
 * (src/rater/hodokuSudoku.ts); at each step the rater's single must be
 * HoDoKu's, or both must have none.
 *
 * The positions where they differ all follow a step that removes several
 * candidates: HoDoKu removes them in the order its finder lists them (a
 * Locked Pair's row, then its column, then its box), the replay in the
 * order HoDoKu prints them, so new singles join the queue in another order.
 * Those counts fall as the rater's finders take HoDoKu's order (part 3).
 */
import { describe, it, expect } from 'vitest';
import { HodokuSudoku } from '../src/rater/hodokuSudoku';
import { UNITS, bit } from '../src/engine/board';
import { cellIndex, readHodokuFile } from '../scripts/hodokuOutput';
import { replaySingles } from '../scripts/hodokuRaterReplay';

describe("the rater's singles, against HoDoKu's paths", () => {
  it('the 2,472 puzzles: 112 of 153,747 positions differ, in 39 puzzles (18 December 2026)', () => {
    const r = replaySingles(readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz'));
    expect(r.positions).toBe(153747);
    expect(r.mismatches.length).toBe(112);
    expect(new Set(r.mismatches.map((m) => m.label)).size).toBe(39);
  });

  it('the held-out 10,000: 221 of 619,227 positions differ, in 118 puzzles (18 December 2026)', () => {
    const r = replaySingles(readHodokuFile('tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz'));
    expect(r.positions).toBe(619227);
    expect(r.mismatches.length).toBe(221);
    expect(new Set(r.mismatches.map((m) => m.label)).size).toBe(118);
  }, 30000);
});

describe("the rater's grid keeps HoDoKu's counts", () => {
  /** free[house, digit] must be the number of the house's cells that hold the digit */
  const countsHold = (s: HodokuSudoku) =>
    UNITS.every((cells, house) =>
      [1, 2, 3, 4, 5, 6, 7, 8, 9].every(
        (d) => s.free[house * 10 + d] === cells.filter((c) => s.cells[c] & bit(d)).length
      )
    );

  it('the last cell of a row is a Full House, found before it is taken as a Naked Single', () => {
    const s = HodokuSudoku.fromString('12345678.' + '.'.repeat(72));
    expect(countsHold(s)).toBe(true);
    expect(s.findFullHouse()).toEqual({ tech: 'FULL_HOUSE', cell: 8, digit: 9 });
    // the Full House is read from the Naked Single queue, not taken from it
    expect(s.findNakedSingle()).toEqual({ tech: 'NAKED_SINGLE', cell: 8, digit: 9 });
    expect(s.findNakedSingle()).toBeNull();
  });

  it('the counts follow every cell set and candidate removed on HoDoKu\'s paths', () => {
    for (const p of readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz').slice(0, 50)) {
      const s = HodokuSudoku.fromString(p.givens);
      expect(countsHold(s)).toBe(true);
      for (const h of p.steps) {
        for (const e of h.elim) s.delCandidate(cellIndex(e), Number(e.slice(-1)));
        for (const e of h.place) s.setCell(cellIndex(e), Number(e.slice(-1)));
        expect(countsHold(s)).toBe(true);
      }
      expect(s.isSolved()).toBe(true);
    }
  });
});
