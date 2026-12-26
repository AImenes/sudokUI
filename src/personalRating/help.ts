// What help a puzzle has had (docs/sudokui-rating-app.md, section 3, "The
// exact rule", points 2, 3 and 7). A puzzle keeps one account of it, over
// Restart, leaving and playing it again, until it is finished. The account
// only grows, and the same thing is never put on it twice: a step the player
// has seen is free to see again, also when a part of it is done by then, and
// so is a Check of a board that has not changed since the last one.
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
  /** Steps or a jump ahead showed the way, or there was help that nobody noted: the puzzle can no longer count */
  noCredit?: true;
  /** what has been shown already: a step's own key to 1 (its name) or 2 (the step), the last Check under 'check' */
  seen: Record<string, 1 | 2 | string>;
}

export const newAccount = (): Account => ({ ...NO_HELP, seen: {} });

/** one act of help */
export type Act =
  /** a question that is help and has answered nothing yet: a Scan as it opens */
  | { act: 'asked' }
  | { act: 'marks' }
  /** `board`: the board the Check looked at, in any wording that changes when the board does */
  | { act: 'check'; board: string }
  | { act: 'named' | 'shown'; step: Step }
  /** the solution was shown, or help was given that the account cannot know */
  | { act: 'gaveAway' };

/** what a step takes away and puts down, whatever it is drawn with: its technique, then a word for each (+ a digit put down, - one crossed out) */
const keyOf = ({ tech, placements, eliminations }: Step): string => {
  const words = (sign: string, cells: Step['placements']) => cells.map(({ cell, digit }) => cell * 10 + digit).sort((a, b) => a - b).map((n) => sign + n);
  return [tech, ...words('+', placements), ...words('-', eliminations)].join(' ');
};

/** the steps an account has, each with its technique and what it takes away and puts down */
const stepsOf = (seen: Account['seen']) =>
  Object.entries(seen).flatMap(([key, level]) => {
    const [tech, ...does] = key.split(' ');
    return key === 'check' ? [] : [{ tech, does, level: Number(level) }];
  });

/** every cross and digit the player has been shown on this puzzle */
const shownOf = (seen: Account['seen']) => new Set(stepsOf(seen).flatMap(({ does, level }) => (level === 2 ? does : [])));

const within = (a: string[], b: string[]) => a.every((one) => b.includes(one));

/**
 * How much of a step the player has had: 2 it was shown, 1 its name was
 * told, 0 neither. A step that tells nothing new has been shown, whatever it
 * is called this time: its crosses and digits all stood in steps shown
 * before. And a step grows and shrinks as the board changes (some of it is
 * done, a digit elsewhere takes a part of it, Undo brings one back): of two
 * by one technique, where one holds all the other does, it is the same step.
 */
function hadOf(seen: Account['seen'], step: Step): number {
  const [tech, ...does] = keyOf(step).split(' ');
  const shown = shownOf(seen);
  if (does.every((one) => shown.has(one))) return 2;
  return Math.max(0, ...stepsOf(seen).filter((s) => s.tech === tech && (within(does, s.does) || within(s.does, does))).map(({ level }) => level));
}

/**
 * A step the player had had, as it stands now: what it has grown by is known
 * from here on, and not paid for later. It is remembered as it stands and
 * under its own name, so it stays free when it grows. One that tells nothing
 * new has been shown, also when only its name was asked for.
 */
function grown(account: Account, step: Step, now: 1 | 2): Account {
  const { seen } = account;
  const key = keyOf(step);
  const shown = shownOf(seen);
  const level = key.split(' ').slice(1).every((one) => shown.has(one)) ? 2 : now;
  return Number(seen[key] ?? 0) >= level ? account : { ...account, seen: { ...seen, [key]: level } };
}

/** the account after an act; the same object when it had been paid for already */
export function afterHelp(account: Account, help: Act): Account {
  switch (help.act) {
    case 'asked':
      return account;
    case 'marks':
      return account.marks ? account : { ...account, marks: true };
    case 'gaveAway':
      return account.noCredit ? account : { ...account, noCredit: true };
    case 'check':
      if (account.seen.check === help.board) return account;
      return { ...account, checks: account.checks + 1, seen: { ...account.seen, check: help.board } };
    default: {
      const had = hadOf(account.seen, help.step);
      const now = help.act === 'named' ? 1 : 2;
      if (had >= now) return grown(account, help.step, now);
      const next = { ...account, seen: { ...account.seen, [keyOf(help.step)]: now as 1 | 2 } };
      const kind = kindOfStep(help.step.tech);
      // the name of a digit step is free; it still counts as having had help
      if (kind !== 'digit') {
        next[kind] += now - had;
        if (now === 2) next.shown = true;
      }
      // a step that puts digits down gives those too, once it is shown, and each of them once
      if (now === 2) {
        const shown = shownOf(account.seen);
        next.digits += keyOf(help.step).split(' ').filter((one) => one[0] === '+' && !shown.has(one)).length;
      }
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
    ...(a.noCredit || b.noCredit ? { noCredit: true as const } : {}),
    // (the last Check is one board's own, and never in a copy)
    seen: Object.fromEntries(Object.entries({ ...b.seen, ...a.seen }).map(([key, level]) => [key, level === 1 && b.seen[key] === 2 ? 2 : level]))
  };
}

/** an account as the browser's storage has it, or null where it holds none: nothing there is taken on trust */
export function readAccount(value: unknown): Account | null {
  if (!value || typeof value !== 'object') return null;
  const { digits, simple, hard, marks, checks, shown, noCredit, seen } = value as Partial<Account>;
  if (![digits, simple, hard, checks].every((n) => Number.isSafeInteger(n) && n! >= 0)) return null;
  return {
    digits: digits!,
    simple: simple!,
    hard: hard!,
    marks: marks === true,
    checks: checks!,
    shown: shown === true,
    ...(noCredit ? { noCredit: true as const } : {}),
    seen: seen && typeof seen === 'object' ? { ...seen } : {}
  };
}
