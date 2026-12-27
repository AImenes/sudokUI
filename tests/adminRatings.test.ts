import { describe, expect, it } from 'vitest';
import { answer, VERSION } from '../src/sudokuiRating';
import daily from '../src/content/dailies.json';
import doors from '../src/content/advent.json';
import { adventNo } from '../src/content/advent';
import { BUCKET_MAX, dailyNumber } from '../src/content/dailies';
import { closedCalendar, comparison, ratingBlock, ratingInsights, ratingSql, series } from '../worker/adminRatings';
import scores from '../worker/calendarRatings.json';
import { medianSeconds } from '../worker/adminMore';
import type { D1Like } from '../worker/daily';
import { sqliteD1 } from './sqliteD1';
import { gameDaysQuery } from '../worker/gameDays';
import { sampleRun } from './adminSample';

const when = (day: string) => new Date(day + 'T00:00:00Z');
const dbForTests = () => {
  const db = sqliteD1(['migrations/0001_daily.sql']);
  const insert = (no: number, bucket: number, n: number, alone = n) =>
    db.prepare('INSERT INTO daily_hist VALUES (?, ?, ?, ?)').bind(no, bucket, n, alone).run();
  return { db, insert, reader: db as unknown as D1Like };
};

describe('private rating comparison', () => {
  it('reproduces the pinned ratings and estimates for the whole calendar with the documented engine', () => {
    const numbers: Record<number, number | null> = {};
    const estimates: number[] = [];
    const puzzles = new Set<string>();
    for (const p of [...daily, ...doors]) {
      const no = 'door' in p ? adventNo(+p.date.slice(0, 4), p.door) : dailyNumber(p.date)!;
      expect(numbers[no]).toBeUndefined();
      expect(puzzles.has(p.puzzle)).toBe(false);
      puzzles.add(p.puzzle);
      const result = answer(p.puzzle);
      numbers[no] = result.status === 'rated' ? result.rating : null;
      if (result.status === 'rated' && result.estimate) estimates.push(no);
    }
    expect(scores, 'Regenerate with npx vite-node scripts/rating-insights.ts').toEqual({ version: VERSION, scores: numbers, estimates });
  }, 120_000);

  it('leaves out future, open and late-send days, including the calendar’s shorter end-of-year window', () => {
    expect(closedCalendar(when('2026-10-15')).daily).toHaveLength(0);
    expect(closedCalendar(when('2026-10-16')).daily.map(p => p.no)).toEqual([1]);
    expect(closedCalendar(when('2026-12-09')).advent).toHaveLength(0);
    expect(closedCalendar(when('2026-12-10')).advent.map(p => p.no)).toEqual([adventNo(2026, 1)]);
    expect(closedCalendar(when('2027-01-01')).advent).toHaveLength(23);
    expect(closedCalendar(when('2027-01-02')).advent).toHaveLength(24);
    const later = closedCalendar(when('2027-12-02'));
    expect(later.daily).toHaveLength(365);
    expect(later.year).toBe(2026);
  });

  it('reads only the histogram, suppresses sparse times inside SQL and follows the private upper middle rule', async () => {
    const { db, insert, reader } = dbForTests();
    insert(1, 3, 20, 9);
    insert(2, 1, 60, 5);
    insert(2, 91, 5);
    insert(3, 1, 3);
    insert(3, 12, 4);
    insert(3, 17, 4);
    insert(4, BUCKET_MAX, 12);
    insert(5, 9, 46, 0);
    insert(20, 43, 60);
    const no = adventNo(2026, 1);
    insert(no, 40, 10);
    db.failing = /daily_result|daily_snapshot|token/i;
    const writes = db.writes.length;
    const rows = (await db.prepare(ratingSql).bind(1, 5, no, no, 10).all()).results;
    expect(rows).toEqual([
      { puzzle_no: 1, middle: null, n: 9 },
      { puzzle_no: 2, middle: 91, n: 10 },
      { puzzle_no: 3, middle: 12, n: 11 },
      { puzzle_no: 4, middle: BUCKET_MAX, n: 12 },
      { puzzle_no: no, middle: 40, n: 10 }
    ]);
    expect(medianSeconds(new Map([[1, 5], [91, 5]]))).toBe(Math.round((91 + 0.5) * 15));
    const data = await ratingInsights(reader, when('2026-10-22'));
    expect(data?.[0]).toMatchObject({ eligible: 2, sparse: 1, solves: 21, capped: 1, closed: 7 });
    expect(data?.[1]).toMatchObject({ eligible: 0, solves: 0 });
    expect(db.writes).toHaveLength(writes);
    expect(JSON.stringify(data)).not.toMatch(/bucket|middle|puzzle_no|token|seconds/);
    const block = ratingBlock(data!);
    expect(block.body).not.toContain('%');
    expect(block.body).toContain('2 of 7');
    expect(block.body).not.toContain('2026-12');
  });

  it('gives tied predictions half, omits ties in time and leaves levels and collections separate', async () => {
    const boards = [
      { level: 'Hard', time: 2, own: 1000, hodoku: 900 },
      { level: 'Hard', time: 4, own: 1200, hodoku: 800 },
      { level: 'Hard', time: 4, own: 1000, hodoku: 1000 },
      { level: 'Easy', time: 5, own: 1300, hodoku: 300 }
    ];
    expect(comparison(boards, true)).toEqual({ pairs: 2, boards: 3, equalTimes: 1, own: 1.5, hodoku: 1, opposed: 1, ownAhead: 1 });
    const all = comparison(boards, false);
    expect(all).toMatchObject({ pairs: 5, boards: 4, equalTimes: 1, own: 4.5, hodoku: 1 });
    expect(comparison([...boards].reverse(), false)).toEqual(all);
    const { insert, reader } = dbForTests();
    for (let i = 1; i <= 10; i++) {
      insert(i, i, 12);
      insert(adventNo(2026, i), 11 - i, i === 10 ? 200 : 10);
    }
    const data = await ratingInsights(reader, when('2026-12-24'));
    expect(data?.map(s => s.all.pairs)).toEqual([45, 45]);
    expect(data?.map(s => s.solves)).toEqual([120, 290]);
    const body = ratingBlock(data!).body;
    expect(body).toMatch(/\d+\.\d%/);
    expect(body).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('suppresses percentages when fewer than ten boards actually contribute, even if enough met the time floor', () => {
    const list = Array.from({ length: 10 }, (_, i) => ({ no: i + 1, date: '2026-10-07', level: i === 9 ? 'Hard' : 'Easy', score: i + 1 }));
    const sample = series('Daily', list, new Map(list.map(({ no }) => [no, { puzzle_no: no, n: 10, middle: no }])));
    expect(sample.within.boards).toBe(9);
    expect(ratingBlock([sample]).body).toContain('<td>36</td><td>—</td><td>—</td>');
    expect(ratingBlock([sample]).body).toContain('100.0%');
    const tied = series('Daily', list, new Map(list.map(({ no }) => [no, { puzzle_no: no, n: 12, middle: 1 }])));
    expect(ratingBlock([tied]).body).not.toContain('%');
    expect(tied.all.equalTimes).toBe(45);
  });

  it('separates individual levels once each has ten comparable boards, keeping small groups private', () => {
    const grouped = Array.from({ length: 29 }, (_, i) => ({
      no: i + 1, date: '2026-10-07', level: i < 10 ? 'Hard' : i < 20 ? 'Medium' : 'Unfair', score: i + 1
    }));
    const samples = new Map(grouped.map(({ no }) => [no, { puzzle_no: no, n: 10, middle: no }]));
    const all = series('Daily', grouped, samples);
    expect(all.byLevel.map(({ level, result }) => [level, result.pairs])).toEqual([['Medium', 45], ['Hard', 45]]);
    expect(all.within.pairs).toBe(126);
    expect(all.all.pairs).toBe(406);
    expect(series('Daily', grouped.slice(0, 10), samples).byLevel).toEqual([]);
  });

  it('separates an absent level from sparse evidence without publishing a time or score', () => {
    const daily = series('Daily', [
      { no: 1, level: 'Hard', date: '2026-10-07', score: 930 },
      { no: 2, level: 'Medium', date: '2026-10-08', score: 660 }
    ], new Map([[1, { puzzle_no: 1, n: 7, middle: null }], [2, { puzzle_no: 2, n: 10, middle: 28 }]]));
    const empty = series('Advent', [], new Map());
    const { body } = ratingBlock([daily, empty]);
    expect(body).toContain('<th>Level</th><th>Daily</th></tr>');
    expect(body).toContain('<td>Extreme</td><td>—</td>');
    expect(body).toContain('<td>Hard</td><td>0 / 1</td>');
    expect(body).toContain('<td>Medium</td><td>1 / 1</td>');
    expect(body).not.toMatch(/%|930|660|>28</);
    expect(ratingBlock([empty]).body).not.toContain('Coverage by puzzle level');
  });

  it('keeps an unavailable database distinct from no qualifying puzzles', async () => {
    const { db, reader } = dbForTests();
    const now = when('2026-12-24');
    expect(await ratingInsights(undefined, now)).toBeUndefined();
    const empty = await ratingInsights(reader, now);
    expect(empty?.[0].eligible).toBe(0);
    db.failing = /daily_hist/;
    expect(await ratingInsights(reader, now)).toBeNull();
    expect(ratingBlock(null).failed).toBe(true);
  });

  it('reaches the protected dashboard and its text export without adding an analytics query', async () => {
    const now = when('2026-12-24');
    const preview = await sampleRun(now, { comparison: true });
    const without = await sampleRun(now, { noDatabase: true });
    // The all-time counter already skips its own Analytics read if D1 is absent.
    expect(preview.asked).toEqual([...without.asked, gameDaysQuery()]);
    expect(preview.html).toContain('class="wide rating-pairs"');
    expect(preview.html.match(/Which rating predicted the longer solve\?/g)).toHaveLength(2);
    expect(without.html).not.toContain('Which rating predicted the longer solve?');
  });
});
