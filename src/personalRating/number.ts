// A player's own number, and their best five without and with help
// (docs/sudokui-rating-app.md, section 3). The number says about how hard a
// puzzle the player manages. It works like a moving average: one
// hard puzzle pulls it up a little, and only many of them take it there.
// No finished puzzle can lower a list. No clock, no opponent and no ranking anywhere.

/** a finished puzzle, as far as the number and the lists look at it */
export interface Game {
  /** the puzzle's rating, 3000 at most */
  rating: number;
  /** what it is worth to the player who solved it (credit.ts) */
  credit: number;
  /** no help of any kind, not even help that cost nothing */
  alone: boolean;
  /** a simple or harder step was shown in full */
  shown: boolean;
  /** the points such steps take from the whole puzzle, those only named too (credit.ts) */
  stepsTook: number;
}

/** the number is told from this many finished puzzles on */
export const TOLD_FROM = 10;
/** until this many it is found afresh each time, */
export const FINDING = 20;
/** as the best but four so far: what the player has managed this many times */
export const MANAGED = 5;
/** after that it moves a tenth of the way, */
export const SHARE = 10;
/** at most this far up for one puzzle, */
export const MOST_UP = 50;
/** and at most this far down */
export const MOST_DOWN = 20;
/** a step shown on a puzzle this far under the number says nothing about it */
export const FAR_UNDER = 300;
/** the number is told down to a whole one of these: it is no more exact than that, and nobody is told more than they have reached */
export const TOLD_TO = 50;

/**
 * The number after each finished puzzle from TOLD_FROM on, in the order they
 * were finished. Not rounded (told).
 *
 * Up to the twentieth it is the fifth best so far, so their order does not
 * matter. After that a puzzle worth more than the number pulls it up by a
 * tenth of the gap. A puzzle worth less does nothing, whatever it was and
 * however long it took, with one exception: when a step had to be shown on a
 * puzzle a little under the number, the number goes down by a tenth of what
 * those steps took, and never past that puzzle's own rating.
 */
export function numbersAfter(games: readonly Game[]): number[] {
  const numbers: number[] = [];
  let number = 0;
  games.forEach(({ rating, credit, shown, stepsTook }, i) => {
    if (i < FINDING) number = games.slice(0, i + 1).map((g) => g.credit).sort((a, b) => b - a)[MANAGED - 1];
    else if (credit > number) number += Math.min((credit - number) / SHARE, MOST_UP);
    else if (shown && rating < number && rating > number - FAR_UNDER) number = Math.max(rating, number - Math.min(stepsTook / SHARE, MOST_DOWN));
    if (i + 1 >= TOLD_FROM) numbers.push(number);
  });
  return numbers;
}

/** the number as it stands after all of them; null while there is none */
export function numberAfter(games: readonly Game[]): number | null {
  const numbers = numbersAfter(games);
  return numbers.length ? numbers[numbers.length - 1] : null;
}

/** which way the last finished puzzle moved the number; null when it did not, or while there was none before it */
export function lastMove(games: readonly Game[]): 'up' | 'down' | null {
  const [was, is] = numbersAfter(games).slice(-2);
  return is === undefined || is === was ? null : is > was ? 'up' : 'down';
}

/** the number as it is told: "about 1850" */
export const told = (number: number): number => Math.floor(number / TOLD_TO) * TOLD_TO;

export const BEST = 5;

export interface Best {
  /** the best credits, highest first, five at most */
  credits: number[];
  /** their average, to the nearest whole point; null until there are five */
  average: number | null;
}

const best = (games: readonly Game[]): Best => {
  const credits = games.map((g) => g.credit).sort((a, b) => b - a).slice(0, BEST);
  return { credits, average: credits.length < BEST ? null : Math.round(credits.reduce((sum, c) => sum + c, 0) / BEST) };
};

/** a puzzle stands in one of the two lists, by how it was solved */
export const bestFive = (games: readonly Game[]): { alone: Best; helped: Best } => ({
  alone: best(games.filter((g) => g.alone)),
  helped: best(games.filter((g) => !g.alone))
});
