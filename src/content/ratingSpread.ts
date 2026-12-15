// Where each level's ratings lie: the measured spread of the ratings of
// the puzzles the generator makes, level by level (ratingSpread.json,
// written by scripts/measure-ratings.ts; docs/new-game.md). A level comes
// from the hardest technique a puzzle needs and the rating from all the
// work in it, so the levels' ratings overlap: a Hard puzzle may be rated
// 700 and a Medium one 900. New game's "Aim for a rating" goes by these
// figures: a level's allowed stretch (stretchOf) and the chart behind its ⓘ.
//
// The numbers describe the puzzles sudokUI generates and serves for a
// level (fitForLevel), not sudoku at large.
import data from './ratingSpread.json';
import { LEVELS, LEVEL_MAX_SCORE, Level } from '../engine/ratings';
import { AIM_STEP, AIM_TOP } from '../engine/aim';

/** the histogram's bin, in rating points */
export const SPREAD_BIN = 20;

/** the percentiles kept for each level */
export const SPREAD_PERCENTILES = ['0.5', '1', '5', '10', '25', '50', '75', '90', '95', '99', '99.5'] as const;
export type SpreadPercentile = (typeof SPREAD_PERCENTILES)[number];

export interface LevelSpread {
  /** puzzles of the level, fit to be served for it: the histogram's sum */
  count: number;
  /** puzzles of the level left out, not fit to be served (fitForLevel) */
  unfit: number;
  /** the lowest and the highest rating met */
  min: number;
  max: number;
  /** the rating a share of the level's puzzles is at or under */
  percentiles: Record<SpreadPercentile, number>;
  /** the rating the histogram starts at: a multiple of the bin */
  from: number;
  /** puzzles per bin: counts[i] of them rated from + i * bin up to the next bin */
  counts: number[];
}

export interface RatingSpread {
  /** generated puzzles rated in full */
  sample: number;
  /** of them, puzzles the catalogue does not solve: in no level's count */
  unsolved: number;
  /** the day of the measurement */
  measured: string;
  bin: number;
  levels: Record<Level, LevelSpread>;
}

export const SPREAD = data as RatingSpread;

/**
 * The p-th percentile of a sorted list, by nearest rank: the smallest
 * value with at least p per cent of the list at or under it.
 */
export function percentileOf(sorted: number[], p: number): number {
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))];
}

/**
 * A level's allowed stretch of ratings, both ends included: from its 0.5th
 * to its 99.5th percentile (what three standard deviations either way is
 * for a bell curve, but true to these skewed curves), rounded outward to
 * tens (AIM_STEP), never past what the level's definition allows
 * (LEVEL_MAX_SCORE) and never past the scale's end (AIM_TOP, which stands
 * for every rating above it too).
 */
export function stretchOf(level: Level, spread: RatingSpread = SPREAD): [number, number] {
  const p = spread.levels[level].percentiles;
  const lo = Math.floor(p['0.5'] / AIM_STEP) * AIM_STEP;
  const hi = Math.ceil(p['99.5'] / AIM_STEP) * AIM_STEP;
  return [lo, Math.min(hi, LEVEL_MAX_SCORE[level], AIM_TOP)];
}

/** the lowest rating measured in any level, rounded down to tens: where the scale opens with no level chosen */
export function lowestMeasured(spread: RatingSpread = SPREAD): number {
  return Math.floor(Math.min(...LEVELS.map((l) => spread.levels[l].min)) / AIM_STEP) * AIM_STEP;
}
