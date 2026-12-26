// What a finished puzzle is worth to the player who solved it
// (docs/sudokui-rating-app.md, section 3, "The exact rule", points 1 to 6).
// Solved alone it is worth its rating. Help takes the work it saved: a hint
// takes one round's share of its own kind of work, never a fixed fine.
// Nothing here reads a clock, a name or the network, and nothing but the
// engine's own numbers goes in, so anyone can work a credit out again.
//
// To use this folder elsewhere, copy src/sudokuiRating beside it. help.ts also
// takes two types, Tech and Step, from ratings.ts and steps.ts in src/engine,
// and steps.ts needs board.ts. Free software under the GPL, version 3: a
// program with this code in it that you pass on must be under it too.
import { pointsFor, roundPoints, SHOWN_UP_TO, type Parts } from '../sudokuiRating';

/** the help one puzzle has had, over every time it was played */
export interface Help {
  /** digits the app gave */
  digits: number;
  /** half shares of simple steps: a step's name is one, a step shown is two in all */
  simple: number;
  /** half shares of harder steps, counted the same way */
  hard: number;
  /** Auto candidates, Fill once or the chain trainer wrote the pencil marks */
  marks: boolean;
  /** Checks, and hints that only answered that something is wrong */
  checks: number;
  /** a simple or harder step was shown, not only named: it takes no more than its shares, and is what can lower the number (number.ts) */
  shown: boolean;
}

export const NO_HELP: Readonly<Help> = { digits: 0, simple: 0, hard: 0, marks: false, checks: 0, shown: false };

/** what pencil marks written by the app take, once per puzzle: a judgement, not a measurement */
export const MARKS_POINTS = 100;
/** what a Check takes: a judgement too */
export const CHECK_POINTS = 10;

/** milliseconds of work to whole seconds, rounded as the engine rounds */
const seconds = (ms: number) => Math.floor((ms + 500) / 1000);

/** what is left of a kind of work after some half shares of its rounds; a kind without rounds holds no work */
const left = (ms: number, rounds: number, halves: number) => (rounds ? Math.floor((ms * (2 * rounds - Math.min(halves, 2 * rounds))) / (2 * rounds)) : 0);

/** the rating of the work the player did, before marks and Checks are taken off; not rounded */
function ownWork(parts: Parts, help: Help): number {
  const all = pointsFor(seconds(parts.digits + parts.simple + parts.hard));
  if (!(all > 0)) return 0;
  // a puzzle with no harder round: what was called a harder step was a simple one here
  const simple = left(parts.simple, parts.simpleRounds, help.simple + (parts.hardRounds ? 0 : help.hard));
  const hard = left(parts.hard, parts.hardRounds, help.hard);
  const done = Math.floor(((parts.digits + simple + hard) * (parts.open - Math.min(help.digits, parts.open))) / parts.open);
  // a puzzle above the scale is brought down to its top first, so help on it is not free
  return pointsFor(seconds(done)) * Math.min(1, SHOWN_UP_TO / all);
}

/** the credit for a finished puzzle: 0 to 3000, a multiple of 10 */
export function creditFor(parts: Parts, help: Help): number {
  const credit = ownWork(parts, help) - (help.marks ? MARKS_POINTS : 0) - CHECK_POINTS * help.checks;
  return roundPoints(Math.max(0, credit));
}

/**
 * What the simple and harder steps take from the whole puzzle, as if there
 * had been no other help. Measured from what the other help left, it would
 * shrink with each digit asked for as well, and a player could end higher
 * by asking for more.
 */
export const stepsTook = (parts: Parts, { simple, hard }: Help): number => creditFor(parts, NO_HELP) - creditFor(parts, { ...NO_HELP, simple, hard });

/**
 * What the next piece of help would take from this puzzle's credit, in
 * points, after the help it has had. Points are not work: the less of a
 * puzzle is left to do, the more points the next share of it is, so these
 * change as help is used. All of them are told together, so that none says
 * which kind of step comes next. Null: a kind of step the puzzle has not.
 */
export function prices(parts: Parts, had: Help = NO_HELP): { digit: number; simple: number | null; hard: number | null; marks: number; check: number } {
  const now = creditFor(parts, had);
  const takes = (more: Partial<Help>) => now - creditFor(parts, { ...had, ...more });
  return {
    digit: takes({ digits: had.digits + 1 }),
    simple: parts.simpleRounds ? takes({ simple: had.simple + 2 }) : null,
    hard: parts.hardRounds ? takes({ hard: had.hard + 2 }) : null,
    marks: takes({ marks: true }),
    check: takes({ checks: had.checks + 1 })
  };
}
