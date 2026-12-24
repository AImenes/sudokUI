// The numbers of the sudokUI rating, all in one place. Where each one comes
// from, and how sure we are of it: docs/sudokui-rating-definition.md,
// section 9. Changing any of them changes ratings, so it needs a new VERSION.

/** the version of the definition this engine follows; an answer carries it */
export const VERSION = '1.0';

/** how many imaginary solvers place the digits. A prime that is not one more
 *  than a multiple of 3, so that the cubes of 0 to 100 leave every remainder
 *  once (solvers.ts) */
export const SOLVERS = 101;

/** one look at one open cell takes a solver this many microseconds */
export const LOOK_US = 1_000_000;

/** how fast a digit is found: three times as fast when it stands out in its box */
export const SPEED_IN_BOX = 3;
export const SPEED_ELSEWHERE = 1;

/** a round of eliminations costs (pencil marks)² × RUNG_FACTORS[rung] / ROUND_DIVISOR seconds */
export const ROUND_DIVISOR = 80;
export const RUNG_FACTORS = [1, 1, 2, 4, 32] as const;

/** the first round that needs more than locked candidates and pairs costs
 *  this many milliseconds more for every pencil mark on the board, once */
export const WALL_MS_PER_MARK = 7500;

/** a chain of up to this many strong links counts as short */
export const SHORT_CHAIN_LINKS = 3;

/** rating = POINTS_PER_DOUBLING × log2(1 + work / WORK_UNIT), to the nearest STEP */
export const POINTS_PER_DOUBLING = 500;
export const WORK_UNIT = 100;
export const STEP = 10;

/** a rating from here up is an estimate, whatever the puzzle needed: very few
 *  people have been timed on puzzles this hard */
export const ESTIMATE_FROM = 2700;

/** a rating from here up is shown as "3,000+" */
export const SHOWN_UP_TO = 3000;
