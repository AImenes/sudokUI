// Nine titles for a player's own number, one for each digit
// (docs/sudokui-rating-app.md, "Nine titles"). They mark how far a player
// has come in sudokUI, and compare them with nobody. Proposed by Astra; the
// owner asked for them on 25 December 2026.
import { numbersAfter, told, type Game } from './number';

/** the told number each title is reached at, the lowest title first */
export const TITLE_FROM = [0, 1000, 1200, 1400, 1600, 1800, 2000, 2250, 2500] as const;

/** the title a told number reaches: its place in TITLE_FROM */
export const titleOf = (number: number): number => TITLE_FROM.filter((from) => number >= from).length - 1;

/**
 * The title after some finished puzzles; null until there is a number. It
 * goes by the number as it is told, so that "about 1800" and the title from
 * 1800 always come together. A title once reached is kept: it is the one
 * the number was highest for, not the one it stands at now.
 */
export function titleAfter(games: readonly Game[]): number | null {
  const numbers = numbersAfter(games);
  return numbers.length ? titleOf(told(numbers.reduce((a, b) => Math.max(a, b)))) : null;
}

/** where a number stands on its way to the next title: the points to go, and how much of the way is done, 0 to 1. Null at the top. */
export function wayToNext(number: number, title: number): { points: number; done: number } | null {
  const next = TITLE_FROM[title + 1];
  if (next === undefined) return null;
  const from = title ? TITLE_FROM[title] : LEAST;
  return { points: next - number, done: Math.min(1, Math.max(0, (number - from) / (next - from))) };
}

/** the first title's way begins here: hardly any puzzle is rated lower */
const LEAST = 800;
