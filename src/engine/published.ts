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
import { SOLVE_ORDER, TECHS, type Level, type Tech } from './ratings';
import { rateHodoku } from '../rater/rate';
import { HODOKU_STEPS } from '../rater/hodokuSteps';

/** HoDoKu's level and score for a puzzle; null where it has not one solution, or (maxLevel) is past that level */
export function hodokuFigure(puzzle: string, maxLevel?: Level): { level: Level; score: number } | null {
  const r = rateHodoku(puzzle, maxLevel ? { maxLevel } : {});
  return r && { level: r.level, score: r.score };
}

/** HoDoKu's price of a step of its path, by the technique's name */
const PRICE = new Map(HODOKU_STEPS.map((c) => [c.type, c.price]));

/**
 * sudokUI techniques HoDoKu files under one of its own: AIC and X-Cycles
 * are HoDoKu's Nice Loops (the AIC was filed with them, docs/rating-chains.md),
 * their grouped kinds its Grouped Nice Loops, and sudokUI's four forcing
 * chains its one Forcing Chain. The owner's crux comparison of 19 December
 * 2026 counts them so (docs/hodoku-rater.md, 3.76).
 */
export const HODOKU_KIND: Partial<Record<Tech, Tech>> = {
  X_CYCLES: 'NICE_LOOP',
  AIC: 'NICE_LOOP',
  GROUPED_X_CYCLES: 'GROUPED_NICE_LOOP',
  AIC_GROUPED: 'GROUPED_NICE_LOOP',
  DIGIT_FORCING_CHAIN: 'FORCING_CHAIN',
  NISHIO_FORCING_CHAIN: 'FORCING_CHAIN',
  CELL_FORCING_CHAIN: 'FORCING_CHAIN',
  UNIT_FORCING_CHAIN: 'FORCING_CHAIN'
};

/**
 * HoDoKu's techniques in sudokUI's catalogue: every technique HoDoKu rates
 * with by default (all of them sudokUI's too, with the same level and
 * score), and the kinds of them sudokUI names apart (HODOKU_KIND). The rest
 * of the catalogue is sudokUI's own: WXYZ-Wing, 3D Medusa, Death Blossom,
 * which HoDoKu has but leaves off by default, and the like.
 */
export const HODOKU_TECHS: ReadonlySet<Tech> = new Set([
  ...HODOKU_STEPS.map((c) => c.type as Tech),
  ...(Object.keys(HODOKU_KIND) as Tech[])
]);

/** whether a technique is sudokUI's own, one HoDoKu's rating does not use */
export const sudokuiOwn = (tech: Tech): boolean => !HODOKU_TECHS.has(tech);

/** the techniques of HoDoKu's own path for a puzzle, in its order: what is named beside its rating; [] where it has none */
export function hodokuTechs(puzzle: string): Tech[] {
  return rateHodoku(puzzle)?.steps.map((s) => s.type as Tech) ?? [];
}

/**
 * HoDoKu's level and score with the crux of HoDoKu's own path, so the two
 * always agree (the rating page, src/ratePage/; the owner, 19 December
 * 2026): the technique of its priciest step, the first of them where
 * several cost the same; null for a path of singles alone, which has none.
 * The Steps panel's crux is on sudokUI's path, which is the one it shows.
 */
export function hodokuCrux(puzzle: string): { level: Level; score: number; crux: Tech | null } | null {
  const r = rateHodoku(puzzle);
  if (!r) return null;
  let top = -1;
  let crux: Tech | null = null;
  for (const step of r.steps) {
    const price = PRICE.get(step.type) ?? 0;
    if (price > top) {
      top = price;
      crux = step.type as Tech;
    }
  }
  return { level: r.level, score: r.score, crux: crux && TECHS[crux].category !== 'Singles' ? crux : null };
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
