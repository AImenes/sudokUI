// The rating sudokUI publishes for a puzzle (docs/hodoku-rater.md, step 3,
// the owner's decisions of 18 and 19 December 2026): HoDoKu's level and
// score, from the HoDoKu-compatible rater (src/rater/), the same for every
// player, whatever their uniqueness setting. Beside it stays sudokUI's own
// solving path, for what the engine does: the techniques worth practising
// and the filters a puzzle passes to be served for its level (generator.ts,
// fitForLevel). What is named beside the rating comes from HoDoKu's own
// path (hodokuTechs, hodokuCrux), and which techniques HoDoKu rates with is
// here too (HODOKU_TECHS), for the hints and Steps that take them first.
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
 * HoDoKu's techniques in sudokUI's catalogue, as hints and Steps take them
 * first (src/engine/hintOrders.ts): every technique HoDoKu rates with by
 * default (all of them sudokUI's too, with the same level and score), with
 * AIC and grouped AIC as its Nice Loops and the four forcing chains as its
 * Forcing Chain, as the owner's crux comparison counts them. X-Cycles and
 * Grouped X-Cycles are left out, though HoDoKu finds those loops too: the
 * solver tries them before XY-Chain, where HoDoKu reaches them only as Nice
 * Loops after it, so counting them HoDoKu's would put them ahead of HoDoKu's
 * own order (the crux then agrees on 94.6% of Extreme puzzles rather than
 * 97%; the review of 19 December 2026, scripts/hint-crux-agreement.ts).
 * The rest of the catalogue is sudokUI's own: WXYZ-Wing, 3D Medusa, Death
 * Blossom, which HoDoKu has but leaves off by default, and the like.
 */
export const HODOKU_TECHS: ReadonlySet<Tech> = new Set([
  ...HODOKU_STEPS.map((c) => c.type as Tech),
  ...(Object.keys(HODOKU_KIND) as Tech[]).filter((t) => t !== 'X_CYCLES' && t !== 'GROUPED_X_CYCLES')
]);

/** whether a technique is sudokUI's own, one HoDoKu's rating does not use */
export const sudokuiOwn = (tech: Tech): boolean => !HODOKU_TECHS.has(tech);

/**
 * Techniques HoDoKu has but leaves out of its rating by default
 * (docs/hodoku-comparison-2026-12.md, "The two technique sets"): the three
 * biggest basic fish, Death Blossom, and Pattern Overlay, which HoDoKu has
 * as Template Set and Template Delete
 */
export const HODOKU_OFF: ReadonlySet<Tech> = new Set(['SQUIRMBAG', 'WHALE', 'LEVIATHAN', 'DEATH_BLOSSOM', 'PATTERN_OVERLAY'] as Tech[]);

/**
 * Which engines have a technique, for the labels in Learn (the owner, 19
 * December 2026): 'both', in HoDoKu's rating and sudokUI's engine; 'off',
 * sudokUI's, and HoDoKu's too but off in its rating by default; 'own',
 * sudokUI's alone. Every technique of the catalogue is sudokUI's.
 */
export function enginesOf(tech: Tech): 'both' | 'off' | 'own' {
  // (X-Cycles too: HoDoKu finds the same loops, as Nice Loops)
  return HODOKU_TECHS.has(tech) || HODOKU_KIND[tech] ? 'both' : HODOKU_OFF.has(tech) ? 'off' : 'own';
}

/** HoDoKu's price for a technique its rating takes, by the kind it files it under (HODOKU_KIND): a Cell Forcing Chain is its Forcing Chain, at 500; null for one it does not take */
export function hodokuPrice(tech: Tech): number | null {
  return PRICE.get(HODOKU_KIND[tech] ?? tech) ?? null;
}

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
