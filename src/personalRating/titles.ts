// Nine titles, one for each digit (docs/sudokui-rating-app.md, "Nine
// titles"). They mark how far a player has come in sudokUI, and compare them
// with nobody. Proposed by Astra; the owner asked for them on 25 December
// 2026, and settled how they are earned the day after.
//
// A title says what a player has done, and the number (number.ts) how hard a
// puzzle they manage now. So the two can say different things: a title is
// earned by the puzzles themselves, not by the number, and it is never lost.
import { TOLD_FROM, type Game } from './number';

/** what a puzzle has to count for each title, the lowest title first */
export const TITLE_FROM = [0, 1000, 1200, 1400, 1600, 1800, 2000, 2250, 2500] as const;

/** a title takes this many puzzles that counted as much, */
export const TAKES = 5;
/** among this many of the latest challenges for it. */
export const AMONG = 20;
/** A challenge for a title is a puzzle rated no more than this far under it: an easier one takes no place among them */
export const CHALLENGE = 400;

/** the places, among the challenges for a title, of those that counted as much as it takes. With help a puzzle counts as the player's own part */
function worthIt(games: readonly Game[], title: number): { at: number[]; challenges: number } {
  const from = TITLE_FROM[title];
  const challenges = games.filter(({ rating }) => rating >= from - CHALLENGE);
  return { at: challenges.flatMap(({ credit }, i) => (credit >= from ? [i] : [])), challenges: challenges.length };
}

/**
 * The highest title after some finished puzzles; null until there is a
 * number. A title once reached is kept: any twenty challenges in a row will
 * do, not only the latest.
 */
export function titleAfter(games: readonly Game[]): number | null {
  if (games.length < TOLD_FROM) return null;
  let title = TITLE_FROM.length - 1;
  while (title && !worthIt(games, title).at.some((at, i, all) => at - all[i - TAKES + 1] < AMONG)) title--;
  return title;
}

/** a title to come */
export interface Way {
  /** its place in TITLE_FROM */
  title: number;
  /** the finished puzzles that count towards it now: those worth it among the latest twenty challenges for it */
  done: number;
  /** how many it takes */
  takes: number;
}

/** how far it is to a title; null where there is no such title */
export function wayTo(title: number, games: readonly Game[]): Way | null {
  if (TITLE_FROM[title] === undefined) return null;
  const { at, challenges } = worthIt(games, title);
  return { title, done: Math.min(TAKES, at.filter((i) => i >= challenges - AMONG).length), takes: TAKES };
}

/**
 * The nearest of the titles above this one: the one with the most puzzles
 * done, the lowest of those. Each title has challenges of its own, so a few
 * hard puzzles among many easier ones can bring a high title before the one
 * under it, and the player is told of the one that comes. Null above the
 * highest.
 */
export function nearestAbove(title: number, games: readonly Game[]): Way | null {
  let nearest = wayTo(title + 1, games);
  for (let above = title + 2; nearest && above < TITLE_FROM.length; above++) {
    const way = wayTo(above, games)!;
    if (way.done > nearest.done) nearest = way;
  }
  return nearest;
}
