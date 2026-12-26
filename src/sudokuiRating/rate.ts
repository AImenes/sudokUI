// The sudokUI rating, version 1.0: how long a sudoku takes people, as one
// number. The recipe in words, with the reasons and the evidence:
// docs/sudokui-rating-definition.md. Its section numbers are used below.
//
// The work of a puzzle is what a steady imaginary solver needs, in seconds:
//   digits  placing the digits that are in view (section 5)
//   rounds  working the grid when none is: one round of eliminations at a time (section 6)
//   wall    getting past the first place where locked candidates and pairs are not enough (section 7)
// The rating is 500 × log2(1 + work / 100), to the nearest 10 (section 8).
import { clashes, openCells, pencilMarks, readBoard, strike } from './board';
import { type Rung, lowestRung } from './eliminations';
import { fixedForm } from './fixedForm';
import { digitsInView, placeAllInView } from './inView';
import {
  ESTIMATE_FROM,
  POINTS_PER_DOUBLING,
  ROUND_DIVISOR,
  RUNG_FACTORS,
  SOLVERS,
  STEP,
  VERSION,
  WALL_MS_PER_MARK,
  WORK_UNIT
} from './parameters';
import { solutionsOf } from './solutions';
import { stretchCost } from './solvers';

/** a puzzle with a number (section 1) */
export interface Rated {
  version: typeof VERSION;
  status: 'rated';
  /** the number, a multiple of 10 */
  rating: number;
  /** few people have been timed on puzzles so hard, or a digit had to be tried */
  estimate: boolean;
  /** the whole work in seconds */
  work: number;
  /** its three parts, in milliseconds */
  digits: number;
  rounds: number;
  wall: number;
  numberOfRounds: number;
  /** the highest rung a round needed */
  highestRung: Rung | 'none';
}

export type UnratedStatus =
  /** not 81 cells, a sign that is not 0 to 9 or a dot, or a digit twice in a row, column or box */
  | 'invalid'
  /** no open cell */
  | 'solved'
  | 'no-solution'
  | 'several-solutions'
  /** one solution, but no rung of this version gets there. Never a number */
  | 'beyond';

export type Answer = Rated | { version: typeof VERSION; status: UnratedStatus };

/** the work of a puzzle by kind of step, for apps that say more than the number */
export interface Parts {
  /** open cells at the start */
  open: number;
  /** milliseconds of placing digits */
  digits: number;
  /** milliseconds and number of the rounds on rung 0: locked candidates and pairs */
  simple: number;
  simpleRounds: number;
  /** milliseconds and number of the rounds on higher rungs, with the wall */
  hard: number;
  hardRounds: number;
}

/** the answer, and what else the engine knows about the puzzle */
export interface Report {
  answer: Answer;
  /** the givens in the puzzle's fixed form, the same text for every turned or
   *  relabelled copy; null for a grid without exactly one solution */
  fixedForm: string | null;
  /** null unless the puzzle is rated */
  parts: Parts | null;
}

/** points for an amount of work in seconds, before rounding */
export const pointsFor = (work: number): number => POINTS_PER_DOUBLING * Math.log2(1 + work / WORK_UNIT);

/** to the nearest 10 */
export const roundPoints = (points: number): number => Math.round(points / STEP) * STEP;

/**
 * The rating of a puzzle, or why it has none. The input is 81 characters in
 * reading order: 1 to 9, and a dot or 0 for an open cell. Nothing is trimmed
 * or put right first.
 */
export function answer(puzzle: string): Answer {
  return report(puzzle).answer;
}

export function report(puzzle: string): Report {
  const without = (status: UnratedStatus, form: string | null = null): Report => ({
    answer: { version: VERSION, status },
    fixedForm: form,
    parts: null
  });

  if (!/^[0-9.]{81}$/.test(puzzle) || clashes(puzzle)) return without('invalid');
  if (!/[0.]/.test(puzzle)) return without('solved');
  const solutions = solutionsOf(puzzle);
  if (solutions.length === 0) return without('no-solution');
  if (solutions.length > 1) return without('several-solutions');

  const form = fixedForm(puzzle, solutions[0]);
  const work = workOf(form);
  if (!work) return without('beyond', form);

  const { parts, wall, highestRung } = work;
  const rounds = parts.simple + parts.hard - wall;
  const seconds = Math.floor((parts.digits + rounds + wall + 500) / 1000);
  const rating = roundPoints(pointsFor(seconds));
  return {
    answer: {
      version: VERSION,
      status: 'rated',
      rating,
      estimate: highestRung === 3 || highestRung === 4 || rating >= ESTIMATE_FROM,
      work: seconds,
      digits: parts.digits,
      rounds,
      wall,
      numberOfRounds: parts.simpleRounds + parts.hardRounds,
      highestRung
    },
    fixedForm: form,
    parts
  };
}

/** solves the puzzle as the definition says and adds the work up; null when no rung helps */
function workOf(form: string): { parts: Parts; wall: number; highestRung: Rung | 'none' } | null {
  const board = readBoard(form);
  const parts: Parts = { open: openCells(board), digits: 0, simple: 0, simpleRounds: 0, hard: 0, hardRounds: 0 };
  let microseconds = 0;
  let wall = 0;
  let highestRung: Rung | 'none' = 'none';

  while (openCells(board)) {
    if (digitsInView(board).length) {
      microseconds += stretchCost(board);
      placeAllInView(board);
      continue;
    }
    const marks = pencilMarks(board);
    const found = lowestRung(board);
    if (!found) return null;
    const cost = Math.floor((1000 * marks * marks * RUNG_FACTORS[found.rung]) / ROUND_DIVISOR);
    if (found.rung === 0) {
      parts.simple += cost;
      parts.simpleRounds++;
    } else {
      if (!parts.hardRounds) wall = WALL_MS_PER_MARK * marks;
      parts.hard += cost;
      parts.hardRounds++;
    }
    if (highestRung === 'none' || found.rung > highestRung) highestRung = found.rung;
    for (const mark of found.marks) strike(board, mark);
  }

  parts.digits = Math.floor(microseconds / (1000 * SOLVERS));
  parts.hard += wall;
  return { parts, wall, highestRung };
}
