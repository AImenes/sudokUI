/**
 * The published dailies (src/content/dailies.ts, dailies.json): one pinned
 * puzzle per calendar day from the epoch on, each a proper puzzle of its
 * band with the hash of its solution; the day's key, number and address;
 * and the arithmetic over a day's histogram the server keeps to itself.
 */
import { describe, it, expect } from 'vitest';
import dailies from '../src/content/dailies.json';
import {
  Daily,
  DAILY_EPOCH,
  DAILY_BANDS,
  DAILY_PATH,
  BUCKET_MAX,
  BUCKET_SECONDS,
  bucketOf,
  dailyBand,
  gentleDaily,
  dailyDate,
  dailyNumber,
  dailyPath,
  dateOfKey,
  coarseMedian,
  publishedMedian,
  MIDDLE_TRIM,
  FINE_FROM,
  findDaily,
  localDateKey,
  minSeconds,
  parseDailyUrl,
  statsFromHistogram
} from '../src/content/dailies';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve, countSolutions } from '../src/engine/bruteForce';
import { APP_NAVIGATION } from '../src/content/home';
import { langOfPath } from '../src/content/i18n';
import { STATIC_ROUTES } from '../src/content/staticRoutes';
import { TECHS } from '../src/engine/ratings';

const LIST = dailies as Daily[];
/**
 * The last day that kept its puzzle when the dailies took HoDoKu's rating
 * (docs/hodoku-rater.md, 3.4, the owner's decision of 19 December 2026):
 * every day of 2026 shows HoDoKu's level and score for the puzzle it was
 * published with, whatever the level; from 2027 every day is of its band by
 * HoDoKu's rating, 31 of them with puzzles made afresh for it.
 */
const KEPT_UNTIL = '2026-12-31';
/** the SHA-256 of the puzzles of the days up to KEPT_UNTIL, one after another, as published */
const KEPT_PUZZLES = '75a0721bee138a026cd94f7da28e701ddbd6e535757d27d43fcac881b9ef9141';

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

describe('the published dailies', () => {
  it('cover every day from the epoch on, without a gap, and well ahead of today', () => {
    expect(LIST[0].date).toBe(DAILY_EPOCH);
    for (let i = 0; i < LIST.length; i++) expect(LIST[i].date, `#${i + 1}`).toBe(dailyDate(i + 1));
    const last = dailyNumber(LIST[LIST.length - 1].date)!;
    const today = dailyNumber(localDateKey()) ?? 0;
    const ahead = last - today;
    if (ahead < 60) console.warn(`dailies: only ${ahead} days published ahead; run npx vite-node scripts/build-dailies.ts <YYYY-MM-DD>`);
    // the file must never run out under a deploy: at least a month ahead
    expect(ahead).toBeGreaterThanOrEqual(30);
  });

  it('are proper puzzles of their band, with the hash of their one solution', async () => {
    for (const [i, d] of LIST.entries()) {
      const no = i + 1;
      expect(d.puzzle, d.date).toMatch(/^[1-9.]{81}$/);
      if (d.date > KEPT_UNTIL) {
        expect(DAILY_BANDS, d.date).toContain(d.level);
        expect(d.level, d.date).toBe(dailyBand(no));
      }
      expect(d.score, d.date).toBeGreaterThan(0);
      expect(d.techs.length, d.date).toBeLessThanOrEqual(3);
      for (const t of d.techs) expect(TECHS[t], `${d.date} ${t}`).toBeDefined();
      const grid = parseGrid(d.puzzle)!;
      expect(countSolutions(grid, 2), d.date).toBe(1);
      expect(await sha256(gridToString(solve(grid)!)), d.date).toBe(d.solutionHash);
      expect(d.solutionHash).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('keep the turn they were published in: the second day of each a gentle Hard, the band once called Tricky', async () => {
    const { publishedRating } = await import('../src/engine/published');
    for (const [i, d] of LIST.entries()) {
      if (!gentleDaily(i + 1) || d.date <= KEPT_UNTIL) continue;
      expect(d.level, d.date).toBe('Hard');
      const r = publishedRating(d.puzzle)!;
      expect(r.score, d.date).toBe(d.score);
      expect(r.score, d.date).toBeLessThanOrEqual(1150);
      // the one Hard-class step is counted on sudokUI's path
      expect(r.steps.filter((s) => TECHS[s.tech].level === 'Hard').length, d.date).toBeLessThanOrEqual(1);
    }
  });

  it("show HoDoKu's level and score, and the days of 2026 the puzzles they were published with", async () => {
    const { hodokuFigure } = await import('../src/engine/published');
    for (const d of LIST) expect({ level: d.level, score: d.score }, d.date).toEqual(hodokuFigure(d.puzzle));
    const kept = LIST.filter((d) => d.date <= KEPT_UNTIL).map((d) => d.puzzle).join('');
    expect(await sha256(kept)).toBe(KEPT_PUZZLES);
    // four of them leave the band they were published in
    expect(LIST.filter((d) => d.date <= KEPT_UNTIL && !DAILY_BANDS.includes(d.level)).map((d) => `${d.date} ${d.level}`)).toEqual([
      '2026-10-14 Unfair',
      '2026-11-01 Unfair',
      '2026-11-11 Unfair',
      '2026-12-11 Extreme'
    ]);
  }, 60_000);

  it('find a day, and the number and the day are each other’s inverse', () => {
    expect(findDaily(LIST, DAILY_EPOCH)).toBe(LIST[0]);
    expect(findDaily(LIST, '2020-01-01')).toBeUndefined();
    expect(dailyNumber(DAILY_EPOCH)).toBe(1);
    expect(dailyDate(1)).toBe(DAILY_EPOCH);
    for (const no of [1, 2, 31, 100, 366, 451]) expect(dailyNumber(dailyDate(no))).toBe(no);
    expect(dailyNumber('2026-10-06')).toBeNull();
    expect(dailyNumber('2026-13-01')).toBeNull();
    expect(dailyNumber('nonsense')).toBeNull();
    expect(dateOfKey('2027-02-29')).toBeNull();
    expect(dateOfKey('2028-02-29')).not.toBeNull();
  });

  it('key a day by the local date', () => {
    expect(localDateKey(new Date(2026, 9, 8, 0, 5))).toBe('2026-10-08');
    expect(localDateKey(new Date(2026, 9, 8, 23, 55))).toBe('2026-10-08');
    expect(localDateKey(new Date(2026, 0, 1))).toBe('2026-01-01');
  });
});

describe('the daily’s address', () => {
  it('is /daily/<date> under the language root, with a challenger’s time if one rides along', () => {
    expect(dailyPath('en', '2026-10-08')).toBe('/daily/2026-10-08');
    expect(dailyPath('nb', '2026-10-08')).toBe('/nb/daily/2026-10-08');
    expect(dailyPath('es', '2026-10-08', 552)).toBe('/es/daily/2026-10-08?vs=552');
    expect(parseDailyUrl({ pathname: '/daily/2026-10-08', search: '' })).toEqual({ lang: 'en', date: '2026-10-08' });
    expect(parseDailyUrl({ pathname: '/nb/daily/2026-10-08/', search: '?vs=552' })).toEqual({ lang: 'nb', date: '2026-10-08', vs: 552 });
    expect(parseDailyUrl({ pathname: '/es/daily/2026-10-08', search: '?vs=0' })).toEqual({ lang: 'es', date: '2026-10-08' });
    for (const bad of ['/daily/', '/daily/2026-13-40', '/daily/20261008', '/it/daily/2026-10-08', '/daily-sudoku/', '/daily/2026-10-08/x'])
      expect(parseDailyUrl({ pathname: bad, search: '' }), bad).toBeNull();
  });

  it('is the app to the service worker and the language roots, and no static page', () => {
    for (const path of ['/daily/2026-10-08', '/nb/daily/2026-10-08/', '/es/daily/2026-10-08?vs=9']) {
      expect(APP_NAVIGATION.test(path), path).toBe(true);
      expect(STATIC_ROUTES.test(path), path).toBe(false);
      expect(DAILY_PATH.test(path.split('?')[0]), path).toBe(true);
    }
    expect(langOfPath('/nb/daily/2026-10-08')).toBe('nb');
    expect(langOfPath('/daily/2026-10-08')).toBeNull();
    expect(langOfPath('/nb/daily/2026-10-08/x')).toBeNull();
    // the landing page keeps its own address
    expect(STATIC_ROUTES.test('/daily-sudoku/')).toBe(true);
    expect(APP_NAVIGATION.test('/daily-sudoku/')).toBe(false);
  });
});

describe('the day’s statistics', () => {
  it('bucket a time by fifteen seconds, two hours and up together', () => {
    expect(BUCKET_SECONDS).toBe(15);
    expect(bucketOf(0)).toBe(0);
    expect(bucketOf(14)).toBe(0);
    expect(bucketOf(15)).toBe(1);
    expect(bucketOf(552)).toBe(36);
    expect(bucketOf(7200)).toBe(BUCKET_MAX);
    expect(bucketOf(86400)).toBe(BUCKET_MAX);
    expect(BUCKET_MAX).toBe(480);
  });

  it('refuse a time nobody could read the board in', () => {
    const empties = (LIST[0].puzzle.match(/\./g) ?? []).length;
    expect(minSeconds(LIST[0].puzzle)).toBe(Math.ceil(0.4 * empties));
    expect(minSeconds('1'.repeat(81))).toBe(0);
  });

  it('take the median from the histogram (on the server only)', () => {
    expect(statsFromHistogram(5, [])).toEqual({ no: 5, count: 0, median: null, histogram: [] });
    const rows = [
      { bucket: 40, n: 3, n_unassisted: 3 },
      { bucket: 36, n: 4, n_unassisted: 4 },
      { bucket: 20, n: 1, n_unassisted: 1 },
      { bucket: 99, n: 0, n_unassisted: 0 }
    ];
    const s = statsFromHistogram(5, rows);
    expect(s.count).toBe(8);
    // the middle solver (4th or 5th of 8) sits in bucket 36: its midpoint
    expect(s.median).toBe(36 * 15 + 8);
    expect(s.histogram).toEqual([
      [20, 1],
      [36, 4],
      [40, 3]
    ]);
  });

  it('make a median coarse: to five minutes below thirty times; from thirty to the whole minute under 20 minutes, to five minutes from there; never under a minute', () => {
    expect(FINE_FROM).toBe(30);
    const fine = (s: number) => coarseMedian(s, 30);
    expect([0, 29, 30, 89, 90, 437, 552, 1169, 1170, 1199].map(fine)).toEqual([60, 60, 60, 60, 120, 420, 540, 1140, 1200, 1200]);
    expect([1200, 1349, 1350, 1500, 3000, 7207].map(fine)).toEqual([1200, 1200, 1500, 1500, 3000, 7200]);
    for (const count of [10, 13, 20, 29]) {
      const coarse = (s: number) => coarseMedian(s, count);
      expect([0, 149, 150, 437, 449, 450, 1169, 1199, 1349, 1350, 7207].map(coarse), `${count}`).toEqual([60, 60, 300, 300, 300, 600, 1200, 1200, 1200, 1500, 7200]);
    }
    // once coarse it stays as it is, at its count and any higher one: the app may make the server's coarse again
    for (const [m, count] of [[60, 30], [420, 30], [1140, 31], [1200, 30], [1500, 30], [7200, 30], [300, 10], [600, 29], [600, 30], [1500, 12]] as const) {
      for (const later of [count, count + 1, count + 10, 1000]) expect(coarseMedian(m, later), `${m} at ${count}, ${later}`).toBe(m);
    }
  });

  it('publish as the median the average of the middle two fifths of the unassisted times, three tenths left out at each end', () => {
    expect(MIDDLE_TRIM).toBe(0.3);
    expect(publishedMedian([])).toBeNull();
    expect(publishedMedian([{ bucket: 4, n: 2, n_unassisted: 0 }])).toBeNull();
    const one = (bucket: number) => ({ bucket, n: 1, n_unassisted: 1 });
    const mid = (bucket: number) => bucket * 15 + 7.5;
    // ten times in buckets 1..10: the 4th to the 7th
    expect(publishedMedian([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(one))).toBe(Math.round((mid(4) + mid(5) + mid(6) + mid(7)) / 4));
    // eight, in any order, an assisted time left out: two left out at each end, a bucket of several split across the edge of the middle
    expect(publishedMedian([{ bucket: 9, n: 3, n_unassisted: 3 }, one(1), { bucket: 50, n: 1, n_unassisted: 0 }, { bucket: 2, n: 4, n_unassisted: 4 }])).toBe(
      Math.round((3 * mid(2) + mid(9)) / 4)
    );
    // thirteen: three left out at each end, seven averaged
    expect(publishedMedian(Array.from({ length: 13 }, (_, i) => one(i + 1)))).toBe(Math.round(mid(7)));
    // one time moves it by a quarter of its distance at most: nine the same, the tenth anywhere in the middle
    const nine = [one(0), one(0), one(0), one(40), one(40), one(40), one(480), one(480), one(480)];
    for (const v of [1, 20, 40, 60, 400]) {
      const got = publishedMedian([...nine, one(v)])!;
      expect(Math.abs(got - mid(40)), `${v}`).toBeLessThanOrEqual(Math.abs(mid(v) - mid(40)) / 4 + 1);
    }
  });

  it('count unassisted solves only, leaving out an assisted time sent before the server refused them', () => {
    // a run through Steps in bucket 39; in bucket 50, two unassisted solves and one more assisted time
    const rows = [
      { bucket: 39, n: 1, n_unassisted: 0 },
      { bucket: 50, n: 3, n_unassisted: 2 }
    ];
    expect(statsFromHistogram(3, rows)).toEqual({ no: 3, count: 2, median: 50 * 15 + 8, histogram: [[50, 2]] });
    expect(statsFromHistogram(3, rows.slice(0, 1))).toEqual({ no: 3, count: 0, median: null, histogram: [] });
  });
});
