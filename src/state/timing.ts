// Whether a finished game's time counts: the one rule the win screen, the
// band record (src/state/stats.ts), challenges and the share text follow.
//
// Finishing a puzzle and having its time count are two things. Every
// finished game is a completion, with its move tally. Its time goes into
// the player's timed record, sets a time to beat (?vs=) and settles a
// challenge only when it is comparable with a solve from the start:
//
// - help that leaves the solving to the player keeps the time: Auto and
//   Fill candidates, Check, hints, Scan and the chain trainer. The solve
//   is called assisted, on the win screen and in what is shared, and an
//   assisted time never goes into a daily's or a door's times
//   (gameStore.ts, recordDaily; worker/daily.ts).
// - help that hands over the solution does not: the Steps dialog opened
//   during play (the whole route is on screen once it is open, jump or
//   no jump), a Steps jump, and a Check proof that plays easier steps for
//   the player (gameStore.ts, untimed). A proof that only shows why a
//   digit is wrong, without playing anything, is Check's own help.
// - a game that starts part-way through compares with nothing: a practice
//   puzzle (which stays out of the band record altogether) and a position
//   opened from a link or imported with entries on it.
//
// The decision is taken as the game is played and kept with it, through
// Undo, Redo, a reload and the set-aside slot. Studying a board after its
// solve (Steps, a jump, a proof) changes nothing of the solve recorded.
// Restart, or any new game, starts with a time that counts. That is the
// player's own record: a daily or a door helped once is assisted from then
// on, Restart or not (gameStore.ts, keepHelp), so its time never goes into
// everyone's.

import type { GameInfo } from './gameStore';

/** why a finished game's time does not count, or null when it does */
export type Untimed = 'solution' | 'practice' | 'partWay';

/**
 * The time of this game counts (null), or why not. `untimed` is the
 * game's own flag: for a solved game the one its solve was recorded with
 * (solvedUntimed), else the board's.
 */
export function untimedWhy(info: Pick<GameInfo, 'practiceTech' | 'fromPosition'> | null | undefined, untimed: boolean): Untimed | null {
  if (info?.practiceTech) return 'practice';
  if (untimed) return 'solution';
  if (info?.fromPosition) return 'partWay';
  return null;
}

/** the time of this game counts: in the timed record, as a time to beat, against a challenge */
export const isTimed = (info: Pick<GameInfo, 'practiceTech' | 'fromPosition'> | null | undefined, untimed: boolean): boolean => untimedWhy(info, untimed) === null;

/**
 * Opening Steps now would end the time's counting, so it asks first,
 * whatever help came before and whether or not the ordinary question is
 * switched off (src/ui/Controls.tsx). Not on a board whose solve is
 * recorded (solved, even if undone since: study), and not where the time
 * counts for nothing already.
 */
export const stepsWarns = (g: { info: Pick<GameInfo, 'practiceTech' | 'fromPosition'> | null; untimed: boolean; solved: boolean }): boolean =>
  !g.solved && !!g.info && isTimed(g.info, g.untimed);
