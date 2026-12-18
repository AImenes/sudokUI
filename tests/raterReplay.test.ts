/**
 * The HoDoKu-compatible rater against HoDoKu's own paths
 * (docs/hodoku-rater.md). HoDoKu's paths for the owner's batches are
 * replayed through the rater's state (src/rater/hodokuSudoku.ts), and at
 * every position the rater's ported finders are asked in HoDoKu's order, as
 * HoDoKu's solver asks them: up to HoDoKu's own technique each must find
 * nothing, and HoDoKu's own technique, where ported, must find HoDoKu's
 * very step. Singles come from HoDoKu's queues: Full House first, then the
 * oldest Naked Single, then the oldest Hidden Single.
 *
 * The positions where they differ are all singles taken in another order
 * right after a technique not yet ported: its removals are replayed in the
 * order HoDoKu prints them, not the order its finder removes them in, so new
 * singles join the queue in another order. The counts fall to zero as the
 * techniques are ported (parts 3 and 4).
 */
import { describe, it, expect } from 'vitest';
import { HodokuSudoku } from '../src/rater/hodokuSudoku';
import { UNITS, bit } from '../src/engine/board';
import { cellIndex, readHodokuFile } from '../scripts/hodokuOutput';
import { replayPorted } from '../scripts/hodokuRaterReplay';
import { rateHodoku } from '../src/rater/rate';

describe("the rater's ported finders, at every position of HoDoKu's paths", () => {
  const notSingles = (r: ReturnType<typeof replayPorted>) =>
    r.mismatches.map((m) => m.hodoku.split(':')[0]).filter((t) => !/Single|Full House/.test(t));

  it('the 2,472 puzzles: 8 of 151,079 steps differ, all singles (18 December 2026, wings and single-digit patterns ported)', () => {
    const r = replayPorted(readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz'));
    expect(r.positions).toBe(153747);
    expect(r.checked).toBe(151079);
    expect(notSingles(r)).toEqual([]);
    expect(r.mismatches.length).toBe(8);
  }, 120000);

  // every fourth puzzle, to keep the suite quick; scripts/hodoku-rater-compare.ts measures all 10,000
  it('a quarter of the held-out 10,000: 3 of 152,436 steps differ, all singles (18 December 2026, wings and single-digit patterns ported)', () => {
    const puzzles = readHodokuFile('tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz').filter(
      (_, k) => k % 4 === 0
    );
    const r = replayPorted(puzzles);
    expect(r.positions).toBe(154970);
    expect(r.checked).toBe(152436);
    expect(notSingles(r)).toEqual([]);
    expect(r.mismatches.length).toBe(3);
  }, 120000);
});

describe('the rater against HoDoKu', () => {
  it("gives HoDoKu's exact score for 199 and its level for all of the batch's first 200 puzzles (18 December 2026, wings ported)", () => {
    const puzzles = readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz').slice(0, 200);
    const rated = puzzles.map((p) => ({ p, r: rateHodoku(p.givens)! }));
    expect(rated.filter(({ p, r }) => r.score === p.score).length).toBe(199);
    expect(rated.filter(({ p, r }) => r.level === p.level).length).toBe(200);
  }, 120000);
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

  it("the counts follow every cell set and candidate removed on HoDoKu's paths", () => {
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
