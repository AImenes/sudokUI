// HoDoKu's default solver steps, for the HoDoKu-compatible rater
// (docs/hodoku-rater.md): the techniques its rating uses, in the order it
// tries them, with its levels and prices. Copied from HoDoKu 2.2's
// Options.DEFAULT_SOLVER_STEPS (GPLv3), the steps enabled by default only.
// Frozen: this is HoDoKu's table, not sudokUI's (src/engine/ratings.ts).

export type HodokuLevel = 'Easy' | 'Medium' | 'Hard' | 'Unfair' | 'Extreme';
export const HODOKU_LEVELS: HodokuLevel[] = ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'];
/** Options.DEFAULT_DIFFICULTY_LEVELS: the highest score of each level */
export const HODOKU_MAX_SCORE: Record<HodokuLevel, number> = {
  Easy: 800,
  Medium: 1000,
  Hard: 1600,
  Unfair: 1800,
  Extreme: Number.MAX_SAFE_INTEGER
};

export interface HodokuStepConfig {
  index: number;
  type: string;
  level: HodokuLevel;
  price: number;
}

const s = (index: number, type: string, level: HodokuLevel, price: number): HodokuStepConfig => ({
  index,
  type,
  level,
  price
});

/** enabled by default, in HoDoKu's order (its index) */
export const HODOKU_STEPS: HodokuStepConfig[] = [
  s(100, 'FULL_HOUSE', 'Easy', 4),
  s(200, 'NAKED_SINGLE', 'Easy', 4),
  s(300, 'HIDDEN_SINGLE', 'Easy', 14),
  s(1000, 'LOCKED_PAIR', 'Medium', 40),
  s(1100, 'LOCKED_TRIPLE', 'Medium', 60),
  s(1200, 'LOCKED_CANDIDATES_1', 'Medium', 50),
  s(1210, 'LOCKED_CANDIDATES_2', 'Medium', 50),
  s(1300, 'NAKED_PAIR', 'Medium', 60),
  s(1400, 'NAKED_TRIPLE', 'Medium', 80),
  s(1500, 'HIDDEN_PAIR', 'Medium', 70),
  s(1600, 'HIDDEN_TRIPLE', 'Medium', 100),
  s(2000, 'NAKED_QUADRUPLE', 'Hard', 120),
  s(2100, 'HIDDEN_QUADRUPLE', 'Hard', 150),
  s(2200, 'X_WING', 'Hard', 140),
  s(2300, 'SWORDFISH', 'Hard', 150),
  s(2400, 'JELLYFISH', 'Hard', 160),
  s(2800, 'REMOTE_PAIR', 'Hard', 110),
  s(2900, 'BUG_PLUS_1', 'Hard', 100),
  s(3000, 'SKYSCRAPER', 'Hard', 130),
  s(3100, 'TWO_STRING_KITE', 'Hard', 150),
  s(3120, 'TURBOT_FISH', 'Hard', 120),
  s(3170, 'EMPTY_RECTANGLE', 'Hard', 120),
  s(3200, 'W_WING', 'Hard', 150),
  s(3300, 'XY_WING', 'Hard', 160),
  s(3400, 'XYZ_WING', 'Hard', 180),
  s(3500, 'UNIQUENESS_1', 'Hard', 100),
  s(3600, 'UNIQUENESS_2', 'Hard', 100),
  s(3700, 'UNIQUENESS_3', 'Hard', 100),
  s(3800, 'UNIQUENESS_4', 'Hard', 100),
  s(3900, 'UNIQUENESS_5', 'Hard', 100),
  s(4000, 'UNIQUENESS_6', 'Hard', 100),
  s(4010, 'HIDDEN_RECTANGLE', 'Hard', 100),
  s(4020, 'AVOIDABLE_RECTANGLE_1', 'Hard', 100),
  s(4030, 'AVOIDABLE_RECTANGLE_2', 'Hard', 100),
  s(4100, 'FINNED_X_WING', 'Hard', 130),
  s(4200, 'SASHIMI_X_WING', 'Hard', 150),
  s(4300, 'FINNED_SWORDFISH', 'Unfair', 200),
  s(4400, 'SASHIMI_SWORDFISH', 'Unfair', 240),
  s(4500, 'FINNED_JELLYFISH', 'Unfair', 250),
  s(4600, 'SASHIMI_JELLYFISH', 'Unfair', 260),
  s(5300, 'SUE_DE_COQ', 'Unfair', 250),
  s(5330, 'SIMPLE_COLORS', 'Hard', 150),
  s(5360, 'MULTI_COLORS', 'Hard', 200),
  s(5400, 'X_CHAIN', 'Unfair', 260),
  s(5500, 'XY_CHAIN', 'Unfair', 260),
  s(5600, 'NICE_LOOP', 'Unfair', 280),
  s(5650, 'GROUPED_NICE_LOOP', 'Unfair', 300),
  s(5700, 'ALS_XZ', 'Unfair', 300),
  s(5800, 'ALS_XY_WING', 'Unfair', 320),
  s(5900, 'ALS_XY_CHAIN', 'Unfair', 340),
  s(6100, 'FRANKEN_X_WING', 'Unfair', 300),
  s(6200, 'FRANKEN_SWORDFISH', 'Unfair', 350),
  s(6700, 'FINNED_FRANKEN_X_WING', 'Unfair', 390),
  s(6800, 'FINNED_FRANKEN_SWORDFISH', 'Unfair', 410),
  s(8500, 'FORCING_CHAIN', 'Extreme', 500),
  s(8600, 'FORCING_NET', 'Extreme', 700),
  s(8900, 'BRUTE_FORCE', 'Extreme', 10000)
];

/** SudokuSolver.solve: the highest level of a step taken, raised while the score is above its maximum */
export function hodokuLevel(stepLevel: HodokuLevel, score: number): HodokuLevel {
  let k = HODOKU_LEVELS.indexOf(stepLevel);
  while (k < HODOKU_LEVELS.length - 1 && score > HODOKU_MAX_SCORE[HODOKU_LEVELS[k]]) k++;
  return HODOKU_LEVELS[k];
}
