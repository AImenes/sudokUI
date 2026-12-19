// The crux of each hint path against HoDoKu's own, puzzle by puzzle: the
// measuring part of scripts/hint-crux-agreement.ts, which runs it over the
// held-out batch, and of tests/hintCrux.test.ts, which holds a sample of it
// to floors (docs/hodoku-rater.md, 3.76).
import { ratePuzzle, findNextStep } from '../src/engine/humanSolver';
import { fitForLevel } from '../src/engine/generator';
import { HODOKU_KIND, HODOKU_TECHS, publishedRating } from '../src/engine/published';
import { HODOKU_FIRST_ORDER } from '../src/engine/hintOrders';
import { rateHodoku, applyRaterStep } from '../src/rater/rate';
import { HodokuSudoku } from '../src/rater/hodokuSudoku';
import { SOLVE_ORDER, TECHS, type Tech, type Level } from '../src/engine/ratings';

export const ONLY_ORDER: Tech[] = SOLVE_ORDER.filter((t) => HODOKU_TECHS.has(t));
export const ORDERS = { full: SOLVE_ORDER, only: ONLY_ORDER, first: HODOKU_FIRST_ORDER } as const;
export type Path = keyof typeof ORDERS;

/** the kind HoDoKu files a technique under; strict, only AIC and the four forcing chains */
export const kindOf = (t: Tech | null, strict = false): Tech | null => {
  if (!t) return null;
  const k = HODOKU_KIND[t];
  if (!k) return t;
  if (strict && (t === 'X_CYCLES' || t === 'GROUPED_X_CYCLES')) return t;
  return k;
};

/** the crux of a path of techniques: the first of the priciest, none for singles alone */
export function crux(techs: Tech[]): Tech | null {
  let top = -1;
  let best: Tech | null = null;
  for (const t of techs) {
    if (TECHS[t].score > top) {
      top = TECHS[t].score;
      best = t;
    }
  }
  return best && TECHS[best].category !== 'Singles' ? best : null;
}

export interface Row {
  group: string;
  fit: boolean;
  hodoku: Tech | null;
  cruxes: Record<Path, Tech | null>;
  /** mid-game: positions where HoDoKu takes more than a single, and how many of them each order's hint takes the same kind */
  mid: { positions: number } & Record<Path, number>;
}

export function measure(puzzle: string, group: string | null, level: Level | null, strict = false): Row | null {
  const kind = (t: Tech | null) => kindOf(t, strict);
  const rater = rateHodoku(puzzle);
  if (!rater) return null;
  // the batch's puzzles go by HoDoKu's level, the one the rating shows (their
  // labels are the level sudokUI's engine gave them when the batch was made)
  group ??= rater.level;
  level ??= rater.level;
  const cruxes = {} as Record<Path, Tech | null>;
  for (const [name, order] of Object.entries(ORDERS) as [Path, Tech[]][]) {
    const path = ratePuzzle(puzzle, order);
    cruxes[name] = path ? crux(path.steps.map((s) => s.tech)) : null;
  }
  const published = publishedRating(puzzle);
  const fit = !!published && (group === 'Dailies' || fitForLevel(puzzle, published));
  // the middle of a game: HoDoKu's own path walked, each order asked for a hint at each position
  const mid = { positions: 0, full: 0, only: 0, first: 0 };
  const s = HodokuSudoku.fromString(puzzle);
  for (const step of rater.steps) {
    const t = step.type as Tech;
    if (TECHS[t].category !== 'Singles') {
      // the position as HoDoKu has it: its candidates, not the digits alone (a copy: the finders only read)
      const g = { values: s.values.slice(), cands: s.cells.slice(), given: s.given.slice() };
      mid.positions++;
      for (const [name, order] of Object.entries(ORDERS) as [Path, Tech[]][]) {
        const hint = findNextStep(g, order);
        if (hint && kind(hint.tech) === kind(t)) mid[name]++;
      }
    }
    applyRaterStep(s, step);
  }
  return { group, fit, hodoku: crux(rater.steps.map((x) => x.type as Tech)), cruxes, mid };
}

