import { describe, expect, it } from 'vitest';
import { answer, VERSION } from '../src/sudokuiRating';
import { rateExplainer } from '../src/explainer/rate';
import daily from '../src/content/dailies.json';
import doors from '../src/content/advent.json';
import { adventNo } from '../src/content/advent';
import { LEVELS } from '../src/engine/ratings';
import { BUCKET_MAX, dailyNumber } from '../src/content/dailies';
import { PRIVACY } from '../src/content/privacy';
import { RATINGS, atFullYear, closedCalendar, comparison, leadWords, mayJudge, ratingBlock, ratingInsights, ratingSql, reach, series } from '../worker/adminRatings';
import type { Board, RatingBook } from '../worker/adminRatings';
import pinned from '../worker/calendarRatings.json';
import { calendarPuzzles, ratingBook } from '../scripts/calendarRatings';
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

/** a small seeded random number generator, and a bell curve drawn from it */
function seeded(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, bell: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()) };
}

const SE_STEPS = [2.6, 3, 3.4, 3.8, 4.2, 4.5, 5.6, 6.6, 7.1, 7.2];
/** Made-up closed puzzles: a hidden difficulty that three ratings and a coarse median each see with some error, one of the ratings in a few steps only */
function madeUp({ next, bell }: ReturnType<typeof seeded>, n: number) {
  return Array.from({ length: n }, (): Board => {
    const hard = next() < 0.64;
    const hidden = bell() / 2 + (hard ? 1 : 0);
    const seen = 2 * hidden + 4 + 1.2 * bell();
    return {
      level: hard ? 'Hard' : 'Medium',
      time: Math.round(20 * Math.exp(0.4 * hidden + 0.25 * bell())),
      scores: [Math.round(20 * (hidden + 0.4 * bell())), SE_STEPS.filter(x => seen > x).at(-1) ?? SE_STEPS[0], Math.round(100 * (0.6 * hidden + 0.7 * bell()))]
    };
  });
}
/** how far off a figure is by chance: the spread of many of them */
const spread = (list: number[]) => {
  const mean = list.reduce((a, b) => a + b, 0) / list.length;
  return Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / (list.length - 1));
};
/** the standard error behind a range */
const errorOf = (range: [number, number] | null, boards: number) => (range![1] - range![0]) / 2 / reach(boards);

describe('private rating comparison', () => {
  it('holds what the script writes: every daily and every door once, sudokUI’s and the SE rating as the engines give them', () => {
    const calendar = calendarPuzzles(daily, doors);
    expect(calendar).toHaveLength(daily.length + doors.length);
    expect(new Set(calendar.map(p => p.puzzle)).size).toBe(calendar.length);
    const numbers = calendar.map(p => String(p.no)).sort();
    expect(Object.keys(pinned.versions[VERSION].scores).sort(), 'a puzzle without a sudokUI rating').toEqual(numbers);
    expect(Object.keys(pinned.se).sort(), 'a puzzle without an SE rating').toEqual(numbers);
    expect(ratingBook(pinned, calendar, '2026-12-28'), 'Regenerate with npx vite-node scripts/rating-insights.ts').toEqual(pinned);
    // the two engines themselves, past the script
    for (const { no, puzzle } of calendar.filter((_, i) => i % 40 === 0)) {
      expect(answer(puzzle)).toMatchObject({ rating: pinned.versions[VERSION].scores[String(no) as '1'] });
      expect(rateExplainer(puzzle)).toMatchObject({ er: pinned.se[String(no) as '1'], atLeast: false });
    }
    // version 1.0 never saw these times (docs/sudokui-rating-next.md, section 8)
    expect(pinned.versions['1.0']).toMatchObject({ frozen: '2026-12-24', sawTimes: false });
  }, 120_000);

  it('keeps an earlier version’s scores beside a new one’s, and refuses a changed engine under the same version', () => {
    const calendar = calendarPuzzles(daily.slice(0, 3), []);
    const se = Object.fromEntries(calendar.map(p => [p.no, rateExplainer(p.puzzle)!.er]));
    const old: RatingBook = {
      now: '0.9',
      // the third puzzle was another when 0.9 rated it, and the ninth is gone
      versions: { '0.9': { frozen: '2026-11-01', sawTimes: true, scores: { 1: 100, 2: 200, 3: 300, 9: 900 }, estimates: [2, 9] } },
      se: { ...se, 3: 9.9, 9: 2.6 }
    };
    const made = ratingBook(old, calendar, '2027-01-05');
    expect(made.now).toBe(VERSION);
    expect(made.se).toEqual(se);
    expect(made.versions['0.9']).toEqual({ frozen: '2026-11-01', sawTimes: true, scores: { 1: 100, 2: 200 }, estimates: [2] });
    expect(made.versions[VERSION]).toMatchObject({ frozen: '2027-01-05', sawTimes: true });
    expect(Object.keys(made.versions[VERSION].scores)).toEqual(['1', '2', '3']);
    // the day it was frozen stays when the calendar is made longer
    expect(ratingBook(made, calendar, '2027-03-01')).toEqual(made);
    const changed: RatingBook = { ...made, versions: { [VERSION]: { ...made.versions[VERSION], scores: { ...made.versions[VERSION].scores, 2: 10 } } } };
    expect(() => ratingBook(changed, calendar, '2026-10-08')).toThrow('new VERSION');
    // before its day a puzzle may still be replaced
    expect(ratingBook(changed, calendar, '2026-10-07').versions[VERSION].scores).toEqual(made.versions[VERSION].scores);
    expect(() => calendarPuzzles([daily[0], daily[0]], [])).toThrow('calendar number');
  });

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
    // each says the first day it was closed
    for (const p of [...closedCalendar(when('2027-01-02')).daily, ...closedCalendar(when('2027-01-02')).advent]) {
      const open = new Date(when('2026-10-07').getTime() + (p.closed - 2) * 86_400_000);
      const shut = new Date(open.getTime() + 86_400_000);
      const at = (day: Date) => [...closedCalendar(day).daily, ...closedCalendar(day).advent].some(q => q.no === p.no);
      expect([at(open), at(shut)], p.date).toEqual([false, true]);
    }
  });

  it('is about Medium and Hard, as the page says: the calendars hold hardly any Unfair or Extreme puzzle', () => {
    const outside = daily.filter(p => p.level !== 'Medium' && p.level !== 'Hard');
    expect(outside.length / daily.length).toBeLessThan(0.02);
    expect(outside.some(p => p.level === 'Easy')).toBe(false);
    expect(doors.filter(p => p.level === 'Unfair' || p.level === 'Extreme')).toEqual([]);
    expect(doors.filter(p => p.level === 'Easy').length).toBeGreaterThan(doors.length / 2);
    const { note, body } = ratingBlock([series('Daily', closedCalendar(when('2026-12-24')).daily, new Map())]);
    expect(note).toContain('Hardly any Unfair or Extreme daily is published, so the dailies are about Medium and Hard.');
    expect(body).toContain('can never show which rating is best on the hardest puzzles');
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
    expect(data?.[0]).toMatchObject({ eligible: 3, sparse: 1, solves: 33, capped: 1, closed: 7 });
    expect(data?.[1]).toMatchObject({ eligible: 0, solves: 0 });
    expect(db.writes).toHaveLength(writes);
    expect(JSON.stringify(data)).not.toMatch(/bucket|middle|puzzle_no|token|seconds/);
    const block = ratingBlock(data!);
    expect(block.body).not.toContain('%');
    expect(block.body).toContain('3 of 7');
    expect(block.body).toContain('1 at the two-hour ceiling, counted as longer than those below it');
    expect(block.body).not.toContain('2026-12');
  });

  it('gives tied predictions half and counts them, omits ties in time and leaves levels and collections separate', async () => {
    const boards: Board[] = [
      { level: 'Hard', time: 2, scores: [1000, 6.6, 900] },
      { level: 'Hard', time: 4, scores: [1200, 6.6, 800] },
      { level: 'Hard', time: 4, scores: [1000, 7.1, 1000] },
      { level: 'Easy', time: 5, scores: [1300, 7.1, 300] }
    ];
    const { same, all, levels } = comparison(boards);
    // of the two pairs: sudokUI one right and one tied, SE one tied and one right, HoDoKu one wrong and one right
    expect(same).toMatchObject({ pairs: 2, boards: 3, equalTimes: 1 });
    expect(same.ratings.map(r => [r.share.value, r.ties])).toEqual([[0.75, 1], [0.75, 1], [0.5, 0]]);
    expect(levels[LEVELS.indexOf('Hard')]).toEqual(same);
    expect(levels[LEVELS.indexOf('Easy')]).toMatchObject({ pairs: 0, boards: 0 });
    // the first two puzzles: sudokUI right, HoDoKu wrong. No other pair is opposed
    expect(same.twos.map(t => [RATINGS[t.a], RATINGS[t.b], t.lead.value, t.opposed])).toEqual([
      ['sudokUI', 'SE', 0, { pairs: 0, boards: 0, right: 0 }],
      ['sudokUI', 'HoDoKu', 0.25, { pairs: 1, boards: 2, right: 1 }],
      ['SE', 'HoDoKu', 0.25, { pairs: 0, boards: 0, right: 0 }]
    ]);
    expect(all).toMatchObject({ pairs: 5, boards: 4, equalTimes: 1 });
    expect(all.ratings.map(r => [r.share.value, r.ties])).toEqual([[0.9, 1], [0.8, 2], [0.2, 0]]);
    expect(all.twos.map(t => t.opposed)).toEqual([
      { pairs: 0, boards: 0, right: 0 },
      { pairs: 4, boards: 4, right: 4 },
      { pairs: 2, boards: 3, right: 2 }
    ]);
    const back = comparison([...boards].reverse()).all;
    expect(back.twos.map(t => t.opposed)).toEqual(all.twos.map(t => t.opposed));
    back.ratings.forEach((r, i) => expect(r.share.value).toBeCloseTo(all.ratings[i].share.value, 12));
    const { insert, reader } = dbForTests();
    for (let i = 1; i <= 10; i++) {
      insert(i, i, 12);
      insert(adventNo(2026, i), 11 - i, i === 10 ? 200 : 10);
    }
    const data = await ratingInsights(reader, when('2026-12-24'));
    expect(data?.map(s => s.all.pairs)).toEqual([45, 45]);
    expect(data?.map(s => s.solves)).toEqual([120, 290]);
    const body = ratingBlock(data!).body;
    expect(body).toMatch(/\d+\.\d%<small> \(\d+–\d+\)<\/small><small> \d+ tied<\/small>/);
    for (const name of RATINGS) expect(body).toContain(`<th>${name}</th>`);
    expect(body).not.toMatch(/NaN|Infinity|undefined|null/);
  });

  it('suppresses percentages when fewer than ten boards actually contribute, even if enough met the time floor', () => {
    const list = Array.from({ length: 10 }, (_, i) => ({ no: i + 1, date: '2026-10-07', closed: i + 10, level: i === 9 ? 'Hard' : 'Easy', score: i + 1 }));
    const sample = series('Daily', list, new Map(list.map(({ no }) => [no, { puzzle_no: no, n: 10, middle: no }])));
    expect(sample.within.boards).toBe(9);
    expect(ratingBlock([sample]).body).toContain('<td>36</td><td>—</td><td>—</td><td>—</td>');
    expect(ratingBlock([sample]).body).toContain('100.0%');
    const tied = series('Daily', list, new Map(list.map(({ no }) => [no, { puzzle_no: no, n: 12, middle: 1 }])));
    expect(ratingBlock([tied]).body).not.toContain('%');
    expect(tied.all.equalTimes).toBe(45);
  });

  it('separates individual levels once each has ten comparable boards, keeping small groups private', () => {
    const grouped = Array.from({ length: 29 }, (_, i) => ({
      no: i + 1, date: '2026-10-07', closed: i + 10, level: i < 10 ? 'Hard' : i < 20 ? 'Medium' : 'Unfair', score: i + 1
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
      { no: 1, level: 'Hard', date: '2026-10-07', closed: 10, score: 930 },
      { no: 2, level: 'Medium', date: '2026-10-08', closed: 11, score: 660 }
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

  it('keeps a puzzle whose median is at the two-hour ceiling: longer than every median below, equal to another one there', () => {
    const list = Array.from({ length: 12 }, (_, i) => ({ no: i + 1, date: '2026-10-07', closed: i + 10, level: 'Hard', score: i + 1 }));
    const samples = new Map(list.map(({ no }) => [no, { puzzle_no: no, n: 10, middle: no > 10 ? BUCKET_MAX : no }]));
    const s = series('Daily', list, samples);
    expect(s).toMatchObject({ eligible: 12, capped: 2, missing: 0, solves: 120 });
    // 66 pairs, less the one between the two at the ceiling, and HoDoKu's score has every one right
    expect(s.within).toMatchObject({ pairs: 65, boards: 12, equalTimes: 1 });
    expect(s.within.ratings[2]).toEqual({ share: { value: 1, range: null }, ties: 0 });
    const { body } = ratingBlock([s]);
    expect(body).toContain('2 at the two-hour ceiling');
    // every puzzle alike leaves nothing to judge a range by, so none is shown
    expect(body).toContain('<td>100.0%<small> 0 tied</small></td>');
  });

  it('gives a range that counts puzzles: the closed form agrees with a bootstrap that redraws them, and pairs alone would be far too sure', () => {
    const draw = seeded(20261228);
    const boards = madeUp(draw, 80);
    for (const group of ['same', 'all'] as const) {
      const now = comparison(boards)[group];
      // equal times drop out, so the share is a ratio with chance below the line too
      expect(now.equalTimes / (now.pairs + now.equalTimes)).toBeGreaterThan(0.01);
      const again = Array.from({ length: 1000 }, () => comparison(Array.from(boards, () => boards[Math.floor(draw.next() * boards.length)]))[group]);
      const pairs: [{ value: number; range: [number, number] | null }, number[]][] = [
        ...now.ratings.map((r, i): [typeof r.share, number[]] => [r.share, again.map(x => x.ratings[i].share.value)]),
        ...now.twos.map((t, i): [typeof t.lead, number[]] => [t.lead, again.map(x => x.twos[i].lead.value)])
      ];
      expect(pairs).toHaveLength(6);
      for (const [figure, redrawn] of pairs) {
        const ratio = errorOf(figure.range, now.boards) / spread(redrawn);
        expect(ratio).toBeGreaterThan(0.88);
        expect(ratio).toBeLessThan(1.12);
      }
      const { value, range } = now.ratings[0].share;
      expect(errorOf(range, now.boards)).toBeGreaterThan(2 * Math.sqrt(value * (1 - value) / now.pairs));
    }
  }, 60_000);

  it('gives a range that holds the truth about 95 times in 100, from ten puzzles on', () => {
    const draw = seeded(95);
    const truth = comparison(madeUp(draw, 3000)).all;
    for (const [n, rounds] of [[10, 1500], [25, 1000], [73, 500]]) {
      const held = { share: 0, lead: 0 };
      const inside = (range: [number, number] | null, x: number) => Number(!!range && range[0] <= x && x <= range[1]);
      for (let i = 0; i < rounds; i++) {
        const { ratings, twos } = comparison(madeUp(draw, n)).all;
        held.share += inside(ratings[0].share.range, truth.ratings[0].share.value);
        held.lead += inside(twos[1].lead.range, truth.twos[1].lead.value);
      }
      for (const part of [held.share / rounds, held.lead / rounds]) {
        expect(part, `${n} puzzles`).toBeGreaterThan(0.92);
        expect(part, `${n} puzzles`).toBeLessThan(0.985);
      }
    }
    // Student's t, from the tables
    expect(reach(10)).toBeCloseTo(2.262, 1);
    expect(reach(30)).toBeCloseTo(2.045, 2);
    expect(reach(365)).toBeCloseTo(1.967, 2);
  }, 60_000);

  it('guesses a full year’s range from today’s spread, to within a fifth', () => {
    const draw = seeded(365);
    const guesses = Array.from({ length: 60 }, () => {
      const { boards, twos } = comparison(madeUp(draw, 73)).same;
      return atFullYear(twos[1].lead, boards);
    });
    const year = Array.from({ length: 200 }, () => comparison(madeUp(draw, 365)).same.twos[1].lead.value);
    const ratio = guesses.reduce((a, b) => a + b, 0) / guesses.length / (reach(365) * spread(year));
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(1.2);
  }, 60_000);

  it('says in words what a lead’s range says, and calls no winner while it holds zero', () => {
    expect(leadWords('sudokUI', 'SE', { value: 0.04, range: [-0.02, 0.1] })).toBe('The times cannot tell the two apart yet');
    expect(leadWords('sudokUI', 'SE', { value: 0.08, range: [0.02, 0.14] })).toBe('sudokUI ahead, and the range leaves out zero');
    expect(leadWords('sudokUI', 'SE', { value: -0.08, range: [-0.14, -0.02] })).toBe('SE ahead, and the range leaves out zero');
    // a range that ends at 0.0 on the page isn't said to leave out zero
    expect(leadWords('sudokUI', 'SE', { value: 0.02, range: [0.0004, 0.04] })).toBe('The times cannot tell the two apart yet');
    expect(leadWords('sudokUI', 'SE', { value: -0.02, range: [-0.04, -0.0004] })).toBe('The times cannot tell the two apart yet');
    expect(leadWords('sudokUI', 'SE', { value: 0.02, range: [0.001, 0.04] })).toBe('sudokUI ahead, and the range leaves out zero');
    expect(leadWords('sudokUI', 'SE', { value: 0, range: null })).toBe('No lead either way');
    expect(leadWords('sudokUI', 'SE', { value: 1, range: null })).toBe('The same lead on every puzzle, so no range');
    // forty dailies whose times follow nothing, then HoDoKu's score
    const { daily } = closedCalendar(when('2026-12-24'));
    const list = daily.slice(0, 40);
    const shown = (middle: (p: (typeof list)[number]) => number) =>
      ratingBlock([series('Daily', list, new Map(list.map(p => [p.no, { puzzle_no: p.no, n: 10, middle: middle(p) }])))]).body;
    const none = shown(p => 25 + (p.no * 53) % 94);
    expect(none.match(/The times cannot tell the two apart yet/g)!.length).toBeGreaterThanOrEqual(9);
    expect(none).toMatch(/A rough guide: at the present spread, 365 such puzzles would bring these ranges down to about \d+ points each way/);
    expect(none).toMatch(/\d+ pairs<small> in \d+ puzzles:<\/small><small> sudokUI right on \d+, HoDoKu on \d+<\/small>/);
    const hodoku = shown(p => Math.floor(p.score / 5));
    expect(hodoku).toContain('sudokUI and HoDoKu:<small> HoDoKu ahead, and the range leaves out zero</small>');
    expect(hodoku).toContain('SE and HoDoKu:<small> HoDoKu ahead, and the range leaves out zero</small>');
    // and each column holds its own rating
    const se = shown(p => Math.round(10 * pinned.se[String(p.no) as '1']));
    expect(se).toContain('sudokUI and SE:<small> SE ahead, and the range leaves out zero</small>');
    expect(se).toContain('SE and HoDoKu:<small> SE ahead, and the range leaves out zero</small>');
  });

  it('shows pairs in opposite orders only from ten different puzzles', () => {
    // ten puzzles, and one swap: a single pair where the two differ
    const list = Array.from({ length: 10 }, (_, i) => ({ no: i + 1, date: '2026-10-07', closed: i + 10, level: 'Hard', score: i + 1 }));
    const scores = Object.fromEntries(list.map(({ no }) => [no, no === 1 ? 20 : no === 2 ? 10 : no * 10]));
    const book: RatingBook = { now: '1.0', versions: { '1.0': { frozen: '2026-12-24', sawTimes: false, scores, estimates: [] } }, se: scores };
    const s = series('Daily', list, new Map(list.map(({ no }) => [no, { puzzle_no: no, n: 10, middle: no }])), book);
    expect(s.within.twos[1].opposed).toEqual({ pairs: 1, boards: 2, right: 0 });
    const { body } = ratingBlock([s], book);
    expect(body).toMatch(/sudokUI and HoDoKu:.*?<td>—<\/td><\/tr>/);
    expect(body).not.toContain('right on');
  });

  it('judges a version that may have seen the times only on puzzles closed after it was frozen, and meets the earlier one there', () => {
    const { daily } = closedCalendar(when('2027-02-20'));
    const samples = new Map(daily.map(p => [p.no, { puzzle_no: p.no, n: 10, middle: 20 + (p.no * 53) % 194 }]));
    const before = pinned.versions['1.0'];
    const book: RatingBook = {
      now: '1.1',
      versions: {
        '1.0': before,
        '1.1': { frozen: '2027-01-10', sawTimes: true, scores: Object.fromEntries(Object.entries(before.scores).map(([no, n]) => [no, n + (Number(no) % 7) * 100])), estimates: [] }
      },
      se: pinned.se
    };
    const cut = dailyNumber('2027-01-10')!;
    expect(mayJudge(book.versions['1.1'], cut)).toBe(false);
    expect(mayJudge(book.versions['1.1'], cut + 1)).toBe(true);
    expect(mayJudge(before, 1)).toBe(true);
    const s = series('Daily', daily, samples, book);
    const after = daily.filter(p => p.closed > cut);
    expect(after.length).toBeGreaterThan(30);
    expect(s).toMatchObject({ eligible: after.length, tuning: daily.length - after.length });
    expect(s.earlier.map(e => e.version)).toEqual(['1.0']);
    expect(s.earlier[0].pairs.same.pairs).toBe(s.within.pairs);
    // the lead is of the new version over the earlier one, on those puzzles
    const [older, newer] = ['1.0', '1.1'].map(v => (no: number) => book.versions[v].scores[no]!);
    const meet = (list: typeof daily) => comparison(list.map(p => ({ level: p.level, time: samples.get(p.no)!.middle, scores: [newer(p.no), older(p.no), 0] }))).same;
    expect(s.earlier[0].pairs.same.twos[0]).toEqual(meet(after).twos[0]);
    expect(s.earlier[0].pairs.same.twos[0].lead.value).not.toBe(0);
    // and an earlier version that may have seen the times is met only where it may be judged too
    const turned = series('Daily', daily, samples, { ...book, now: '1.0' });
    expect(turned).toMatchObject({ eligible: daily.length, tuning: 0 });
    expect(turned.earlier[0].pairs.same.pairs).toBe(meet(after).pairs);
    const block = ratingBlock([s], book);
    expect(block.body).toContain(`${s.tuning} closed by the day sudokUI 1.1 was frozen, left out`);
    expect(block.body).toContain('sudokUI 1.1 and sudokUI 1.0:');
    expect((block.about as string[]).join(' ')).toContain('sudokUI 1.1 was frozen on 2027-01-10. Earlier times may have been used to tune it');
    // today's one version has nothing to be compared with, and every puzzle may judge it
    const today = series('Daily', daily, samples);
    expect(today).toMatchObject({ eligible: daily.length, tuning: 0, earlier: [] });
    expect(ratingBlock([today]).body).not.toContain('sudokUI 1.0 and');
  });

  it('is told to players as it is: the privacy page names the three ratings in every language', () => {
    for (const [lang, page] of Object.entries(PRIVACY)) {
      const said = JSON.stringify(page).match(/[^.]*\(sudokUI, SE [^)]*HoDoKu\)[^.]*\./g);
      expect(said, lang).toHaveLength(1);
    }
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
