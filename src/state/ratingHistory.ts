// The player's own rating on this device (docs/sudokui-rating-app.md,
// section 3): the puzzles finished, and the help the ones not finished yet
// have had. The rule itself is in src/personalRating; here it meets the
// game, the storage and the engine's worker. The puzzles are noted whatever
// is shown, so that somebody who grows curious after three years finds them
// all; the engine's work on them is done, and the rating told, only where it
// is shown (settings.ts, showsYourRating). Nothing of it is ever sent.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { NO_HELP, type Help } from '../personalRating/credit';
import { afterHelp, joinAccounts, newAccount, readAccount, type Account, type Act } from '../personalRating/help';
import { firstRuleTitle } from '../personalRating/firstRule';
import { gameOf, joinLines, lineText, nextPlace, readLine, type Line } from '../personalRating/history';
import { bestFive, lastMove, numberAfter, told, TOLD_FROM, type Best, type Game } from '../personalRating/number';
import { nearestAbove, TITLE_FROM, titleAfter, type Way } from '../personalRating/titles';
import { fixedForm, inFixedForm, type InFixedForm } from '../sudokuiRating/fixedForm';
import { VERSION } from '../sudokuiRating/parameters';
import type { Parts } from '../sudokuiRating';
import { localDateKey } from '../content/dailies';
import { gridToString, parseGrid } from '../engine/board';
import { solve } from '../engine/bruteForce';
import type { Step } from '../engine/steps';
import type { CellState, GameInfo } from './gameStore';
import { useAppStatus } from './appStatus';
import { ownRatingRequests } from './ownRating';
import { play } from './play';
import { decodePosition } from './positionCode';
import { showsYourRating, useSettings } from './settings';

/** A lower bound against copying. Elapsed time never changes the credit of a qualifying solve. */
export const FASTEST_MS = 400;
/** help is remembered for this many puzzles left unfinished: about 350,000 characters of the browser's room at the most, */
export const NOTES_KEPT = 2000;
/** and what exactly was shown, so that it is free to see again, for this many */
const SEEN_KEPT = 20;

export interface RatingHistory {
  /** every puzzle finished, in order, each once (src/personalRating/history.ts) */
  lines: Line[];
  /** the help of puzzles that are not finished yet, by their fixed form; the latest last */
  notes: Record<string, Account>;
  /**
   * The highest title reached before a copy came in, the engine or the rule
   * changed, or a hidden rating was shown again: a title is kept once it is reached, also where the lines
   * would now come to less. Null: none, or none the lines do not come to
   * themselves
   */
  title: number | null;
  /**
   * What the last solve on this page came to, for its win screen; not kept.
   * `id`: the line it wrote. `again`: it has one from before. `begun`: the
   * board opened with more than its givens. None of them: help it had keeps
   * the puzzle from counting
   */
  fresh: { puzzle: string; id?: string; again?: true; begun?: true; imported?: true } | null;
}

export const RATING_KEY = 'sudokui-rating-v1';

/** the rule the titles are earned by (titles.ts). The first one, of 25 December 2026, wrote none (firstRule.ts) */
const RULE = 2;

/** as it is stored: lines as text, and the version of the engine their parts are from */
interface Kept {
  engine: string;
  rule: number;
  lines: string[];
  notes: Record<string, Account>;
  title: number | null;
}

/** a change that stays on this page (keepOwn) */
let onlyHere = false;
const browser = play.storage();

export const useRatingHistory = create<RatingHistory>()(
  persist<RatingHistory, [], [], Kept>((): RatingHistory => ({ lines: [], notes: {}, title: null, fresh: null }), {
    name: RATING_KEY,
    version: 1,
    storage: createJSONStorage<Kept>(() => ({ ...browser, setItem: (key, text) => (onlyHere ? undefined : browser.setItem(key, text)) })),
    partialize: ({ lines, notes, title }): Kept => ({ engine: VERSION, rule: RULE, lines: lines.map(lineText), notes, title }),
    merge: (stored, current) => {
      const { engine, rule, lines, notes, title } = (stored ?? {}) as Partial<Kept>;
      const read = (Array.isArray(lines) ? lines : []).map(readLine).filter((line) => !!line);
      const accounts = Object.entries(notes ?? {}).flatMap(([form, value]) => {
        const account = /^\d{81}$/.test(form) && readAccount(value);
        return account ? [[form, account] as const] : [];
      });
      const all = joinLines(read);
      // the title told by the last version of the engine, or by the first rule, stays. (An older build may write
      // a save of this rule back without its mark, so both are asked. Of a rule that is not known here, nothing is)
      const kept = highest(
        typeof title === 'number' && TITLE_FROM[title] !== undefined ? title : null,
        engine === VERSION ? null : titleAfter(gamesOf(known(all))),
        rule === undefined ? firstRuleTitle(known(all)) : null
      );
      // (what the last solve came to was told by this page alone: with other lines beside it, it may no longer be so)
      return { ...current, lines: ofThisEngine(engine, all), notes: Object.fromEntries(accounts), title: kept, fresh: null };
    },
    onRehydrateStorage: () => () => queueMicrotask(workOut)
  })
);

/** the player's own rating is shown (Settings, Ratings, Personal rating; and You, Show my progress) */
export const useShowsYourRating = (): boolean => useSettings(showsYourRating);

/**
 * The win screen may offer it, once: HoDoKu's score is shown, enough puzzles
 * are kept for a number, and the player has turned neither Personal rating
 * nor Show my progress off
 */
export const useOffersRating = (): boolean => {
  const open = useSettings((s) => s.showProgress && s.personalRating && !s.personalOffered && !showsYourRating(s));
  return useRatingHistory((s) => open && s.lines.length >= TOLD_FROM);
};

/** another version of the engine may split the work another way: the parts are then worked out afresh */
function ofThisEngine(engine: string | undefined, lines: Line[]): Line[] {
  return engine === VERSION ? lines : lines.map(({ parts: _, ...line }) => line);
}

/** a full or closed storage must never stop the game: the rating is then simply not kept, and stands on this page until it closes. False then */
function keep(change: (s: RatingHistory) => Partial<RatingHistory>): boolean {
  try {
    useRatingHistory.setState(change);
    return true;
  } catch {
    return false;
  }
}

// a solve the browser had no room for is written when it has room again
// (zustand's persist writes on every set, even one that changes nothing)
play.ratingAgain = () => void keep((s) => s);

/**
 * A change nobody here asked for: the engine's answers, or the title kept as
 * the rating is shown again in another tab. Without Web Locks every open tab
 * writes (play.ts), and one that nobody touches must not put its older
 * history over what another tab has written since. It then stays on this page.
 */
function keepOwn(change: (s: RatingHistory) => Partial<RatingHistory>): void {
  onlyHere = play.changedSaves().includes(RATING_KEY);
  keep(change);
  onlyHere = false;
}

function nothingKept(): boolean {
  try {
    return localStorage.getItem(RATING_KEY) === null;
  } catch {
    return false;
  }
}

/**
 * Thrown away, and only once the browser has let go of it: a page that
 * showed an empty rating over a save that is still there would bring it all
 * back when it opens again. False: nothing has changed, here or there.
 * (Where the browser never had room for a save of it, there is nothing to
 * come back.)
 */
function throwAway(change: Partial<RatingHistory>): boolean {
  if (!play.mayWrite()) return false;
  const was = useRatingHistory.getState();
  if (keep(() => change) || nothingKept()) return true;
  onlyHere = true;
  keep(() => was);
  onlyHere = false;
  return false;
}

/** practice, and a board that opened with more than its givens (digits, or only pencil marks), are not counted */
export const countsForRating = (info: GameInfo): boolean => !info.practiceTech && !info.fromPosition && !info.opening;

// the fixed forms of the puzzles in hand, the board's and those kept beside it: each worked out once, in a few milliseconds
const formed = new Map<string, InFixedForm>();
const FORMED = 8;
function placesOf({ puzzle, solution }: Pick<GameInfo, 'puzzle' | 'solution'>): InFixedForm {
  let its = formed.get(puzzle);
  if (!its) {
    if (formed.size >= FORMED) formed.delete(formed.keys().next().value!);
    formed.set(puzzle, (its = inFixedForm(puzzle, solution)));
  }
  return its;
}
const formOf = (info: GameInfo): string => placesOf(info).form;

/**
 * A step as it stands in the puzzle's fixed form. An account goes with the
 * puzzle however it is turned or relabelled, and so must what has been
 * shown of it: the same step on a turned copy is the same step.
 */
function onFixedForm(act: Act, info: GameInfo): Act {
  if (!('step' in act)) return act;
  const { cell, digit } = placesOf(info);
  const moved = (all: Step['placements']) => all.map((one) => ({ cell: cell(one.cell), digit: digit(one.digit) }));
  return { ...act, step: { ...act.step, placements: moved(act.step.placements), eliminations: moved(act.step.eliminations) } };
}

/** a game on the board, or kept beside it: what is asked of it here. `untimed`: its solution was handed over */
export type HelpedGame = { info: GameInfo; assisted: boolean; solved?: boolean; untimed?: boolean };

/** the games the player can go on with at once: on the board, set aside, and what either brings back (gameStore.ts tells) */
let inHand: () => HelpedGame[] = () => [];
export const asksForGames = (games: typeof inHand): void => void (inHand = games);

/** A new challenge must be new in every orientation, including games in hand that have no account of help. */
export function metForms(): Set<string> {
  const { lines, notes } = useRatingHistory.getState();
  return new Set([...lines.map((line) => line.puzzle), ...Object.keys(notes), ...inHand().map(({ info }) => formOf(info))]);
}

/** the accounts in the order they are forgotten in, the first first: those of the games in hand last of all */
function toKeep(notes: [string, Account][]): [string, Account][] {
  if (notes.length <= SEEN_KEPT) return notes;
  const held = new Set(inHand().map(({ info }) => formOf(info)));
  return [...notes.filter(([form]) => !held.has(form)), ...notes.filter(([form]) => held.has(form))].slice(-NOTES_KEPT);
}

/** a board in a word, which changes when anything on it does */
export function boardWord(cells: readonly CellState[]): string {
  let word = 5381;
  for (const c of cells) for (const n of [c.value, c.corner, c.center, c.excluded]) word = (Math.imul(word, 1000003) + n) | 0;
  return (word >>> 0).toString(36);
}

/**
 * It has had help, so where the puzzle has no account of any, there was
 * some that nobody noted. Not so in practice, where the jump to its technique
 * leaves the same mark (`untimed`) as the solution shown; nor
 * once it is solved, when only Start over can have left no trace of it; and
 * a link made with auto candidates on opens as helped, though nobody here
 * asked for them: whether there was some small help besides, nothing tells.
 */
const helpUntold = ({ info, assisted, solved, untimed }: HelpedGame): boolean =>
  assisted && !solved && !info.practiceTech && (!!untimed || !(info.opening && decodePosition(info.opening)?.autoCandidates));
const gaveAway = (): Account => afterHelp(newAccount(), { act: 'gaveAway' });

/**
 * Help the player is having with the game on the board, which stands here
 * as it was before it (`assisted`: it had had help already). Nothing is said
 * of it here: the win screen says what the puzzle came to. A puzzle that
 * has been finished once is done with, and help on it is only study. Several
 * acts of one press are one write.
 *
 * The account is the puzzle's, not the game's: a board that opened with more
 * than its givens does not count (countsForRating), but Restart, or the same
 * puzzle opened afresh, makes one of it that does. So its help is noted all
 * the same. Of practice, which is help from its first move, only that the
 * solution was shown: the puzzle can be met again outside it.
 */
export function noteHelp({ info, ...game }: Omit<HelpedGame, 'info'> & { info: GameInfo | null }, ...all: Act[]): void {
  const acts = info?.practiceTech ? all.filter(({ act }) => act === 'gaveAway') : all;
  if (!info || !acts.length) return;
  const form = formOf(info);
  const { lines, notes } = useRatingHistory.getState();
  if (lines.some((line) => line.puzzle === form)) return;
  // (an account opened now cannot know the help from before it)
  const had = notes[form] ?? (helpUntold({ ...game, info }) ? gaveAway() : newAccount());
  const now = acts.reduce((account, act) => afterHelp(account, onFixedForm(act, info)), had);
  if (now === notes[form]) return;
  setNote(form, now);
}

function withNote(notes: Record<string, Account>, form: string, now: Account): Record<string, Account> {
  const { [form]: _, ...others } = notes;
  const all = toKeep([...Object.entries(others), [form, now]]);
  return Object.fromEntries(all.map(([key, note], i) => [key, i < all.length - SEEN_KEPT ? { ...note, seen: {} } : note]));
}
const setNote = (form: string, now: Account): void => void keep(({ notes }) => ({ notes: withNote(notes, form, now) }));

/** the accounts, with one for each game in hand that is not solved and had help that neither they nor the lines tell of: such a puzzle can't count */
function withUntold({ lines, notes }: Pick<RatingHistory, 'lines' | 'notes'>): Record<string, Account> {
  for (const game of inHand()) {
    if (!helpUntold(game)) continue;
    const form = formOf(game.info);
    if (!notes[form] && !lines.some((line) => line.puzzle === form)) notes = withNote(notes, form, gaveAway());
  }
  return notes;
}

/**
 * The games in hand have been read from their save, which an older version
 * may have written. From here on their accounts tell of the help it had, and
 * Restart, or the same puzzle opened afresh, does not make it go away.
 */
export function noteUntold(): void {
  if (!play.mayWrite()) return;
  const { lines, notes } = useRatingHistory.getState();
  const all = withUntold({ lines, notes });
  if (all !== notes) keep(() => ({ notes: all }));
}

/** the game on the board was solved, for the first time in this game (gameStore.ts, recordWin) */
export function noteSolved({ info, assisted, autoCandidates, ms }: { info: GameInfo; assisted: boolean; autoCandidates: boolean; ms: number }): void {
  // (told once)
  if (useRatingHistory.getState().fresh) keep(() => ({ fresh: null }));
  // (a fault that stopped the engine's work may be over, whatever this puzzle comes to; its own line goes first)
  newRound();
  queueMicrotask(workOut);
  // (played with it, it stays when the player goes back to HoDoKu's score)
  const look = useSettings.getState();
  if (!info.practiceTech && showsYourRating(look) && !look.personalAlongside) look.set({ personalAlongside: true });
  if (!countsForRating(info)) {
    if (!info.practiceTech) keep(() => ({ fresh: { puzzle: info.puzzle, begun: true } }));
    return;
  }
  if (ms < FASTEST_MS * info.puzzle.replace(/[1-9]/g, '').length) return;
  const form = formOf(info);
  const { lines, notes } = useRatingHistory.getState();
  if (lines.some((line) => line.puzzle === form)) return void keep(() => ({ fresh: { puzzle: info.puzzle, again: true } }));
  let help = notes[form];
  // the solution was shown, or there was help nobody noted (in an older version of the app): no line, and not after Restart either
  if (help?.noCredit || (assisted && !help)) {
    if (!help) setNote(form, gaveAway());
    return void keep(() => ({ fresh: { puzzle: info.puzzle } }));
  }
  if (help && autoCandidates) help = afterHelp(help, { act: 'marks' });
  const id = randomName();
  const { [form]: _, ...others } = notes;
  const line: Line = { id, puzzle: form, ...nextPlace(lines, localDateKey()), alone: !help };
  if (help) {
    const { digits, simple, hard, marks, checks, shown } = help;
    line.help = { digits, simple, hard, marks, checks, shown };
  }
  const known = ownRatingRequests.peek(info.puzzle);
  if (known?.state === 'answered') line.parts = known.report.parts;
  keep(() => ({ lines: joinLines(lines, [line]), notes: others, fresh: { puzzle: info.puzzle, id } }));
  workOut();
}

/** a name nobody can read anything out of */
const randomName = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join('');

/**
 * Start over: the player's rating thrown away, on this device alone; the
 * puzzles then count anew. The help on puzzles not finished yet stays: the
 * game on the board would otherwise count for nothing, or, once restarted,
 * as solved without help. So a puzzle whose solution was shown stays out,
 * finished or not; and out goes a game under way with help whose puzzle had
 * its line already, from here or from a copy: how much it was, nothing tells.
 * (A daily or a door that had help before it was
 * finished does not count anew: the app remembers that it had some, and how
 * much it was goes with its line, as the question before this says.)
 * False: the browser would not write it, and all is as it was.
 */
export function startOver(): boolean {
  return throwAway({ lines: [], title: null, fresh: null, notes: withUntold({ lines: [], notes: useRatingHistory.getState().notes }) });
}

/** all of it, the help too: with Erase play history alone */
export function eraseRating(): boolean {
  return throwAway({ lines: [], notes: {}, title: null, fresh: null });
}

// ---- a copy brought in (src/state/history.ts)

/** the highest title reached, for a copy to carry */
export const highestOf = ({ lines, title }: Pick<RatingHistory, 'lines' | 'title'>): number | null => highest(title, titleAfter(gamesOf(known(lines))));

/** the rating's history with a copy's put to it: each puzzle once, the larger account of help, the higher title */
export function joinCopy(here: Pick<RatingHistory, 'lines' | 'notes' | 'title'>, copy: { engine: string; title: number | null; lines: Line[]; notes: Record<string, Account> }): Pick<RatingHistory, 'lines' | 'notes' | 'title'> {
  const theirs = joinLines(ofThisEngine(copy.engine, copy.lines));
  const lines = joinLines(here.lines, theirs);
  const finished = new Set(lines.map((line) => line.puzzle));
  // (this device's own last, and after them those of the games in hand, wherever they come from: they are the last to be forgotten)
  const notes: [string, Account][] = [
    ...Object.entries(copy.notes).filter(([form]) => !here.notes[form]),
    ...Object.entries(here.notes).map(([form, note]): [string, Account] => [form, copy.notes[form] ? joinAccounts(note, copy.notes[form]) : note])
  ];
  return {
    lines,
    notes: Object.fromEntries(toKeep(notes.filter(([form]) => !finished.has(form)))),
    // (what the copy's own puzzles come to too: a file made elsewhere may not say it)
    title: highest(highestOf(here), highestOf({ lines: theirs, title: copy.title }))
  };
}

/**
 * How many unfinished puzzles, the copy's or this device's, have their help
 * forgotten once the two are together: finished here, they would count as
 * solved without any.
 */
export function leftOut(copy: Pick<RatingHistory, 'notes'>, here: Pick<RatingHistory, 'notes'>, { lines, notes }: Pick<RatingHistory, 'lines' | 'notes'>): number {
  const finished = new Set(lines.map((line) => line.puzzle));
  return Object.keys({ ...copy.notes, ...here.notes }).filter((form) => !notes[form] && !finished.has(form)).length;
}

// ---- the engine's work for lines that have none yet: a copy brought in, a
// new version of the engine, or a win before the engine was done. One at a
// time, in the worker the header's number uses, and only in the page that plays

/**
 * Puzzles the worker had no answer for on this visit, the one tried longest
 * ago first. An attempt that failed says nothing about the puzzle
 * (ratingRequests.ts), so each has one more try in every new round: when an
 * answer has come since, for whoever asked, when a puzzle has been solved,
 * when the connection is back, and when the player has come back to it
 * (tryAgain). One that took all its time is left until the player comes
 * back: a slow phone would work at it after every solve.
 */
const failed = new Map<string, { slow: boolean; at: number }>();
let round = 0;
let visit = 0;
/** after so many failures in a row the engine rests until the next round: a long history does not start a worker for every line of it, or wait out the time of each */
const STOPS_AFTER = 3;
let inARow = 0;
/** the last attempt failed because the worker died, or could not be loaded */
let died = false;
/** Try again was pressed, and nothing has been answered since */
let asked = false;
/** nothing is at work, though lines wait: You says so, and offers another try */
const useStuck = create<{ stuck: boolean }>(() => ({ stuck: false }));
/** what it has worked out and is not written yet: a long history is written now and then, not once for each line */
const answers = new Map<string, Parts | null>();
const WRITTEN_EVERY = 25;
/** more characters than the parts of any line take (lineText; 29 in the longest of the 106 puzzles in the tests) */
const PARTS_TEXT = 48;
/** the room the save will take more, once the engine has worked these lines out */
export const roomToWorkOut = (lines: readonly Line[]): number => lines.filter(waits).length * PARTS_TEXT;
let working: string | null = null;

function writeAnswers(): void {
  if (!answers.size) return;
  const got = new Map(answers);
  answers.clear();
  keepOwn(({ lines }) => ({ lines: lines.map((line) => (line.parts === undefined && got.has(line.puzzle) ? { ...line, parts: got.get(line.puzzle) } : line)) }));
}

export function workOut(): void {
  if (working || !showsYourRating(useSettings.getState()) || !play.mayWrite()) return;
  const { lines, fresh } = useRatingHistory.getState();
  const open = lines.filter((line) => waits(line) && !answers.has(line.puzzle));
  const waiting = new Set(open.map((line) => line.puzzle));
  // the puzzle just solved, whose win screen is open. The header asks for it as it was dealt, so that is how it is asked for here: one worker does for both
  const last = open.find((line) => line.id === fresh?.id)?.puzzle;
  const asDealt = (puzzle: string) => (puzzle === last && fresh ? fresh.puzzle : puzzle);
  // it goes first, and what has failed comes after what has not been tried
  const untried = [last, ...waiting].find((puzzle) => puzzle && !failed.has(puzzle));
  const due = () => [...failed].find(([puzzle, { slow, at }]) => waiting.has(puzzle) && at !== (slow ? visit : round))?.[0];
  const next =
    // (answered meanwhile for the header: there is nothing to work out)
    [...failed.keys()].find((puzzle) => waiting.has(puzzle) && ownRatingRequests.peek(asDealt(puzzle))?.state === 'answered') ??
    (inARow < STOPS_AFTER ? (untried ?? due()) : undefined);
  if (!next) {
    writeAnswers();
    useStuck.setState({ stuck: open.length > 0 });
    // (a new version of the app may have taken the worker's file away: only a reload helps then, and the update bar offers it)
    if (asked && died && open.length && navigator.onLine) useAppStatus.getState().setUpdateReady('chunk');
    asked = false;
    return;
  }
  useStuck.setState({ stuck: false });
  working = next;
  const began = { round, visit };
  const request = asDealt(next);
  const look = () => {
    const now = ownRatingRequests.peek(request);
    if (!now || now.state === 'waiting') return;
    stop();
    if (now.state === 'answered') {
      answers.set(next, now.report.parts);
      failed.delete(next);
    } else {
      const slow = now.why === 'timeout';
      failed.delete(next);
      failed.set(next, { slow, at: slow ? began.visit : began.round });
      inARow++;
      died = !slow;
    }
    if (next === last || answers.size >= WRITTEN_EVERY) writeAnswers();
    done();
    working = null;
    queueMicrotask(workOut);
  };
  const done = ownRatingRequests.want(request);
  const stop = ownRatingRequests.subscribe(look);
  look(); // it may be known, or have failed at once
}

// an answer has come, for the header's number or for the work above: the worker can be had again
ownRatingRequests.subscribe((now) => {
  if (now?.state !== 'answered') return;
  asked = false;
  newRound();
  if (failed.size) workOut();
});
function newRound(): void {
  round++;
  inARow = 0;
}

/** one more try for each puzzle that could not be worked out: You was opened, or the rating is shown again */
export function tryAgain(): void {
  visit++;
  newRound();
  workOut();
}
/** and because the player pressed Try again */
export function askAgain(): void {
  asked = true;
  tryAgain();
}

// what was left undone goes on when a page takes the play, once it has read
// the saves another page wrote (main.tsx), and when the rating is shown again.
// The title that was told before is kept then: it stands while the puzzles
// finished meanwhile wait for the engine. The last solve's own is left out,
// as its win screen may be open and tell it
useSettings.subscribe((now, before) => {
  if (!showsYourRating(now) || showsYourRating(before)) return;
  const had = useRatingHistory.getState();
  const title = highestOf({ lines: had.lines.filter(({ id }) => id !== had.fresh?.id), title: had.title });
  if (title !== had.title) keepOwn(() => ({ title }));
  tryAgain();
});
// and what failed offline is tried again once there is a connection
if (typeof window !== 'undefined') window.addEventListener('online', () => (newRound(), workOut()));

// ---- what is told

export interface YourRating {
  /** the number, down to a whole 50, or null */
  number: number | null;
  /** the highest title reached: a place in TITLE_FROM (src/personalRating/titles.ts) */
  title: number | null;
  /** the nearest title above that one, and how many of the puzzles it takes are there; null where there is none, or no number yet */
  nextTitle: Way | null;
  /** the puzzles that count, and how many more it takes for a number */
  finished: number;
  missing: number;
  /** puzzles the engine is still to work out: the number is told as it stood before the first of them */
  waiting: number;
  /** and nothing works on them: the last tries failed, and it takes another (tryAgain) */
  stuck: boolean;
  /** which way the last puzzle moved the number, where it did and nothing waits */
  moved: 'up' | 'down' | null;
  alone: Best;
  helped: Best;
}

/**
 * While more of them than this wait, nothing is told of the number: a long
 * history that comes in at once (a copy, a rating shown for the first time)
 * would otherwise run up through the titles as it is worked out.
 */
const CATCHING_UP = 5;

// (functions, as the store reads its save with them before this line has run)
function waits(line: Line): boolean {
  return line.parts === undefined;
}
/** the lines before the first that waits */
function known(lines: readonly Line[]): readonly Line[] {
  const first = lines.findIndex(waits);
  return first < 0 ? lines : lines.slice(0, first);
}
function gamesOf(lines: readonly Line[]): Game[] {
  return lines.map(gameOf).filter((game) => !!game);
}
function highest(...titles: (number | null)[]): number | null {
  return titles.reduce((a, b) => (a === null || (b !== null && b > a) ? b : a), null);
}

export function ratingFrom(lines: readonly Line[], kept: number | null = null): YourRating {
  const games = gamesOf(lines);
  const waiting = lines.filter(waits).length;
  const settled = waiting > CATCHING_UP ? [] : gamesOf(known(lines));
  const number = numberAfter(settled);
  const title = highest(kept, titleAfter(settled));
  return {
    number: number === null ? null : told(number),
    title,
    nextTitle: number === null || title === null ? null : nearestAbove(title, settled),
    finished: games.length,
    missing: Math.max(0, TOLD_FROM - games.length - waiting),
    waiting,
    stuck: false,
    moved: waiting ? null : lastMove(settled),
    ...bestFive(games)
  };
}

let last: { lines: readonly Line[]; kept: number | null; you: YourRating } | null = null;
/** the player's own rating where it is shown, worked out once for all who show it; null where it is not */
export function useYourRating(): YourRating | null {
  const on = useShowsYourRating();
  const lines = useRatingHistory((s) => s.lines);
  const kept = useRatingHistory((s) => s.title);
  const stuck = useStuck((s) => s.stuck);
  if (!on) return null;
  if (last?.lines !== lines || last.kept !== kept || last.you.stuck !== stuck) last = { lines, kept, you: { ...ratingFrom(lines, kept), stuck } };
  return last.you;
}

/** the puzzle on the board can still count, if only once it is started again, so Steps' question says that its solution would end that */
export function useStillCounts(game: HelpedGame | null): boolean {
  const on = useShowsYourRating();
  return useRatingHistory((s) => on && !!game && !game.info.practiceTech && !!helpOf(s, game));
}

/** the puzzle on the board has had help that stays with it, whatever is started over (Restart's question) */
export function useKeptHelp(info: GameInfo | null): boolean {
  const on = useShowsYourRating();
  return useRatingHistory((s) => on && !!info && !info.practiceTech && !!Object.keys(s.notes).length && !!s.notes[formOf(info)]);
}

/** the help the puzzle on the board has had until now; null where it counts no more, so more help takes nothing */
export function helpOf({ lines, notes }: Pick<RatingHistory, 'lines' | 'notes'>, game: HelpedGame): Help | null {
  const form = formOf(game.info);
  const had = notes[form];
  if (had?.noCredit || (!had && helpUntold(game)) || lines.some((line) => line.puzzle === form)) return null;
  return had ?? NO_HELP;
}

/** how many of the stored puzzles to look up: the generator now and then passes one over */
const UNMET = 4;

/**
 * Stored puzzles to deal from, the next one last, with some this player has
 * not met moved there. The app has a few dozen for each of the hardest
 * levels and turns one round before it deals it (src/content/seeds.ts). A
 * second copy of one the player has finished would count for nothing, and
 * one they have had help with would cost them for a board they never saw.
 */
export function unmetLast(puzzles: string[]): string[] {
  const { lines, notes } = useRatingHistory.getState();
  const met = new Set([...lines.map((line) => line.puzzle), ...Object.keys(notes)]);
  if (!met.size) return puzzles;
  const last: string[] = [];
  for (let i = puzzles.length - 1; i >= 0 && last.length < UNMET; i--) {
    const solution = solve(parseGrid(puzzles[i])!);
    if (!solution || !met.has(fixedForm(puzzles[i], gridToString(solution)))) last.unshift(puzzles[i]);
  }
  return [...puzzles.filter((puzzle) => !last.includes(puzzle)), ...last];
}

/**
 * What the last solve came to, for its win screen: the points it counts as,
 * the number when this puzzle was the one that brought the first, and the
 * title when it was the one that reached it.
 * 'none' when help it had keeps it from counting, 'again' when it had been
 * finished before, 'begun' when its board opened with more than its givens,
 * and 'beyond' when the engine has no rating for it. Null when there is nothing to say of it, or it is still
 * being worked out.
 */
export function freshCredit({ lines, title: kept, fresh }: Pick<RatingHistory, 'lines' | 'title' | 'fresh'>, puzzle: string): { credit: number; alone: boolean; first: number | null; title: number | null } | 'none' | 'again' | 'begun' | 'beyond' | null {
  if (fresh?.puzzle !== puzzle) return null;
  if (fresh.again) return 'again';
  if (fresh.begun) return 'begun';
  if (!fresh.id) return 'none';
  const line = lines.find(({ id }) => id === fresh.id);
  if (line?.parts === null) return 'beyond';
  if (!line?.parts) return null;
  const game = gameOf(line);
  if (!game) return 'none';
  if (fresh.imported) return { credit: game.credit, alone: game.alone, first: null, title: null };
  const { number, finished, title } = ratingFrom(lines, kept);
  const reached = title !== null && title > (ratingFrom(lines.filter((other) => other !== line), kept).title ?? -1);
  return { credit: game.credit, alone: game.alone, first: finished === TOLD_FROM ? number : null, title: reached ? title : null };
}
