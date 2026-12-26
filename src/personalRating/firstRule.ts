// The title rule of 25 December 2026, which only the testers of
// dev.sudokui.app have had. A title once reached is kept, also when the rule
// is changed: so a save from before the change is asked once what it had
// come to (src/state/ratingHistory.ts), and that title is stored. Frozen, with
// figures of its own. It can go when no such save is left.
import { creditFor } from './credit';
import { gameOf, type Line } from './history';
import type { Game } from './number';
import { TITLE_FROM } from './titles';

/** the third best of the first ten, told from the fifth on, and then a tenth of the way at a time: the highest it was */
function highestNumber(games: readonly Game[]): number {
  let number = 0;
  let highest = 0;
  games.forEach(({ rating, credit, shown, stepsTook }, i) => {
    if (i < 10) number = games.slice(0, i + 1).map((g) => g.credit).sort((a, b) => b - a)[2];
    else if (credit > number) number += Math.min((credit - number) / 10, 50);
    else if (shown && rating < number && rating > number - 300) number = Math.max(rating, number - Math.min(stepsTook / 10, 20));
    if (i >= 4) highest = Math.max(highest, number);
  });
  return highest;
}

/** what the steps took as it was measured until the evening of that day: from what the other help had left */
function withFirstTook(line: Line): Game | null {
  const game = gameOf(line);
  if (!game || !line.parts || !line.help) return game;
  return { ...game, stepsTook: creditFor(line.parts, { ...line.help, simple: 0, hard: 0 }) - game.credit };
}

/** the highest title the first rule gave for these lines, told to the nearest 50; null under five puzzles */
export function firstRuleTitle(lines: readonly Line[]): number | null {
  const each = [gameOf, withFirstTook].map((read) => lines.map(read).filter((game) => !!game));
  if (each[0].length < 5) return null;
  const told = Math.round(Math.max(...each.map(highestNumber)) / 50) * 50;
  return TITLE_FROM.filter((from) => told >= from).length - 1;
}
