/**
 * Where each level's ratings lie (src/content/ratingSpread.json, written
 * by scripts/measure-ratings.ts): the file's shape, that its figures agree
 * with each other, and that the allowed stretches New game's "Aim for a
 * rating" goes by derive from it. A new measurement moves the figures at
 * the foot; everything above them holds for any sample.
 */
import { describe, it, expect } from 'vitest';
import { SPREAD, SPREAD_BIN, SPREAD_PERCENTILES, percentileOf, stretchOf, lowestMeasured, RatingSpread } from '../src/content/ratingSpread';
import { LEVELS, LEVEL_MAX_SCORE } from '../src/engine/ratings';
import { AIM_STEP, AIM_TOP } from '../src/engine/aim';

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

describe('a level’s allowed stretch', () => {
  it.each(LEVELS)('%s: from its 0.5th to its 99.5th percentile, rounded outward to tens, inside the level and the scale', (level) => {
    const p = SPREAD.levels[level].percentiles;
    const [lo, hi] = stretchOf(level);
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
    const made = (p05: number, p995: number): RatingSpread => ({
      ...SPREAD,
      levels: { ...SPREAD.levels, Medium: { ...SPREAD.levels.Medium, percentiles: { ...SPREAD.levels.Medium.percentiles, '0.5': p05, '99.5': p995 } } }
    });
    expect(stretchOf('Medium', made(301, 888))).toEqual([300, 890]);
    expect(stretchOf('Medium', made(300, 890))).toEqual([300, 890]);
    // Medium ends at 1000 by HoDoKu's definition
    expect(stretchOf('Medium', made(309, 998))).toEqual([300, 1000]);
    expect(stretchOf('Medium', made(309, 1000))).toEqual([300, 1000]);
    // Extreme has no limit: the scale's end stands for all above it
    expect(stretchOf('Extreme')[1]).toBe(AIM_TOP);
  });

  // the figures of the measurement of 15 December 2026 (100,000 puzzles):
  // docs/new-game.md has the table, and a new measurement changes both
  it('as measured', () => {
    expect(Object.fromEntries(LEVELS.map((l) => [l, stretchOf(l)]))).toEqual({
      Easy: [200, 500],
      Medium: [290, 890],
      Hard: [420, 1570],
      Unfair: [610, 1800],
      Extreme: [1800, 4000]
    });
    expect(lowestMeasured()).toBe(180);
  });

  it('as measured, the levels overlap: a rating may be a puzzle of two or three levels', () => {
    const inside = (rating: number) => LEVELS.filter((l) => stretchOf(l)[0] <= rating && rating <= stretchOf(l)[1]);
    expect(inside(450)).toEqual(['Easy', 'Medium', 'Hard']);
    expect(inside(700)).toEqual(['Medium', 'Hard', 'Unfair']);
    expect(inside(1700)).toEqual(['Unfair']);
    expect(inside(3000)).toEqual(['Extreme']);
  });
});
