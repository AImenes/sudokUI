// What help a puzzle has had (docs/sudokui-rating-app.md, section 3, "The
// exact rule", points 2, 3 and 7). A puzzle keeps one account of it, over
// Restart, leaving and playing it again, until it is finished. The account
// only grows, and the same thing is never put on it twice: a step the player
// has seen is free to see again, and so is a Check of a board that has not
// changed since the last one.
import type { Tech } from '../engine/ratings';
import type { Step } from '../engine/steps';
import { NO_HELP, type Help } from './credit';

export type Kind = 'digit' | 'simple' | 'hard';

const KINDS: Partial<Record<Tech, Kind>> = {
  FULL_HOUSE: 'digit',
  NAKED_SINGLE: 'digit',
  HIDDEN_SINGLE: 'digit',
  LOCKED_CANDIDATES_1: 'simple',
  LOCKED_CANDIDATES_2: 'simple',
  LOCKED_PAIR: 'simple',
  NAKED_PAIR: 'simple',
  HIDDEN_PAIR: 'simple'
};

/** the kind of work a step is, by its technique */
export const kindOfStep = (tech: Tech): Kind => KINDS[tech] ?? 'hard';

export interface Account extends Help {
  /** Steps or a jump ahead showed the way: the puzzle can no longer count */
  solution?: true;
  /** what has been shown already: a step's own key to 1 (its name) or 2 (the step), the last Check under 'check' */
  seen: Record<string, 1 | 2 | string>;
}

export const newAccount = (): Account => ({ ...NO_HELP, seen: {} });

/** one act of help */
export type Act =
  | { act: 'marks' }
  /** `board`: the board the Check looked at, in any wording that changes when the board does */
  | { act: 'check'; board: string }
  | { act: 'named' | 'shown'; step: Step }
  | { act: 'solution' };

/** what a step takes away and puts down, whatever it is drawn with */
const keyOf = ({ tech, placements, eliminations }: Step): string => {
  const list = (cells: Step['placements']) => cells.map(({ cell, digit }) => cell * 10 + digit).sort((a, b) => a - b).join('.');
  return `${tech}/${list(placements)}/${list(eliminations)}`;
};

/** the account after an act; the same object when it had been paid for already */
export function afterHelp(account: Account, help: Act): Account {
  switch (help.act) {
    case 'marks':
      return account.marks ? account : { ...account, marks: true };
    case 'solution':
      return account.solution ? account : { ...account, solution: true };
    case 'check':
      if (account.seen.check === help.board) return account;
      return { ...account, checks: account.checks + 1, seen: { ...account.seen, check: help.board } };
    default: {
      const key = keyOf(help.step);
      const had = Number(account.seen[key] ?? 0);
      const now = help.act === 'named' ? 1 : 2;
      if (had >= now) return account;
      const next = { ...account, seen: { ...account.seen, [key]: now as 1 | 2 } };
      const kind = kindOfStep(help.step.tech);
      // the name of a digit step is free; it still counts as having had help
      if (kind !== 'digit') {
        next[kind] += now - had;
        if (now === 2) next.shown = true;
      }
      // a step that puts digits down gives those too, once it is shown
      if (now === 2) next.digits += help.step.placements.length;
      return next;
    }
  }
}

/** two accounts of one puzzle, kept in two places: the larger of each count, so that either order gives the same */
export function joinAccounts(a: Account, b: Account): Account {
  return {
    digits: Math.max(a.digits, b.digits),
    simple: Math.max(a.simple, b.simple),
    hard: Math.max(a.hard, b.hard),
    marks: a.marks || b.marks,
    checks: Math.max(a.checks, b.checks),
    shown: a.shown || b.shown,
    ...(a.solution || b.solution ? { solution: true as const } : {}),
    // what was seen is this device's own, and never in a copy
    seen: { ...b.seen, ...a.seen }
  };
}
