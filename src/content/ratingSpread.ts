// Where each level's ratings lie: the measured spread of the ratings of
// the puzzles the generator makes, level by level (ratingSpread.json,
// written by scripts/measure-ratings.ts; docs/new-game.md). A level comes
// from the hardest technique a puzzle needs and the rating from all the
// work in it, so the levels' ratings overlap: a Hard puzzle may be rated
// 700 and a Medium one 900. New game's "Aim for a rating" goes by these
// figures: a level's allowed stretch (stretchOf), which is as far as a
// search can be expected to reach (reachOf), and the chart behind its ⓘ.
//
// The numbers describe the puzzles sudokUI generates and serves for a
// level (fitForLevel), not sudoku at large.
import data from './ratingSpread.json';
import { LEVELS, LEVEL_MAX_SCORE, Level } from '../engine/ratings';
import { AIM_STEP, AIM_TOP, AIM_SEARCH_MS, aimWithin } from '../engine/aim';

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
 * A level's stretch by its percentiles alone: from its 0.5th to its 99.5th
 * (what three standard deviations either way is for a bell curve, but true
 * to these skewed curves), rounded outward to tens (AIM_STEP), never past
 * what the level's definition allows (LEVEL_MAX_SCORE) and never past the
 * scale's end (AIM_TOP, which stands for every rating above it too).
 */
export function percentileStretch(level: Level, spread: RatingSpread = SPREAD): [number, number] {
  const p = spread.levels[level].percentiles;
  const lo = Math.floor(p['0.5'] / AIM_STEP) * AIM_STEP;
  const hi = Math.ceil(p['99.5'] / AIM_STEP) * AIM_STEP;
  return [lo, Math.min(hi, LEVEL_MAX_SCORE[level], AIM_TOP)];
}

/**
 * The puzzles a search is reckoned to generate and rate in full before it
 * stops by itself: forty a second for its minute. A laptop's core made 40
 * to 65 of them a second (scripts/bench-aim.ts); a phone makes fewer.
 */
export const REACH_CANDIDATES = (40 * AIM_SEARCH_MS) / 1000;

/**
 * How many of the sample's puzzles answer an aim at a level: of that level
 * and rated within the aim's window (aimWithin), an aim at the scale's end
 * taking every rating above it too. Read off the histogram, each bin's
 * puzzles spread evenly over the ratings it covers.
 */
export function answersTo(level: Level, rating: number, spread: RatingSpread = SPREAD): number {
  const { from, counts } = spread.levels[level];
  const within = aimWithin(rating);
  const lo = rating - within;
  // the ratings are whole numbers: the window's last is rating + within
  const hi = rating >= AIM_TOP ? Infinity : rating + within + 1;
  return counts.reduce((sum, n, i) => {
    const a = from + i * spread.bin;
    const shared = Math.min(a + spread.bin, hi) - Math.max(a, lo);
    return shared > 0 ? sum + (n * shared) / spread.bin : sum;
  }, 0);
}

/**
 * The chance that a search finds an aim at a level before it stops by
 * itself: that one of the puzzles it generates in its minute
 * (REACH_CANDIDATES) answers the aim, each as likely to as the sample's
 * were.
 */
export function reachOf(level: Level, rating: number, spread: RatingSpread = SPREAD): number {
  return 1 - Math.exp((-answersTo(level, rating, spread) / spread.sample) * REACH_CANDIDATES);
}

/**
 * A level's allowed stretch of ratings, both ends included: its 0.5th to
 * its 99.5th percentile (percentileStretch), drawn in further at an end
 * only where a search there has less than an even chance in its minute
 * (reachOf): to the first aim from which every aim on to the level's
 * median has an even chance or better. One rule for every level; as
 * measured it draws in the low end of Unfair alone, whose rare easy
 * puzzles are one in ten thousand of what the generator makes.
 */
export function stretchOf(level: Level, spread: RatingSpread = SPREAD): [number, number] {
  const [from, to] = percentileStretch(level, spread);
  const median = spread.levels[level].percentiles['50'];
  let lo = from;
  let hi = to;
  for (let aim = from; aim < median; aim += AIM_STEP) if (reachOf(level, aim, spread) < 0.5) lo = aim + AIM_STEP;
  for (let aim = to; aim > median; aim -= AIM_STEP) if (reachOf(level, aim, spread) < 0.5) hi = aim - AIM_STEP;
  return [Math.min(lo, hi), hi];
}

/** where the scale opens with no level chosen: where the lowest level's stretch opens */
export function scaleStart(spread: RatingSpread = SPREAD): number {
  return Math.min(...LEVELS.map((l) => stretchOf(l, spread)[0]));
}
