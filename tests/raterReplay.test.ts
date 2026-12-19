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
 * Every technique HoDoKu rates with by default is ported (18 December 2026),
 * so every position is checked, and no step differs. Then the rater, run on
 * its own, must give HoDoKu's level and score, and the rater must stay apart
 * from the engine and the app (docs/hodoku-rater.md).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { HodokuSudoku } from '../src/rater/hodokuSudoku';
import { UNITS, bit } from '../src/engine/board';
import { cellIndex, readHodokuFile } from '../scripts/hodokuOutput';
import { replayPorted } from '../scripts/hodokuRaterReplay';
import { rateHodoku } from '../src/rater/rate';

describe("the rater's ported finders, at every position of HoDoKu's paths", () => {
  const notSingles = (r: ReturnType<typeof replayPorted>) =>
    r.mismatches.map((m) => m.hodoku.split(':')[0]).filter((t) => !/Single|Full House/.test(t));

  it("the 2,472 puzzles: every one of 153,747 steps is HoDoKu's (18 December 2026, all ported)", () => {
    const r = replayPorted(readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz'));
    expect(r.positions).toBe(153747);
    expect(r.checked).toBe(153747);
    expect(notSingles(r)).toEqual([]);
    expect(r.mismatches.length).toBe(0);
  }, 240000);

  // every fourth puzzle, to keep the suite quick; scripts/hodoku-rater-compare.ts measures all 10,000
  it("a quarter of the held-out 10,000: every one of 154,970 steps is HoDoKu's (18 December 2026, all ported)", () => {
    const puzzles = readHodokuFile('tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz').filter(
      (_, k) => k % 4 === 0
    );
    const r = replayPorted(puzzles);
    expect(r.positions).toBe(154970);
    expect(r.checked).toBe(154970);
    expect(notSingles(r)).toEqual([]);
    expect(r.mismatches.length).toBe(0);
  }, 240000);
});

describe('the rater against HoDoKu', () => {
  it("gives HoDoKu's level and exact score for the batch's first 200 puzzles and every 50th of the held-out 10,000 (18 December 2026)", () => {
    const puzzles = [
      ...readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz').slice(0, 200),
      ...readHodokuFile('tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz').filter((_, k) => k % 50 === 0)
    ];
    expect(puzzles.length).toBe(400);
    const wrong = puzzles
      .map((p) => ({ p, r: rateHodoku(p.givens)! }))
      .filter(({ p, r }) => r.score !== p.score || r.level !== p.level)
      .map(({ p, r }) => `${p.label}: HoDoKu ${p.level} ${p.score}, rater ${r.level} ${r.score}`);
    expect(wrong).toEqual([]);
  }, 240000);
});

describe("the rater's early stop", () => {
  it('changes no rating: a puzzle is rated as before up to its own level, and stopped above a lower one', () => {
    const p = readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz').find((x) => x.level === 'Unfair')!;
    const full = rateHodoku(p.givens)!;
    expect(rateHodoku(p.givens, { maxLevel: 'Unfair' })).toEqual(full);
    expect(rateHodoku(p.givens, { maxLevel: 'Extreme' })).toEqual(full);
    expect(rateHodoku(p.givens, { maxLevel: 'Hard' })).toBeNull();
  });
});

describe('the rater stands apart', () => {
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []
    );

  it("uses none of the engine's finders, so a change to the engine cannot change it", () => {
    for (const file of sources('src/rater'))
      for (const [, from] of readFileSync(file, 'utf8').matchAll(/from '(\.\.\/engine\/[^']+)'/g))
        expect([file, from]).toEqual([file, expect.stringMatching(/^\.\.\/engine\/(board|bruteForce)$/)]);
  });

  it('reaches the app through one module only, src/engine/published.ts', () => {
    const published = join('src', 'engine', 'published.ts');
    for (const file of sources('src').filter((f) => !f.startsWith(join('src', 'rater'))))
      expect([file, /from '[^']*\/rater\//.test(readFileSync(file, 'utf8'))]).toEqual([file, file === published]);
  });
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
