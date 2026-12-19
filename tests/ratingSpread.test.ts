/**
 * Where each level's ratings lie (src/content/ratingSpread.json, written
 * by scripts/measure-ratings.ts): the file's shape, that its figures agree
 * with each other, and that the allowed stretches New game's "Aim for a
 * rating" goes by derive from it: a level's 0.5th to its 99.5th
 * percentile, drawn in at an end only where a minute's search has less
 * than an even chance of an answer there. A new measurement moves the
 * figures at the foot; everything above them holds for any sample.
 */
import { describe, it, expect } from 'vitest';
import { SPREAD, SPREAD_BIN, SPREAD_PERCENTILES, REACH_CANDIDATES, percentileOf, percentileStretch, answersTo, reachOf, stretchOf, scaleStart, RatingSpread } from '../src/content/ratingSpread';
import { LEVELS, LEVEL_MAX_SCORE, Level } from '../src/engine/ratings';
import { AIM_STEP, AIM_TOP, AIM_SEARCH_MS, aimWithin } from '../src/engine/aim';

describe('the measured spread of the ratings', () => {
  it('is a large sample of the five levels', () => {
    expect(SPREAD.sample).toBeGreaterThanOrEqual(30000);
    expect(SPREAD.bin).toBe(SPREAD_BIN);
    expect(SPREAD.measured).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Object.keys(SPREAD.levels)).toEqual(LEVELS);
    // every puzzle rated is in a level's count, left out as unfit, or one the catalogue does not solve
    const counted = LEVELS.reduce((n, l) => n + SPREAD.levels[l].count + SPREAD.levels[l].unfit, 0);
    expect(counted + SPREAD.unsolved).toBe(SPREAD.sample);
  });

  it.each(LEVELS)('%s: a histogram of its puzzles, from the lowest to the highest', (level) => {
    const l = SPREAD.levels[level];
    expect(l.counts.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    expect(l.counts.reduce((a, b) => a + b, 0)).toBe(l.count);
    expect(l.from % SPREAD_BIN).toBe(0);
    // the first bin holds the lowest rating and the last the highest, neither empty
    expect(Math.floor((l.min - l.from) / SPREAD_BIN)).toBe(0);
    expect(Math.floor((l.max - l.from) / SPREAD_BIN)).toBe(l.counts.length - 1);
    expect(l.counts[0]).toBeGreaterThan(0);
    expect(l.counts[l.counts.length - 1]).toBeGreaterThan(0);
    // no level's puzzle is rated past what the level's definition allows
    expect(l.max).toBeLessThanOrEqual(LEVEL_MAX_SCORE[level]);
  });

  it.each(LEVELS)('%s: its percentiles rise, and each lies in the bin the histogram puts it in', (level) => {
    const l = SPREAD.levels[level];
    expect(Object.keys(l.percentiles).sort()).toEqual([...SPREAD_PERCENTILES].sort());
    const values = SPREAD_PERCENTILES.map((p) => l.percentiles[p]);
    expect([...values].sort((a, b) => a - b)).toEqual(values);
    expect(values[0]).toBeGreaterThanOrEqual(l.min);
    expect(values[values.length - 1]).toBeLessThanOrEqual(l.max);
    for (const p of SPREAD_PERCENTILES) {
      // by nearest rank: the rank-th puzzle from the lowest
      const rank = Math.ceil((Number(p) / 100) * l.count);
      const bin = Math.floor((l.percentiles[p] - l.from) / SPREAD_BIN);
      const before = l.counts.slice(0, bin).reduce((a, b) => a + b, 0);
      expect(before, `${level} ${p}%`).toBeLessThan(rank);
      expect(before + l.counts[bin], `${level} ${p}%`).toBeGreaterThanOrEqual(rank);
    }
  });

  it('a percentile is the smallest value with that share of the list at or under it', () => {
    const list = Array.from({ length: 200 }, (_, i) => i + 1);
    expect(percentileOf(list, 0.5)).toBe(1);
    expect(percentileOf(list, 1)).toBe(2);
    expect(percentileOf(list, 50)).toBe(100);
    expect(percentileOf(list, 99.5)).toBe(199);
    expect(percentileOf(list, 100)).toBe(200);
    expect(percentileOf([7], 0.5)).toBe(7);
  });
});

/** a spread like the measured one, one level's histogram and percentiles made up */
const made = (level: Level, counts: number[], from: number, p05: number, p50: number, p995: number, sample = SPREAD.sample): RatingSpread => ({
  ...SPREAD,
  sample,
  levels: {
    ...SPREAD.levels,
    [level]: { ...SPREAD.levels[level], count: counts.reduce((a, b) => a + b, 0), from, counts, percentiles: { ...SPREAD.levels[level].percentiles, '0.5': p05, '50': p50, '99.5': p995 } }
  }
});

describe('a level’s stretch by its percentiles', () => {
  it.each(LEVELS)('%s: from its 0.5th to its 99.5th percentile, rounded outward to tens, inside the level and the scale', (level) => {
    const p = SPREAD.levels[level].percentiles;
    const [lo, hi] = percentileStretch(level);
    expect(lo % AIM_STEP).toBe(0);
    expect(hi % AIM_STEP).toBe(0);
    expect(lo).toBeLessThanOrEqual(p['0.5']);
    expect(lo).toBeGreaterThan(p['0.5'] - AIM_STEP);
    const cap = Math.min(LEVEL_MAX_SCORE[level], AIM_TOP);
    if (p['99.5'] <= cap - AIM_STEP) {
      expect(hi).toBeGreaterThanOrEqual(p['99.5']);
      expect(hi).toBeLessThan(p['99.5'] + AIM_STEP);
    } else expect(hi).toBe(cap);
    expect(lo).toBeLessThan(hi);
  });

  it('is cut where the level ends by definition, and at the scale’s end', () => {
    const medium = (p05: number, p995: number) => percentileStretch('Medium', made('Medium', SPREAD.levels.Medium.counts, SPREAD.levels.Medium.from, p05, 482, p995));
    expect(medium(301, 888)).toEqual([300, 890]);
    expect(medium(300, 890)).toEqual([300, 890]);
    // Medium ends at 1000 by HoDoKu's definition
    expect(medium(309, 998)).toEqual([300, 1000]);
    expect(medium(309, 1000)).toEqual([300, 1000]);
    // Extreme has no limit: the scale's end stands for all above it
    expect(percentileStretch('Extreme')[1]).toBe(AIM_TOP);
  });
});

describe('what a minute’s search reaches', () => {
  it('is reckoned at forty puzzles a second for the minute a search runs', () => {
    expect(REACH_CANDIDATES).toBe((40 * AIM_SEARCH_MS) / 1000);
    expect(REACH_CANDIDATES).toBe(2400);
  });

  it('counts the puzzles of a level rated within the aim’s window, off the histogram', () => {
    // one bin of 200 puzzles rated 400 to 419, a made-up Medium
    const flat = made('Medium', [200], 400, 400, 410, 419);
    // within 10 of 410 are the ratings 400 to 420: the whole bin
    expect(aimWithin(410)).toBe(10);
    expect(answersTo('Medium', 410, flat)).toBeCloseTo(200, 6);
    // within 10 of 400, 390 to 410: eleven of the bin's twenty ratings
    expect(answersTo('Medium', 400, flat)).toBeCloseTo(110, 6);
    // within 10 of 380 and of 440, none
    expect(answersTo('Medium', 380, flat)).toBe(0);
    expect(answersTo('Medium', 440, flat)).toBe(0);
    // above 500 the window is 2% of the aim: within 20 of 1000 are two bins and a twentieth of a third
    const high = made('Hard', [100, 100, 100], 980, 980, 1000, 1039);
    expect(aimWithin(1000)).toBe(20);
    expect(answersTo('Hard', 1000, high)).toBeCloseTo(205, 6);
    // every level's count is all of its puzzles, taken window by window across its whole spread
    for (const level of LEVELS) {
      const l = SPREAD.levels[level];
      expect(answersTo(level, l.percentiles['50'])).toBeGreaterThan(0);
      expect(answersTo(level, l.percentiles['50'])).toBeLessThanOrEqual(l.count);
    }
  });

  it('an aim at the scale’s end is answered by every rating above it too', () => {
    const l = SPREAD.levels.Extreme;
    const above = l.counts.reduce((n, c, i) => n + (l.from + i * SPREAD_BIN >= AIM_TOP ? c : 0), 0);
    expect(above).toBeGreaterThan(1000);
    // all above 4000, and those within the window under it
    expect(answersTo('Extreme', AIM_TOP)).toBeGreaterThan(above);
    expect(answersTo('Extreme', AIM_TOP)).toBeLessThan(above + 200);
    expect(answersTo('Extreme', AIM_TOP - AIM_STEP)).toBeLessThan(above / 5);
  });

  it('the chance of an answer in the minute: even where one generated puzzle in about 3,460 answers', () => {
    const one = (inSample: number) => reachOf('Medium', 410, made('Medium', [inSample], 400, 400, 410, 419, 1_000_000));
    expect(one(0)).toBe(0);
    // ln 2 of 2,400 candidates: 288.8 answers in a million
    expect(one(288)).toBeLessThan(0.5);
    expect(one(290)).toBeGreaterThan(0.5);
    expect(one(5000)).toBeGreaterThan(0.99999);
    for (const level of LEVELS) {
      const r = reachOf(level, SPREAD.levels[level].percentiles['50']);
      expect(r).toBeGreaterThan(0.5);
      expect(r).toBeLessThanOrEqual(1);
    }
  });
});

describe('a level’s allowed stretch', () => {
  it.each(LEVELS)('%s: its percentile stretch, drawn in at an end only where a search there has less than an even chance in its minute', (level) => {
    const [from, to] = percentileStretch(level);
    const [lo, hi] = stretchOf(level);
    expect(lo % AIM_STEP).toBe(0);
    expect(hi % AIM_STEP).toBe(0);
    expect(lo).toBeGreaterThanOrEqual(from);
    expect(hi).toBeLessThanOrEqual(to);
    expect(lo).toBeLessThan(hi);
    // inside it every aim has an even chance or better
    for (let aim = lo; aim <= hi; aim += AIM_STEP) expect(reachOf(level, aim), `${level} ${aim}`).toBeGreaterThanOrEqual(0.5);
    // an end is drawn in no further than it must be: the aim just outside it has less than an even chance
    if (lo > from) expect(reachOf(level, lo - AIM_STEP), `${level} ${lo - AIM_STEP}`).toBeLessThan(0.5);
    if (hi < to) expect(reachOf(level, hi + AIM_STEP), `${level} ${hi + AIM_STEP}`).toBeLessThan(0.5);
    // and it still holds the level's middle half
    const p = SPREAD.levels[level].percentiles;
    expect(lo).toBeLessThanOrEqual(p['25']);
    expect(hi).toBeGreaterThanOrEqual(Math.min(p['75'], AIM_TOP));
  });

  it('one rule for every level: a thin end is drawn in to where a search reaches, a full one is left where its percentile puts it', () => {
    // a made-up Hard: 20 ratings a bin; thin from 400 to 599 (2 puzzles a bin), full from 600 to 999 (400 a bin), thin again to 1199
    const counts = [...Array(10).fill(2), ...Array(20).fill(400), ...Array(10).fill(2)];
    const lopsided = made('Hard', counts, 400, 400, 800, 1199);
    expect(percentileStretch('Hard', lopsided)).toEqual([400, 1200]);
    // within 10 of an aim in the thin part lie some 2 puzzles of 100,000: one chance in twenty in the minute
    expect(reachOf('Hard', 500, lopsided)).toBeLessThan(0.1);
    expect(reachOf('Hard', 800, lopsided)).toBeGreaterThan(0.99);
    const [lo, hi] = stretchOf('Hard', lopsided);
    // drawn in at both ends to the first aims the full part's puzzles answer
    expect(lo).toBeGreaterThanOrEqual(590);
    expect(lo).toBeLessThanOrEqual(600);
    expect(hi).toBeGreaterThanOrEqual(1000);
    expect(hi).toBeLessThanOrEqual(1020);
    expect(reachOf('Hard', lo, lopsided)).toBeGreaterThanOrEqual(0.5);
    expect(reachOf('Hard', lo - AIM_STEP, lopsided)).toBeLessThan(0.5);
    // a dip inside is passed too: nothing under an even chance is left between an end and the middle
    const dipped = made('Hard', counts.map((n, i) => (i >= 12 && i <= 15 ? 2 : n)), 400, 400, 800, 1199);
    expect(reachOf('Hard', 620, dipped)).toBeGreaterThan(0.99);
    expect(reachOf('Hard', 680, dipped)).toBeLessThan(0.1);
    const [past] = stretchOf('Hard', dipped);
    expect(past).toBeGreaterThan(680);
    for (let aim = past; aim <= 800; aim += AIM_STEP) expect(reachOf('Hard', aim, dipped)).toBeGreaterThanOrEqual(0.5);
    // full to both ends: the percentiles' own stretch
    const even = made('Hard', Array(40).fill(400), 400, 400, 800, 1199);
    expect(stretchOf('Hard', even)).toEqual(percentileStretch('Hard', even));
  });

  // the figures of the measurement of 19 December 2026 (100,000 puzzles,
  // HoDoKu's rating): docs/new-game.md has the table, and a new measurement
  // changes both. That of 15 December, by sudokUI's engine, drew Unfair in
  // to 760 and opened Medium at 290
  it('as measured: only the low end of Unfair is drawn in', () => {
    expect(Object.fromEntries(LEVELS.map((l) => [l, percentileStretch(l)]))).toEqual({
      Easy: [200, 500],
      Medium: [300, 890],
      Hard: [420, 1570],
      Unfair: [620, 1800],
      Extreme: [1800, 4000]
    });
    expect(Object.fromEntries(LEVELS.map((l) => [l, stretchOf(l)]))).toEqual({
      Easy: [200, 500],
      Medium: [300, 890],
      Hard: [420, 1570],
      Unfair: [700, 1800],
      Extreme: [1800, 4000]
    });
    // at Unfair's percentile end one generated puzzle in some 6,000 answers: one search in three finds one
    expect(SPREAD.sample / answersTo('Unfair', 620)).toBeGreaterThan(5000);
    expect(reachOf('Unfair', 620)).toBeLessThan(0.4);
    // all through Extreme under the scale's end, where within ten found one search in three: better than nine in ten
    for (let aim = 3000; aim < AIM_TOP; aim += AIM_STEP) expect(reachOf('Extreme', aim), `Extreme ${aim}`).toBeGreaterThan(0.9);
  });

  it('with no level chosen the scale opens where the lowest level’s stretch opens, not at the one lowest puzzle met', () => {
    expect(scaleStart()).toBe(Math.min(...LEVELS.map((l) => stretchOf(l)[0])));
    expect(scaleStart()).toBe(stretchOf('Easy')[0]);
    expect(scaleStart()).toBe(200);
    expect(scaleStart()).toBeGreaterThan(Math.min(...LEVELS.map((l) => SPREAD.levels[l].min)));
    // and every aim on it, of any level, is within a search's reach
    const any = (aim: number) => 1 - Math.exp((-LEVELS.reduce((n, l) => n + answersTo(l, aim), 0) / SPREAD.sample) * REACH_CANDIDATES);
    for (let aim = scaleStart(); aim <= AIM_TOP; aim += AIM_STEP) expect(any(aim), `any ${aim}`).toBeGreaterThan(0.9);
  });

  it('as measured, the levels overlap: a rating may be a puzzle of two or three levels', () => {
    const inside = (rating: number) => LEVELS.filter((l) => stretchOf(l)[0] <= rating && rating <= stretchOf(l)[1]);
    expect(inside(450)).toEqual(['Easy', 'Medium', 'Hard']);
    expect(inside(690)).toEqual(['Medium', 'Hard']);
    expect(inside(700)).toEqual(['Medium', 'Hard', 'Unfair']);
    expect(inside(800)).toEqual(['Medium', 'Hard', 'Unfair']);
    expect(inside(1700)).toEqual(['Unfair']);
    expect(inside(3000)).toEqual(['Extreme']);
  });
});
