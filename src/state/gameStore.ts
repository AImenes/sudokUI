// The active game: cell state, selection, entry modes, undo/redo, timer,
// hints and toasts. The candidate model implemented here:
//   corner marks  = notation (Snyder-style, partial by design)
//   centre marks  = exhaustive candidate list (absence = eliminated)
//   auto          = engine-computed list minus per-cell exclusions (strikes)
// engineGrid() bridges UI cell state to the engine's Grid for hints/fill/check.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  Grid,
  emptyGrid,
  setValue,
  parseGrid,
  gridToString,
  bit,
  PEERS,
  sees,
  cellName
} from '../engine/board';
import { solve } from '../engine/bruteForce';
import { puzzleFault } from '../engine/validity';
import type { PuzzleFault } from '../engine/validity';
import { findNextStep, applyStep, ratePuzzle } from '../engine/humanSolver';
import { hodokuFigure, sudokuiOwn } from '../engine/published';
import { stepsOrder, type HintTechniques } from '../engine/hintOrders';
import { Step } from '../engine/steps';
import { walkFrames } from '../engine/hintFrames';
import { justify, Move, Budget, DEFAULT_BUDGET, singleAt } from '../engine/justify';
import { contradictionStep } from '../engine/techniques/forcing';
import { Chain, EMPTY_CHAIN, extend, chainStep, conclusions } from '../engine/chainTrainer';
import type { CellDigit } from '../engine/steps';
import { Level, Tech, TECHS, SOLVE_ORDER, hintOrder, asLevel } from '../engine/ratings';
import { useSettings } from './settings';
import type { MarkLayer } from './settings';
import type { GenerationTiming } from '../engine/worker';
import { useStats } from './stats';
import type { GameTally } from './stats';
import { useTelemetry, type ChosenHow, type PlayKind } from './telemetry';
import { isTimed } from './timing';
import { asksForGames, boardWord, noteHelp, noteSolved } from './ratingHistory';
import { useDailyStats, keepsHelp, helpedOnDevice } from './dailyStats';
import { countHere, isStopped } from './history';
import type { DailyResult, PlayedDaily } from './dailyStats';
import { dailyClosed, dailyLocked, dayName, localDateKey } from '../content/dailies';
import { adventNo } from '../content/advent';
import { doorDate, doorCounts, doorState } from '../content/season';
import { justifyMove } from './pools';
import { play } from './play';
import { useAppStatus } from './appStatus';
import { translator, msg } from '../content/i18n';
import type { Translator } from '../content/i18n';
import type { TextPosition } from '../content/textGrid';
import { formatPencilGrid, givensOf } from '../content/textGrid';
import { allowedBy } from '../content/earlier';
import { encodePosition, decodePosition, readPosition, begunOn } from './positionCode';
import type { PositionRefusal } from './positionCode';
import { faultReason, unratedText } from '../content/importWords';
import { rateOff } from './rateOff';

export type EntryMode = 'digit' | 'corner' | 'center' | 'color';

/**
 * Where a number press came from (input, numberKey): a key on screen
 * pressed by a pointer, which held makes a corner mark in Digit mode
 * (Controls.tsx), or the keyboard, whose held key makes none (App.tsx's
 * digit keys, and Enter or Space on the key on screen). A screen reader's
 * click on the key on screen, which comes with neither, goes by the
 * device: the screen's on a touch screen first, the keyboard's on a
 * computer
 */
export type NumberPress = 'screen' | 'keyboard';

export interface CellState {
  given: boolean;
  value: number; // 0 = empty
  corner: number; // 9-bit candidate mask
  center: number; // 9-bit candidate mask
  excluded: number; // candidates removed from the auto-candidate view
  /** Practice only. Map a player-struck digit to its order among strikes.
   * Replace rather than mutate this object, as undo snapshots share it. */
  practiceStrikes?: Readonly<Record<number, number>>;
  colors: number[]; // palette indices 0..8
  /** what placing this cell's digit took away (placeDigit): given back when
   *  the digit goes (giveBack). Absent in saves from before it was kept,
   *  on givens, and when a finished board has no marks to restore */
  took?: Took;
}

/**
 * The pencil marks a placed digit cleared: the cell's own corner and centre
 * marks, and the peers that held the digit, in which layer. Never changed
 * once made (a cell's copy is shared by the undo snapshots), only replaced.
 */
export interface Took {
  corner: number;
  center: number;
  /** peers whose corner marks held the digit */
  peerCorner: number[];
  /** peers whose centre marks held the digit */
  peerCenter: number[];
}

const emptyCell = (): CellState => ({
  given: false,
  value: 0,
  corner: 0,
  center: 0,
  excluded: 0,
  colors: []
});

const cloneCells = (cells: CellState[]): CellState[] =>
  cells.map((c) => ({ ...c, colors: [...c.colors] }));

/** Engine view of the board: placed values + canonical candidates minus
 *  explicit exclusions (left in, for the candidates the placed digits
 *  alone allow). With auto candidates off, the only exclusions left are
 *  eliminations the app applied and checked against the solution (an
 *  applied hint or chain) and strikes the chain trainer's Close keeps,
 *  never a true digit: switching auto off clears the strikes, in every
 *  cell, so nothing the board does not show can steer a hint, a fill or a
 *  check. */
export function engineGrid(cells: CellState[], withExclusions = true): Grid {
  const g = emptyGrid();
  for (let i = 0; i < 81; i++) {
    if (cells[i].value) {
      setValue(g, i, cells[i].value);
      if (cells[i].given) g.given[i] = 1;
    }
  }
  if (withExclusions) for (let i = 0; i < 81; i++) if (!cells[i].value) g.cands[i] &= ~cells[i].excluded;
  return g;
}

/**
 * Place digit d in cell i: the cell's own marks go, and d from every peer's
 * marks, and what went is kept on the cell, so that taking the digit off
 * again gives it back (giveBack). A digit already there is taken off first.
 */
export function placeDigit(cells: CellState[], i: number, d: number) {
  if (cells[i].value) giveBack(cells, i);
  const c = cells[i];
  const b = bit(d);
  c.took = {
    corner: c.corner,
    center: c.center,
    peerCorner: PEERS[i].filter((p) => !cells[p].value && cells[p].corner & b),
    peerCenter: PEERS[i].filter((p) => !cells[p].value && cells[p].center & b)
  };
  c.value = d;
  c.corner = 0;
  c.center = 0;
  for (const p of PEERS[i]) {
    cells[p].corner &= ~b;
    cells[p].center &= ~b;
  }
}

/**
 * Take a placed digit off cell i and give back the pencil marks its
 * placement took (placeDigit): the cell's own, unless `own` is false (W
 * wipes the cell), and the digit to each peer that held it, while that
 * peer is still empty and no digit it sees is the same. A peer whose
 * marks have since moved to the other layer alone (Swap, Gather, a Fill
 * or Auto switched off) takes it in that layer.
 */
export function giveBack(cells: CellState[], i: number, own = true) {
  const c = cells[i];
  const v = c.value;
  const t = c.took;
  c.value = 0;
  c.took = undefined;
  if (!v || !t || c.given) return;
  if (own) {
    c.corner |= t.corner;
    c.center |= t.center;
  }
  const b = bit(v);
  const back = (p: number, layer: MarkLayer) => {
    const q = cells[p];
    if (q.value || PEERS[p].some((r) => cells[r].value === v)) return;
    const other = layer === 'corner' ? 'center' : 'corner';
    q[q[layer] || !q[other] ? layer : other] |= b;
  };
  for (const p of t.peerCorner) back(p, 'corner');
  for (const p of t.peerCenter) back(p, 'center');
}

/* ---------- the candidate contract ----------
 * A missing pencil mark is ambiguous: not-written-yet, or eliminated? Only
 * the player knows, so when Hint/Scan first run on a board with manual
 * marks, the app asks once per game ("are your marks your remaining
 * candidates?") and remembers the answer:
 *
 * - 'exhaustive': every marked cell's marks (corner ∪ centre — the layers
 *   are positions, not semantics) are that cell's remaining candidates; the
 *   solver folds them in and continues from the player's real position.
 *   Auto candidates and Fill set this automatically — the machine wrote the
 *   marks, so it knows they are complete.
 * - 'open': marks are partial notes (e.g. Snyder notation); the solver
 *   reasons from all canonical possibilities, as if unmarked.
 * - 'unknown': not yet asked.
 */
/** where a hint on screen came from: the hint button, the hint button in a practice game (the full engine, whatever the setting), the full engine's own step a hint offered, Scan, Check's proof */
export type HintSource = 'hint' | 'practice' | 'offer' | 'scan' | 'proof';

export type MarkContract = 'unknown' | 'exhaustive' | 'open';

/** what asked the mark question (contractFor): Position as text (the Share dialog) is 'text' */
export type ContractAsker = 'hint' | 'highlight' | 'check' | 'auto' | 'text';

/* what Swap, Gather and Fill say while auto candidates are on: only what
 * is true whatever the "Keep candidates" setting, since with it off,
 * switching auto off writes nothing */
/** Swap (convertMarks) */
const SWAP_UNDER_AUTO = msg('Auto candidates are on: the app draws them, so there are no marks of yours to swap while they are on.');
/** Gather (gatherMarks) */
const GATHER_UNDER_AUTO = msg('Auto candidates are on: the app draws them, so there are no marks of yours to gather while they are on.');
/** Fill (fillCandidates), and the Fill button's title meanwhile (Controls.tsx) */
const FILL_UNDER_AUTO = msg('Auto candidates are on: every empty cell already shows its candidates, so there is nothing to fill.');
/* what a press in Digit mode says when it would put one digit into two
 * selected cells that share a row, column or box (input): that can never
 * be right, so it is most likely a hold for a corner mark let go a moment
 * too soon. Nothing goes in, and the notice says how a corner mark is
 * made from where the press came (NumberPress): the key on screen held,
 * or on the keyboard, whose held key makes none, Shift or Corner mode.
 * With Auto candidates on, the hold, Shift and Corner mode make no corner
 * mark: they strike the digit out of the cells' candidates (input's Corner
 * branch), and the notice says that instead */
/** a key on screen */
const SHARED_UNIT_HOLD = msg("These cells share a row, column or box, so one digit can't go in all of them. Meant a corner mark? Press and hold the number.");
/** the keyboard */
const SHARED_UNIT_KEYS = msg("These cells share a row, column or box, so one digit can't go in all of them. Meant a corner mark? Hold Shift as you press the number, or switch to Corner (X).");
/** a key on screen, Auto candidates on */
const SHARED_UNIT_HOLD_AUTO = msg("These cells share a row, column or box, so one digit can't go in all of them. Meant to strike out the candidate? Press and hold the number.");
/** the keyboard, Auto candidates on */
const SHARED_UNIT_KEYS_AUTO = msg("These cells share a row, column or box, so one digit can't go in all of them. Meant to strike out the candidate? Hold Shift as you press the number, or switch to Corner (X).");
/** what the digit that fills the last empty cell says when the game is not won by it and "Show conflicts" is off (input) */
const FULL_BUT_WRONG = msg('Every cell is filled, but a digit repeats somewhere. Run Check to find it');
/** what a key meant for the board says over the pause card (App.tsx); resumed, the player has done it, and it goes (togglePause) */
export const PAUSED_KEYS = msg('Paused. Press P to resume.');
/** what the ring around bivalue cells says when the marks are notes: it reads the centre marks alone */
const NOTES_RING_CENTRE = msg('Your marks are notes for now, so the rings read your centre marks alone, as each cell’s candidates; corner marks do not count');

/**
 * The cell's candidate list, as the player wrote it: its centre marks; or,
 * in a cell with none, its corner marks once the marks are declared
 * complete (the exhaustive contract: the app wrote them, or the player
 * said so). Corner marks are otherwise notes. Turning auto candidates on
 * keeps the eliminations this list makes.
 */
export function candidateList(c: CellState, contract: MarkContract): number {
  return c.center || (contract === 'exhaustive' ? c.corner : 0);
}

/**
 * Where the app writes a candidate list (Fill candidates, auto candidates
 * switched off, Gather): the layer of Corner or Centre mode when one is
 * active, otherwise, in Digit or Colour mode, the layer set in Settings
 * ("Candidates go in", which the first auto-off prompt also sets).
 */
export function listLayer(mode: EntryMode): MarkLayer {
  return mode === 'corner' || mode === 'center' ? mode : useSettings.getState().materializeLayer;
}

/**
 * Marks are being written, so they are seen: "Hide marks" (Settings'
 * hideMarks, the eye in the edit row) goes off. Called where the player
 * writes them or has them written: a corner or centre mark (a candidate
 * struck or given back, with auto candidates on), Fill, auto candidates
 * switched on (or off, where its candidates are written into the marks),
 * Swap and its Gather; where a press takes marks away, so that none goes
 * unseen: Erase or W clearing a cell's marks or giving its struck
 * candidates back; where a notice says the candidates are on the board
 * (Fill, Swap or Gather with auto candidates on); and where the chain
 * trainer opens, which is played on the candidates (while it is open they
 * cannot be hidden: toggleHideMarks). Nothing else shows them again: a
 * digit placed or erased, a colour, Undo, a hint or Check leave them hidden.
 */
function showMarks(): void {
  const settings = useSettings.getState();
  if (settings.hideMarks) settings.set({ hideMarks: false });
}

/** the chain trainer's switch to auto candidates, which Close undoes
 *  (startChain, endChain): each cell's exclusions from before it opened,
 *  and right after (the handover's strikes) */
export interface ChainHandover {
  before: number[];
  opened: number[];
}

/**
 * One step of the undo history: the cells, and how the board read them then
 * (auto candidates on or off, the marks' contract, and the chain trainer's
 * handover), so Undo and Redo put back the view with the marks: Ctrl+Z after
 * Auto off turns Auto on again, after a whole-board Fill the marks are notes
 * again if they were, and a step taken while the trainer had switched auto
 * on still has Close switch it off.
 */
export interface Snapshot {
  cells: CellState[];
  auto: boolean;
  contract: MarkContract;
  handover: ChainHandover | null;
  /** whether help was used, kept only on the two sides of a Steps jump
   *  made on the solved board (jumpToStep): the jump marks the board it
   *  sets as helped, and Undo of it brings the solved board back as it was
   *  played (stepAcross) */
  assisted?: boolean;
}

const snap = (s: { cells: CellState[]; autoCandidates: boolean; markContract: MarkContract; chainHandover: ChainHandover | null }): Snapshot => ({
  cells: cloneCells(s.cells),
  auto: s.autoCandidates,
  contract: s.markContract,
  handover: s.chainHandover
});

/** the state a snapshot puts back */
const restore = (x: Snapshot) => ({ cells: cloneCells(x.cells), autoCandidates: x.auto, markContract: x.contract });

/** what belongs to the board in this page's memory and is never saved:
 *  undo steps, a hint, the chain trainer, Check's marks, the selection, a
 *  question or a notice. A game read from storage comes without it (merge),
 *  as on a fresh page */
const freshSession = (): Partial<GameStore> => ({
  history: [],
  future: [],
  selection: [],
  armedDigit: null,
  pendingAssist: null,
  hint: null,
  hintWith: null,
  hintAlso: null,
  hintStage: 'hidden',
  walkIndex: 0,
  contractPrompt: false,
  errors: [],
  proofs: [],
  notice: null,
  letGo: null,
  revertIndex: null,
  chain: null,
  chainNote: '',
  scanPreview: null,
  scanDoubts: [],
  chainGoal: null
});

/** Undo or Redo across a step that keeps the help flag (a Steps jump on the
 *  solved board): the flag comes back with the board, and the step on the
 *  other stack keeps the flag it leaves */
const stepAcross = (s: GameStore, x: Snapshot) =>
  x.assisted === undefined ? { mine: snap(s), flag: {} } : { mine: { ...snap(s), assisted: s.assisted }, flag: { assisted: x.assisted } };

/** the clock as the board is solved: it stops at its time, or, for a game
 *  solved before (an Undo or a Steps jump off it, then solved again), at
 *  the time its solve was recorded with (recordWin): the same solve shows
 *  one time, and one help flag, on the win screen, in its verdict, shared
 *  and sent */
const winClock = (s: GameStore) => ({
  elapsedBefore: s.solved && s.solvedMs !== null ? s.solvedMs : s.elapsedMs(),
  paused: true,
  // and with the help it was recorded with: a Steps jump or a hint since is
  // no help with the solve that was already made
  ...(s.solved && s.solvedAssisted !== null ? { assisted: s.solvedAssisted } : {}),
  // and timed as it was: study after the solve hands over nothing of it
  ...(s.solved ? { untimed: !!s.solvedUntimed } : {})
});

// The endpoints can both survive an edit while their link stops being
// strong. Replay only the open trainer's links, never crediting a move.
// A valid drawing follows the new board. A broken one cannot be applied.
function afterEdit(s: GameStore, cells: CellState[]) {
  const hidden = { hint: null, hintStage: 'hidden' as const };
  if (!s.chain) return hidden;
  const reset = { ...hidden, chain: EMPTY_CHAIN, chainNote: translator()(CHAIN_INTRO) };
  if (!s.chain.nodes.length) return reset;
  const g = engineGrid(cells);
  let chain = EMPTY_CHAIN;
  let chainNote = '';
  for (const node of s.chain.nodes) {
    const link = extend(g, chain, node);
    if (!link.ok) return reset;
    chain = link.chain;
    chainNote = link.message;
  }
  if (!chain.links.length && !s.chainSuggest) return { ...hidden, chain, chainNote };
  return {
    chain, chainNote,
    hint: chainStep(g, chain, { suggest: s.chainSuggest, goal: s.chainGoal ?? undefined }),
    hintStage: 'full' as const, walkIndex: 0
  };
}

// Undo past the trainer's switch to auto closes it. When it stays
// open, recover the handover from the same snapshot as the candidates.
function trainerAfter(s: GameStore, x: Snapshot) {
  if (s.chain && !x.auto)
    return { chain: null, chainNote: '', chainGoal: null, chainHandover: null, hint: null, hintStage: 'hidden' as const };
  return { ...afterEdit(s, x.cells), chainHandover: s.chain ? x.handover : null };
}

function removesTrueDigit(solution: string, removals: CellDigit[]) {
  return removals.some(e => Number(solution[e.cell]) === e.digit);
}

/** the player's answer to the mark question holds for the whole puzzle: the
 *  steps taken before it was asked read the marks the same way, so Undo
 *  past them does not ask again */
const answered = (stack: Snapshot[], contract: MarkContract) =>
  stack.map((x) => (x.contract === 'unknown' ? { ...x, contract } : x));

/** Exclusions with auto candidates off hold only eliminations the app
 *  applied and checked, so a struck solution digit there is a slip from a
 *  save or a link made before strikes went with auto off: the board does not
 *  show it, so it goes; and a cell holding a digit keeps none (auto off and
 *  a digit taken off clear them), so a save from before keeps none there */
function dropHiddenSlips(cells: CellState[], solution: string): CellState[] {
  return cells.map((c, i) =>
    c.value
      ? c.given || !c.excluded
        ? c
        : { ...c, excluded: 0 }
      : c.excluded & bit(Number(solution[i]))
        ? { ...c, excluded: c.excluded & ~bit(Number(solution[i])) }
        : c
  );
}

/**
 * The chain trainer closes on the auto candidates it switched on (Close, or
 * a reload while it was open): they go off again, and what comes back is
 * read from the board as it is now, not from a list kept of what was
 * applied. Each empty cell keeps the player's own marks, hidden meanwhile
 * (as the trainer found them, changed only by the player's own steps
 * since: an applied chain takes its digits out and Undo puts them back, a
 * digit placed takes itself from its peers), less each digit struck now
 * that was not struck when the trainer opened (an applied chain still
 * applied, a candidate struck by hand), and with each digit struck then
 * and not now (a candidate restored, by Erase or pressed again) back in
 * the cell's list (its centre marks, or its corner marks once complete); a
 * chain applied and undone leaves nothing. Nothing is written over the
 * marks. The strikes kept are those from before it opened and those made
 * since, never a true digit (a slip struck by hand: where the cell has
 * marks, its removal shows there), and never the handover's own, which
 * were the player's lists and are still the marks. A cell holding a digit
 * keeps no strike: with auto off, none would show when the digit goes.
 */
function handBack(cells: CellState[], h: ChainHandover, solution: string, contract: MarkContract): CellState[] {
  const canon = engineGrid(cells, false);
  return cells.map((c, i) => {
    if (c.value) return c.given || !c.excluded ? c : { ...c, colors: [...c.colors], excluded: 0 };
    const struck = c.excluded & ~h.opened[i];
    const adopted = h.opened[i] & ~h.before[i];
    const restored = h.opened[i] & ~c.excluded & canon.cands[i];
    // the list the restored digits go back to, as candidateList reads it
    const list = c.center ? 'center' : contract === 'exhaustive' && c.corner ? 'corner' : null;
    const corner = c.corner & ~struck;
    const center = c.center & ~struck;
    return {
      ...c,
      colors: [...c.colors],
      corner: list === 'corner' ? corner | restored : corner,
      center: list === 'center' ? center | restored : center,
      excluded: c.excluded & ~adopted & ~bit(Number(solution[i]))
    };
  });
}

/** any pencil marks on empty cells? (the contract question is pointless
 *  on a bare board) */
export function hasManualMarks(cells: CellState[]): boolean {
  return cells.some((c) => !c.value && (c.corner | c.center) !== 0);
}

/**
 * The digits on the board exactly nine times, givens and the player's own
 * alike, as a mask (bit(d)): their number keys say so, and the player need
 * not scan the board for a last copy (Controls.tsx). The board's digits
 * alone count, never a pencil mark and never the solution, so it gives
 * nothing away and is no help: nine copies with a repeat among them count
 * as nine. Ten or more is a repeat for certain, which the board already
 * shows in red when conflicts are shown; that key stays plain, and says
 * nothing the player chose not to see.
 */
export function digitsDone(cells: readonly CellState[]): number {
  const count = new Array<number>(10).fill(0);
  for (const c of cells) count[c.value]++;
  let done = 0;
  for (let d = 1; d <= 9; d++) if (count[d] === 9) done |= bit(d);
  return done;
}

/** an empty cell whose corner marks hold a digit its centre marks do not:
 *  the only cells where Check's reading depends on the mark question
 *  (corner and centre together once complete, the centre alone otherwise) */
export function cornerMarksCount(cells: CellState[]): boolean {
  return cells.some((c) => !c.value && (c.corner & ~c.center) !== 0);
}

/** an empty cell with corner marks and no centre marks: the only cells
 *  where turning auto on depends on the mark question (candidateList) */
export function cornerOnlyLists(cells: CellState[]): boolean {
  return cells.some((c) => !c.value && c.corner !== 0 && c.center === 0);
}

/**
 * The grid the solver reasons over. Under the 'exhaustive' contract (manual
 * play only), each marked cell's candidates are intersected with its marks —
 * per cell, so unmarked cells simply stay canonical. Marks can only narrow,
 * never add an impossible digit, and a cell is never zeroed: if a cell's
 * marks are disjoint from the canonical set they are corrupt, and the slip
 * guard in the callers routes that to Check instead.
 */
export function contractGrid(
  cells: CellState[],
  autoCandidates: boolean,
  contract: MarkContract
): Grid {
  const g = engineGrid(cells);
  if (autoCandidates || contract !== 'exhaustive') return g;
  for (let i = 0; i < 81; i++) {
    if (cells[i].value) continue;
    const marks = cells[i].corner | cells[i].center;
    if (!marks) continue;
    const folded = g.cands[i] & marks;
    if (folded) g.cands[i] = folded;
  }
  return g;
}

/** Under the exhaustive contract: the first marked cell whose marks omit its
 *  true solution digit, or -1. Reasoning from such a set would be reasoning
 *  from a corrupted position — Check exists to pinpoint exactly this. */
export function markSlip(cells: CellState[], solution: string): number {
  for (let i = 0; i < 81; i++) {
    const c = cells[i];
    if (c.value) continue;
    const marks = c.corner | c.center;
    if (marks && !(marks & bit(Number(solution[i])))) return i;
  }
  return -1;
}

/** True when a step cannot contradict the known solution: every placement
 *  is the solution digit and no elimination removes one. Any elimination of
 *  a non-solution digit is a true fact about the puzzle, so a step passing
 *  this check can never damage the board — the last line of the no-mistakes
 *  defence for hints derived from player-declared candidates. */
export function stepMatchesSolution(step: Step, solution: string): boolean {
  for (const { cell, digit } of step.placements) {
    if (Number(solution[cell]) !== digit) return false;
  }
  for (const { cell, digit } of step.eliminations) {
    if (Number(solution[cell]) === digit) return false;
  }
  return true;
}

/** a puzzle's rating worked out without the uniqueness techniques */
export interface PlainRating {
  score: number;
  level: Level;
}

/**
 * The rating a game shows (the top bar, the win screen, the records): the
 * puzzle's, worked out with the uniqueness techniques, the same for every
 * player (the owner's decision of 18 December 2026,
 * docs/hodoku-comparison-2026-12.md). A player who does not use uniqueness
 * (settings.useUniqueness off) gets hints and credits that never use it
 * (withoutUniqueness), and, for a level, only puzzles of that level both
 * ways (src/state/pools.ts), but the same figure as everyone.
 */
export interface ShownRating {
  score: number;
  level: Level;
}

export const uniquenessPractice = (info: GameInfo): boolean =>
  !!info.practiceTech && TECHS[info.practiceTech].category === 'Uniqueness';

/**
 * does a game's credit leave the uniqueness techniques out: the player does
 * not use them, and this is no uniqueness practice, where the move that uses
 * one must be able to be found
 */
export const withoutUniqueness = (info: GameInfo, useUniqueness: boolean): boolean => !useUniqueness && !uniquenessPractice(info);

export function shownRating(info: Pick<GameInfo, 'score' | 'level'>): ShownRating {
  return { score: info.score, level: info.level };
}

export interface GameInfo {
  /** Worker time when measured locally in Developer mode. */
  generation?: GenerationTiming;
  puzzle: string;
  solution: string;
  score: number;
  level: Level;
  practiceTech: Tech | null;
  /** the date of the daily puzzle this game is, for the streak */
  dailyKey?: string;
  /** the daily's number when it is a published one (src/content/dailies.ts): global statistics exist for it */
  dailyNo?: number;
  /** a challenger's time in seconds, from the share link this game was opened from (src/content/share.ts) */
  challenge?: number;
  /** opened from a position link (#s=), part-way through: its time compares with nothing */
  fromPosition?: boolean;
  /** opened from a link someone shared: a puzzle's share address (/p/), or a position link (#s=); a daily's address opens the daily, and a bare #p= is mostly a Learn page's own link */
  fromLink?: boolean;
  /** the player put away the note that this daily is another day's (src/content/dailies.ts, pastDailyOn), for this game */
  pastDailyHidden?: boolean;
  /** the year of the advent calendar this game is a door of (src/content/advent.ts), with adventDoor */
  adventYear?: number;
  /** the door, 1 to 24: its time counts on the daily's tables under adventNo */
  adventDoor?: number;
  /**
   * The board as it opened, when it opened with more than its givens on
   * it (a shared position, a practice puzzle fast-forwarded, a pasted
   * grid), packed as a position link packs it (encodePosition): only what
   * differs from it is the player's own work (underWay, workOf)
   */
  opening?: string;
  /**
   * The difficulty of this game is kept secret while it is played,
   * whatever the player's setting says (ratingHidden, below): a game
   * "Surprise me" picked (src/ui/Dialogs.tsx, NewGameDialog). The mark is
   * the game's own, saved with it, and goes when the player switches "Hide
   * difficulty while playing" off in Settings (revealRating); the next
   * game starts without it
   */
  secret?: boolean;
  /**
   * How the puzzle of a new game was chosen, one word of a closed list
   * (src/state/telemetry.ts, ChosenHow), for its start's and its solve's
   * line in the counts, and for nothing else: it goes into no link, no
   * report, no copy of the progress and no record. In memory only, while
   * the page is open (untold, below): nothing is stored on a device for
   * the counts by default. So Restart keeps it, and after a reload the
   * game's lines say nothing of it, as those of a game begun in a version
   * from before 2.2.3. A daily, a door, practice and a shared link have
   * none, as their kind says it
   */
  chosen?: ChosenHow;
}

/**
 * The level and the rating are not told while this game is played: the
 * player's setting ("Hide difficulty while playing"), or the game's own
 * mark (Surprise me). Everything that hides them asks this, so a marked
 * game behaves exactly as one played with the setting on; solved, both
 * are told (the callers' `&& !won`).
 */
export const ratingHidden = (hideRating: boolean, info: Pick<GameInfo, 'secret'> | null | undefined): boolean => hideRating || !!info?.secret;

/**
 * What kind of game the counts say a game is (src/state/telemetry.ts):
 * practice, the daily (a published one or the one derived from its date),
 * a puzzle opened from a shared link, or else a new one: by band,
 * imported, typed, pasted or scanned, or opened from a Learn page
 */
export function kindOf(info: GameInfo): PlayKind {
  if (info.practiceTech) return 'practice';
  if (info.dailyKey) return 'daily';
  if (info.adventDoor) return 'advent';
  return info.fromLink ? 'shared' : 'new';
}

/**
 * Why a wrong digit is wrong, found by Check (docs/technique-stats.md,
 * "why not?"). The shortest argument wins: a peer that already holds the
 * digit; a technique that removes it in a step or two; else the digit
 * assumed and the singles it forces followed to the contradiction (a
 * Nishio trail, drawn with arrows); else the solver's longer path to the
 * removal, or to the right digit placed.
 */
export interface Proof {
  cell: number;
  wrong: number;
  right: number;
  /** a peer holding the wrong digit: no technique needed */
  conflict: number | null;
  tech: Tech | null;
  /** the steps played to the proof; the last one is the proof itself */
  steps: Step[];
  /** the proof places the right digit rather than removing the wrong one */
  places: boolean;
  /** the proof assumes the wrong digit and follows the forced singles to a contradiction */
  trail: boolean;
  /** the uniqueness setting the proof was found under, when Check ran; a report of it says so */
  useUniqueness: boolean;
}

/** what Multi says as it goes on (setMultiSelect); a cell selected after it has read it, and it goes (select) */
const MULTI_ON = msg('Multi-select on: tap cells to add or remove them, drag to paint. The same again, or Escape, turns it off');

/** what the eye (or E) says while the chain trainer is open, where it hides nothing (toggleHideMarks) */
const HIDE_UNDER_CHAIN = msg('Candidates stay visible while you build a chain. Close the trainer to hide them.');

/** the chain trainer's opening note; translated where it is shown: t(CHAIN_INTRO) */
const CHAIN_INTRO = msg(
  'Tap a candidate to start. Then tap the next: a strong link first (the other candidate of a bivalue cell, or the digit\'s only other place in a house), then a weak one (two candidates that cannot both be true), and so on.'
);

/** the solver's budget per wrong digit, so Check never stalls */
const PROOF_BUDGET = { steps: 40, ms: 120 };
const PROOFS_MAX = 3;

/**
 * Prove every wrong digit wrong, from the position with the wrong digits
 * taken off the board (a true position, so the solver's reasoning holds).
 */
export function proveWrong(cells: CellState[], solution: string, wrongCells: number[]): Proof[] {
  const clean = cells.map((c, i) => (c.value && c.value === Number(solution[i]) ? String(c.value) : '.')).join('');
  const g = parseGrid(clean);
  if (!g) return [];
  const proofs: Proof[] = [];
  // the techniques a proof may use: without uniqueness, if the player so set
  const useUniqueness = useSettings.getState().useUniqueness;
  const order = hintOrder(useUniqueness);
  for (const cell of wrongCells.slice(0, PROOFS_MAX)) {
    const wrong = cells[cell].value;
    const right = Number(solution[cell]);
    const base = { cell, wrong, right, conflict: null, places: false, trail: false, useUniqueness };
    if (!(g.cands[cell] & bit(wrong))) {
      const conflict = PEERS[cell].find((p) => Number(clean[p]) === wrong) ?? null;
      proofs.push({ ...base, conflict, tech: null, steps: [] });
      continue;
    }
    const out = justify(g, { cell, digit: wrong, placed: false }, PROOF_BUDGET, order);
    if (out.tech && out.steps.length <= 2) {
      proofs.push({ ...base, tech: out.tech, steps: out.steps });
      continue;
    }
    // no short technique: assume the digit and watch the board break
    const trail = contradictionStep(g, cell, wrong);
    if (trail) {
      proofs.push({ ...base, tech: trail.tech, steps: [trail], trail: true });
      continue;
    }
    if (out.tech) {
      proofs.push({ ...base, tech: out.tech, steps: out.steps });
      continue;
    }
    const inn = justify(g, { cell, digit: right, placed: true }, PROOF_BUDGET, order);
    proofs.push({ ...base, tech: inn.tech, steps: inn.steps, places: true });
  }
  return proofs;
}

/**
 * The candidates a proof's last step was found among (proveWrong): each
 * cell's as the board's digits allow them, the wrong digits taken off and
 * the steps played to it placed, less what those steps removed. A board
 * with the steps played shows the player's own older strikes too, which
 * the step was found without
 */
export function provenFrom(cells: readonly CellState[], path: readonly Step[]): number[] {
  const cands = allowedBy(cells.map((c) => c.value));
  for (const step of path) for (const { cell, digit } of step.eliminations) cands[cell] &= ~bit(digit);
  return cands;
}

/** Does the player's move do what the practice target does? A placement
 *  the target makes, a candidate it removes, or a digit placed where the
 *  target's removals leave only it. The target is one instance of the
 *  technique, the one Hint shows; a move that needs the technique by
 *  another instance is found when its credit comes back (practised). */
export function matchesTarget(target: Find, before: Grid, move: Move): boolean {
  if (!move.placed) return target.eliminations.some((e) => e.cell === move.cell && e.digit === move.digit);
  if (target.placements.some((p) => p.cell === move.cell && p.digit === move.digit)) return true;
  let mask = before.cands[move.cell];
  for (const e of target.eliminations) if (e.cell === move.cell) mask &= ~bit(e.digit);
  return mask !== before.cands[move.cell] && mask === bit(move.digit);
}

/** Credit the player's own moves with the easiest technique that justifies
 *  each, worked out in the worker (docs/technique-stats.md). A credit can
 *  come back long after its move (the worker busy with a rating on a slow
 *  device), after the win too: the tally counts each as one still to come
 *  until it is in (stats.ts, pending), so the win screen says what the
 *  player did once it is the solve's whole tally, and a credit whose game
 *  has left the board meanwhile never lands in another game's */
function credit(before: Grid, moves: Move[]) {
  const { info } = useGame.getState();
  // a player who does not use uniqueness is never credited with it, but
  // in a practice of a uniqueness technique, which is about the technique
  // (withoutUniqueness): there the move that uses it must be able to be found
  const useUniqueness = useSettings.getState().useUniqueness;
  const noUniqueness = info ? withoutUniqueness(info, useUniqueness) : !useUniqueness;
  // practice: the credit says whether this move found the technique, the
  // first time and every time after (practised), is given the time a
  // heavy technique takes (PRACTICE_BUDGET), and is asked again with the
  // board turned where the solver passed the technique by (turnedToo).
  // The same for every move of the game, found or not: a second find is
  // counted by the rule that made the first
  const practising: Practising | null = info?.practiceTech && moves.length
    ? { puzzle: info.puzzle, tech: info.practiceTech, fromStart: !stillPrepared(info, before) }
    : null;
  for (const move of moves) {
    const ticket = useStats.getState().creditAsked();
    const came = (j: Credit | null) => {
      const mine = useStats.getState().creditCame(ticket, j ? j.tech : undefined);
      if (mine && practising && j && uses(j, practising.tech)) practised(practising, before, move, j);
    };
    const asked = justifyMove(before, move, practising ? practiceProof(practising) : undefined, noUniqueness);
    const whole = practising ? asked.then((j) => turnedToo(j, practising, before, move, noUniqueness)) : asked;
    whole.then(came, () => came(null));
  }
}

/** a practice game, by its puzzle and its technique */
type Practising = { puzzle: string; tech: Tech; fromStart: boolean };

function practiceProof({ tech, fromStart }: Practising) {
  return { budget: PRACTICE_BUDGET, fromStart: fromStart ? tech : undefined };
}

/**
 * The board turned two ways that keep every rule (src/engine/transform.ts):
 * where each cell goes when rows and columns change places, and when the
 * rows are read from the bottom up.
 */
const TURNS: readonly (readonly number[])[] = [
  Array.from({ length: 81 }, (_, cell) => (cell % 9) * 9 + Math.floor(cell / 9)),
  Array.from({ length: 81 }, (_, cell) => (8 - Math.floor(cell / 9)) * 9 + (cell % 9))
];

function turned(g: Grid, to: readonly number[]): Grid {
  const t: Grid = { values: new Uint8Array(81), cands: new Uint16Array(81), given: new Uint8Array(81) };
  for (let cell = 0; cell < 81; cell++) {
    t.values[to[cell]] = g.values[cell];
    t.cands[to[cell]] = g.cands[cell];
    t.given[to[cell]] = g.given[cell];
  }
  return t;
}

/**
 * Practice of a technique that is no single: a credit that names a harder
 * technique than the practised one, or none, is asked twice more, with
 * the board turned (TURNS), and the easiest of the three answers is the
 * move's credit. A finder returns the instance it comes to first, not
 * every one, and a chain's or an almost locked set's finder does not come
 * to every instance on a given board: the solver then removes the
 * candidate by a harder technique, or runs out of time on a slow device,
 * and the credit says that. Turned, the same finder walks the board in
 * another order and can come to the instance the player played
 * (docs/technique-stats.md, "Practice: what found means", has the
 * figures). The easiest answer it must be: a turned board can name an
 * easier technique than the practised one, and a move an easier technique
 * explains is no find. An easier credit and the practised one are not
 * asked again, nor is any once the game has left the board, or where no
 * worker answered; a single on the board is one however the board is
 * turned. What a turned answer's steps do (Credit.did) is turned back to
 * the board as it stands: both turns are their own way back.
 */
function turnedToo(first: Credit | null, practising: Practising, before: Grid, move: Move, noUniqueness: boolean): Promise<Credit | null> | Credit | null {
  /** a harder technique than `than`; none is past them all */
  const harder = (tech: Tech | null, than: Tech) => !tech || TECHS[tech].index > TECHS[than].index;
  if (!first || TECHS[practising.tech].category === 'Singles' || !harder(first.tech, practising.tech)) return first;
  const s = useGame.getState();
  if (s.info?.puzzle !== practising.puzzle || s.info.practiceTech !== practising.tech) return first;
  const back = (to: readonly number[], at: CellDigit[]) => at.map(({ cell, digit }) => ({ cell: to[cell], digit }));
  const again = TURNS.map((to) =>
    justifyMove(turned(before, to), { ...move, cell: to[move.cell] }, practiceProof(practising), noUniqueness).then(
      (j) => j && { ...j, did: j.did?.map((f) => ({ placements: back(to, f.placements), eliminations: back(to, f.eliminations) })) }
    )
  );
  return Promise.all(again).then((more) => more.reduce<Credit>((best, j) => (j?.tech && harder(best.tech, j.tech) ? j : best), first));
}

/** a move's credit as the worker gives it: the technique (null: none in its budget), whether the move was a single on the board as it stood, and what each step of that technique on the way to the move does (src/engine/worker.ts) */
type Credit = { tech: Tech | null; direct: boolean; did?: Find[] };

/**
 * Does the credit say the move used the practised technique? It names it;
 * and for a single (Full House, Naked Single, Hidden Single) the move was
 * itself that single on the board as it stood (justify's direct). A digit
 * placed steps ahead of the board, or a candidate struck out, is credited
 * with the hardest single on the way to it, and that is not using the
 * method: "we should only get found if we use the practising method; it
 * might just appear in several places on the board" (the owner, 14
 * December 2026). Every other technique keeps the path: its removals are
 * never a single on the board, and a digit that follows from them needed
 * the technique.
 */
function uses(credit: Credit, tech: Tech): boolean {
  return credit.tech === tech && (credit.direct || TECHS[tech].category !== 'Singles');
}

/**
 * How long the worker may look for what justifies a move of a practice
 * game: there the credit is what says "found", and counts each further
 * find, for every instance but the prepared one, and the solver is slow to come
 * to a chain or an almost locked set. Of 70 such moves in the saved
 * practice puzzles of six heavy techniques (X-Chain, AIC, Grouped Nice
 * Loop, Grouped AIC, AIC with ALS, Death Blossom) the slowest took 549 ms
 * on a desktop and four were past the usual 300 ms (DEFAULT_BUDGET); a
 * phone is several times slower, and would lose many more of them
 * (docs/technique-stats.md).
 */
export const PRACTICE_BUDGET: Budget = { steps: DEFAULT_BUDGET.steps, ms: 4000 };

/**
 * Practice: the credit of a move of the player's own names the practised
 * technique (uses: for a single, as the board's own single), so the
 * easiest way to justify the move needs it, whichever instance of it the
 * player saw: found, as the prepared step's own move is at once
 * (matchesTarget). A move credited to an easier technique is
 * no find, or practising one technique would lose its point (the owner,
 * 14 December 2026); nor is one the engine cannot justify. The credit can
 * come back after anything. It lands only while its game still has the
 * board (the ticket, in credit: not after Restart, a new game or a kept
 * game back in its place; the puzzle and its technique, here: not behind
 * a puzzle being typed in), and not on a page that no longer holds
 * the play (src/state/play.ts). An Undo of the move changes nothing: the
 * move was the player's own, and a find made at once stays found after
 * Undo too. A move made before the solve counts in it though its credit
 * comes after, as in the tally (the win screen waits for it).
 *
 * Every find is kept (practiceFinds), the first with its notice and each
 * one after without a word: the bar counts them (App.tsx). A find is an
 * instance of the technique, not a move, so that the count says what the
 * player reads it as: the candidates one X-Wing removes, struck out one
 * by one, are one find, and so is the same digit placed again after an
 * Undo (newFind).
 */
function practised(practising: Practising, before: Grid, move: Move, credit: Credit) {
  if (!play.acts()) return;
  const s = useGame.getState();
  if (s.info?.puzzle !== practising.puzzle || s.info.practiceTech !== practising.tech) return;
  // A path can justify the move by reaching the technique later, even
  // though it could not be used yet. The worker returns no present step.
  if (practising.fromStart && credit.did?.length === 0) return;
  const find = newFind({ practiceFinds: s.practiceFinds, practiceTarget: practising.fromStart ? null : s.practiceTarget }, before, move, credit.did ?? []);
  if (find) useGame.setState(withFind(s, find));
}

/** what one instance of a technique does, as its step has it: the digits it places and the candidates it removes */
export type Find = Pick<Step, 'placements' | 'eliminations'>;

/** A find is earned once. Its optional follow-up is about the actual marks
 * on the board. Never infer a player's removal from an absent candidate:
 * it could have gone in a hint, a placement or the prepared opening. */
export function practiceProgress(s: Pick<GameStore, 'cells' | 'practiceFinds' | 'autoCandidates' | 'markContract' | 'solved'>) {
  if (s.solved || !s.practiceFinds.length) return null;
  // Two patterns can be worked on in alternating moves. Use strike order,
  // independent of the order in which the worker returned their proofs.
  let current: Find | undefined;
  let latest = 0;
  for (const find of s.practiceFinds) {
    for (const { cell, digit } of find.eliminations) {
      const rank = s.cells[cell].practiceStrikes?.[digit];
      if (rank && rank >= latest) {
        latest = rank;
        current = find;
      }
    }
  }
  if (!current || current.eliminations.length < 2) return null;
  const { cands } = contractGrid(s.cells, s.autoCandidates, s.markContract);
  let removed = 0;
  for (const { cell, digit } of current.eliminations) {
    if (cands[cell] & bit(digit)) continue;
    if (!s.cells[cell].practiceStrikes?.[digit]) return null;
    removed++;
  }
  return removed ? { removed, total: current.eliminations.length } : null;
}

function practiceStrikes(cells: CellState[], before: Grid, moves: readonly (CellDigit & { placed?: boolean })[]) {
  if (!moves.some(m => !m.placed)) return;
  let last = 0;
  for (const c of cells) if (c.practiceStrikes) last = Math.max(last, ...Object.values(c.practiceStrikes));
  for (const { cell, digit, placed } of moves) {
    if (placed || !(before.cands[cell] & bit(digit))) continue;
    const c = cells[cell];
    c.practiceStrikes = { ...c.practiceStrikes, [digit]: ++last };
  }
}

function restorePracticeMark(c: CellState, mask: number) {
  if (!c.practiceStrikes) return;
  const keep = { ...c.practiceStrikes };
  for (const digit of Object.keys(keep)) if (mask & bit(+digit)) delete keep[+digit];
  if (Object.keys(keep).length) c.practiceStrikes = keep;
  else delete c.practiceStrikes;
}

/** A jump backwards in Steps, or erasing one of the opening's entries,
 * can take the player behind the position the target was prepared for. */
function stillPrepared(info: GameInfo, before: Grid) {
  const opening = openingOf(info);
  return !!opening && opening.cells.every((c, i) =>
    c.value ? c.value === before.values[i] : !(c.excluded & before.cands[i]));
}

const findOf = (step: Find): Find => ({ placements: step.placements, eliminations: step.eliminations });

/** is everything `a` does among what `b` does: the same instance, met again with less left to do */
function within(a: Find, b: Find): boolean {
  const among = (all: CellDigit[]) => (x: CellDigit) => all.some((y) => y.cell === x.cell && y.digit === x.digit);
  if (a.eliminations.length) return a.eliminations.every(among(b.eliminations));
  return a.placements.length > 0 && a.placements.every(among(b.placements));
}

/** is the prepared step among the finds (the target's own move, the chain built, or a credit that came to it) */
const targetFound = (s: Pick<GameStore, 'practiceTarget' | 'practiceFinds'>): boolean =>
  !!s.practiceTarget && s.practiceFinds.some((f) => within(s.practiceTarget!, f));

/**
 * The instance a move's credit found, or null where the move belongs to
 * one found before. The move is one of a found instance's own (a
 * candidate it removes, a digit it places or leaves alone in its cell:
 * matchesTarget), so the same digit placed again after an Undo, and the
 * prepared step's move when its credit comes, add nothing. Else its
 * instance is the step of the technique on the solver's way to the move
 * (Credit.did) that makes the move, or the last of them where the move
 * only follows from one; the move alone where the worker told no step. An
 * instance whose removals are all a found one's is that one, seen again
 * with fewer left; one that is the prepared step's is kept as the
 * prepared step, whole, so its other removals add nothing later.
 */
function newFind(s: Pick<GameStore, 'practiceTarget' | 'practiceFinds'>, before: Grid, move: Move, did: Find[]): Find | null {
  const makes = (f: Find) => matchesTarget(f, before, move);
  if (s.practiceFinds.some(makes)) return null;
  const at = [{ cell: move.cell, digit: move.digit }];
  const own = did.find(makes) ?? did[did.length - 1] ?? (move.placed ? { placements: at, eliminations: [] } : { placements: [], eliminations: at });
  if (s.practiceFinds.some((f) => within(own, f))) return null;
  return s.practiceTarget && within(own, s.practiceTarget) ? findOf(s.practiceTarget) : findOf(own);
}

/** the game with one more find: the first says so (foundNotice, or the chain trainer's own words), a later one only counts */
function withFind(s: Pick<GameStore, 'info' | 'practiceFound' | 'practiceFinds'>, find: Find, notice = foundNotice(s.info!.practiceTech!)): Partial<GameStore> {
  // A slower proof can return last, after a second strike has been
  // credited with the same pattern's remaining removals. Keep it whole.
  if (find.eliminations.length > 1) {
    const earlier = s.practiceFinds.findIndex(f => f.eliminations.length > 0 &&
      f.eliminations.length < find.eliminations.length && within(f, find));
    if (earlier >= 0) {
      const practiceFinds = [...s.practiceFinds];
      practiceFinds[earlier] = find;
      return { practiceFinds };
    }
  }
  return { practiceFound: true, practiceFinds: [...s.practiceFinds, find], ...(s.practiceFound ? {} : { notice }) };
}

/**
 * The finds of a saved game (a save, a backup, a kept game). One from
 * before they were kept says only whether the technique was found: found,
 * it reads as one find, the prepared step's (the find made at once, and
 * the likeliest), so that step's other removals add nothing.
 */
export function findsOf(g: { practiceFound?: boolean; practiceFinds?: Find[]; practiceTarget?: Step | null }): Find[] {
  if (g.practiceFinds) return g.practiceFinds;
  if (!g.practiceFound) return [];
  return [g.practiceTarget ? findOf(g.practiceTarget) : { placements: [], eliminations: [] }];
}

/** snapshot of the running game, restored if custom entry is cancelled */
interface GameBackup {
  info: GameInfo | null;
  cells: CellState[];
  autoCandidates: boolean;
  elapsedBefore: number;
  won: boolean;
  /** the game as it was, help and the marks' meaning too: an assist pressed
   *  on the blank entry board must not reach it (absent in older saves) */
  assisted?: boolean;
  markContract?: MarkContract;
  /** a game solved, then put back in play (Undo, a Steps jump): its solve,
   *  so solved again it is still that solve (winClock), wherever it comes
   *  back from (Cancel, a link asking for it, the error screen's slot);
   *  and a practice's target. Absent in older saves */
  solved?: boolean;
  solvedMs?: number | null;
  solvedAssisted?: boolean | null;
  solvedAuto?: boolean | null;
  dailyKept?: boolean;
  /** the solution was handed over (untimed), and the solve recorded so
   *  (solvedUntimed). Absent in older saves: timed */
  untimed?: boolean;
  solvedUntimed?: boolean | null;
  practiceTarget?: Step | null;
  practiceFound?: boolean;
  /** each find of a practice (absent in older saves: findsOf) */
  practiceFinds?: Find[];
}

// Keep the original view and undo stacks only for the lifetime of this
// backup. A reload reads a new object and starts with an empty history.
// An armed digit or held modifier must never act on the other board.
const entryView = (s: GameStore) => ({
  history: s.history,
  future: s.future,
  paused: s.paused,
  mode: s.mode,
  activeColor: s.activeColor,
  multiSelect: s.multiSelect,
  selection: s.selection,
  hint: s.hint,
  hintWith: s.hintWith,
  hintAlso: s.hintAlso,
  hintStage: s.hintStage,
  walkIndex: s.walkIndex,
  errors: s.errors,
  proofs: s.proofs,
  revertIndex: s.revertIndex
});
const entryViews = new WeakMap<GameBackup, ReturnType<typeof entryView>>();

function backupForEntry(s: GameStore): GameBackup | null {
  // A second scan or Type it in keeps the game behind the first one.
  if (s.custom) return s.customBackup;
  const backup: GameBackup = {
    info: s.info,
    cells: cloneCells(s.cells),
    autoCandidates: s.autoCandidates,
    elapsedBefore: s.elapsedMs(),
    won: s.won,
    assisted: s.assisted,
    untimed: s.untimed,
    markContract: s.markContract,
    ...(s.solved ? { solved: true, solvedMs: s.solvedMs, solvedAssisted: s.solvedAssisted, solvedAuto: s.solvedAuto, solvedUntimed: s.solvedUntimed, dailyKept: s.dailyKept } : {}),
    practiceTarget: s.practiceTarget,
    practiceFound: s.practiceFound,
    practiceFinds: s.practiceFinds
  };
  entryViews.set(backup, entryView(s));
  return backup;
}

/**
 * The game under way that another opened over (one chosen in New, a daily,
 * a link, Import), kept so that it is never lost (docs/architecture.md, "A
 * game is never lost"): the board as a custom entry's backup keeps it, with
 * what else it needs to come back whole, and a puzzle being typed in with
 * the game it was opened over. One slot, saved with the game.
 */
export interface SetAside extends GameBackup {
  /** a puzzle being typed in, and the game Cancel brings back */
  custom?: boolean;
  customBackup?: GameBackup | null;
  /** the running game's tally (src/state/stats.ts), for its win screen */
  tally?: GameTally;
  /** the note that offers it back was put away; the game stays kept */
  hidden?: boolean;
}

/** of two games under way that want the one slot, the one that has it: the game that leaves the board, or the one that waits there already */
export type Keep = 'board' | 'slot';

/**
 * The question which of two games to keep (whichToKeep), while it stands:
 * the two, as they would be kept, and what hears the answer (null: nothing
 * opens). In memory only: both games are still where they were, on the
 * board and in the slot, so a reload that takes the question with it loses
 * nothing.
 */
export interface KeepAsk {
  board: SetAside;
  slot: SetAside;
  done: (keep: Keep | null) => void;
}

/** a game asked for, told among those kept by its info and whether it was solved */
type Match = (info: GameInfo, won: boolean) => boolean;

interface GameStore {
  info: GameInfo | null;
  cells: CellState[];
  /** true while the user is typing in a custom puzzle */
  custom: boolean;
  customBackup: GameBackup | null;
  /** the game under way another opened over (SetAside), offered back beside the board */
  setAside: SetAside | null;
  /** the question which of two games to keep, while it stands (whichToKeep): the clock stands still meanwhile. Never saved */
  keepAsk: KeepAsk | null;
  selection: number[];
  /** number-first entry: a digit pressed with nothing selected arms it;
   *  every cell and pencil mark of that digit lights up (a digit filter)
   *  and a tap on a cell enters it. While it is armed the number keys
   *  choose the armed digit (numberKey): the same digit again puts it
   *  down, whatever is selected, another arms that one. Escape, or a
   *  selection emptied, puts it down too. */
  armedDigit: number | null;
  /** an assist the keyboard asked for while the first-assist question is
   *  on: the control panel shows the question and runs it on yes */
  pendingAssist: string | null;
  mode: EntryMode;
  /** hold-modifier override (Shift = corner, Ctrl/Alt = centre, both =
   *  colour); null = use `mode`. Never persisted. */
  tempMode: EntryMode | null;
  activeColor: number;
  autoCandidates: boolean;
  history: Snapshot[];
  future: Snapshot[];
  startedAt: number;
  elapsedBefore: number;
  paused: boolean;
  won: boolean;
  /** the page is hidden (another app, the screen off, a tab behind
   *  others, a reload or the page closed): the clock stands still, and a
   *  game under way is paused as the Pause button pauses it, so it comes
   *  back behind the pause card (setAway). In memory only */
  away: boolean;
  /** the game's first move has been counted as a start (countFirstMove,
   *  below the store). In memory only, never saved: nothing is stored on
   *  the device for counting, and a game resumed from storage is taken as
   *  counted when its board shows a move (playedOn) */
  counted: boolean;
  /** the game has been solved: its solve is in the band record (practice
   *  aside), and was counted unless the device was left out (recordWin). Unlike won, Undo does not clear it, so a solve
   *  undone and solved again is the same solve, and the puzzle started
   *  again is a new game. Saved with the game, like won, for the player's
   *  own record; a save from before it existed has it when it was won */
  solved: boolean;
  /** the time the solve was recorded with (recordWin): the board solved
   *  again after an Undo or a Steps jump is the same solve, so its clock
   *  stops there again (winClock). Null before the solve; saved with the
   *  game, and a save from before it existed has it when it was won */
  solvedMs: number | null;
  /** whether help was used before the solve was recorded (recordWin): the
   *  board solved again is the same solve, so the win screen calls it what
   *  it was, whatever a Steps jump or a hint did since, and Send still
   *  sends it when it was unassisted (winClock). Null before the solve;
   *  saved with the game, and a save from before it existed has it when it
   *  was won, as the game's help flag then */
  solvedAssisted: boolean | null;
  /** whether auto candidates were on when the solve was recorded
   *  (recordWin): the win screen judges the solve's time against solvers
   *  of that kind, and a Steps jump since, which switches them on, does
   *  not change it. Null before the solve; saved with the game, and a save
   *  from before it existed has it when it was won, as the board's then */
  solvedAuto: boolean | null;
  /** this game's solve is the one its day keeps as its result
   *  (recordDaily): not so for a daily solved again. Saved with the game;
   *  absent in a save from before it existed */
  dailyKept?: boolean;
  /** true once any assist was used this game — hint, check, steps, scan,
   *  revert, auto candidates or fill. A solve is "clean" only while this
   *  stays false; swapping corner↔centre marks never sets it. Reset by
   *  restart/new, except on a daily or a door of the advent calendar,
   *  which keeps its help whatever starts it again (keepHelp). */
  assisted: boolean;
  /** true once the solution itself was handed over during play: the
   *  Steps dialog opened, a Steps jump, or a Check proof that played
   *  steps (src/state/timing.ts). The game still finishes, but its time
   *  counts for no record, challenge or time to beat. Undo never clears
   *  it; a solved board studied afterwards never sets it. Saved with the
   *  game; reset by restart/new */
  untimed: boolean;
  /** whether the solve was recorded untimed (recordWin): the board solved
   *  again after a Steps jump is still that solve (winClock). Null before
   *  the solve; a save from before it existed reads as timed */
  solvedUntimed: boolean | null;
  hint: Step | null;
  /** the settings the hint on screen was found under, taken when it
   *  appeared (below the store): what a report of it says, even if a
   *  setting changes while it is shown (src/ui/report.ts). `cands`, only
   *  for Check's proof: each cell's candidates where it was found, the
   *  digits alone less what the steps played to it removed, which the
   *  line under the hint reads in place of the board's (HintPanel.tsx);
   *  in memory only, never sent or kept */
  hintWith: { useUniqueness: boolean; techniques: HintTechniques; source: HintSource; markContract: MarkContract; cands?: number[] } | null;
  /** the step sudokUI's full engine takes here, one of its own techniques,
   *  beside a hint found HoDoKu's techniques first (`for`): the hint offers
   *  it ("sudokUI also sees a 3D Medusa here", HintPanel.tsx) once the hint
   *  is shown in full. Shown only while `for` is the hint on screen, so no
   *  action that clears the hint needs to clear it; in memory only */
  hintAlso: { for: Step; step: Step } | null;
  /** tech: the name only; full: the drawing and the explanation; walk: the
   *  drawing revealed one frame at a time (src/engine/hintFrames.ts) */
  hintStage: 'hidden' | 'tech' | 'full' | 'walk';
  /** the frame shown while walking */
  walkIndex: number;
  /** how manual pencil marks are to be read (see MarkContract); per game */
  markContract: MarkContract;
  /** the one-time contract question is being shown (set by requestHint) */
  contractPrompt: boolean;
  /** what raised it: a hint, Check, or auto candidates switched on goes on
   *  once it is answered; the ring around bivalue cells simply shows */
  contractFor: ContractAsker;
  errors: number[];
  /** why each wrong digit found by check() is wrong */
  proofs: Proof[];
  /** transient toast message */
  notice: string | null;
  /** a new number with every notice or let-go line set (noticeIds): the
   *  toast is said, and timed, anew for each, the same words again too
   *  (App.tsx). In memory only */
  noticeId: number;
  /** the game the one slot let go, named (fillSlot, letGoLine): said in the
   *  toast with the notice that comes with it, so it reaches a screen
   *  reader too. In memory only */
  letGo: string | null;
  /**
   * Multi-select (the Multi button, M): a tap adds a cell to the selection
   * or takes it out, a drag paints cells in or out, and the board keeps
   * every touch that starts on it, so a drag selects whichever way it goes
   * and the page scrolls from beside the board (Grid.tsx, styles.css).
   * Sticky until the button or Escape; not kept between sessions.
   */
  multiSelect: boolean;
  /** history index of the last error-free position, set by check() */
  revertIndex: number | null;
  /** practice: the step the puzzle was prepared for, one instance of the
   *  technique, and whether a move of the player's own needed the
   *  technique: what that step does, at once (matchesTarget), or any
   *  other instance, once the move's credit names the technique
   *  (practised; docs/technique-stats.md) */
  practiceTarget: Step | null;
  practiceFound: boolean;
  /** practice: every find of the game, each one instance of the
   *  technique by what it does; the bar counts them (App.tsx). Empty
   *  until the first, and kept wherever practiceFound is */
  practiceFinds: Find[];
  /** the chain trainer: the chain being built, or null when not building
   *  (src/engine/chainTrainer.ts); the board draws it through `hint` */
  chain: Chain | null;
  chainNote: string;
  /** a scanned photo being checked on the custom-entry board: the warped grid, and the cells the scanner doubted */
  scanPreview: string | null;
  scanDoubts: number[];
  /** candidates the chain should remove (practice), and whether the board marks where to go next */
  chainGoal: CellDigit[] | null;
  chainSuggest: boolean;
  /** the trainer switched auto candidates on, and Close switches them off
   *  again (startChain, endChain): each cell's exclusions from before it
   *  opened, and right after (the handover's strikes), against which Close
   *  reads what was struck while it was open. Null when auto was on
   *  already, or the player has switched it since, and whenever the
   *  trainer is closed. Each history step keeps it (Snapshot), and the
   *  save too, so a reload closes the trainer as Close does */
  chainHandover: ChainHandover | null;
  startGame: (puzzle: string, score: number, level: Level, practiceTech?: Tech | null, dailyKey?: string, generation?: GenerationTiming, chosen?: ChosenHow) => void;
  /**
   * A position pasted as text (src/content/textGrid.ts): the puzzle is its
   * givens, checked and rated as every import is; digits the text marks as
   * placed become entries, and its candidates the centre marks under the
   * exhaustive contract, so hints continue from them. One whose digits
   * solve the puzzle already is refused as solved. Rated off the main
   * thread (validatePuzzleOff); resolves to why the puzzle was refused,
   * null once it is on the board, or undefined where the request was no
   * longer current when its rating came (`still`, or the game on the board
   * or the play changed meanwhile: stillAsked), and nothing changed.
   */
  importText: (position: TextPosition, still?: () => boolean) => Promise<string | null | undefined>;
  /**
   * A puzzle from a link or a string (src/content/importLinks.ts), checked
   * and rated as every import is; when the site it came from is named, the
   * notice says so. The puzzle already under way goes on where it was
   * left, before anything is rated. Resolves as importText does.
   */
  importPuzzle: (puzzle: string, site?: string | null, still?: () => boolean) => Promise<string | null | undefined>;
  /** blank board the user types givens onto; the running game is backed up */
  startCustomEntry: () => void;
  cancelCustomEntry: () => void;
  /** validate + rate the entered givens (off the main thread) and start
   *  playing; resolves to an error message instead when the puzzle is not
   *  a proper sudoku, or undefined where the givens, the entry or `still`
   *  changed while it was rated, and nothing changed */
  finishCustomEntry: (still?: () => boolean) => Promise<string | null | undefined>;
  /** reset the current puzzle to its starting position, timer included */
  restart: () => void;
  /** puts away the note that the daily on the board is another day's, for this game (src/ui/App.tsx, PastDailyNote) */
  hidePastDaily: () => void;
  /** the game on the board keeps its difficulty secret from here on (GameInfo.secret): Surprise me's game, marked as it lands */
  keepSecret: () => void;
  /** "Hide difficulty while playing" switched off in Settings: the game's own mark goes with it, so its level and rating show */
  revealRating: () => void;
  /**
   * Opens a game over the board: `open` puts it there and says whether it
   * did. A game under way goes aside first, into the one slot (setAside).
   * Where the slot holds a game already, one of the two stays: the one the
   * player chose (`keep`, the answer to whichToKeep), or, where nobody was
   * asked, the one staying says. Returns what `open` returned.
   */
  openOver: (open: () => boolean, keep?: Keep) => boolean;
  /** the answer to the question which game to keep (keepAsk), null for Cancel: the clock runs on, and the way in that asked goes on or opens nothing */
  answerKeep: (keep: Keep | null) => void;
  /** Back to it: the set-aside game returns, and the game on the board takes its place in the slot if it is under way, its note shown, so either game is one tap away */
  backToSetAside: () => void;
  /**
   * The game asked for (a link to its puzzle, its daily) comes back where
   * it was left when it is kept: set aside (as Back to it), or behind a
   * puzzle being typed in, on the board or set aside (as Cancel would
   * bring it; the typed puzzle, with a digit on it, goes aside). `match`
   * sees each kept game's info and whether it was solved; true if one
   * came back. `keep` is the player's answer, as for openOver; with 'both'
   * (Back and Forward, src/ui/links.ts), a swap that would make the one
   * slot let a game go is not made: false.
   */
  resumeSetAside: (match: Match, keep?: Keep | 'both') => boolean;
  /** puts away the note that offers the set-aside game back; the game stays kept, and New still offers it */
  hideSetAside: () => void;
  select: (cells: number[], additive: boolean) => void;
  setMultiSelect: (on: boolean) => void;
  armDigit: (digit: number | null) => void;
  askAssist: (name: string | null) => void;
  selectAllOf: (digit: number) => void;
  setMode: (mode: EntryMode) => void;
  setTempMode: (mode: EntryMode | null) => void;
  setActiveColor: (c: number) => void;
  /** enter a digit in the current mode, or in the mode given (a held
   *  number key enters a corner mark); `via` says where the press came
   *  from, for what a press that enters nothing says (a key on screen
   *  when not given) */
  input: (digit: number, as?: EntryMode, via?: NumberPress) => void;
  /** a number key pressed, on screen or on the keyboard: while a digit is
   *  armed it chooses the armed digit and enters nothing; otherwise input */
  numberKey: (digit: number, via?: NumberPress) => void;
  erase: () => void;
  wipe: () => void;
  clearNotice: () => void;
  undo: () => void;
  redo: () => void;
  /** `layer`: where the candidates go when auto goes off and they are kept,
   *  when the player has just chosen it (the first auto-off prompt) */
  toggleAutoCandidates: (layer?: MarkLayer) => void;
  fillCandidates: () => void;
  convertMarks: () => void;
  /** every mark into one layer (Gather: Swap held, or Shift+S): the cells
   *  with marks in only the other layer move them across */
  gatherMarks: (into: MarkLayer) => void;
  requestHint: () => void;
  /** declare the marks' meaning without any follow-up action (Scan) */
  setMarkContract: (contract: 'exhaustive' | 'open') => void;
  /** the ring around cells with two candidates (settings.highlightBivalue,
   *  src/state/bivalue.ts): turned on over manual marks never declared, it
   *  asks the contract question once; over notes it says why nothing shows */
  setBivalueHighlight: (on: boolean) => void;
  /** the eye in the edit row, and E: "Hide marks" on or off (not on while the chain trainer is open) */
  toggleHideMarks: () => void;
  /** answer the contract question and continue with the pending hint */
  answerContract: (contract: 'exhaustive' | 'open') => void;
  /**
   * The board as a pencil-mark grid, for Position as text in the Share
   * dialog: each cell's list as the solver reads it (src/content/textGrid.ts
   * candidateLists), since the tools it goes into read every list as
   * complete. Null when the marks' meaning must be asked first (auto
   * candidates off, manual marks, the contract unknown): this raises the
   * question (contractFor 'text'), and the dialog copies the text once it
   * is answered
   */
  positionText: () => string | null;
  dismissContractPrompt: () => void;
  revealHint: () => void;
  /** start the walk, or move through it by a number of frames */
  walkHint: (delta?: number) => void;
  applyHint: () => void;
  dismissHint: () => void;
  check: () => void;
  /** restore a full shared position from an `#s=` link payload, a game
   *  under way set aside first (openOver): true, or why not (cut short; or
   *  corrupt, or its givens not a proper puzzle); undefined where the
   *  request was no longer current when its rating came (as importText) */
  loadPosition: (encoded: string, still?: () => boolean) => Promise<true | PositionRefusal | undefined>;
  /** the Steps dialog opened: assisted and, during play, untimed (timing.ts) */
  viewSolution: () => void;
  /** flag the game as assisted (e.g. the solution path was viewed) */
  markAssisted: () => void;
  /** Scan has listed the steps of this position, the first of them given: help to the player's own rating */
  scanned: (answer: Step | 'slip' | undefined) => void;
  /** display an arbitrary step as the current full hint (used by Scan) */
  showStep: (step: Step) => void;
  /** show the step the hint offers beside it (hintAlso) in its place, in full */
  showAlso: () => void;
  /** set the board to the position just before solve-path step `k` —
   *  study aid; marks the game assisted and turns auto candidates on */
  jumpToStep: (k: number) => void;
  /** jump back to the most recent error-free position (offered by check) */
  revertToValid: () => void;
  dismissRevert: () => void;
  /** show why wrong digit `k` of the last check is wrong: the wrong digits
   *  come off the board, the easier steps on the way are played, and the
   *  proving step is shown as a hint */
  showProof: (k: number) => void;
  startChain: (goal?: CellDigit[]) => void;
  /** put a scanned puzzle on the custom-entry board for checking */
  loadScan: (digits: number[], doubts: number[], preview: string) => void;
  chainToggleSuggest: () => void;
  endChain: () => void;
  /** add the tapped candidate to the chain, if it links */
  chainTap: (cell: number, digit: number) => void;
  /** a digit typed while the trainer is open: the selected cell's
   *  candidate, as a tap on it would be (the keyboard's way to build) */
  chainKey: (digit: number) => void;
  chainUndo: () => void;
  chainClear: () => void;
  /** remove what the chain proves false */
  chainApply: () => void;
  togglePause: () => void;
  /** the page hidden or shown again (App.tsx): the clock stops, and is
   *  saved as it stood, until the player can see the board again */
  setAway: (away: boolean) => void;
  elapsedMs: () => number;
}

function checkWin(cells: CellState[], solution: string): boolean {
  for (let i = 0; i < 81; i++) {
    if (cells[i].value !== Number(solution[i])) return false;
  }
  return true;
}

/** practice: the player's own move did what the target technique does */
export function foundNotice(tech: Tech): string {
  const t = translator();
  return t('You found the {name} 🎯', { name: t.tech(tech) });
}

/** a finished game goes into the band record; practice starts part-way
 *  through and compares with nothing, so it stays out. The solve is
 *  counted, practice too, with its kind and nothing that names the player
 *  (src/state/telemetry.ts). Once per game:
 *  a solve undone (Undo clears the win) and solved again, by the same
 *  digit or by Redo, is the same solve. A solved puzzle started again,
 *  by Restart or otherwise, even after its solve was undone, is a new
 *  game (startGame), and its solve counts again */
function recordWin(s: GameStore) {
  if (!s.info || s.solved) return;
  // Without Web Locks a second tab can have helped this daily while we
  // played. Count it before recording the solve, even with sending off.
  const counted = countedOf(s.info);
  const assisted = s.assisted || (!!counted && helpedOnDevice(counted.no));
  const ms = s.elapsedMs();
  // (a page left open overnight counts this solve under a name of today: history.ts)
  countHere();
  // Either a saved winning move or the solved flag is enough to keep
  // a reload from offering the last digit for a second record.
  const wonSaved = !useAppStatus.getState().boardSave;
  useGame.setState({ assisted, solved: true, solvedMs: ms, solvedAssisted: assisted, solvedAuto: s.autoCandidates, solvedUntimed: s.untimed });
  if (!wonSaved && useAppStatus.getState().boardSave) play.waitForWinSave();
  const { info } = s;
  const records = [
    // timed under the puzzle's level, the one every player sees (shownRating);
    // a completion always, a timed one only when its time counts (timing.ts)
    () => {
      const { level, dailyKey, adventDoor, puzzle } = info;
      if (!info.practiceTech) useStats.getState().recordSolve(level, ms, !assisted, dailyKey, isTimed(info, s.untimed), adventDoor ? undefined : puzzle);
    },
    () => useTelemetry.getState().track('completed', info.level, Math.floor(ms / 1000), kindOf(info), info.adventDoor, assisted, info.chosen),
    () => recordDaily(useGame.getState()),
    // and for the player's own rating (ratingHistory.ts), and the whole of their history (history.ts)
    () => noteSolved({ info, assisted, autoCandidates: s.autoCandidates, ms }),
    countHere
  ];
  // one that the browser has no room for stands on this page until it closes, and takes none of the others with it
  for (const record of records) {
    try {
      record();
    } catch {
      /* (the store has it: only its save did not fit) */
    }
  }
}

/**
 * A game whose time can go into everyone's times, a published daily or a
 * door of the advent calendar, as its results are kept (dailyStats.ts,
 * by number): the number, the day it is the game of (the daily's day, the
 * door's), and for a door its year and door. Null for any other game.
 */
export interface Counted {
  no: number;
  date: string;
  door?: { year: number; door: number };
}
export function countedOf(info: GameInfo | null | undefined): Counted | null {
  if (!info) return null;
  if (info.dailyNo && info.dailyKey) return { no: info.dailyNo, date: info.dailyKey };
  if (info.adventYear && info.adventDoor) {
    const door = { year: info.adventYear, door: info.adventDoor };
    return { no: adventNo(door.year, door.door), date: doorDate(door.year, door.door), door };
  }
  return null;
}

/**
 * Where a counted game's time stands on the player's today: `open`, it
 * can go in (a daily on its day and up to a week on, a door on its day and
 * up to a week late in its December); `soon`, its day is still to come
 * (a copy of tomorrow's daily, or of a door not yet open, the page already
 * held: from a build before the lock, or a clock that went back), so
 * nothing is sent until its day, by the button or the switch; `closed`,
 * too late for good.
 */
export function countedWhen(c: Counted, today = localDateKey()): 'open' | 'soon' | 'closed' {
  if (c.door) {
    if (doorState(c.door.year, c.door.door, today) === 'locked') return 'soon';
    return doorCounts(c.door.year, c.door.door, today) ? 'open' : 'closed';
  }
  if (dailyLocked(c.date, today)) return 'soon';
  return dailyClosed(c.no, today) ? 'closed' : 'open';
}

/** a counted game's time cannot go in on the player's today: too late, or its day still to come (countedWhen) */
export function countedClosed(c: Counted, today = localDateKey()): boolean {
  return countedWhen(c, today) !== 'open';
}

/**
 * The result of a solved published daily, exactly what the win screen's
 * "Send my time and compare" sends (src/state/dailyStats.ts): the day's
 * number, the finished grid, the time in whole seconds, the hints taken
 * and whether the solve was unassisted. Null for any other game.
 */
export function dailyResultOf(s: Pick<GameStore, 'info' | 'cells' | 'assisted' | 'elapsedMs'>): DailyResult | null {
  // a door of the advent calendar sends its time the same way, under its own number
  const counted = countedOf(s.info);
  if (!counted) return null;
  return {
    no: counted.no,
    grid: s.cells.map((c) => c.value).join(''),
    seconds: Math.floor(s.elapsedMs() / 1000),
    // an unassisted solve took no hint (the server refuses one that says
    // it did): a hint used on the board since it was solved is none of it
    hints: s.assisted ? Object.values(useStats.getState().game.hinted).reduce((sum, n) => sum + (n ?? 0), 0) : 0,
    unassisted: !s.assisted
  };
}

/**
 * The result of a daily's kept solve (dailyStats, played): what Send sends
 * from the win screen of a later solve of that day when the kept one is
 * unassisted and its time never went in, so a replay cannot shut that time
 * out. The finished grid is the solution, and an unassisted solve took no
 * hint. Null for a kept solve that had help, which never goes in.
 */
export function keptResultOf(no: number, kept: PlayedDaily, solution: string): DailyResult | null {
  if (kept.assisted) return null;
  return { no, grid: solution, seconds: kept.seconds, hints: 0, unassisted: true };
}

/**
 * A solved published daily is kept on the device for its share line, and,
 * when the player has switched on sending daily times automatically
 * (Settings, offered on the win screen after a first send), its time goes
 * in by itself: the same request the button makes, once per solve, and
 * only for an unassisted solve of a day the server still takes times for,
 * whose day has come (a copy of a day still to come waits: countedWhen),
 * whose time has not gone in before. With the switch off, nothing is sent
 * until the player taps the button.
 *
 * A daily solved again (Restart, or the day chosen anew) is a new game for
 * the band record, but the day's result stays the first solve, as the
 * server keeps the first time it takes: the replay is not kept, its own
 * time is never sent, and its win screen says which solve stands
 * (VictoryDialog). If the first one's time never went in, the replay's
 * win screen offers to send it, and the switch sends it by itself after
 * an unassisted replay, as the button would (keptResultOf). A first solve
 * with help stands too, and nothing is ever sent for its day: a daily
 * keeps its help (keepHelp, below the store), so a replay of it has help
 * from its first move.
 *
 * One that came solved with a copy the player brought in (history.ts,
 * stops) is a second solve of theirs, though the first here: no time of it
 * goes in, and its share line is the puzzle's, without a result.
 */
function recordDaily(s: GameStore) {
  const result = dailyResultOf(s);
  const counted = countedOf(s.info);
  if (!result || !counted || !s.info) return;
  const daily = useDailyStats.getState();
  const kept = daily.played[result.no];
  // the day's first solve on this device, whatever came after it
  const stands = !kept;
  const stopped = isStopped(result.no);
  // the win screen says which solve stands by this (VictoryDialog)
  useGame.setState({ dailyKept: stands });
  // and, of a solve with help, that a daily keeps it: nothing needs to
  // say so again when the day is next opened (withHelp)
  if (s.assisted) daily.noteHelp(result.no, true);
  if (stands) daily.recordPlayed(result.no, { date: counted.date, level: s.info.level, score: s.info.score, seconds: result.seconds, assisted: s.assisted, ...(s.untimed || stopped ? { untimed: true } : {}) });
  // the switch is the player's word for daily times: a door's goes only
  // when the player taps Send on its win screen
  if (counted.door) return;
  // (nor a day still to come: its time waits for its day, countedWhen)
  if (!useSettings.getState().autoSendDaily || !result.unassisted || stopped || countedClosed(counted)) return;
  if (daily.submitted[result.no] !== undefined || daily.pending[result.no] || daily.inFlight[result.no]) return;
  const send = stands ? result : keptResultOf(result.no, kept, s.info.solution);
  if (send) void daily.submit({ ...send, auto: true });
}

/**
 * Auto candidates going on (toggleAutoCandidates, the chain trainer): each
 * cell's candidate list (candidateList) becomes its exclusions, the digits
 * the list leaves out struck, so the auto view shows the list, digits put
 * back by hand included; a cell without one keeps its exclusions (applied
 * eliminations). Returns the notice saying what was kept and dropped, or
 * null when nothing was.
 */
function autoOn(cells: CellState[], contract: MarkContract): string | null {
  const canon = engineGrid(cells, false);
  let adopted = 0;
  let dropped = 0;
  for (let i = 0; i < 81; i++) {
    const c = cells[i];
    if (c.given || c.value) continue;
    const list = candidateList(c, contract);
    if (!list) continue;
    const missing = canon.cands[i] & ~list;
    c.excluded = missing;
    if (missing) adopted++;
    if (list & ~canon.cands[i]) dropped++;
  }
  const t = translator();
  const vars = { n: adopted, m: dropped };
  if (adopted && dropped) {
    return adopted > 1
      ? t(
          dropped > 1
            ? 'Auto candidates on: kept your eliminations in {n} cells, dropped impossible marks in {m} cells'
            : 'Auto candidates on: kept your eliminations in {n} cells, dropped impossible marks in {m} cell',
          vars
        )
      : t(
          dropped > 1
            ? 'Auto candidates on: kept your eliminations in {n} cell, dropped impossible marks in {m} cells'
            : 'Auto candidates on: kept your eliminations in {n} cell, dropped impossible marks in {m} cell',
          vars
        );
  }
  if (adopted) return t(adopted > 1 ? 'Auto candidates on: kept your eliminations in {n} cells' : 'Auto candidates on: kept your eliminations in {n} cell', vars);
  if (dropped) return t(dropped > 1 ? 'Auto candidates on: dropped impossible marks in {m} cells' : 'Auto candidates on: dropped impossible marks in {m} cell', vars);
  return null;
}

/** the step of the undo history that the latest notice came with, if it came with one (noticeIds); in this page's memory only */
let toldOf: Snapshot | undefined;

/**
 * The store's set, every notice or let-go line it sets numbered anew
 * (noticeId), so the toast is said and timed again when the same words
 * come again (two presses of Back to it in a row). A notice set in the
 * same change as a step of the undo history tells of that step (marks
 * filled, auto candidates off, a jump in Steps), so Undo of the step takes
 * it away; but a practice's first find stands, whatever is undone, and so
 * do its words.
 */
function noticeIds<S extends (partial: never, replace?: never) => void>(set: S, get: () => GameStore): S {
  return ((partial: Partial<GameStore> | ((s: GameStore) => Partial<GameStore>), replace?: boolean) => {
    const p = typeof partial === 'function' ? partial(get()) : partial;
    if (p?.notice) toldOf = p.practiceFound && !get().practiceFound ? undefined : p.history?.[p.history.length - 1];
    (set as unknown as (p: Partial<GameStore>, r?: boolean) => void)(p && (p.notice || p.letGo) ? { ...p, noticeId: get().noticeId + 1 } : p, replace);
  }) as unknown as S;
}

/** the game is behind the pause card: paused, and not won (a win's own pause is no pause card) */
const resting = (s: { paused: boolean; won: boolean }) => s.paused && !s.won;

export const useGame = create<GameStore>()(
  persist(
    (rawSet, get, api) => {
      // every notice numbered anew (noticeIds), set from inside or outside
      const set = noticeIds(rawSet, get);
      api.setState = noticeIds(api.setState, get);
      return {
      info: null,
      cells: Array.from({ length: 81 }, emptyCell),
      custom: false,
      customBackup: null as GameBackup | null,
      setAside: null as SetAside | null,
      keepAsk: null as KeepAsk | null,
      selection: [],
      armedDigit: null,
      pendingAssist: null,
      mode: 'digit' as EntryMode,
      tempMode: null,
      activeColor: 0,
      autoCandidates: false,
      history: [],
      future: [],
      startedAt: Date.now(),
      elapsedBefore: 0,
      paused: false,
      won: false,
      away: false,
      counted: false,
      solved: false,
      solvedMs: null,
      solvedAssisted: null,
      solvedAuto: null,
      solvedUntimed: null,
      assisted: false,
      untimed: false,
      hint: null,
      hintWith: null,
      hintAlso: null,
      hintStage: 'hidden' as const,
      walkIndex: 0,
      markContract: 'unknown' as MarkContract,
      contractPrompt: false,
      contractFor: 'hint' as const,
      errors: [],
      proofs: [],
      notice: null,
      noticeId: 0,
      letGo: null,
      multiSelect: false,
      revertIndex: null as number | null,
      practiceTarget: null,
      practiceFound: false,
      practiceFinds: [],
      chain: null,
      chainNote: '',
      scanPreview: null,
      scanDoubts: [],
      chainGoal: null,
      chainSuggest: false,
      chainHandover: null,
      startGame: (puzzle, score, level, practiceTech = null, dailyKey, generation, chosen) => {
        // a puzzle string may write its empty cells as zeros; the app
        // writes dots, everywhere, so the same puzzle always compares equal
        puzzle = puzzle.replace(/0/g, '.');
        const g = parseGrid(puzzle);
        if (!g) return;
        const solved = solve(g);
        if (!solved) return;
        const cells = Array.from({ length: 81 }, (_, i) => {
          const cell = emptyCell();
          const ch = puzzle[i];
          if (ch !== '.' && ch !== '0') {
            cell.given = true;
            cell.value = Number(ch);
          }
          return cell;
        });
        // practice mode: fast-forward to the position where the target
        // technique is the next step (unless the user prefers playing from
        // the very start — see Settings)
        const fastForward = practiceTech && useSettings.getState().practiceFastForward;
        let practiceTarget: Step | null = null;
        if (fastForward) {
          const eg = engineGrid(cells);
          for (let guard = 0; guard < 200; guard++) {
            const step = findNextStep(eg);
            if (step?.tech === practiceTech) practiceTarget = step;
            if (!step || step.tech === practiceTech) break;
            applyStep(eg, step);
            for (const { cell, digit } of step.eliminations) {
              cells[cell].excluded |= bit(digit);
            }
            for (const { cell, digit } of step.placements) {
              cells[cell].value = digit;
            }
          }
        } else if (practiceTech) {
          // played from the start: the target is where the technique first
          // appears on the solver's path
          practiceTarget = solvePath(puzzle).find((step) => step.tech === practiceTech) ?? null;
        }
        // the start is counted at the game's first move, not here: a game
        // the app opens by itself, or a link nobody plays, is no game
        // begun (countFirstMove, below the store). Starting the puzzle
        // under way again, by Restart or by choosing it anew, before it
        // was ever solved, is the same game, so its start stays counted;
        // playing a solved puzzle again, even one whose solve was undone,
        // is a new one
        const prev = get();
        const same = practiceTech === (prev.info?.practiceTech ?? null) && prev.info?.puzzle === puzzle && !prev.won && !prev.solved;
        set({
          info: {
            puzzle,
            solution: gridToString(solved),
            score,
            level,
            practiceTech,
            ...(dailyKey ? { dailyKey } : {}),
            ...(generation && useSettings.getState().developerMode ? { generation } : {}),
            ...(chosen ? { chosen } : {}),
            // the app's own digits, strikes and candidates are not the
            // player's work: only what differs from them is (workOf)
            ...(fastForward ? { opening: encodePosition(cells, true) } : {})
          },
          practiceTarget,
          practiceFound: false,
          practiceFinds: [],
          proofs: [],
          revertIndex: null,
          custom: false,
          customBackup: null,
          // a toast standing over the game before (a notice, a game let go)
          // is no word about this one: what opens it says its own after
          notice: null,
          letGo: null,
          cells,
          selection: [],
          armedDigit: null,
          history: [],
          future: [],
          startedAt: Date.now(),
          elapsedBefore: 0,
          paused: false,
          won: false,
          counted: same && prev.counted,
          solved: false,
          solvedMs: null,
          solvedAssisted: null,
          solvedAuto: null,
          solvedUntimed: null,
          dailyKept: false,
          // fast-forwarded practice switches auto candidates on for you,
          // which under the house rules already counts as assistance. (A
          // daily helped before has its help again as soon as its number
          // is on it: keepHelp)
          assisted: !!fastForward,
          // a fresh game's time counts, whatever the last one's did
          untimed: false,
          hint: null,
          hintStage: 'hidden',
          // a fresh game means fresh marks — the contract question is asked
          // anew the first time assistance meets manual marks
          markContract: 'unknown',
          contractPrompt: false,
          // nor does a question about the game before wait over this one
          pendingAssist: null,
          errors: [],
          // the chain trainer belongs to the puzzle it was opened on: its
          // goal and its taps mean nothing on another (or on this one
          // started again). The board marking the way stays the player's
          // preference, as Close keeps it
          chain: null,
          chainNote: '',
          chainGoal: null,
          chainHandover: null,
          // Every new game starts with auto candidates OFF, even when the
          // previous game had them on: assists are chosen per game, and a
          // sticky auto would silently cost the clean badge (and give daily
          // players an unequal start). Fast-forwarded practice is the
          // exception; there the candidate state must be visible to spot
          // the pattern, and the game is already marked assisted above.
          autoCandidates: !!fastForward
        });
        // the game's own tally starts with it (stats.ts)
        useStats.getState().newGame();
      },

      restart: () => {
        const s = get();
        // a puzzle being typed in starts again from an empty board; the
        // game it was opened over stays, for Cancel
        if (s.custom) {
          const t = translator();
          set({
            cells: Array.from({ length: 81 }, emptyCell),
            selection: [],
            armedDigit: null,
            history: [],
            future: [],
            scanDoubts: [],
            errors: [],
            notice: t('Board cleared')
          });
          return;
        }
        if (!s.info) return;
        const { challenge, dailyNo, fromLink, pastDailyHidden, adventYear, adventDoor, secret, chosen } = s.info;
        get().startGame(s.info.puzzle, s.info.score, s.info.level, s.info.practiceTech, s.info.dailyKey, s.info.generation, chosen);
        const t = translator();
        // a challenger's time (a share link's ?vs=) is still the one to
        // beat, a published daily is still that daily (with the help it
        // had: keepHelp), and a puzzle from a shared link is still from it;
        // the same game, so a note put away stays away
        set((g) => ({
          info: g.info
            ? {
                ...g.info,
                ...(challenge ? { challenge } : {}),
                ...(dailyNo ? { dailyNo } : {}),
                ...(adventYear && adventDoor ? { adventYear, adventDoor } : {}),
                ...(fromLink ? { fromLink } : {}),
                ...(pastDailyHidden ? { pastDailyHidden } : {}),
                // and a level kept secret is still secret
                ...(secret ? { secret } : {})
              }
            : g.info,
          notice: t('Puzzle restarted')
        }));
      },

      hidePastDaily: () => set((s) => (s.info ? { info: { ...s.info, pastDailyHidden: true } } : {})),

      keepSecret: () => set((s) => (s.info && !s.info.secret ? { info: { ...s.info, secret: true } } : {})),

      revealRating: () =>
        set((s) => {
          if (!s.info?.secret) return {};
          const { secret: _gone, ...info } = s.info;
          return { info };
        }),

      openOver: (open, keep) => {
        const { board } = rivals(get());
        const opened = open();
        if (!opened) return false;
        fillSlot(board, get().setAside, keep);
        return true;
      },

      answerKeep: (keep) => {
        const asked = get().keepAsk;
        if (!asked) return;
        // the clock goes on from where the question stopped it
        set({ keepAsk: null, startedAt: Date.now() });
        asked.done(keep);
      },

      backToSetAside: () => {
        const s = get();
        const back = s.setAside;
        if (!back) return;
        // the game on the board goes aside in its place, and the note
        // offers it back: either game is one tap away
        const kept = leaving(s);
        useStats.getState().setGame(back.tally ?? emptyTally());
        set({ ...boardOf(back), setAside: kept });
      },

      resumeSetAside: (match, keep) => {
        const back = get().setAside;
        const { held, board, slot } = rivals(get(), match);
        if (!held) return false;
        if (keep === 'both') {
          if (board && slot) return false;
          keep = undefined;
        }
        if (held === 'slot') {
          get().backToSetAside();
          return true;
        }
        if (held === 'behind') get().cancelCustomEntry();
        else {
          useStats.getState().setGame(back!.tally ?? emptyTally());
          set(boardOf(back!.customBackup!));
        }
        fillSlot(board, slot, keep);
        return true;
      },

      hideSetAside: () => set((s) => (s.setAside ? { setAside: { ...s.setAside, hidden: true } } : {})),

      startCustomEntry: () => {
        // the chain trainer closes first, as Close closes it: a tap on the
        // entry board selects a cell for a given, and the game comes back
        // on Cancel as the trainer would have left it
        if (get().chain) get().endChain();
        const s = get();
        set({
          ...freshSession(),
          customBackup: backupForEntry(s),
          custom: true,
          info: null,
          cells: Array.from({ length: 81 }, emptyCell),
          // a photo read over digits already typed takes their place, and Undo brings them back
          history: s.custom && s.cells.some((c) => c.value) ? [...s.history, snap(s)] : [],
          startedAt: Date.now(),
          elapsedBefore: 0,
          paused: false,
          won: false,
          autoCandidates: false,
          mode: 'digit',
          tempMode: null
        });
      },

      loadScan: (digits, doubts, preview) => {
        get().startCustomEntry();
        const cells = Array.from({ length: 81 }, (_, i) => {
          const cell = emptyCell();
          cell.value = digits[i] ?? 0;
          // the scanner's doubts are shaded, for the eye to settle
          if (doubts.includes(i)) cell.colors = [0];
          return cell;
        });
        const found = digits.filter(Boolean).length;
        const t = translator();
        // the button the custom-entry board shows, by its own label
        const vars = { n: found, doubts: doubts.length, button: t('Check & play') };
        set({
          cells,
          scanPreview: preview,
          scanDoubts: doubts,
          notice: doubts.length
            ? t(
                found === 1
                  ? 'Read {n} digit from the photo, unsure about {doubts}. Compare with the preview, fix anything wrong, then press {button}'
                  : 'Read {n} digits from the photo, unsure about {doubts}. Compare with the preview, fix anything wrong, then press {button}',
                vars
              )
            : t(
                found === 1
                  ? 'Read {n} digit from the photo. Compare with the preview, fix anything wrong, then press {button}'
                  : 'Read {n} digits from the photo. Compare with the preview, fix anything wrong, then press {button}',
                vars
              )
        });
      },

      cancelCustomEntry: () => {
        if (!get().custom) return;
        const b = get().customBackup;
        set({
          ...freshSession(),
          custom: false,
          customBackup: null,
          info: b?.info ?? null,
          cells: b?.cells ?? Array.from({ length: 81 }, emptyCell),
          autoCandidates: b?.autoCandidates ?? false,
          elapsedBefore: b?.elapsedBefore ?? 0,
          startedAt: Date.now(),
          won: b?.won ?? false,
          paused: b?.won ?? false,
          // the game as it was: nothing pressed while the puzzle was typed
          // in reaches it (a save from before these were kept leaves them)
          ...(b?.assisted !== undefined ? { assisted: b.assisted } : {}),
          ...(b ? { untimed: !!b.untimed } : {}),
          ...(b?.markContract !== undefined ? { markContract: b.markContract } : {}),
          // its solve, if it was solved, and its practice target
          ...(b?.solved !== undefined
            ? {
                solved: b.solved,
                solvedMs: b.solvedMs ?? null,
                solvedAssisted: b.solvedAssisted ?? null,
                solvedAuto: b.solvedAuto ?? null,
                solvedUntimed: b.solvedUntimed ?? (b.solved ? !!b.untimed : null),
                dailyKept: b.dailyKept
              }
            : {}),
          ...(b && 'practiceTarget' in b ? { practiceTarget: b.practiceTarget ?? null, practiceFound: !!b.practiceFound, practiceFinds: findsOf(b) } : {}),
          mode: 'digit',
          tempMode: null,
          ...(b && entryViews.get(b))
        });
        // the game back on the board may have been played on while the
        // device was left out, and the switch gone off since: it is begun
        countStart();
      },

      finishCustomEntry: async (still = () => true) => {
        if (!get().custom) return undefined;
        const { cells } = get();
        const puzzle = cells.map((c) => (c.value ? String(c.value) : '.')).join('');
        // An edit replaces the cells. So do Clear and a second scan,
        // even when they lead back to exactly the same givens.
        const sameEntry = () => get().custom && get().cells === cells;
        // the game the puzzle was typed over, if under way, is never lost
        // silently: it goes into the slot as a link would put it there
        // (openOver), its tally with it; typed in again, its own puzzle
        // brings it back where it was left, as its link would. Looked at
        // before the puzzle is rated, which a game brought back needs not,
        // and again once it is, as the wait may have changed the slot
        const resumed = () => {
          const s = get();
          const behind = s.customBackup;
          const kept = behind?.info && underWay({ ...behind, custom: false }) ? behind : null;
          if (kept && kept.info!.puzzle === puzzle && !kept.info!.dailyKey && !kept.info!.adventDoor && !kept.info!.practiceTech) {
            get().cancelCustomEntry();
            set({ notice: whereLeft() });
            return true;
          }
          // the puzzle of the game in the slot, typed in: that game comes
          // back where it was left, as Import of it brings it, and the game
          // the entry was opened over takes the slot in its place, so
          // nothing is let go (the typed givens are that game's own)
          const aside = s.setAside;
          if (aside?.info && !aside.custom && !aside.won && aside.info.puzzle === puzzle && !aside.info.dailyKey && !aside.info.adventDoor && !aside.info.practiceTech) {
            get().cancelCustomEntry();
            get().backToSetAside();
            set({ notice: whereLeft() });
            return true;
          }
          return false;
        };
        // A resume is the latest request too, even if it skips the worker.
        const asked = stillAsked(get, still);
        if (resumed()) return null;
        const v = await validatePuzzleOff(puzzle);
        // the givens typed on since, the entry left, or another game on
        if (!asked() || !sameEntry()) return undefined;
        if (!v.ok) return v.reason;
        if (resumed()) return null;
        const t = translator();
        const behind = get().customBackup;
        const kept = behind?.info && underWay({ ...behind, custom: false }) ? { ...behind, tally: useStats.getState().game } : null;
        // that game and the one in the slot both hold real work: the player
        // says which stays, and until then, or on Cancel, the entry stands
        // as it is
        const question = askWhich(kept, get().setAside);
        const keep = question && (await question);
        if (keep === null || (question && (!play.acts() || !sameEntry()))) return undefined;
        set({ custom: false, customBackup: null, scanPreview: null, scanDoubts: [] });
        get().startGame(puzzle, v.score, v.level, null, undefined, undefined, 'own');
        set({
          notice: ratingHiddenNow()
            ? t('Puzzle checked. It has a unique solution')
            : t('Puzzle checked: unique solution, HoDoKu rating {score} ({level})', { score: v.score, level: t.level(v.level) })
        });
        fillSlot(kept, get().setAside, keep);
        return null;
      },

      select: (cells, additive) =>
        set((s) => ({
          selection: additive
            ? [...new Set([...s.selection, ...cells])]
            : cells,
          // clearing the selection (Escape, a tap on empty space) also
          // puts down an armed digit
          armedDigit: cells.length === 0 && !additive ? null : s.armedDigit,
          hint: s.hint,
          errors: s.errors,
          // Multi's own notice says to tap cells: at the first one tapped it
          // has been read, and goes, so it stands over the board or the
          // switch's count no longer than that (a short phone has no free
          // place for it: src/ui/toastPlace.ts)
          ...(s.multiSelect && cells.length > 0 && s.notice !== null && s.notice === translator()(MULTI_ON) ? { notice: null } : {})
        })),

      // the toast says what the mode does, since the button alone cannot;
      // the selection stays, so a digit can go into it after the mode is off
      setMultiSelect: (on) =>
        set((s) => {
          if (s.multiSelect === on) return {};
          const t = translator();
          return {
            multiSelect: on,
            notice: on ? t(MULTI_ON) : t('Multi-select off')
          };
        }),

      armDigit: (digit) => set({ armedDigit: digit }),

      askAssist: (name) => set({ pendingAssist: name }),

      selectAllOf: (digit) =>
        set((s) => ({
          selection: s.cells
            .map((c, i) => (c.value === digit ? i : -1))
            .filter((i) => i >= 0)
        })),

      // paused, the pause card covers the board and the controls rest
      // behind it (App.tsx): the mode, hints, Check, the candidates, the
      // chain trainer and Steps change nothing until the game resumes, as
      // input and Undo do not (resting)
      setMode: (mode) => {
        if (!resting(get())) set({ mode });
      },
      setTempMode: (tempMode) =>
        set((s) => (s.tempMode === tempMode ? {} : { tempMode })),
      setActiveColor: (activeColor) => {
        if (!resting(get())) set({ activeColor, mode: 'color' });
      },

      // While a digit is armed, the number keys choose the armed digit:
      // the armed one again puts it down and another arms that one, with
      // or without a selection, and nothing goes into the cells, which take
      // the armed digit from a tap (Grid.tsx). A tap on a cell selects it,
      // so a key that entered into the selection here could never put the
      // digit down again on a phone, which has no Escape: every tap on the
      // armed key would toggle the digit in the cell, a hold would put a
      // corner mark in, and a tap on the cell enters the digit rather than
      // letting go of it (the owner's report of 4 November 2026)
      numberKey: (digit, via) => {
        const s = get();
        if (s.won || s.paused) return;
        if (s.chain && (s.tempMode ?? s.mode) !== 'color') return s.chainKey(digit);
        if (s.armedDigit !== null) {
          set({ armedDigit: s.armedDigit === digit ? null : digit });
          return;
        }
        get().input(digit, undefined, via);
      },

      input: (digit, as, via) => {
        const s = get();
        if (s.won || s.paused) return;
        const mode = as ?? s.tempMode ?? s.mode;
        // nothing selected: the digit is armed (number-first), or put down
        // again if it was the armed one
        if (s.selection.length === 0) {
          set({ armedDigit: s.armedDigit === digit ? null : digit });
          return;
        }
        const targets = s.selection.filter((i) => !s.cells[i].given || mode === 'color');
        if (!targets.length) return;
        const cells = cloneCells(s.cells);
        const history = [...s.history, snap(s)];
        let changed = false;
        // the player's own moves, credited after the board is updated: the
        // position before them, the correct ones, the wrong ones
        const before = s.info ? contractGrid(s.cells, s.autoCandidates, s.markContract) : null;
        const moves: Move[] = [];
        let wrong = 0;
        const sol = s.info?.solution ?? '';

        if (mode === 'digit') {
          const editable = targets.filter((i) => !cells[i].given);
          const allSet = editable.length > 0 && editable.every((i) => cells[i].value === digit);
          // one digit into two selected cells that share a row, column or
          // box (those holding it already counted) can never be right: it
          // is most likely a hold for a corner mark let go a moment too
          // soon, so nothing goes in, no mistake is counted and no move
          // made, and the notice says how a corner mark is made. The
          // press is never turned into a corner mark itself, or Digit mode
          // would come to feel like Corner mode (the owner's choice, 11
          // December 2026). Taking the digit off, from cells that all
          // hold it, and cells that share nothing (Multi) are as ever.
          // With Auto candidates on, the hold strikes the candidate out
          if (!allSet && editable.some((a, k) => editable.some((b, j) => j > k && sees(a, b)))) {
            const keys = via === 'keyboard';
            const told = s.autoCandidates
              ? keys ? SHARED_UNIT_KEYS_AUTO : SHARED_UNIT_HOLD_AUTO
              : keys ? SHARED_UNIT_KEYS : SHARED_UNIT_HOLD;
            set({ notice: translator()(told) });
            return;
          }
          for (const i of editable) {
            if (allSet) {
              // the digit again takes it off, and gives back what it took
              giveBack(cells, i);
              changed = true;
            } else {
              if (cells[i].value === digit) continue;
              if (sol) {
                if (Number(sol[i]) === digit) moves.push({ cell: i, digit, placed: true });
                else wrong++;
              }
              // the cell's marks and this digit from its peers' marks go, and
              // come back if the digit does (typed over, erased, or the same
              // digit again)
              placeDigit(cells, i, digit);
              changed = true;
            }
            // with auto off a strike under a digit would be hidden once the
            // digit goes: a digit typed or taken off clears the cell's
            if (!s.autoCandidates) cells[i].excluded = 0;
          }
        } else if (mode === 'corner' || mode === 'center') {
          const editable = targets.filter((i) => !cells[i].given && !cells[i].value);
          if (s.autoCandidates) {
            // auto mode: pencil input strikes a candidate through (exclusion),
            // pressing again restores it
            const eg = engineGrid(cells);
            const relevant = editable.filter(
              (i) => eg.cands[i] & bit(digit) || cells[i].excluded & bit(digit)
            );
            const allExcluded =
              relevant.length > 0 &&
              relevant.every((i) => cells[i].excluded & bit(digit));
            for (const i of relevant) {
              if (allExcluded) {
                cells[i].excluded &= ~bit(digit);
                restorePracticeMark(cells[i], bit(digit));
              }
              else {
                cells[i].excluded |= bit(digit);
                // a candidate struck out is a move: a removal, or a mistake
                if (sol && cells[i].excluded !== s.cells[i].excluded) {
                  if (Number(sol[i]) === digit) wrong++;
                  else moves.push({ cell: i, digit, placed: false });
                }
              }
              changed = true;
            }
          } else {
            const key = mode;
            const allHave =
              editable.length > 0 && editable.every((i) => cells[i][key] & bit(digit));
            for (const i of editable) {
              if (allHave) {
                cells[i][key] &= ~bit(digit);
                // under the exhaustive contract a mark taken away is a
                // candidate removed; otherwise marks are notes
                if (sol && s.markContract === 'exhaustive' && !((cells[i].corner | cells[i].center) & bit(digit))) {
                  if (Number(sol[i]) === digit) wrong++;
                  else moves.push({ cell: i, digit, placed: false });
                }
              } else {
                cells[i][key] |= bit(digit);
                // a digit written by hand is on the board now: an earlier
                // elimination of it, which the board no longer shows, must
                // not steer a hint
                cells[i].excluded &= ~bit(digit);
                restorePracticeMark(cells[i], bit(digit));
              }
              changed = true;
            }
          }
        } else if (mode === 'color') {
          const colorIdx = digit - 1;
          const allHave = targets.every((i) => cells[i].colors.includes(colorIdx));
          for (const i of targets) {
            if (allHave) cells[i].colors = cells[i].colors.filter((c) => c !== colorIdx);
            else if (!cells[i].colors.includes(colorIdx)) cells[i].colors.push(colorIdx);
            changed = true;
          }
        }
        if (!changed) return;
        if (s.info?.practiceTech && !s.solved && before) practiceStrikes(cells, before, moves);
        // a mark written, or a candidate struck or given back, is seen: Hide marks goes off
        if (mode === 'corner' || mode === 'center') showMarks();
        const won = s.info ? checkWin(cells, s.info.solution) : false;
        // the last empty cell filled, and no win: a full grid that is not
        // the solution always repeats a digit somewhere. Show conflicts has
        // it in red; with that off nothing else would say why no win comes
        const fullButWrong =
          !!s.info && !won && !useSettings.getState().showConflicts && cells.every((c) => c.value) && !s.cells.every((c) => c.value);
        // practice: did one of these moves do what the target does? Not
        // on a board solved before: the solve keeps the verdict it was
        // made with, as its tally and its time do. A move that needs the
        // technique by another instance is found when its credit comes
        // back (credit, below). The prepared step is one find however
        // many of its moves are played, and whichever came first
        const found =
          !s.solved &&
          // From scratch the target is a prediction of a future step.
          // Only credit from the actual position can establish that find.
          !!s.info?.opening &&
          !!s.practiceTarget &&
          !targetFound(s) &&
          !!before &&
          moves.some(m => (before.cands[m.cell] & bit(m.digit)) && matchesTarget(s.practiceTarget!, before, m) &&
            (TECHS[s.practiceTarget!.tech].category !== 'Singles' ||
              (m.placed && singleAt(before, m.cell, m.digit)?.tech === s.practiceTarget!.tech))) &&
          stillPrepared(s.info, before);
        set({
          cells,
          history,
          future: [],
          won,
          ...afterEdit(s, cells),
          errors: [],
          ...(fullButWrong ? { notice: translator()(FULL_BUT_WRONG) } : {}),
          ...(found ? withFind(s, findOf(s.practiceTarget!)) : {}),
          ...(won ? winClock(get()) : {})
        });
        // a board solved before (an Undo or a Steps jump off it) is the
        // same solve played again: its moves are no new work, for the
        // game's tally or the record (the win screen shows the solve's)
        if (!s.solved) {
          if (before) credit(before, moves);
          const stats = useStats.getState();
          for (let k = 0; k < wrong; k++) stats.recordError();
        }
        if (won) recordWin(get());
      },

      /** Erase only the layer belonging to the current mode. Digit mode keeps
       *  the forgiving progressive behaviour: value, then marks, then colours. */
      erase: () => {
        const s = get();
        if (s.won || s.paused || !s.selection.length) return;
        const targets = s.selection.filter((i) => !s.cells[i].given);
        const cells = cloneCells(s.cells);
        let changed = false;
        // the press took pencil marks, or gave struck candidates back
        let marks = false;

        const mode = s.tempMode ?? s.mode;
        if (mode === 'color') {
          for (const i of s.selection) {
            if (cells[i].colors.length) {
              cells[i].colors = [];
              changed = true;
            }
          }
        } else if (mode === 'corner' || mode === 'center') {
          if (s.autoCandidates) {
            // restore struck-through candidates
            for (const i of targets) {
              if (cells[i].excluded) {
                cells[i].excluded = 0;
                delete cells[i].practiceStrikes;
                changed = marks = true;
              }
            }
          } else {
            const key = mode;
            for (const i of targets) {
              if (cells[i][key]) {
                cells[i][key] = 0;
                if (!(cells[i].corner | cells[i].center)) delete cells[i].practiceStrikes;
                changed = marks = true;
              }
            }
          }
        } else {
          // digit mode: progressive. The digit goes first, giving back the
          // marks its placement took; then the marks the board shows: with
          // auto candidates on, the struck candidates come back, and the
          // player's own marks, hidden while auto is on, are left alone
          for (const i of targets) {
            if (cells[i].value) {
              giveBack(cells, i);
              // with auto off its strikes would be hidden: they go with it
              if (!s.autoCandidates) cells[i].excluded = 0;
              changed = true;
            } else if (s.autoCandidates ? cells[i].excluded : cells[i].corner || cells[i].center) {
              delete cells[i].practiceStrikes;
              if (s.autoCandidates) cells[i].excluded = 0;
              else {
                cells[i].corner = 0;
                cells[i].center = 0;
              }
              changed = marks = true;
            }
          }
          if (!changed) {
            for (const i of s.selection) {
              if (cells[i].colors.length) {
                cells[i].colors = [];
                changed = true;
              }
            }
          }
        }
        if (!changed) return;
        // marks taken while "Hide marks" is on are not taken unseen: it goes off
        if (marks) showMarks();
        set({
          cells,
          history: [...s.history, snap(s)],
          future: [],
          ...afterEdit(s, cells),
          errors: []
        });
      },

      /** Wipe everything from the selected cells (W). */
      wipe: () => {
        const s = get();
        if (s.won || s.paused || !s.selection.length) return;
        const cells = cloneCells(s.cells);
        let changed = false;
        // the press took marks the board shows, or gave struck candidates back (as Erase)
        let marks = false;
        // the peers get back what a placed digit took from them (the cells
        // wiped excepted, so first): the cell itself is wiped
        const placed = s.selection.filter((i) => !s.cells[i].given && s.cells[i].value);
        for (const i of placed) giveBack(cells, i, false);
        for (const i of s.selection) {
          const c = cells[i];
          const was = s.cells[i];
          if (
            (!c.given && (was.value || c.corner || c.center || c.excluded)) ||
            c.colors.length
          ) {
            if (!c.given) {
              if (s.autoCandidates ? c.excluded : c.corner || c.center) marks = true;
              c.value = 0;
              c.corner = 0;
              c.center = 0;
              c.excluded = 0;
              delete c.practiceStrikes;
            }
            c.colors = [];
            changed = true;
          }
        }
        if (!changed) return;
        // as Erase: marks are not wiped unseen
        if (marks) showMarks();
        set({
          cells,
          history: [...s.history, snap(s)],
          future: [],
          ...afterEdit(s, cells),
          errors: []
        });
      },

      clearNotice: () => set((s) => (s.notice === null && s.letGo === null ? {} : { notice: null, letGo: null })),

      // each step puts back the cells and how the board read them: auto
      // candidates on or off, and the marks' contract (Snapshot)
      undo: () => {
        const s = get();
        // paused, the board is covered (App.tsx): nothing changes behind the card
        if (!s.history.length || (s.paused && !s.won)) return;
        const prev = s.history[s.history.length - 1];
        // Undo of a Steps jump made on the solved board brings it back
        // solved, as Redo of the winning digit does (the game is solved
        // already, so its solve is not recorded twice)
        const won = s.info ? checkWin(prev.cells, s.info.solution) : false;
        const across = stepAcross(s, prev);
        set({
          ...restore(prev),
          ...trainerAfter(s, prev),
          ...across.flag,
          history: s.history.slice(0, -1),
          future: [across.mine, ...s.future],
          won,
          // the win's own pause (togglePause refuses while won): the board
          // comes back to play, the clock going on from the winning time
          ...(s.won ? { paused: false, startedAt: Date.now() } : {}),
          ...(won ? winClock(get()) : {}),
          // what was said of the step undone is no longer so (noticeIds)
          ...(prev === toldOf ? { notice: null } : {}),
          errors: []
        });
        if (won) recordWin(get());
      },

      redo: () => {
        const s = get();
        if (!s.future.length || (s.paused && !s.won)) return;
        const [next, ...rest] = s.future;
        // redoing the winning move wins again (the game is already
        // solved, so its solve is not recorded twice)
        const won = s.info ? checkWin(next.cells, s.info.solution) : false;
        const across = stepAcross(s, next);
        set({
          ...restore(next),
          ...trainerAfter(s, next),
          ...across.flag,
          future: rest,
          history: [...s.history, across.mine],
          errors: [],
          won,
          // off the solved board (Redo of a Steps jump made on it), as
          // Undo: back to play, the clock going on from the winning time
          ...(s.won ? { paused: false, startedAt: Date.now() } : {}),
          ...(won ? winClock(get()) : {})
        });
        if (won) recordWin(get());
      },

      /**
       * Auto candidates on/off with a clean handover:
       * - ON: the eliminations in each cell's candidate list are adopted as
       *   exclusions (candidateList: centre marks, or corner marks in a cell
       *   without them once the marks are declared complete; corner notes
       *   are otherwise left alone). Impossible marks are dropped, and both
       *   events are reported (autoOn). A cell with corner marks alone while
       *   the marks' meaning is unknown: the mark question first, as Hint
       *   asks it, and the answer switches auto on (answerContract), so a
       *   corner list (Gather's, a Fill's) keeps its eliminations.
       * - OFF: if the "keep candidates" setting is on, the current auto view
       *   is written into one layer (listLayer: Corner or Centre mode's,
       *   else the one set in Settings) so play continues exactly where auto
       *   left off. Either way the strikes go: they lived in the auto view,
       *   and the board no longer shows them (Ctrl+Z brings it all back).
       */
      toggleAutoCandidates: (layer) => {
        const s = get();
        // a puzzle being typed in is no game yet: nothing to help with; nor
        // is a solved board, whose solve is recorded as it was played, nor
        // one behind the pause card
        if (!s.info || s.won || resting(s)) return;
        if (!s.autoCandidates && s.markContract === 'unknown' && cornerOnlyLists(s.cells)) {
          set({ contractPrompt: true, contractFor: 'auto' });
          return;
        }
        const cells = cloneCells(s.cells);
        let notice: string | null = null;
        const t = translator();
        let materialized = false;

        if (!s.autoCandidates) {
          notice = autoOn(cells, s.markContract);
        } else {
          const { autoOffMaterialize } = useSettings.getState();
          const into = layer ?? listLayer(s.tempMode ?? s.mode);
          if (autoOffMaterialize) {
            const eg = engineGrid(cells);
            // the candidates as they stand are the cell's whole list: they go
            // in the one layer chosen, and the other layer's marks, left from
            // before auto candidates went on and hidden while they were, go
            // (Ctrl+Z brings them back). A cell keeping both would draw its
            // corner marks round the edge and keep digits the list has ruled out
            for (let i = 0; i < 81; i++) {
              if (cells[i].given || cells[i].value) continue;
              cells[i][into] = eg.cands[i];
              cells[i][into === 'corner' ? 'center' : 'corner'] = 0;
            }
            materialized = true;
            notice = t(
              into === 'corner'
                ? 'Auto candidates off. Current state written to corner marks (Undo goes back)'
                : 'Auto candidates off. Current state written to centre marks (Undo goes back)'
            );
          } else {
            notice = t('Auto candidates off');
          }
          // the strikes were the auto view's: written into the marks above,
          // or, with nothing written, gone with the view. Kept hidden, they
          // would steer Hint, Scan and Fill by candidates the board no
          // longer shows, which Check cannot see; so in a cell holding a
          // digit too, where they would be hidden once the digit goes
          for (const cell of cells) if (!cell.given) {
            cell.excluded = 0;
            if (!materialized) delete cell.practiceStrikes;
          }
        }
        // candidates switched on are there to be seen, and so are the marks
        // they were written into on the way out: Hide marks goes off
        if (!s.autoCandidates || materialized) showMarks();
        set({
          autoCandidates: !s.autoCandidates,
          cells,
          history: [...s.history, snap(s)],
          future: [],
          // machine-maintained candidates are assistance: the bookkeeping
          // (and its materialised marks on the way out) was done for you
          assisted: true,
          // marks the machine just wrote ARE the remaining candidates — the
          // contract question answers itself
          ...(materialized ? { markContract: 'exhaustive' as MarkContract } : {}),
          // the player has switched auto themselves: Close leaves it as it is
          chainHandover: null,
          ...afterEdit(s, cells),
          notice
        });
        // (on the way out they have been noted, unless a link brought them)
        if (!s.autoCandidates) noteHelp(s, { act: 'marks' });
      },

      /**
       * Fill candidates into one layer of marks (listLayer: the Corner or
       * Centre mode's, else, in Digit or Colour mode, the one set in
       * Settings). With a selection, fill only its empty cells. A selection
       * of digits alone never expands to the whole board. With no selection,
       * fill every empty cell. Wrong marks are corrected and reported. With auto
       * candidates on it changes nothing and says why: the app draws the
       * candidates, and the player's marks are hidden.
       */
      fillCandidates: () => {
        const s = get();
        // a puzzle being typed in is no game yet
        if (s.won || s.paused || !s.info) return;
        const scope = s.selection.filter((i) => !s.cells[i].given && !s.cells[i].value);
        if (s.selection.length && !scope.length) return;
        if (s.autoCandidates) {
          // the notice says every cell shows its candidates: so it does
          showMarks();
          set({ notice: translator()(FILL_UNDER_AUTO) });
          return;
        }
        const g = engineGrid(s.cells);
        const cells = cloneCells(s.cells);
        const layer = listLayer(s.tempMode ?? s.mode);
        const partial = scope.length >= 1;
        const targets = partial
          ? scope
          : Array.from({ length: 81 }, (_, i) => i).filter(
              (i) => !cells[i].given && !cells[i].value
            );
        let corrected = 0;
        // a whole-board fill also settles what the marks mean (below)
        let changed = !partial && s.markContract !== 'exhaustive';
        for (const i of targets) {
          if (cells[i][layer] !== g.cands[i]) changed = true;
          if (cells[i][layer] && cells[i][layer] !== g.cands[i]) corrected++;
          cells[i][layer] = g.cands[i];
          restorePracticeMark(cells[i], g.cands[i]);
        }
        const t = translator();
        const corner = layer === 'corner';
        const vars = { n: corrected };
        // the layer, the selection and the corrections, each sentence whole
        const notice = !corrected
          ? partial
            ? t(corner ? 'Filled corner marks in selection' : 'Filled centre marks in selection')
            : t(corner ? 'Filled corner marks' : 'Filled centre marks')
          : corrected === 1
            ? partial
              ? t(corner ? 'Filled corner marks in selection; corrected {n} cell' : 'Filled centre marks in selection; corrected {n} cell', vars)
              : t(corner ? 'Filled corner marks; corrected {n} cell' : 'Filled centre marks; corrected {n} cell', vars)
            : partial
              ? t(corner ? 'Filled corner marks in selection; corrected {n} cells' : 'Filled centre marks in selection; corrected {n} cells', vars)
              : t(corner ? 'Filled corner marks; corrected {n} cells' : 'Filled centre marks; corrected {n} cells', vars);
        // the marks just written are seen: Hide marks goes off
        showMarks();
        set({
          // a fill of cells that hold just these marks already is no step,
          // or an Undo would seem to do nothing. The history goes in as it
          // is, for the notice to be told of its last step (noticeIds)
          ...(changed ? { cells, history: [...s.history, snap(s)], future: [] } : { history: s.history }),
          assisted: true, // the machine wrote your candidates for you
          // a full-board fill makes every mark machine-complete; a partial
          // fill says nothing about the player's other marks
          ...(partial ? {} : { markContract: 'exhaustive' as MarkContract }),
          notice
        });
        noteHelp(s, { act: 'marks' });
      },

      /**
       * Swap corner ↔ centre marks. With empty cells selected only those cells
       * are converted, otherwise every cell with marks. Swapping is
       * self-inverse and loses nothing — handy after auto-off wrote an
       * exhaustive list into the "wrong" layer for your style.
       */
      convertMarks: () => {
        const s = get();
        if (s.won || s.paused) return;
        // auto candidates are drawn by the app, not kept in either layer, and
        // the player's own marks are hidden while they are on: nothing to
        // swap that the board would show, so say so
        if (s.autoCandidates) {
          // the notice says the app draws the candidates: so it does
          showMarks();
          set({ notice: translator()(SWAP_UNDER_AUTO) });
          return;
        }
        const cells = cloneCells(s.cells);
        const scope = s.selection.filter((i) => !cells[i].given && !cells[i].value);
        const partial = scope.length >= 1;
        const targets = partial
          ? scope
          : Array.from({ length: 81 }, (_, i) => i).filter(
              (i) => !cells[i].given && !cells[i].value
            );
        let changed = 0;
        for (const i of targets) {
          const c = cells[i];
          // no marks, or the same in both layers: nothing a swap would change
          if (c.corner === c.center) continue;
          [c.corner, c.center] = [c.center, c.corner];
          changed++;
        }
        const t = translator();
        // nothing to swap: say so, rather than a press that does nothing
        if (!changed) {
          set({ notice: t(partial ? 'No marks to swap in the selected cells' : 'No marks to swap') });
          return;
        }
        const vars = { n: changed };
        // the marks just moved are seen: Hide marks goes off
        showMarks();
        set({
          cells,
          history: [...s.history, snap(s)],
          future: [],
          notice:
            changed > 1
              ? t(partial ? 'Swapped corner and centre marks in {n} cells (selection)' : 'Swapped corner and centre marks in {n} cells', vars)
              : t(partial ? 'Swapped corner and centre marks in {n} cell (selection)' : 'Swapped corner and centre marks in {n} cell', vars)
        });
      },

      /**
       * Gather: every mark into one layer, the scope Swap's (the selected
       * empty cells, or every empty cell). A cell with marks in the other
       * layer alone moves them across; a cell with marks in both is left as
       * it is, and counted, since merging would make a note a candidate or
       * a candidate a note. Pure notation like Swap: never help, the contract
       * unchanged, one step for Ctrl+Z.
       */
      gatherMarks: (into) => {
        const s = get();
        if (s.won || s.paused) return;
        const t = translator();
        if (s.autoCandidates) {
          showMarks();
          set({ notice: t(GATHER_UNDER_AUTO) });
          return;
        }
        const cells = cloneCells(s.cells);
        const scope = s.selection.filter((i) => !cells[i].given && !cells[i].value);
        const partial = scope.length > 0;
        const targets = partial
          ? scope
          : Array.from({ length: 81 }, (_, i) => i).filter((i) => !cells[i].given && !cells[i].value);
        const from = into === 'corner' ? 'center' : 'corner';
        let moved = 0;
        let both = 0;
        for (const i of targets) {
          const c = cells[i];
          if (!c[from]) continue;
          if (c[into]) {
            both++;
            continue;
          }
          c[into] = c[from];
          c[from] = 0;
          moved++;
        }
        const corner = into === 'corner';
        // the scope said, as Swap says it: the selected cells, or the board
        const first = moved
          ? partial
            ? t(
                moved > 1
                  ? corner ? 'Gathered into corner marks in {n} selected cells' : 'Gathered into centre marks in {n} selected cells'
                  : corner ? 'Gathered into corner marks in {n} selected cell' : 'Gathered into centre marks in {n} selected cell',
                { n: moved }
              )
            : t(
                moved > 1
                  ? corner ? 'Gathered into corner marks in {n} cells' : 'Gathered into centre marks in {n} cells'
                  : corner ? 'Gathered into corner marks in {n} cell' : 'Gathered into centre marks in {n} cell',
                { n: moved }
              )
          : partial
            ? t(corner ? 'Nothing to gather into corner marks in the selected cells' : 'Nothing to gather into centre marks in the selected cells')
            : t(corner ? 'Nothing to gather into corner marks' : 'Nothing to gather into centre marks');
        const notice = both
          ? `${first}; ${t(both > 1 ? '{n} cells have marks in both and were left as they are' : '{n} cell has marks in both and was left as it is', { n: both })}`
          : first;
        if (!moved) {
          set({ notice });
          return;
        }
        // as Swap: the marks just moved are seen
        showMarks();
        set({ cells, history: [...s.history, snap(s)], future: [], notice });
      },

      requestHint: () => {
        const s = get();
        if (!s.info || s.won || s.chain || resting(s)) return;
        // manual marks whose meaning was never declared: ask the one-time
        // contract question first (the answer re-enters this action)
        if (!s.autoCandidates && s.markContract === 'unknown' && hasManualMarks(s.cells)) {
          set({ contractPrompt: true, contractFor: 'hint' });
          return;
        }
        const sol = s.info.solution;
        const t = translator();
        // what each answer is to the player's own rating (ratingHistory.ts):
        // that something is wrong is a Check's answer, and a name is help
        const wrong = () => noteHelp(s, { act: 'check', board: boardWord(s.cells) });
        // a wrong digit on the board: no technique can reason from it, and
        // the player should hear that it is a digit, not their marks
        if (s.cells.some((c, i) => c.value && !c.given && c.value !== Number(sol[i]))) {
          set({
            hint: null,
            hintStage: 'hidden',
            assisted: true,
            notice: t('A placed digit is wrong, so no hint can be trusted. Run Check to find it')
          });
          wrong();
          return;
        }
        // under the exhaustive contract a marked cell that lost its true
        // digit is a corrupted position — Check pinpoints it; we won't
        // reason from it
        if (!s.autoCandidates && s.markContract === 'exhaustive') {
          const slip = markSlip(s.cells, sol);
          if (slip >= 0) {
            set({
              hint: null,
              hintStage: 'hidden',
              assisted: true,
              notice: t('A pencil mark somewhere dropped a digit that belongs. Run Check to find it')
            });
            wrong();
            return;
          }
        }
        // the techniques the player uses: HoDoKu's first or all of
        // sudokUI's, without uniqueness if so set; a practice game takes the
        // full engine, so its hints can show the technique it practises
        const { useUniqueness, hintTechniques } = useSettings.getState();
        const practice = !!s.info.practiceTech;
        const position = contractGrid(s.cells, s.autoCandidates, s.markContract);
        const step = findNextStep(position, stepsOrder(hintTechniques, useUniqueness, practice));
        if (step && stepMatchesSolution(step, sol)) {
          // HoDoKu's techniques first: the full engine's own step here, if it
          // takes one of sudokUI's own techniques, is offered beside the hint.
          // The two orders run the same finders in the same relative order,
          // so they part only where an own technique fires first
          // The full engine's step here is the first firing technique of
          // the two kinds in the solver's order; HoDoKu's before the hint's
          // found nothing, so it is either the hint or one of sudokUI's own
          // ordered before it: only those are asked
          let also: Step | null = null;
          if (!practice && hintTechniques === 'hodoku' && !sudokuiOwn(step.tech)) {
            const before = hintOrder(useUniqueness).filter((t) => sudokuiOwn(t) && TECHS[t].index < TECHS[step.tech].index);
            const own = before.length ? findNextStep(position, before) : null;
            if (own && stepMatchesSolution(own, sol)) also = own;
          }
          // even the technique's name is information — the solve is no
          // longer clean
          set({
            hint: step,
            hintWith: { useUniqueness, techniques: hintTechniques, source: practice ? 'practice' : 'hint', markContract: s.markContract },
            hintAlso: also && { for: step, step: also },
            hintStage: 'tech',
            assisted: true
          });
          noteHelp(s, { act: 'named', step });
        } else if (step) {
          // a technique fired from the declared marks but contradicts the
          // solution — the marks misled it; never show an unsound hint
          set({
            hint: null,
            hintStage: 'hidden',
            assisted: true,
            notice: t('Your pencil marks lead to an impossible deduction. Run Check')
          });
          wrong();
        } else if (!useUniqueness && findNextStep(position)) {
          // only uniqueness moves on from here: say so, never hint it anyway
          set({
            hint: null,
            hintStage: 'hidden',
            notice: t('Only a uniqueness technique finds the next step here. Turn on “Use uniqueness in hints” in Settings to see it')
          });
        } else {
          set({ hint: null, hintStage: 'hidden' });
        }
      },

      // the answer holds for the whole puzzle, the steps already taken too
      setMarkContract: (contract) =>
        set((s) => ({ markContract: contract, contractPrompt: false, history: answered(s.history, contract), future: answered(s.future, contract) })),

      setBivalueHighlight: (on) => {
        useSettings.getState().set({ highlightBivalue: on });
        const s = get();
        if (!on) {
          // turned off while its question was still open: the question goes too
          if (s.contractPrompt && s.contractFor === 'highlight') set({ contractPrompt: false });
          return;
        }
        // the ring reads the marks as the player wrote them: auto candidates
        // speak for themselves, so does a board without marks, and a board
        // still being typed in (custom entry) is no game yet
        if (!s.info || s.autoCandidates || !hasManualMarks(s.cells)) return;
        if (s.markContract === 'unknown') set({ contractPrompt: true, contractFor: 'highlight' });
        else if (s.markContract === 'open') set({ notice: translator()(NOTES_RING_CENTRE) });
      },

      /**
       * The eye in the edit row, and E: every pencil mark and candidate out
       * of sight, or back (Settings' hideMarks; nothing is erased). Not
       * while the chain trainer is open: a chain is built by tapping the
       * candidates where they stand, so the press hides nothing and says why
       */
      toggleHideMarks: () => {
        const settings = useSettings.getState();
        if (!settings.hideMarks && get().chain) {
          set({ notice: translator()(HIDE_UNDER_CHAIN) });
          return;
        }
        settings.set({ hideMarks: !settings.hideMarks });
      },

      answerContract: (contract) => {
        // behind the pause card the question waits (App.tsx), and so does its answer
        if (resting(get()) && get().contractFor !== 'text') return;
        const asked = get().contractFor;
        get().setMarkContract(contract);
        // raised on the way to a hint, by Check or by auto candidates
        // switched on, that goes on; raised by the ring around bivalue
        // cells, the answer is all it needed, and "notes" means the ring
        // reads the centre marks alone, which the player should hear
        if (asked === 'hint') get().requestHint();
        else if (asked === 'check') get().check();
        else if (asked === 'auto') get().toggleAutoCandidates();
        // Position as text: the Share dialog that asked copies it, from the answer's own tap
        else if (asked === 'text') return;
        else if (contract === 'open') set({ notice: translator()(NOTES_RING_CENTRE) });
      },

      positionText: () => {
        const s = get();
        // the question only where the answer changes the text: marks that
        // read as lists the same either way need no answer
        if (
          !s.autoCandidates &&
          s.markContract === 'unknown' &&
          hasManualMarks(s.cells) &&
          formatPencilGrid(s.cells, false, 'exhaustive') !== formatPencilGrid(s.cells, false, 'open')
        ) {
          set({ contractPrompt: true, contractFor: 'text' });
          return null;
        }
        return formatPencilGrid(s.cells, s.autoCandidates, s.markContract);
      },

      // the ring's question closed unanswered is a "no": the setting goes
      // off again rather than staying on with nothing to show; a hint's,
      // Check's or Auto's question closed is that hint, Check or switch not
      // wanted
      dismissContractPrompt: () => {
        if (get().contractFor === 'highlight') useSettings.getState().set({ highlightBivalue: false });
        set({ contractPrompt: false });
      },

      revealHint: () => {
        const s = get();
        set({ hintStage: 'full' });
        // (a chain of the player's own, read back in the trainer, is no help)
        if (s.hint && !s.chain) noteHelp(s, { act: 'shown', step: s.hint });
      },

      walkHint: (delta) => {
        const s = get();
        if (!s.hint) return;
        if (!s.chain) noteHelp(s, { act: 'shown', step: s.hint });
        const frames = walkFrames(s.hint).length;
        if (s.hintStage !== 'walk') {
          set({ hintStage: 'walk', walkIndex: 0 });
          return;
        }
        const next = Math.max(0, Math.min(frames - 1, s.walkIndex + (delta ?? 0)));
        set({ walkIndex: next });
      },

      applyHint: () => {
        const s = get();
        const step = s.hint;
        if (!step || s.chain || resting(s)) return;
        // played for the player from its name alone: it is shown all the same
        noteHelp(s, { act: 'shown', step });
        const cells = cloneCells(s.cells);
        for (const { cell, digit } of step.eliminations) {
          cells[cell].excluded |= bit(digit);
          cells[cell].corner &= ~bit(digit);
          cells[cell].center &= ~bit(digit);
        }
        for (const { cell, digit } of step.placements) placeDigit(cells, cell, digit);
        const won = s.info ? checkWin(cells, s.info.solution) : false;
        set({
          cells,
          history: [...s.history, snap(s)],
          future: [],
          hint: null,
          hintStage: 'hidden',
          won,
          ...(won ? winClock(get()) : {})
        });
        // on a board solved before, no new work (input, above)
        if (!s.solved) useStats.getState().recordHinted(step.tech);
        if (won) recordWin(get());
      },

      dismissHint: () => set({ hint: null, hintStage: 'hidden' }),

      /** Flags wrong values, plus cells whose candidate list (auto view, or
       *  pencil marks under their declared contract) no longer contains the
       *  solution digit. */
      check: () => {
        const s = get();
        if (!s.info || resting(s)) return;
        // Check reads a cell's centre marks as its list, and its corner marks
        // too once the marks are declared complete: when some corner mark
        // would count only then, it asks the one-time question first, as
        // Hint does (the answer re-enters this action). Otherwise the answer
        // changes nothing Check does, and it checks at once
        if (!s.autoCandidates && s.markContract === 'unknown' && cornerMarksCount(s.cells)) {
          set({ contractPrompt: true, contractFor: 'check' });
          return;
        }
        // a Check of a solved board is no help with its solve, which is
        // recorded already, as it was played
        if (!s.won) {
          set({ assisted: true });
          noteHelp(s, { act: 'check', board: boardWord(s.cells) });
        }
        const errors: number[] = [];
        const eg = s.autoCandidates ? engineGrid(s.cells) : null;
        for (let i = 0; i < 81; i++) {
          const sol = Number(s.info.solution[i]);
          const c = s.cells[i];
          // which marks claim to be the cell's remaining candidates: the
          // centre marks of notes (Snyder style); both layers once declared
          // exhaustive, so a corner-only cell's corner marks are its list
          const claimed =
            s.markContract === 'exhaustive' ? c.corner | c.center : c.center;
          if (c.value) {
            if (c.value !== sol) errors.push(i);
          } else if (eg) {
            if (!(eg.cands[i] & bit(sol))) errors.push(i);
          } else if (claimed && !(claimed & bit(sol))) {
            errors.push(i);
          }
        }
        // offer a jump back to the last position with no wrong values
        let revertIndex: number | null = null;
        if (errors.length) {
          for (let h = s.history.length - 1; h >= 0; h--) {
            const past = s.history[h].cells;
            let valid = true;
            for (let i = 0; i < 81 && valid; i++) {
              if (past[i].value && past[i].value !== Number(s.info.solution[i])) valid = false;
            }
            if (valid) {
              revertIndex = h;
              break;
            }
          }
        }
        // why each wrong digit is wrong: the learning is in the mistake
        const wrongCells = errors.filter((i) => s.cells[i].value);
        const proofs = wrongCells.length ? proveWrong(s.cells, s.info.solution, wrongCells) : [];
        const t = translator();
        set({
          errors,
          revertIndex,
          proofs,
          notice:
            errors.length === 0
              ? t('Everything checks out so far')
              : t(
                  errors.length > 1
                    ? '{n} problems found: values or candidate lists missing the true digit'
                    : '{n} problem found: values or candidate lists missing the true digit',
                  { n: errors.length }
                )
        });
      },

      revertToValid: () => {
        const s = get();
        if (s.revertIndex === null || !s.history[s.revertIndex] || resting(s)) return;
        const t = translator();
        set({
          ...restore(s.history[s.revertIndex]),
          ...trainerAfter(s, s.history[s.revertIndex]),
          history: [...s.history, snap(s)],
          future: [],
          errors: [],
          revertIndex: null,
          proofs: [],
          notice: t('Back to the last correct position (Undo restores your entries)')
        });
      },

      dismissRevert: () => set({ revertIndex: null, proofs: [] }),

      startChain: (goal) => {
        const s = get();
        if (!s.info || s.won || resting(s)) return;
        const t = translator();
        // the goal and the instructions are separate sentences
        const list = goal?.map((c) => t('{digit} from {cell}', { digit: c.digit, cell: cellName(c.cell) })).join(', ');
        // the engine checks every link, and the trainer taps candidates, so
        // they must be on the board: switched on here through the Auto
        // button's own handover (the eliminations in the player's lists
        // kept, one step for Ctrl+Z), and off again at Close
        const handover = !s.autoCandidates;
        const cells = handover ? cloneCells(s.cells) : s.cells;
        const notice = handover ? autoOn(cells, s.markContract) : null;
        // and seen: the trainer is played on them, so Hide marks goes off
        showMarks();
        if (handover) noteHelp(s, { act: 'marks' });
        // pressed again while the trainer is open, on the auto candidates
        // it switched on: the handover stands, and Close still switches them off
        set({
          chain: EMPTY_CHAIN,
          chainGoal: goal?.length ? goal : null,
          chainNote: goal?.length
            ? `${t('Goal: remove {list} (marked on the board as you build).', { list: list! })} ${t(CHAIN_INTRO)}`
            : t(CHAIN_INTRO),
          hint: null,
          hintStage: 'hidden',
          selection: [],
          armedDigit: null,
          assisted: true,
          ...(handover
            ? {
                cells,
                autoCandidates: true,
                history: [...s.history, snap(s)],
                future: [],
                chainHandover: { before: s.cells.map((c) => c.excluded), opened: cells.map((c) => c.excluded) },
                ...(notice ? { notice } : {})
              }
            : { chainHandover: s.chain ? s.chainHandover : null })
        });
      },

      /**
       * Close: the trainer closes. When it switched auto candidates on, they
       * go off again, with the marks read from the board as it is now
       * (handBack). One step for Ctrl+Z.
       */
      endChain: () => {
        const s = get();
        const closed = { chain: null, chainNote: '', chainGoal: null, chainHandover: null, hint: null, hintStage: 'hidden' as const };
        const h = s.chainHandover;
        if (!h || !s.autoCandidates || !s.info) return set(closed);
        const cells = handBack(s.cells, h, s.info.solution, s.markContract);
        set({ ...closed, cells, autoCandidates: false, history: [...s.history, snap(s)], future: [] });
      },

      chainToggleSuggest: () => {
        const s = get();
        if (!s.chain) return;
        const chainSuggest = !s.chainSuggest;
        const g = engineGrid(s.cells);
        const drawn = s.chain.links.length > 0 || (chainSuggest && s.chain.nodes.length > 0);
        set({
          chainSuggest,
          hint: drawn ? chainStep(g, s.chain, { suggest: chainSuggest, goal: s.chainGoal ?? undefined }) : null,
          hintStage: drawn ? 'full' : 'hidden'
        });
      },

      chainTap: (cell, digit) => {
        const s = get();
        if (!s.chain) return;
        const g = engineGrid(s.cells);
        const r = extend(g, s.chain, { cell, digit });
        const drawn = r.chain.links.length > 0 || (s.chainSuggest && r.chain.nodes.length > 0);
        // practice: the goal is met once the chain removes one of its candidates
        const removed = r.ok ? conclusions(g, r.chain) : [];
        // (the goal is the prepared step's removal: one find with that step's own move)
        // The same test guards Apply. A mistaken earlier strike can
        // produce a chain that hits the goal and a true digit together.
        const met = !!s.chainGoal && !!s.info && !s.solved && !targetFound(s) &&
          s.chainGoal.some(c => removed.some(e => e.cell === c.cell && e.digit === c.digit)) &&
          !removesTrueDigit(s.info.solution, removed);
        const t = translator();
        set({
          chain: r.chain,
          // r.message is the engine's sentence, already in the player's language
          chainNote: met ? t('{message} That reaches the goal: you built it yourself.', { message: r.message }) : r.message,
          hint: drawn ? chainStep(g, r.chain, { suggest: s.chainSuggest, goal: s.chainGoal ?? undefined }) : null,
          hintStage: drawn ? 'full' : 'hidden',
          ...(met && s.info?.practiceTech && s.practiceTarget
            ? withFind(s, findOf(s.practiceTarget), t('You built the {name} yourself 🎯', { name: t.tech(s.info.practiceTech) }))
            : {})
        });
      },

      chainKey: (digit) => {
        const s = get();
        // paused, the trainer is covered as the board is (App.tsx): keys
        // build nothing, as no tap can
        if (!s.chain || (s.paused && !s.won)) return;
        if (s.selection.length === 1) return get().chainTap(s.selection[0], digit);
        // nothing or several cells selected: the digit names no candidate
        const t = translator();
        set({ chainNote: t('Select one cell with the arrow keys, then type one of its candidates.') });
      },

      chainUndo: () => {
        const s = get();
        if (!s.chain?.nodes.length || (s.paused && !s.won)) return;
        const chain: Chain = { nodes: s.chain.nodes.slice(0, -1), links: s.chain.links.slice(0, -1) };
        const g = engineGrid(s.cells);
        const drawn = chain.links.length > 0 || (s.chainSuggest && chain.nodes.length > 0);
        const t = translator();
        set({
          chain,
          chainNote: chain.nodes.length ? t('Last candidate taken off the chain.') : t(CHAIN_INTRO),
          hint: drawn ? chainStep(g, chain, { suggest: s.chainSuggest, goal: s.chainGoal ?? undefined }) : null,
          hintStage: drawn ? 'full' : 'hidden'
        });
      },

      chainClear: () => set({ chain: EMPTY_CHAIN, chainNote: translator()(CHAIN_INTRO), hint: null, hintStage: 'hidden' }),

      chainApply: () => {
        const s = get();
        if (!s.chain || !s.info) return;
        const g = engineGrid(s.cells);
        const elims = conclusions(g, s.chain);
        if (!elims.length) return;
        const t = translator();
        // sound by construction, from the candidates on the board; a true
        // candidate struck out earlier could still mislead it, so never let
        // a chain damage the board
        if (removesTrueDigit(s.info.solution, elims)) {
          set({ chainNote: t('This chain would remove a true digit, so a candidate on the board is wrong. Run Check to find it.') });
          return;
        }
        const cells = cloneCells(s.cells);
        if (s.info.practiceTech && !s.solved) practiceStrikes(cells, g, elims);
        // struck, and so kept when Close switches auto candidates off again
        // while they are still struck (endChain reads the board)
        for (const { cell, digit } of elims) {
          cells[cell].excluded |= bit(digit);
          cells[cell].corner &= ~bit(digit);
          cells[cell].center &= ~bit(digit);
        }
        set({
          cells,
          history: [...s.history, snap(s)],
          future: [],
          errors: [],
          chain: EMPTY_CHAIN,
          // {button}: the trainer's Close button, by its own label
          chainNote: t(
            elims.length > 1
              ? 'Applied: your chain removed {n} candidates. Build another, or {button}.'
              : 'Applied: your chain removed {n} candidate. Build another, or {button}.',
            { n: elims.length, button: t('Close') }
          ),
          hint: null,
          hintStage: 'hidden'
        });
        // the player's own logic, checked: credited like any unaided move,
        // unless the board was solved before (input)
        if (!s.solved) credit(g, elims.map((e) => ({ cell: e.cell, digit: e.digit, placed: false })));
      },

      showProof: (k) => {
        const s = get();
        const proof = s.proofs[k];
        if (!proof || !s.info || resting(s)) return;
        const t = translator();
        if (proof.conflict !== null) {
          set({
            selection: [proof.cell, proof.conflict],
            notice: t('{cell} cannot be {digit}: {other} already holds it', {
              cell: cellName(proof.cell),
              digit: proof.wrong,
              other: cellName(proof.conflict)
            })
          });
          return;
        }
        if (!proof.steps.length) return;
        const sol = s.info.solution;
        const cells = cloneCells(s.cells);
        const path = proof.steps.slice(0, -1);
        const last = proof.steps[proof.steps.length - 1];
        // the easier steps, and a trail's forced singles, are visible only
        // with their candidates on the board
        const autoCandidates = s.autoCandidates || path.length > 0 || proof.trail;
        // the wrong digits come off the board, giving back the marks they
        // took: the proof reasons from a true position. With auto off a
        // strike under one would be hidden, so it goes with the digit
        for (let i = 0; i < 81; i++) {
          if (cells[i].value && !cells[i].given && cells[i].value !== Number(sol[i])) {
            giveBack(cells, i);
            if (!autoCandidates) cells[i].excluded = 0;
          }
        }
        for (const step of path) {
          for (const { cell, digit } of step.eliminations) cells[cell].excluded |= bit(digit);
          for (const { cell, digit } of step.placements) {
            cells[cell].value = digit;
            cells[cell].corner = 0;
            cells[cell].center = 0;
          }
        }
        // auto candidates switched on here: the notice says so
        const candidatesOn = autoCandidates && !s.autoCandidates;
        // to the player's own rating each step played or shown is a step shown
        if (!s.won) {
          noteHelp(s, ...proof.steps.map((step) => ({ act: 'shown' as const, step })), ...(candidatesOn ? [{ act: 'marks' as const }] : []));
        }
        const vars = { n: path.length, name: t.tech(last.tech) };
        set({
          cells,
          selection: [],
          history: [...s.history, snap(s)],
          future: [],
          errors: [],
          revertIndex: null,
          proofs: [],
          // A proof may change both digits and candidates. Keep the
          // mark handover, but retire the old chain before showing it.
          ...(s.chain ? { chain: EMPTY_CHAIN, chainNote: t(CHAIN_INTRO) } : {}),
          hint: last,
          // found when Check ran, from the digits alone (less what the
          // steps played to it removed), under the setting of that moment
          hintWith: {
            useUniqueness: proof.useUniqueness,
            techniques: useSettings.getState().hintTechniques,
            source: 'proof',
            markContract: s.markContract,
            cands: provenFrom(cells, path)
          },
          hintStage: 'full',
          walkIndex: 0,
          assisted: true,
          // easier steps played for the player hand over part of the
          // solution: the time no longer counts (timing.ts). A proof that
          // plays nothing only shows why, as Check does
          ...(path.length && !s.solved ? { untimed: true } : {}),
          autoCandidates,
          // a proof shown while the chain trainer is open keeps the trainer's
          // handover when auto was already on (the trainer switched it on),
          // so Close still gives the player's marks back
          chainHandover: s.autoCandidates ? s.chainHandover : null,
          notice: path.length
            ? path.length > 1
              ? t(
                  candidatesOn
                    ? '{n} easier steps played first, then the {name}; auto candidates on (Undo goes back)'
                    : '{n} easier steps played first, then the {name} (Undo goes back)',
                  vars
                )
              : t(
                  candidatesOn
                    ? '{n} easier step played first, then the {name}; auto candidates on (Undo goes back)'
                    : '{n} easier step played first, then the {name} (Undo goes back)',
                  vars
                )
            : proof.trail
              ? t(
                  candidatesOn
                    ? 'The wrong digit is off the board. Walk through it to see what placing it would force; auto candidates on'
                    : 'The wrong digit is off the board. Walk through it to see what placing it would force'
                )
              : t(
                  candidatesOn
                    ? 'The wrong digit is off the board; the {name} shows why; auto candidates on'
                    : 'The wrong digit is off the board; the {name} shows why',
                  vars
                )
        });
      },

      importText: async (position, still = () => true) => {
        const givens = givensOf(position);
        const asked = stillAsked(get, still);
        // its placed digits fill the grid, and rightly: nothing is left to
        // play, and no move left to win it with, however few its givens
        const filled = position.values.every(Boolean) ? puzzleFault(position.values.join('')) : null;
        if (filled?.fault === 'solved') return faultReason(translator(), filled);
        const v = await validatePuzzleOff(givens);
        if (!asked()) return undefined;
        if (!v.ok) return v.reason;
        // a game under way goes aside first (openOver), as for a link
        get().openOver(() => (get().startGame(givens, v.score, v.level, null, undefined, undefined, 'own'), true));
        const placed = position.values.some((d, i) => d && !position.given[i]);
        if (!position.cands && !placed) return null;
        const t = translator();
        set((s) => {
          const cells = cloneCells(s.cells);
          for (let i = 0; i < 81; i++) {
            if (position.values[i] && !position.given[i]) cells[i].value = position.values[i];
            else if (!position.values[i] && position.cands) cells[i].center = position.cands[i];
          }
          return {
            cells,
            // digits already placed mean the game starts part-way through,
            // so its time compares with nothing (as a position link's does);
            // what it opened with was pasted, not played here (workOf)
            info: s.info && { ...s.info, ...(placed ? { fromPosition: true } : {}), opening: encodePosition(cells, false) },
            ...(position.cands
              ? {
                  markContract: 'exhaustive' as MarkContract,
                  notice: ratingHiddenNow()
                    ? t('Pencil-mark grid loaded. Its candidates are your centre marks')
                    : t('Pencil-mark grid loaded: its candidates are your centre marks, HoDoKu rating {score} ({level})', {
                        score: v.score,
                        level: t.level(v.level)
                      })
                }
              : {})
          };
        });
        return null;
      },

      importPuzzle: async (puzzle, site, still = () => true) => {
        // the puzzle already under way, on the board, set aside or behind
        // a puzzle being typed in, goes on where it was left (Restart
        // starts it again), unless that is its practice, which is another
        // game; any other opens with a game under way set aside first, as
        // for a link. Looked at before the puzzle is rated (a game brought
        // back keeps its own rating, so rating it was a wait for nothing),
        // and again once it is, as the wait may have changed what is kept
        const p = puzzle.replace(/0/g, '.');
        const same = (info: GameInfo | null) => info?.puzzle === p && !info.practiceTech;
        const resumed = () => {
          const s = get();
          if (same(s.info) && !s.custom && !s.won) {
            const t = translator();
            set({ notice: withHelp(t('Your game on this puzzle, where you left it')) });
            return true;
          }
          // kept, it comes back, named as Back to it names it
          if (get().resumeSetAside((info, won) => same(info) && !won)) {
            set({ notice: withHelp(whereLeft()) });
            return true;
          }
          return false;
        };
        // A resume is the latest request too, even if it skips the worker.
        const asked = stillAsked(get, still);
        if (resumed()) return null;
        const v = await validatePuzzleOff(puzzle);
        if (!asked()) return undefined;
        if (!v.ok) return v.reason;
        if (resumed()) return null;
        get().openOver(() => (get().startGame(puzzle, v.score, v.level, null, undefined, undefined, 'own'), true));
        if (site) set({ notice: importedFrom(site, v) });
        return null;
      },

      loadPosition: async (encoded, still = () => true) => {
        const decoded = readPosition(encoded);
        if ('refused' in decoded) return decoded.refused;
        const givens = decoded.cells
          .map((c) => (c.given ? String(c.value) : '.'))
          .join('');
        const asked = stillAsked(get, still);
        const v = await validatePuzzleOff(givens);
        if (!asked()) return undefined;
        if (!v.ok) return 'unreadable';
        // a game under way goes aside first (openOver); then the underlying
        // game starts (computes the solution), and the shared progress goes
        // over it: entries, marks, exclusions and colours
        get().openOver(() => {
          get().startGame(givens, v.score, v.level);
          const t = translator();
          set((s) => {
            // with auto candidates off, a struck true digit the board cannot
            // show (a link made before strikes went with auto off) goes
            const cells = !decoded.autoCandidates && s.info ? dropHiddenSlips(decoded.cells, s.info.solution) : decoded.cells;
            // (a link made before anything was put on the board is the puzzle from its start)
            // (readAppLink reads such a link as the puzzle's own; one whose only strike went just above comes here)
            const begun = begunOn(cells, decoded.autoCandidates);
            return {
              // a position link is someone's share, counted as one when it
              // opens with moves on it, in this same change; what it opened
              // with is the sender's work, not the player's (workOf)
              info: s.info && { ...s.info, fromLink: true, ...(begun ? { fromPosition: true, opening: encodePosition(cells, decoded.autoCandidates) } : {}) },
              cells,
              autoCandidates: decoded.autoCandidates,
              // auto candidates count as help, whoever switched them on
              ...(decoded.autoCandidates ? { assisted: true } : {}),
              ...(begun ? { notice: t('Shared position loaded, with entries, marks and colours') } : {})
            };
          });
          return true;
        });
        return true;
      },

      // Steps and Scan on a solved board study it: its solve is recorded
      // already, as it was played, and stays as it was
      markAssisted: () => {
        const s = get();
        if (s.won || resting(s)) return;
        set({ assisted: true });
        noteHelp(s, { act: 'asked' });
      },

      // what Scan answered, to the player's own rating: it lists a name for
      // every technique that fires, which counts as one, the name Hint would
      // tell here; that a pencil mark is wrong is a Check's answer, as it is
      // from Hint
      scanned: (answer) => {
        const s = get();
        if (s.won || !answer) return;
        noteHelp(s, answer === 'slip' ? { act: 'check', board: boardWord(s.cells) } : { act: 'named', step: answer });
      },

      // the Steps dialog open during play shows the whole route: help, and
      // the solution handed over, so the time no longer counts (timing.ts).
      // On a board whose solve is recorded (solved, even after an Undo) it
      // is study, and changes nothing of that solve. (To the player's own
      // rating it is told all the same: one that opened part-way did not
      // count, and could once it is started again)
      viewSolution: () => {
        const s = get();
        if (resting(s)) return;
        if (!s.won) set({ assisted: true, ...(s.solved ? {} : { untimed: true }) });
        noteHelp(s, { act: 'gaveAway' });
      },

      showStep: (step) => {
        const s = get();
        // The trainer owns the drawing and its Apply action until closed.
        if (s.chain || resting(s)) return;
        const { useUniqueness, hintTechniques } = useSettings.getState();
        set({
          hint: step,
          // Scan's: found by the full engine, whatever the hint setting
          hintWith: { useUniqueness, techniques: hintTechniques, source: 'scan', markContract: get().markContract },
          hintStage: 'full',
          ...(s.won ? {} : { assisted: true })
        });
        if (!s.won) noteHelp(s, { act: 'shown', step });
      },

      showAlso: () => {
        const s = get();
        if (resting(s) || !s.hintAlso || s.hintAlso.for !== s.hint || !s.hintWith) return;
        // the full engine's own step, in full, in the hint's place
        set({ hint: s.hintAlso.step, hintWith: { ...s.hintWith, source: 'offer' }, hintStage: 'full', walkIndex: 0 });
        noteHelp(s, { act: 'shown', step: s.hintAlso.step });
      },

      jumpToStep: (k) => {
        const s = get();
        if (!s.info || resting(s)) return;
        // the path the Steps dialog listed, by the same order (stepsOrder)
        const { useUniqueness, hintTechniques } = useSettings.getState();
        if (!s.solved) noteHelp(s, { act: 'gaveAway' });
        const steps = solvePath(s.info.puzzle, stepsOrder(hintTechniques, useUniqueness, !!s.info.practiceTech));
        const cells = Array.from({ length: 81 }, (_, i) => {
          const cell = emptyCell();
          const ch = s.info!.puzzle[i];
          if (ch !== '.' && ch !== '0') {
            cell.given = true;
            cell.value = Number(ch);
          }
          return cell;
        });
        // replay the path up to (not including) step k, recording placements
        // as entries and eliminations as candidate exclusions — the same
        // mechanics practice fast-forward uses
        const eg = engineGrid(cells);
        for (let i = 0; i < k && i < steps.length; i++) {
          const step = steps[i];
          applyStep(eg, step);
          for (const { cell, digit } of step.eliminations) {
            cells[cell].excluded |= bit(digit);
          }
          for (const { cell, digit } of step.placements) {
            cells[cell].value = digit;
          }
        }
        const t = translator();
        set({
          cells,
          selection: [],
          // off the solved board, its help flag is kept with it for Undo
          history: [...s.history, s.won ? { ...snap(s), assisted: s.assisted } : snap(s)],
          future: [],
          assisted: true,
          // the solution's own steps played for the player: during play,
          // the time no longer counts (timing.ts); a jump off a solve
          // already recorded changes nothing of it (winClock)
          ...(s.solved ? {} : { untimed: true }),
          autoCandidates: true,
          // a board set anew: Close leaves auto candidates on
          chainHandover: null,
          won: false,
          // off a solved board, as Undo: back to play, the clock going on
          ...(s.won ? { paused: false, startedAt: Date.now() } : {}),
          hint: null,
          hintStage: 'hidden',
          errors: [],
          revertIndex: null,
          notice: t('Jumped to step {k} of {n} (Undo goes back)', { k: Math.min(k, steps.length - 1) + 1, n: steps.length })
        });
      },

      togglePause: () => {
        const s = get();
        if (s.won) return;
        if (s.paused) {
          // told to press P, the player has: pressed again for a line still up, it would pause
          set({ paused: false, startedAt: Date.now(), ...(s.notice === translator()(PAUSED_KEYS) ? { notice: null } : {}) });
        } else {
          set({ paused: true, elapsedBefore: s.elapsedMs() });
        }
      },

      // the time the page is hidden does not count, and the time up to it
      // is saved (persist writes elapsedMs on every set), so a page the
      // system closes in the background, or a reload, keeps it. A game under
      // way (underWay: played on by the player since it opened, not won;
      // not a puzzle being typed in) pauses as the Pause button pauses it:
      // the player comes back to the pause card, and a reload or a reopened
      // page does too. A game not yet played on only stands still while
      // away, and runs on when shown again: a shared position or a
      // fast-forwarded practice nobody touched among them, and a board whose
      // only change is the chain trainer's own auto candidates, which Close
      // and a reload take off again (doneBoard)
      setAway: (away) => {
        const s = get();
        if (away === s.away) return;
        if (away) {
          const pause = !s.custom && !s.paused && underWay({ ...s, ...doneBoard(s) });
          set({ away: true, elapsedBefore: s.elapsedMs(), ...(pause ? { paused: true } : {}) });
        } else {
          set({ away: false, startedAt: Date.now() });
        }
      },

      // never below zero, and never running backwards: a device clock put
      // back while a game runs in view leaves the timer where it was until
      // the clock passes it again (a clock put forward is a documented limit,
      // docs/advent-calendar.md, "Edge cases left")
      elapsedMs: () => {
        const s = get();
        const before = Math.max(0, s.elapsedBefore);
        // (nor while the question which game to keep stands: whichToKeep)
        return s.paused || s.away || s.keepAsk ? before : before + Math.max(0, Date.now() - s.startedAt);
      }
      };
    },
    {
      name: 'sudokui-game-v1',
      // written only by the page that holds the play (src/state/play.ts)
      storage: createJSONStorage(() => play.storageInPlay()),
      partialize: (s) => ({
        info: untold(s.info),
        // Leave room for the record and rating at the last move. Only
        // omit undo data that giveBack would restore nothing from.
        cells: s.won || s.solved ? s.cells.map(c => {
          const t = c.took;
          return t && !t.corner && !t.center && !t.peerCorner.length && !t.peerCenter.length
            ? { ...c, took: undefined } : c;
        }) : s.cells,
        // an in-progress custom entry survives a reload, and so does the
        // game it was opened over, which Cancel brings back
        custom: s.custom,
        customBackup: s.custom ? untoldGame(s.customBackup) : null,
        // the game a link opened another over, until it comes back
        setAside: s.setAside?.customBackup ? { ...untoldGame(s.setAside), customBackup: untoldGame(s.setAside.customBackup) } : untoldGame(s.setAside),
        autoCandidates: s.autoCandidates,
        elapsedBefore: s.elapsedMs(),
        // a game the player paused comes back paused
        paused: s.paused,
        won: s.won,
        // solved survives an Undo of the winning digit, and a reload with it
        solved: s.solved,
        solvedMs: s.solvedMs,
        solvedAssisted: s.solvedAssisted,
        solvedAuto: s.solvedAuto,
        solvedUntimed: s.solvedUntimed,
        dailyKept: s.dailyKept,
        assisted: s.assisted,
        // the solution handed over survives a reload, as Undo leaves it
        untimed: s.untimed,
        // the declared meaning of the marks survives a reload with them
        markContract: s.markContract,
        // the chain trainer is not kept, but the auto candidates it switched
        // on are: its handover lets a reload switch them off as Close would
        chainHandover: s.chainHandover,
        practiceTarget: s.practiceTarget,
        practiceFound: s.practiceFound,
        practiceFinds: s.practiceFinds
      }),
      // a game saved under a band name from before HoDoKu's five levels
      // plays on as its level (ratings.ts, asLevel). A game read from
      // storage (at the start, or read again once the page holds the play:
      // src/main.tsx) comes without what belonged to a board in memory
      // (freshSession), and its arrival is no first move of the player's
      // (countFirstMove): whether it was begun is judged from its board
      // once it is in (onRehydrateStorage)
      merge: (persisted, current) => {
        const p = { ...(persisted as Partial<GameStore>) };
        if (p.info) p.info = levelled(p.info);
        if (p.customBackup?.info) p.customBackup = { ...p.customBackup, info: levelled(p.customBackup.info) };
        if (p.setAside?.info) p.setAside = { ...p.setAside, info: levelled(p.setAside.info) };
        if (p.setAside?.customBackup?.info) p.setAside = { ...p.setAside, customBackup: { ...p.setAside.customBackup, info: levelled(p.setAside.customBackup.info) } };
        // a save from before a practice's finds were kept: found reads as one (findsOf)
        p.practiceFinds = findsOf(p);
        // (the solve's time and whether it is the day's own start unknown
        // where a save from before they were kept lacks them, not as this
        // page had them)
        // (a save from before the solution's hand-over was kept is timed)
        return { ...current, ...freshSession(), solvedMs: null, solvedAssisted: null, solvedAuto: null, solvedUntimed: null, untimed: false, dailyKept: undefined, ...p, counted: true };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.startedAt = Date.now();
          // the board says whether this game was begun, so nothing about
          // counting needs saving: a move on it was counted when made, and
          // so was a position opened with entries on it (countStart). Not
          // while the device is left out, when nothing was counted, so the
          // start still goes ahead of the solve if the switch goes off
          // later. A practice puzzle that opened part-way through shows
          // the app's moves from the start, so it is taken as counted even
          // if the player never moved on it before the reload: one gap
          // more, the other way
          // (while a puzzle is being typed in, the game Cancel will bring
          // back is judged by its own saved board)
          const g = state.custom && state.customBackup ? state.customBackup : state;
          state.counted = !!g.info && !useSettings.getState().dontCount && playedOn(g);
          // then the save as a page reading it takes it in: solved and its
          // time for an old save, the chain trainer closed as Close closes
          // it (after the count above, which its auto candidates were part
          // of), no struck true digit the board cannot show (asRead)
          Object.assign(state, readFields(state));
        }
      }
    }
  )
);

/** the level and the rating are hidden on the board's game now, by the setting or by the game's own mark (ratingHidden): for a component */
export function useRatingHidden(): boolean {
  const setting = useSettings((s) => s.hideRating);
  const secret = useGame((s) => !!s.info?.secret);
  return setting || secret;
}

/** the same, asked outside a component */
export const ratingHiddenNow = (): boolean => ratingHidden(useSettings.getState().hideRating, useGame.getState().info);

/** A link's success message follows the same visibility rule as the board. */
export function importedFrom(site: string, rating: Pick<GameInfo, 'level' | 'score'>): string {
  const t = translator();
  return ratingHiddenNow()
    ? t('Imported from {site}', { site })
    : t('Imported from {site}, HoDoKu rating {score} ({level})', { site, score: rating.score, level: t.level(rating.level) });
}

/** a game as it is saved: without how its puzzle was chosen (GameInfo.chosen), which is for the counts alone and is never stored */
function untold(info: GameInfo | null): GameInfo | null {
  if (!info?.chosen) return info;
  const { chosen: _, ...rest } = info;
  return rest;
}
const untoldGame = <T extends GameBackup | null>(game: T): T => (game?.info?.chosen ? { ...game, info: untold(game.info) } : game);

/** a saved game's info with its band as one of HoDoKu's five levels; a name that is no band at all is left as it was */
export function levelled(info: GameInfo): GameInfo {
  const level = asLevel(info.level);
  return level && level !== info.level ? { ...info, level } : info;
}

/** the board shows a move of the player's: a digit, a mark, an exclusion, a colour, or auto candidates switched on */
export function playedOn(s: Pick<GameStore, 'cells' | 'autoCandidates'>): boolean {
  return s.autoCandidates || s.cells.some((c) => (!c.given && c.value) || c.corner || c.center || c.excluded || c.colors.length);
}

/**
 * A game under way, which no other game replaces without putting it aside
 * first (docs/architecture.md, "A game is never lost"): not won,
 * and played on by the player since it opened (a digit, a mark, a strike
 * or a colour the board did not open with, or auto candidates switched);
 * or a puzzle being typed in, once it has a digit on it or the game it was
 * opened over is under way. A shared position or a fast-forwarded practice
 * nobody has touched, or an empty entry board over nothing begun, holds
 * nothing of the player's to lose.
 */
export function underWay(s: { info: GameInfo | null; cells: CellState[]; autoCandidates: boolean; won: boolean; custom?: boolean; customBackup?: GameBackup | null }): boolean {
  if (s.won) return false;
  if (s.custom) return s.cells.some((c) => c.value) || (!!s.customBackup && underWay({ ...s.customBackup, custom: false }));
  if (!s.info) return false;
  const opening = openingOf(s.info);
  return ownCells(opening, s.cells) > 0 || s.autoCandidates !== (opening?.autoCandidates ?? false);
}

/** how much of the player's own work a game holds: the cells written in since it opened (ownCells), with those of the game a puzzle being typed in was opened over, when that one is under way (a solved one has nothing left to lose) */
export function workOf(g: { info: GameInfo | null; cells: CellState[]; custom?: boolean; customBackup?: GameBackup | null }): number {
  const behind = g.custom && g.customBackup && underWay({ ...g.customBackup, custom: false }) ? ownCells(openingOf(g.customBackup.info), g.customBackup.cells) : 0;
  return ownCells(openingOf(g.info), g.cells) + behind;
}

/** the least that is real work (realWork): a minute of playing time, or five digits of the player's own */
export const REAL_WORK = { seconds: 60, digits: 5 };

/** a game as its work is weighed (workIn) */
type Worked = { info: GameInfo | null; cells: CellState[]; elapsedBefore: number; custom?: boolean; customBackup?: GameBackup | null };

/**
 * What the player has put into a game: its playing time, in whole seconds
 * as the clock shows it; the digits of their own on the board, not its
 * givens nor what it opened with, and no candidate or mark (one tap on Fill
 * once writes some fifty cells of those); and the cells written in, marks
 * and all (workOf). A puzzle being typed in has its typed digits, and what
 * the game it was opened over holds, when that one is under way: the time
 * it took to type is no playing time. (A digit a hint or a Steps jump put
 * in counts as the player's: a cell does not say who filled it, and to ask
 * once too often is the smaller fault.)
 */
export function workIn(g: Worked): { seconds: number; digits: number; cells: number } {
  const cells = workOf(g);
  if (g.custom) {
    const behind = g.customBackup && underWay({ ...g.customBackup, custom: false }) ? workIn({ ...g.customBackup, custom: false }) : null;
    return { seconds: behind?.seconds ?? 0, digits: g.cells.filter((c) => c.value).length + (behind?.digits ?? 0), cells };
  }
  const opening = openingOf(g.info);
  return {
    seconds: Math.floor(Math.max(0, g.elapsedBefore || 0) / 1000),
    digits: g.cells.filter((c, i) => !c.given && c.value && c.value !== opening?.cells[i].value).length,
    cells
  };
}

/** this game holds real work, which the app never lets go without asking where it can ask (whichToKeep) */
export function realWork(g: Worked): boolean {
  const { seconds, digits } = workIn(g);
  return seconds >= REAL_WORK.seconds || digits >= REAL_WORK.digits;
}

/**
 * Which of two games under way has the one slot where nobody is asked: the
 * one that holds real work when the other does not; of two alike, the one
 * played longer, then the one with more cells written in, then the one that
 * leaves the board, the newer. Never by the marks first: until December
 * 2026 the most cells won, and one tap on Fill once beat an hour's play.
 */
export function staying(board: Worked, slot: Worked): Keep {
  const [a, b] = [workIn(board), workIn(slot)];
  const [mine, theirs] = [realWork(board), realWork(slot)];
  if (mine !== theirs) return mine ? 'board' : 'slot';
  if (a.seconds !== b.seconds) return a.seconds > b.seconds ? 'board' : 'slot';
  return a.cells >= b.cells ? 'board' : 'slot';
}

/** the board a game opened with, when that was more than its givens (GameInfo.opening) */
function openingOf(info: GameInfo | null | undefined) {
  return info?.opening ? decodePosition(info.opening) : null;
}

/**
 * The cells the player has written in: a digit, a mark, a strike or a
 * colour; on a board that opened with some of these (a shared position, a
 * fast-forwarded practice), only the cells that differ from how it opened,
 * compared as a position link carries a cell (its digit and colours, and
 * an open cell's marks).
 */
function ownCells(opening: { cells: CellState[] } | null, cells: CellState[]): number {
  const sameColours = (a: number[], b: number[]) => a.length === b.length && a.every((k) => b.includes(k));
  return cells.filter((c, i) => {
    const o = opening?.cells[i];
    if (!o) return (!c.given && c.value) || c.corner || c.center || c.excluded || c.colors.length;
    return c.value !== o.value || !sameColours(c.colors, o.colors) || (!c.value && (c.corner !== o.corner || c.center !== o.center || c.excluded !== o.excluded));
  }).length;
}

/**
 * The game that leaves the board when another opens over it, as the slot
 * would keep it: the one under way, or none. An entry board with no digit
 * on it holds nothing itself, so the game it was opened over goes alone,
 * and Back to it brings that game, not an empty board over it. A board
 * whose only change is the chain trainer's own auto candidates, which
 * Close takes off again (doneBoard), is not under way, as in setAway: put
 * in the slot, it would push out a game the player has played on.
 */
function leaving(s: GameStore): SetAside | null {
  if (!underWay({ ...s, ...doneBoard(s) })) return null;
  if (s.custom && s.customBackup && !s.cells.some((c) => c.value)) return { ...s.customBackup, tally: useStats.getState().game };
  return asideOf(s);
}

/**
 * The two games that want the one slot when a game opens over the board
 * (`match` left out), or when the kept game `match` names comes back:
 * `board`, the one that leaves the board, and `slot`, the one that waits
 * already, each null when there is none. `held` says where the game asked
 * for is: behind a puzzle being typed in on the board, in the slot (the two
 * swap, so nothing else wants it), or behind a puzzle being typed in that
 * was set aside; null when it is nowhere, and opens afresh. A puzzle being
 * typed in whose game comes out from behind it stays without it, once it
 * has a digit.
 */
function rivals(s: GameStore, match?: Match): { held: 'behind' | 'slot' | 'behindSlot' | null; board: SetAside | null; slot: SetAside | null } {
  const back = s.setAside;
  const alone = (typed: SetAside): SetAside | null => (typed.cells.some((c) => c.value) ? { ...typed, customBackup: null } : null);
  if (match) {
    const behind = s.custom ? s.customBackup : null;
    if (behind?.info && match(behind.info, behind.won)) return { held: 'behind', board: alone(asideOf(s)), slot: back };
    if (back?.info && !back.custom && match(back.info, back.won)) return { held: 'slot', board: leaving(s), slot: null };
    const aside = back?.custom ? back.customBackup : null;
    if (back && aside?.info && match(aside.info, aside.won)) return { held: 'behindSlot', board: leaving(s), slot: alone(back) };
  }
  return { held: null, board: leaving(s), slot: back };
}

/** a game opened now, one held nowhere, would cost the player one: the board's and the slot's are both under way. Back and Forward then open nothing (App.tsx, onPop) */
export function noRoom(): boolean {
  const { board, slot } = rivals(useGame.getState());
  return !!board && !!slot;
}

/**
 * One slot: of the game going aside and the one already there, the one the
 * player chose (`keep`), or the one staying says. The one that stays has
 * its note shown, so a kept game never stays out of sight while another is
 * dropped, and the toast names the game let go (letGoLine).
 */
function fillSlot(board: SetAside | null, old: SetAside | null, keep?: Keep) {
  if (!board || !old) return useGame.setState({ setAside: board ?? old });
  const [slot, dropped] = (keep ?? staying(board, old)) === 'board' ? [board, old] : [old.hidden ? { ...old, hidden: false } : old, board];
  useGame.setState({ setAside: slot });
  tellLetGo([dropped], slot);
}

/**
 * Before a game the player chose inside the app opens (New, a numbered S,
 * Aim for a rating, a practice, a Learn example, the daily, a door): when
 * the board and the slot each hold a game with real work in it (realWork),
 * one of them has to go, and the player says which. Undefined when there is
 * nothing to ask, so a way in goes on at once; otherwise the question
 * stands (keepAsk, KeepGameDialog) and the answer comes: the game to keep,
 * for openOver or resumeSetAside, or null, when nothing is to open. Nothing
 * at all has changed until then. `match` names the game asked for where it
 * may be a kept one that comes back (rivals).
 *
 * A link from outside, Import, Back and Forward never ask (staying decides,
 * and Back and Forward let nothing go at all).
 */
export function whichToKeep(match?: Match): Promise<Keep | null> | undefined {
  const { board, slot } = rivals(useGame.getState(), match);
  return askWhich(board, slot);
}

/** the question itself, of these two games, when both hold real work. A page that does not hold the play asks nothing: it opens nothing either (src/state/play.ts) */
function askWhich(board: SetAside | null, slot: SetAside | null): Promise<Keep | null> | undefined {
  if (!board || !slot || !realWork(board) || !realWork(slot) || !play.acts()) return undefined;
  // one question at a time, and the newest way in is the one that asks: one
  // that stood is answered with nothing, and a load that still waits (the
  // day's list, a puzzle being rated) opens nothing over this one
  useGame.getState().answerKeep(null);
  takeLoadTurn();
  return new Promise((done) => {
    const s = useGame.getState();
    // the clock stands still while the question does, as behind a hidden page
    useGame.setState({ keepAsk: { board, slot, done }, elapsedBefore: s.elapsedMs() });
  });
}

/**
 * A game as the player knows it, in the words the notes and the toasts
 * use: today's daily, the daily of a date, a practice, the player's game
 * on a shared puzzle, a game of a level, or the puzzle being typed in
 * (with the game it was opened over, when that one holds the player's
 * work too).
 */
export function gameName(g: { info: GameInfo | null; custom?: boolean; customBackup?: GameBackup | null }): string {
  const t = translator();
  if (g.custom) {
    const behind = g.customBackup;
    return behind?.info && underWay({ ...behind, custom: false })
      ? t('the puzzle you were typing in, with {game} behind it', { game: gameName({ ...behind, custom: false }) })
      : t('the puzzle you were typing in');
  }
  const info = g.info;
  if (!info) return t('the puzzle you were typing in');
  if (info.dailyKey) return info.dailyKey === localDateKey() ? t('today’s daily') : t('the daily for {date}', { date: dayName(info.dailyKey, t.locale) });
  if (info.adventDoor) return t('door {door} of the advent calendar', { door: info.adventDoor });
  if (info.practiceTech) return t('your {name} practice', { name: t.tech(info.practiceTech) });
  if (info.fromLink) return t('your game on a shared puzzle');
  // Use this game's own mark, even if a different game is on the board.
  if (ratingHidden(useSettings.getState().hideRating, info)) return t('your game');
  return t('your {level} game', { level: t.level(info.level) });
}

/** a game as gameName names it: its info, and for a puzzle being typed in the game behind it */
type Named = { info: GameInfo | null; cells?: CellState[]; custom?: boolean; customBackup?: GameBackup | null };

/**
 * A game's name (gameName) among others: with its rating as shown (shownRating) when
 * another of them has the same name and another rating (two Hard games),
 * so the words say which is which; a rating that tells nothing apart (two
 * copies of one daily) is left out.
 */
export function nameAmong(g: Named, among: Named[]): string {
  const t = translator();
  const plain = gameName(g);
  const others = among.filter((o) => o !== g && gameName(o) === plain);
  if (!g.info || !others.length) return plain;
  // When difficulty is hidden, distinguish the boards by their progress.
  if (ratingHidden(useSettings.getState().hideRating, g.info)) {
    return g.cells ? t('{game} ({n}/81 cells filled)', { game: plain, n: g.cells.filter(c => c.value).length }) : plain;
  }
  return others.some(o => o.info?.score !== g.info?.score)
    ? t('{game} (HoDoKu rating {score})', { game: plain, score: g.info.score }) : plain;
}

/**
 * The notice for a game back where it was left (Back to it, a link or
 * Import asking for a kept game, its puzzle typed in): the game named as
 * the notes name it (gameName), with its rating when the game now in the
 * slot has the same name, so the words say which of two Hard games came
 * back
 */
export function whereLeft(): string {
  const t = translator();
  const g = useGame.getState();
  return t('Back to {game}, where you left it', { game: nameAmong(g, [g, ...(g.setAside ? [g.setAside] : [])]) });
}

/** that the daily or the door on the board keeps the help used on it (keepHelp), so nobody plays it through for a time that cannot go in */
export const helpLine = () => {
  const t = translator();
  return countedOf(useGame.getState().info)?.door
    ? t('You have used help on this door, so its time stays out of everyone’s times')
    : t('You have used help on this daily, so its time stays out of everyone’s times');
};

/** that the daily or the door on the board came with a copy the player brought in (history.ts), for the same reason */
const copyLine = () => {
  const t = translator();
  return countedOf(useGame.getState().info)?.door
    ? t('This door was already solved in the copy you brought in, so its time stays out of everyone’s times')
    : t('This daily was already solved in the copy you brought in, so its time stays out of everyone’s times');
};

/** the dailies and doors from a copy that the player has been told of (withHelp) */
const toldOfCopy = new Set<number>();

/**
 * The notice a game opens with; and, the first time a daily or a door that
 * was helped opens again unsolved, that it keeps its help, as a sentence
 * after it (helpLine). Once for each (dailyStats.ts, tellHelp): the
 * Restart dialog and the win screen say it too, and count. Of one solved
 * elsewhere it says that, while its time would have counted, and once for
 * each while the page is open.
 */
export function withHelp(line: string): string {
  const s = useGame.getState();
  const counted = s.solved ? null : countedOf(s.info);
  if (!counted) return line;
  if (useDailyStats.getState().tellHelp(counted.no)) return `${line}. ${helpLine()}`;
  if (s.assisted || !isStopped(counted.no) || countedClosed(counted) || toldOfCopy.has(counted.no)) return line;
  toldOfCopy.add(counted.no);
  return `${line}. ${copyLine()}`;
}

/**
 * What the toast says when the one slot lets games go (docs/architecture.md,
 * "One slot"): in one sentence, the games gone, listed the language's way,
 * and the one kept. Two games of the same name, among these and the game on
 * the board (`board`), are told apart by their rating (nameAmong). Empty
 * when there is none.
 */
export function letGoLine(gone: SetAside[], kept: SetAside, board?: Named | null): string {
  const t = translator();
  if (!gone.length) return '';
  const all: Named[] = [...gone, kept, ...(board?.info || board?.custom ? [board] : [])];
  const names = gone.map((g) => nameAmong(g, all));
  let list: string;
  try {
    list = new Intl.ListFormat(t.lang, { type: 'conjunction' }).format(names);
  } catch {
    list = names.join(', ');
  }
  const vars = { game: list, games: list, kept: nameAmong(kept, all) };
  return gone.length === 1
    ? t('Only one game in progress is kept at a time: {game} is gone, {kept} is kept', vars)
    : t('Only one game in progress is kept at a time: {games} are gone, {kept} is kept', vars);
}

/** the toast names the games the one slot let go (letGoLine), with the notice the opening brings: in memory only (letGo is never saved) */
function tellLetGo(dropped: SetAside[], kept: SetAside) {
  const text = letGoLine(dropped, kept, useGame.getState());
  if (text) useGame.setState({ letGo: text });
}

const emptyTally = (): GameTally => ({ unaided: {}, hinted: {}, errors: 0, beyond: 0 });

/** the board a kept game comes back to (Back to it, or a link asking for it): where it was left, as after a reload */
function boardOf(back: SetAside): Partial<GameStore> {
  // the board says whether the game was begun, as after a reload
  const g = back.custom && back.customBackup ? back.customBackup : back;
  return {
    info: back.info,
    cells: cloneCells(back.cells),
    custom: !!back.custom,
    customBackup: back.custom ? (back.customBackup ?? null) : null,
    autoCandidates: back.autoCandidates,
    elapsedBefore: back.elapsedBefore,
    startedAt: Date.now(),
    won: back.won,
    paused: back.won,
    solved: !!back.solved || back.won,
    solvedMs: back.solvedMs ?? (back.won ? back.elapsedBefore : null),
    solvedAssisted: back.solvedAssisted ?? (back.won ? (back.assisted ?? false) : null),
    solvedAuto: back.solvedAuto ?? (back.won ? back.autoCandidates : null),
    solvedUntimed: back.solvedUntimed ?? (back.won || back.solved ? !!back.untimed : null),
    dailyKept: back.dailyKept,
    counted: !!g.info && !useSettings.getState().dontCount && playedOn(g),
    assisted: back.assisted ?? false,
    untimed: !!back.untimed,
    markContract: back.markContract ?? 'unknown',
    practiceTarget: back.practiceTarget ?? null,
    practiceFound: !!back.practiceFound,
    practiceFinds: findsOf(back),
    selection: [],
    armedDigit: null,
    history: [],
    future: [],
    hint: null,
    hintWith: null,
    hintAlso: null,
    hintStage: 'hidden',
    // (a question asked of the game that goes, Use Hint? among them, goes with it)
    pendingAssist: null,
    contractPrompt: false,
    errors: [],
    proofs: [],
    revertIndex: null,
    chain: null,
    chainNote: '',
    chainGoal: null,
    chainHandover: null,
    scanPreview: null,
    scanDoubts: [],
    notice: null,
    letGo: null,
    // a puzzle being typed in takes digits, as when it was opened
    ...(back.custom ? { mode: 'digit' as EntryMode } : {})
  };
}

/** the fields of a game's save that asRead reads */
export type SavedGame = Pick<
  GameStore,
  'info' | 'cells' | 'autoCandidates' | 'chainHandover' | 'markContract' | 'won' | 'paused' | 'solved' | 'solvedMs' | 'solvedAssisted' | 'solvedAuto' | 'elapsedBefore' | 'assisted'
> &
  Partial<Pick<GameStore, 'untimed' | 'solvedUntimed'>>;

/** what reading a save changes of it (asRead) */
function readFields(s: SavedGame): Pick<SavedGame, 'paused' | 'solved' | 'solvedMs' | 'solvedAssisted' | 'solvedAuto' | 'solvedUntimed' | 'cells' | 'autoCandidates' | 'chainHandover'> {
  const won = !!s.won;
  // the chain trainer, open when the page went, does not come back: it
  // closes as Close closes it, so the auto candidates it switched on go off
  // with the player's marks back. A save from before the handover was kept
  // has none, and keeps auto as it was
  const board = doneBoard(s);
  return {
    // stopped for finished games, and for one the player paused (a save
    // from before the pause was kept has none: it runs)
    paused: won || !!s.paused,
    // a save from before solved was kept has it when it was won, and the
    // time it was won at
    solved: !!s.solved || won,
    solvedMs: s.solvedMs == null && won ? s.elapsedBefore : s.solvedMs,
    solvedAssisted: s.solvedAssisted == null && won ? s.assisted : s.solvedAssisted,
    solvedAuto: s.solvedAuto == null && won ? s.autoCandidates : s.solvedAuto,
    // (absent before it was kept: as the board's flag, which was absent too)
    solvedUntimed: s.solvedUntimed == null && won ? !!s.untimed : (s.solvedUntimed ?? null),
    // a save from before strikes went with auto candidates off may hold a
    // struck true digit the board cannot show: it goes
    cells: s.info && !board.autoCandidates ? dropHiddenSlips(board.cells, s.info.solution) : board.cells,
    autoCandidates: board.autoCandidates,
    chainHandover: null
  };
}

/**
 * A game's save as a page that reads it takes it in (onRehydrateStorage):
 * a won game stopped, a solve's time and help for a save from before they
 * were kept, the chain trainer open when it was written closed as Close
 * closes it (its auto candidates off again, the player's marks back), and
 * no struck true digit the board cannot show. A page that takes the play
 * back reads its own last write and the save this way (src/main.tsx,
 * clockOnly): a page that read the save and wrote it back with nothing
 * played changed nothing of the game, though the trainer it closed left
 * the save's auto candidates off.
 */
export function asRead<T extends SavedGame>(s: T): T {
  return { ...s, ...readFields(s) };
}

/** the board as Close (and a reload) would leave it with the chain trainer open: the auto candidates it switched on off again, the player's marks back (handBack) */
function doneBoard(s: Pick<GameStore, 'info' | 'cells' | 'autoCandidates' | 'chainHandover' | 'markContract'>): { cells: CellState[]; autoCandidates: boolean } {
  const handover = s.chainHandover && s.autoCandidates && s.info ? s.chainHandover : null;
  return handover ? { cells: handBack(s.cells, handover, s.info!.solution, s.markContract), autoCandidates: false } : { cells: s.cells, autoCandidates: s.autoCandidates };
}

/** the game on the board, as the set-aside slot keeps it: with the chain trainer open, as Close (and a reload) would leave it */
function asideOf(s: GameStore): SetAside {
  const done = doneBoard(s);
  return {
    info: s.info,
    cells: cloneCells(done.cells),
    autoCandidates: done.autoCandidates,
    elapsedBefore: s.elapsedMs(),
    won: s.won,
    solved: s.solved,
    ...(s.solved ? { solvedMs: s.solvedMs, solvedAssisted: s.solvedAssisted, solvedAuto: s.solvedAuto, solvedUntimed: s.solvedUntimed, dailyKept: s.dailyKept } : {}),
    assisted: s.assisted,
    untimed: s.untimed,
    markContract: s.markContract,
    practiceTarget: s.practiceTarget,
    practiceFound: s.practiceFound,
    practiceFinds: s.practiceFinds,
    ...(s.custom ? { custom: true, customBackup: s.customBackup } : {}),
    tally: useStats.getState().game
  };
}

/**
 * A game is counted as begun (src/state/telemetry.ts) the first time its
 * board shows anything beyond the givens (playedOn): the player's first
 * digit, mark or colour, candidates switched on (by Auto, Steps or the
 * chain trainer), an applied hint; or, for a shared position or a pasted
 * grid that opens with any of these on it, the moment it opens. A game
 * the app opens by itself on a first visit, or a link opened and never
 * played, is not a game begun. A practice puzzle may open part-way
 * through, with the app's own digits and candidates on it, so it is begun
 * at the player's own first move (the first entry in its history). The
 * flag lives in memory only; a game resumed from storage is taken as
 * counted when its board shows anything beyond the givens, which is
 * exactly when it was counted, so a reload does not count it again. Two
 * gaps, since nothing about counting is saved: a game whose moves were
 * all undone or erased before a reload counts as begun again at its next
 * move; and a game counted, then left out of the counts across a reload,
 * counts as begun again when the switch goes off. While the device is left out
 * of the counts nothing is marked; when the switch goes off, a game
 * already played on is counted at once (below), ahead of its solve.
 */
export function countFirstMove(s: GameStore, prev: GameStore) {
  // a game won before this change is past counting: its solve was
  // counted, or the device was left out of it
  if (!s.info || s.counted || prev.won) return;
  // a new game's own first state is not a move (a position's entries,
  // put on the board right after, are)
  if (s.info.puzzle !== prev.info?.puzzle) return;
  countStart();
}
useGame.subscribe(countFirstMove);

/** a game as keepHelp looks at it: the one on the board, in the slot, or behind a puzzle being typed in */
type Helpable = { info: GameInfo | null; assisted?: boolean; won: boolean; solved?: boolean; untimed?: boolean };

/** the games the player can go on with at once: the one on the board, the one set aside, and what either gives back */
const gamesInHand = (s: GameStore): (Helpable | null | undefined)[] => [s, s.customBackup, s.setAside, s.setAside?.customBackup];
// (their help is the last to be forgotten: ratingHistory.ts)
asksForGames(() =>
  gamesInHand(useGame.getState()).flatMap((game) =>
    game?.info ? [{ info: game.info, assisted: !!game.assisted, solved: !!game.solved || game.won, untimed: !!game.untimed }] : []
  )
);

/**
 * A daily, or a door of the advent calendar, keeps its help (the owner's
 * decision of 24 December 2026: before it, a hint, then Restart, then a
 * solve without one could go into everyone's times as a time without
 * help, and the win screen suggested it). The moment help is used on a
 * counted game (countedOf) that is not solved, its number is noted on the
 * device (dailyStats.ts, noteHelp); and a counted game that is not solved
 * takes its help back from that note as soon as it is on the board,
 * whatever put it there: Restart, a challenge link that restarts it, the
 * day opened anew after the one slot let it go or the error screen cleared it, the
 * slot, a reload. So `assisted` says of a daily whether it had help at any
 * time before it was solved here, in the counts, the level's record and
 * the share line too. `untimed` is not kept: a restart's time counts in
 * the player's own record as an ordinary puzzle's does.
 *
 * A solved game is past this, whichever way: study after the solve is no
 * help with it. So is a daily first solved without help: that solve
 * stands, its time may still go in, and its replays are the player's own
 * affair (noteHelp refuses them). A daily played as a plain puzzle (its
 * string pasted, its position shared) is not counted, so nothing is noted.
 *
 * Asked at every change of the game, and once as the page takes the play
 * or starts (src/main.tsx), when the saves may hold a game helped under a
 * build from before the note. Only the page that plays writes it.
 */
export function keepHelp(s: GameStore = useGame.getState()) {
  if (!play.acts()) return;
  for (const g of gamesInHand(s)) {
    if (!g?.assisted || g.won || g.solved) continue;
    const counted = countedOf(g.info);
    if (counted) useDailyStats.getState().noteHelp(counted.no);
  }
  const counted = s.solved || s.assisted ? null : countedOf(s.info);
  // (or another page of a browser without Web Locks noted it: taking the help
  // back notes it here too, as the change is heard)
  if (counted && (keepsHelp(useDailyStats.getState(), counted.no) || helpedOnDevice(counted.no))) useGame.setState({ assisted: true });
}
useGame.subscribe((s, prev) => {
  if (s.info !== prev.info || s.assisted !== prev.assisted || s.solved !== prev.solved || s.setAside !== prev.setAside) keepHelp(s);
});

// the question which game to keep is of the two games it names: when the
// board or the slot changes under it (a link followed in the tab, Back, the
// saves read again as the play comes back) it goes, unanswered, as every
// question asked of a game goes with that game
useGame.subscribe((s, prev) => {
  if (s.keepAsk && s.keepAsk === prev.keepAsk && (s.info !== prev.info || s.custom !== prev.custom || s.setAside !== prev.setAside)) s.answerKeep(null);
});

/**
 * The game rests behind the pause card (paused, and not won): the controls
 * the pause card dims beside it are inert then (App.tsx), out of the Tab
 * order and a screen reader's reach, and the store's actions behind them
 * change nothing (resting)
 */
export const useResting = () => useGame(resting);

// a hint appearing takes note of what it was found under, unless the
// action that showed it already did (Check's proof, found earlier)
useGame.subscribe((s, prev) => {
  if (s.hint && s.hint !== prev.hint && s.hintWith === prev.hintWith) {
    const { useUniqueness, hintTechniques } = useSettings.getState();
    useGame.setState({ hintWith: { useUniqueness, techniques: hintTechniques, source: 'hint', markContract: s.markContract } });
  }
});

// the device rejoins the counts: a game already played on while it was
// left out is begun now, before its solve, and before a reload could
// take its board for one already counted
useSettings.subscribe((s, prev) => {
  if (prev.dontCount && !s.dontCount && !useGame.getState().won) countStart();
});

/** counts the game on the board as begun, once, with its kind: not while the device is left out, nor from a view (the page that plays counts it: src/state/play.ts) */
function countStart() {
  if (!play.acts()) return;
  const s = useGame.getState();
  // a solved game is past counting: its start was counted before the
  // win, or the device was left out of it, and its solve too
  if (!s.info || s.counted || s.solved) return;
  if (!(s.info.practiceTech ? s.history.length > 0 : playedOn(s))) return;
  if (useSettings.getState().dontCount) return;
  useGame.setState({ counted: true });
  useTelemetry.getState().track('started', s.info.level, 0, kindOf(s.info), s.info.adventDoor, undefined, s.info.chosen);
}

// the full solve path of the current puzzle, cached — rating a hard puzzle
// can take a few hundred milliseconds and the path never changes — one per
// order array, since Steps follows the player's two settings (stepsOrder,
// src/engine/hintOrders.ts) while practice takes the full engine's; the
// orders are constants, so a call never misses for a fresh array
const pathCache = new Map<Tech[], { puzzle: string; steps: Step[] }>();

/**
 * Ordered list of solver steps from the puzzle's start to its solution, by
 * sudokUI's engine. `order` is the full engine's by default (practice);
 * Steps passes the player's (stepsOrder). The rating and the techniques
 * named beside it are HoDoKu's own path's (src/engine/published.ts).
 */
export function solvePath(puzzle: string, order: Tech[] = SOLVE_ORDER): Step[] {
  const hit = pathCache.get(order);
  if (hit?.puzzle === puzzle) return hit.steps;
  const steps = ratePuzzle(puzzle, order)?.steps ?? [];
  pathCache.set(order, { puzzle, steps });
  return steps;
}

/* ---------- shareable position links (#s=<payload>): positionCode.ts ---------- */
export { encodePosition, decodePosition, readPosition } from './positionCode';
export type { PositionRefusal } from './positionCode';

export type PuzzleValidation =
  | { ok: true; score: number; level: Level }
  | { ok: false; reason: string };

/**
 * Full pre-play validation of a puzzle string: well-formed, no conflicting
 * givens, exactly one solution (brute-force counted), then rated. On the
 * main thread, all of it: the checks take under a millisecond, but rating
 * a hard puzzle HoDoKu's way takes one to two seconds (AI Escargot about
 * 1.5 s, more on a slow phone), and the page can neither paint nor take a
 * touch meanwhile. A puzzle to be played is therefore checked by
 * validatePuzzleOff, which rates it in the worker; this is what it falls
 * back on where there is no worker. The checks before the rating are
 * src/engine/validity.ts's, which the worker runs too.
 */
export function validatePuzzle(puzzle: string): PuzzleValidation {
  // the reason is shown to the player, in their language
  const t = translator();
  const fault = puzzleFault(puzzle);
  if (fault) return { ok: false, reason: faultReason(t, fault) };
  // the published rating: HoDoKu's level and score (src/engine/published.ts)
  const rating = hodokuFigure(puzzle);
  if (!rating) return { ok: false, reason: unratedText(t) };
  return { ok: true, score: rating.score, level: rating.level };
}

/**
 * validatePuzzle with the rating worked out off the main thread, for every
 * puzzle that opens to be played with a fresh rating: Import's Load (a
 * string, a link, a grid as text), a link the app opens (#p=, #s=), a
 * puzzle typed in, a Learn example. The checks run here, where they cost
 * under a millisecond and say in the player's language why a puzzle is
 * refused; the rating comes from the rating worker through the page's
 * cache (rateOff.ts: an answer the Import dialog's preview already has is
 * used as it is, one it awaits is joined). A worker that could not answer
 * is asked once more, a fresh one; where none can (no Worker here, or it
 * failed again), the main thread rates as before. The figure is the one
 * the main thread gives, so the game holds the same rating whichever
 * worked it out, and shows it or not by the player's setting, as ever.
 */
export async function validatePuzzleOff(puzzle: string, rate = rateOff): Promise<PuzzleValidation> {
  const fault = puzzleFault(puzzle);
  if (fault) return { ok: false, reason: faultReason(translator(), fault) };
  let answer = await rate(puzzle);
  if (answer === undefined) answer = await rate(puzzle);
  if (answer === undefined) return validatePuzzle(puzzle);
  if (!answer) return { ok: false, reason: unratedText(translator()) };
  return { ok: true, score: answer.score, level: answer.level };
}

/** Rate an imported puzzle off the main thread (validatePuzzleOff); null
 *  unless it is a proper unique-solution sudoku. For a Learn example. */
export async function rateImport(puzzle: string): Promise<{ score: number; level: Level } | null> {
  const v = await validatePuzzleOff(puzzle);
  return v.ok ? { score: v.score, level: v.level } : null;
}

/** the game on the board as a waiting import looks at it: which game, not where it stands */
const gameOnBoard = (s: Pick<GameStore, 'info' | 'custom'>): string =>
  [s.info?.puzzle ?? '', s.info?.dailyKey ?? '', s.info?.adventDoor ?? '', s.info?.practiceTech ?? '', s.custom ? 'custom' : ''].join('|');

/** the number of the latest load asked for, whatever asked it: one asked before it is no longer wanted */
let loadTurn = 0;

/**
 * A turn for a load that waits (on a rating, a day's list): true while no
 * load has been asked since, by whatever (Import's Load, Check & play, a
 * Learn example, an address, a day's daily or a door by its link). The
 * newest asked is the one that opens: an older one whose wait ends first
 * is dropped before it can open over it.
 */
export function takeLoadTurn(): () => boolean {
  const mine = ++loadTurn;
  return () => mine === loadTurn;
}

/** the games the player has asked for that are still being fetched, rated or made: whether each is still wanted */
const onTheirWay = new Set<{ wanted: () => boolean }>();

/**
 * A game the player asked for, from the press until it is on the board or
 * is not to come: New, Import, a link, the daily, a door, a Learn example.
 * What the app opens by itself on a first visit (today's door, the easy
 * puzzle) gives way to it from its first moment (chosenSettled). Once
 * `wanted` says no (the dialog closed, Back pressed, a newer wish) it
 * holds nothing back, however long its file or its rating takes to come.
 */
export async function whileChosen<T>(work: Promise<T>, wanted = () => true): Promise<T> {
  const one = { wanted };
  onTheirWay.add(one);
  try {
    return await work;
  } finally {
    onTheirWay.delete(one);
  }
}

/** a game the player asked for, and still wants, is on its way (whileChosen) */
export const chosenComing = () => [...onTheirWay].some((one) => one.wanted());

/** Resolves once no chosen game is on its way: it is on the board, or is not to come. Looked at again and again, as a dialog closed or a Back tells nobody here. */
export async function chosenSettled(): Promise<void> {
  while (chosenComing()) await new Promise((done) => setTimeout(done, 50));
}

/**
 * Opens a game the app chose by itself under the line that stands over the
 * empty board: why what the player asked for did not come. A game that
 * opens takes the toast away, and this one would do it before it is read.
 */
export function openUnderNotice(open: () => void): void {
  const { notice } = useGame.getState();
  open();
  if (notice) useGame.setState({ notice });
}

/**
 * Whether a puzzle being rated for an import may still open when its
 * rating comes: no load asked since (takeLoadTurn, taken here), the
 * caller's own check (`still`: the dialog open, the box holding the same
 * text, the address the same), this page still holding the play
 * (play.ts), and the same game on the board as when it was asked (none
 * started meanwhile, by New, a link or a door). The rating is the slow
 * part and waits; what it opens is decided after, at once.
 */
export function stillAsked(get: () => GameStore, still: () => boolean): () => boolean {
  const turn = takeLoadTurn();
  const on = gameOnBoard(get());
  return () => turn() && still() && play.acts() && gameOnBoard(get()) === on;
}

/** a game the page holds, as far as keptGame looks at it */
type Held = { info: GameInfo | null; won: boolean };

/**
 * The game that Load puzzle brings back where it was left when the
 * puzzle is pasted into Import, its string or a link to it (importPuzzle;
 * openAppLink in src/ui/links.ts), rather than opening the puzzle afresh:
 * the one on the board, unsolved and no practice, unless a puzzle is
 * being typed in over it; else, in resumeSetAside's order, the one behind
 * a puzzle being typed in, the one set aside, and the one behind a puzzle
 * being typed in that was set aside, on the same terms. Null when the
 * puzzle would open as a new game. A game brought back shows its own
 * rating, which an older build or a published daily may have given it,
 * so the Import dialog's preview reads it from here (src/ui/importRating.ts).
 */
export function keptGame(
  s: Held & { custom: boolean; customBackup: Held | null; setAside: (Held & { custom?: boolean; customBackup?: Held | null }) | null },
  puzzle: string
): GameInfo | null {
  const p = puzzle.replace(/0/g, '.');
  const same = (held: Held | null | undefined): GameInfo | null =>
    held?.info && held.info.puzzle === p && !held.info.practiceTech && !held.won ? held.info : null;
  if (!s.custom && same(s)) return s.info;
  const behind = s.custom ? same(s.customBackup) : null;
  if (behind) return behind;
  const back = s.setAside;
  if (back && !back.custom && same(back)) return back.info;
  return back?.custom ? same(back.customBackup) : null;
}
