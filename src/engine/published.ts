// The rating sudokUI publishes for a puzzle (docs/hodoku-rater.md, step 3,
// the owner's decisions of 18 and 19 December 2026): HoDoKu's level and
// score, from the HoDoKu-compatible rater (src/rater/), the same for every
// player, whatever their uniqueness setting. Beside it stays sudokUI's own
// solving path, for what the engine does: the techniques worth naming and
// practising, the filters a puzzle passes to be served for its level
// (generator.ts, fitForLevel), the crux the Steps panel marks.
//
// This is the one module of the app that reads the rater.
import { ratePuzzle, Rating, RatingLimit } from './humanSolver';
import { gridToString, type Grid } from './board';
import { SOLVE_ORDER, type Level } from './ratings';
import { rateHodoku } from '../rater/rate';

/** HoDoKu's level and score for a puzzle; null where it has not one solution, or (maxLevel) is past that level */
export function hodokuFigure(puzzle: string, maxLevel?: Level): { level: Level; score: number } | null {
  const r = rateHodoku(puzzle, maxLevel ? { maxLevel } : {});
  return r && { level: r.level, score: r.score };
}

/**
 * sudokUI's path with HoDoKu's level and score: what the generator, the
 * pools and New game go by. With a limit, null as soon as the puzzle is
 * past the level asked for (by HoDoKu's rating) or, for practice, past the
 * technique on sudokUI's path (RatingLimit.cleanTech).
 */
export function publishedRating(input: Grid | string, limit: RatingLimit = {}): Rating | null {
  const puzzle = typeof input === 'string' ? input : gridToString(input);
  const ratePath = () => ratePuzzle(puzzle, SOLVE_ORDER, limit.cleanTech ? { cleanTech: limit.cleanTech } : undefined);
  // the refusal that comes soonest first: a practice puzzle mostly fails on
  // its technique, a puzzle for a level on HoDoKu's level
  const early = limit.cleanTech ? ratePath() : undefined;
  if (early === null) return null;
  const figure = hodokuFigure(puzzle, limit.maxLevel);
  if (!figure) return null;
  const path = early ?? ratePath();
  if (!path) return null;
  return { ...path, level: figure.level, score: figure.score };
}
