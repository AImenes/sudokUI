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
import { ownRatingRequests } from './ownRating';
import { play } from './play';
import { showsYourRating, useSettings } from './settings';

/** a puzzle finished faster than this for each open cell was copied, not solved */
const FASTEST_MS = 400;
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
  fresh: { puzzle: string; id?: string; again?: true; begun?: true } | null;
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

/** the player's own rating is shown (Settings, Playing, Personal rating; and You, Show my progress) */
export const useShowsYourRating = (): boolean => useSettings(showsYourRating);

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

/** the games the player can go on with at once: on the board, set aside, and what either brings back (gameStore.ts tells) */
let inHand: () => (GameInfo | null | undefined)[] = () => [];
export const asksForGames = (games: typeof inHand): void => void (inHand = games);

/** the accounts in the order they are forgotten in, the first first: those of the games in hand last of all */
function toKeep(notes: [string, Account][]): [string, Account][] {
  if (notes.length <= SEEN_KEPT) return notes;
  const held = new Set(inHand().flatMap((info) => (info && countsForRating(info) ? [formOf(info)] : [])));
  return [...notes.filter(([form]) => !held.has(form)), ...notes.filter(([form]) => held.has(form))].slice(-NOTES_KEPT);
}

/** a board in a word, which changes when anything on it does */
export function boardWord(cells: readonly CellState[]): string {
  let word = 5381;
  for (const c of cells) for (const n of [c.value, c.corner, c.center, c.excluded]) word = (Math.imul(word, 1000003) + n) | 0;
  return (word >>> 0).toString(36);
}

/**
 * Help the player is having with the game on the board, which stands here
 * as it was before it (`assisted`: it had had help already). Nothing is said
 * of it here: the win screen says what the puzzle came to. A puzzle that
 * has been finished once is done with, and help on it is only study. Several
 * acts of one press are one write.
 */
export function noteHelp({ info, assisted }: { info: GameInfo | null; assisted: boolean }, ...acts: Act[]): void {
  if (!info || !acts.length || !countsForRating(info)) return;
  const form = formOf(info);
  const { lines, notes } = useRatingHistory.getState();
  if (lines.some((line) => line.puzzle === form)) return;
  // (an account opened now cannot know the help from before it)
  const had = notes[form] ?? (assisted ? afterHelp(newAccount(), { act: 'gaveAway' }) : newAccount());
  const now = acts.reduce((account, act) => afterHelp(account, onFixedForm(act, info)), had);
  if (now === notes[form]) return;
  const { [form]: _, ...others } = notes;
  const all = toKeep([...Object.entries(others), [form, now]]);
  keep(() => ({ notes: Object.fromEntries(all.map(([key, note], i) => [key, i < all.length - SEEN_KEPT ? { ...note, seen: {} } : note])) }));
}

/** the game on the board was solved, for the first time in this game (gameStore.ts, recordWin) */
export function noteSolved({ info, assisted, autoCandidates, ms }: { info: GameInfo; assisted: boolean; autoCandidates: boolean; ms: number }): void {
  // (told once)
  if (useRatingHistory.getState().fresh) keep(() => ({ fresh: null }));
  if (!countsForRating(info)) {
    if (!info.practiceTech) keep(() => ({ fresh: { puzzle: info.puzzle, begun: true } }));
    return;
  }
  if (ms < FASTEST_MS * info.puzzle.replace(/[1-9]/g, '').length) return;
  const form = formOf(info);
  const { lines, notes } = useRatingHistory.getState();
  if (lines.some((line) => line.puzzle === form)) return void keep(() => ({ fresh: { puzzle: info.puzzle, again: true } }));
  let help = notes[form];
  // the solution was shown, or there was help nobody noted (in an older version of the app): no line
  if (help?.noCredit || (assisted && !help)) return void keep(() => ({ fresh: { puzzle: info.puzzle } }));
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
 * as solved without help. (A daily or a door that had help before it was
 * finished does not count anew: the app remembers that it had some, and how
 * much it was goes with its line, as the question before this says.)
 */
export function startOver(): boolean {
  return keep(() => ({ lines: [], title: null, fresh: null }));
}

/** all of it, the help too: with Erase play history alone */
export function eraseRating(): boolean {
  return keep(() => ({ lines: [], notes: {}, title: null, fresh: null }));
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

/** puzzles the worker had no answer for on this visit */
const gaveUp = new Set<string>();
/** what it has worked out and is not written yet: a long history is written now and then, not once for each line */
const answers = new Map<string, Parts | null>();
const WRITTEN_EVERY = 25;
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
  const open = (line: Line) => waits(line) && !gaveUp.has(line.puzzle) && !answers.has(line.puzzle);
  // the puzzle just solved first: its win screen is open
  const first = lines.find((line) => line.id === fresh?.id && open(line));
  const next = (first ?? lines.find(open))?.puzzle;
  if (!next) return writeAnswers();
  working = next;
  const look = () => {
    const now = ownRatingRequests.peek(next);
    if (!now || now.state === 'waiting') return;
    stop();
    if (now.state === 'answered') answers.set(next, now.report.parts);
    else gaveUp.add(next);
    if (first || answers.size >= WRITTEN_EVERY) writeAnswers();
    done();
    working = null;
    queueMicrotask(workOut);
  };
  let done = () => {};
  const stop = ownRatingRequests.subscribe(look);
  done = ownRatingRequests.want(next);
  look();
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
  workOut();
});
// and what failed offline is tried again once there is a connection
if (typeof window !== 'undefined')
  window.addEventListener('online', () => {
    gaveUp.clear();
    workOut();
  });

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
  if (!on) return null;
  if (last?.lines !== lines || last.kept !== kept) last = { lines, kept, you: ratingFrom(lines, kept) };
  return last.you;
}

/** a game on the board: what is asked of it below */
export type HelpedGame = { info: GameInfo; assisted: boolean };

/** the puzzle on the board can still count, so Steps' question says that its solution would end that */
export function useStillCounts(game: HelpedGame | null): boolean {
  const on = useShowsYourRating();
  return useRatingHistory((s) => on && !!game && countsForRating(game.info) && !!helpOf(s, game));
}

/** the puzzle on the board has had help that stays with it, whatever is started over (Restart's question) */
export function useKeptHelp(info: GameInfo | null): boolean {
  const on = useShowsYourRating();
  return useRatingHistory((s) => on && !!info && countsForRating(info) && !!Object.keys(s.notes).length && !!s.notes[formOf(info)]);
}

/** the help the puzzle on the board has had until now; null where it counts no more, so more help takes nothing */
export function helpOf({ lines, notes }: Pick<RatingHistory, 'lines' | 'notes'>, { info, assisted }: HelpedGame): Help | null {
  const form = formOf(info);
  const had = notes[form];
  if (had?.noCredit || (assisted && !had) || lines.some((line) => line.puzzle === form)) return null;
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
  const { number, finished, title } = ratingFrom(lines, kept);
  const reached = title !== null && title > (ratingFrom(lines.filter((other) => other !== line), kept).title ?? -1);
  return { credit: game.credit, alone: game.alone, first: finished === TOLD_FROM ? number : null, title: reached ? title : null };
}
