import { describe, expect, it } from 'vitest';
import { FIRST_PUZZLE } from '../src/content/firstPuzzle';
import { LEVELS } from '../src/engine/ratings';
import { boards, entry, ExampleReport, overflow, snapshot, type Attempt } from '../scripts/s-collection/model';
import { fixture, preview } from '../scripts/s-collection/report';

const game: Attempt = {
  info: { ...FIRST_PUZZLE, practiceTech: null }, optedIn: true, dontCount: false,
  started: true, alreadyRecorded: false, first: 'yes', assisted: false, untimed: false, elapsedMs: 900_000
};
const id = 's1-Easy-9';

describe('S collection admin proposal, synthetic only', () => {
  it('uses permanent numbers even where scores coincide', () => {
    expect(new Set(boards.map(b => b.id)).size).toBe(250);
    for (const level of LEVELS) expect(boards.filter(b => b.level === level)).toHaveLength(50);
    expect(boards.slice(0, 2).map(b => [b.id, b.rating])).toEqual([['s1-Easy-1', 204], ['s1-Easy-2', 204]]);
    expect(boards[8]).toMatchObject({ id, rating: 234 });
  });

  it('reports no opening impression, opted-out game or repeated win after Undo', () => {
    for (const change of [{ started: false }, { optedIn: false }, { dontCount: true }, { alreadyRecorded: true }]) {
      expect(entry({ ...game, ...change }, 'start')).toBeNull();
      expect(entry({ ...game, ...change }, 'finish')).toBeNull();
    }
    expect(entry(game, 'start')).toEqual({ id, event: 'start' });
    expect(entry(game, 'finish')).toEqual({ id, event: 'finish', bucket: 60 });
  });

  it('excludes prefilled digits, imported marks, practice, Daily, Advent and non-catalogue givens', () => {
    for (const change of [{ fromPosition: true }, { opening: 'pencil marks' }, { practiceTech: 'X_WING' as const },
      { dailyKey: '2027-01-10' }, { adventDoor: 6 }, { puzzle: '.'.repeat(81) }]) {
      const attempt = { ...game, info: { ...game.info, ...change } };
      expect(entry(attempt, 'start')).toBeNull();
      expect(entry(attempt, 'finish')).toBeNull();
    }
  });

  it('counts a finish without time for help, Steps or proof, replays, unknown histories and invalid clocks', () => {
    for (const change of [{ assisted: true }, { untimed: true }, { assisted: true, untimed: true },
      { first: 'no' as const }, { first: 'unknown' as const }, { elapsedMs: 0 }, { elapsedMs: NaN }])
      expect(entry({ ...game, ...change }, 'finish')).toEqual({ id, event: 'finish' });
  });

  it('keeps five hours distinct from two and includes multi-day solves', () => {
    for (const [hours, bucket] of [[2, 480], [5, 1200], [24, overflow], [85, overflow]])
      expect(entry({ ...game, elapsedMs: hours * 3_600_000 }, 'finish')).toEqual({ id, event: 'finish', bucket });
    for (const [bucket, text] of [[1200, '5:00:08'], [overflow, '24h+']] as const) {
      const report = new ExampleReport();
      for (let i = 0; i < 10; i++) report.add(String(i), { id, event: 'finish', bucket });
      expect(preview(report.rows())).toContain(`<strong>${text}</strong>`);
    }
  });

  it('rejects unknown boards, bad intervals, extra fields and repeated receipts without counting them', () => {
    const report = new ExampleReport();
    for (const invalid of [NaN, Infinity, -1, 2.1, overflow + 1])
      expect(report.add('x', { id, event: 'finish', bucket: invalid })).toBe(false);
    for (const other of ['s1-Easy-0', 's1-Easy-51', 's2-Easy-9', '234'])
      expect(report.add('x', { id: other, event: 'start' })).toBe(false);
    const extra = { id, event: 'finish' as const, solution: 'never send me' };
    expect(report.add('x', extra)).toBe(false);
    expect(report.add('x', { id, event: 'start' })).toBe(true);
    expect(report.add('x', { id, event: 'start' })).toBe(false);
    for (const receipt of ['a','a','b','b']) report.add(receipt, { id, event: 'finish', bucket: 1200 });
    const row = report.rows()[8];
    expect(row).toMatchObject({ starts: 1, finishes: 2, eligible: 2, median: null });
    expect(Object.keys(row)).toEqual(['id','level','number','rating','starts','finishes','eligible','median']);
    expect(preview(report.rows())).not.toContain('5:00:08');
  });

  it('takes the upper middle bucket and freezes sample size as well as time', () => {
    const report = new ExampleReport();
    const add = (n: number) => report.add(String(n), { id, event: 'finish', bucket: n < 6 ? 1 : 2 });
    for (let i = 1; i <= 9; i++) add(i);
    expect(report.rows()[8].median).toBeNull();
    add(10);
    expect(report.rows()[8].median).toEqual({ n: 10, seconds: 38 });
    for (let i = 11; i <= 19; i++) add(i);
    expect(report.rows()[8]).toMatchObject({ eligible: 19, median: { n: 10, seconds: 38 } });
    add(20);
    expect(report.rows()[8].median?.n).toBe(20);
    const early = snapshot(new Map([[4, 13]]), null);
    expect(early).toEqual({ n: 13, seconds: 68 });
    expect(snapshot(new Map([[4, 22]]), early)).toEqual(early);
    expect(snapshot(new Map([[4, 23]]), early)?.n).toBe(23);
  });

  it('shows the synthetic label, all boards and the difference between unavailable and zero', () => {
    const html = preview();
    expect(html).toContain('Synthetic data');
    expect(html).toContain('collection no-text');
    expect(html.match(/<td><b>/g)).toHaveLength(250);
    expect(html).not.toMatch(/<script|https?:|receipt|s1-Easy-|[.0-9]{81}/);
    expect(fixture().some(row => row.median)).toBe(true);
    expect(fixture().some(row => !row.starts)).toBe(true);
    expect(preview(null)).toContain('results are unavailable');
    expect(preview(null)).not.toContain('<table');
  });
});
