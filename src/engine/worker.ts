// Background puzzle generation (docs/generator.md). A request names a band
// or a technique. Urgent requests, from a player who is waiting, rate each
// candidate only as far as the target allows; background top-ups rate
// every candidate in full, so one search stocks the pools of every band
// and technique it turns up. A request may carry seed puzzles, each served
// through a random isomorphism and rated, before anything is generated.
// A third kind of request aims for a rating (New game's "Aim for a
// rating", docs/new-game.md): every candidate rated in full, until one of
// the level asked for is rated near enough the aim (aim.ts, aimWithin).
import {
  attemptFor,
  attemptInFull,
  cleanTechniques,
  fitForLevel,
  hits,
  limitFor,
  GeneratedPuzzle,
  Target
} from './generator';
import { findStep, ratePuzzle, type Rating } from './humanSolver';
import { publishedRating, hodokuFigure, hodokuCrux } from './published';
import { transformPuzzle } from './transform';
import { parseGrid, type Grid } from './board';
import { justify, Move, Budget } from './justify';
import type { Step, CellDigit } from './steps';
import { Level, LevelPick, Tech, TECHS, SOLVE_ORDER, NO_UNIQUENESS_ORDER } from './ratings';
import { puzzleFault } from './validity';
import type { PuzzleFault } from './validity';
import { Aim, gapOf, aimWithin } from './aim';

/** Local developer measurement of this candidate alone, including its rating.
 * A transformed seed is timed separately from a freshly generated puzzle. */
export interface GenerationTiming {
  ms: number;
  seeded: boolean;
}

export interface PoolEntry {
  generation?: GenerationTiming;
  puzzle: string;
  score: number;
  level: Level;
  techs: Tech[];
  /** passes its band's filters, so it may be served for the band; absent means yes */
  fit?: boolean;
}

export type WorkerRequest =
  /** a puzzle of a level, the same for every player: the uniqueness setting changes the hints only */
  | { id: number; kind: 'level'; level: LevelPick; maxAttempts?: number; urgent?: boolean; seeds?: string[]; profile?: boolean }
  | { id: number; kind: 'tech'; tech: Tech; maxAttempts?: number; urgent?: boolean; seeds?: string[]; profile?: boolean }
  /** a puzzle of a level, or of any (null), rated within a rating's window (src/engine/aim.ts, aimWithin) */
  | { id: number; kind: 'aim'; level: Level | null; rating: number; profile?: boolean }
  /** what justifies a move in a position: the values as 81 characters and
   *  the candidates of the empty cells as masks (src/engine/justify.ts) */
  | { id: number; kind: 'justify'; values: string; cands: number[]; move: Move; budget?: Budget; noUniqueness?: boolean; fromStart?: Tech }
  /** the rating the Import dialog shows before a puzzle is loaded: checked as Load checks it first (previewRating) */
  | { id: number; kind: 'preview'; puzzle: string }
  /** the rating page's rating of a pasted puzzle, with its crux, or why Load would refuse it (explainRating) */
  | { id: number; kind: 'explain'; puzzle: string }
  | { id: number; kind: 'developerRating'; puzzle: string }
  | { id: number; kind: 'cancel' };

export type WorkerResponse =
  | { id: number; type: 'candidates'; entries: PoolEntry[] }
  | { id: number; type: 'progress'; attempts: number }
  /** a search for a rating: the nearest puzzle so far that could be served for the aim, each nearer than the one before */
  | { id: number; type: 'closest'; entry: PoolEntry }
  | { id: number; type: 'done'; entry: PoolEntry }
  | { id: number; type: 'failed'; attempts: number }
  /** `did`: what each step of the credited technique on the way to the move does, in the path's order (a practice tells one instance of its technique from another by it: src/state/gameStore.ts, newFind) */
  | { id: number; type: 'justified'; tech: Tech | null; direct: boolean; steps: number; did?: Pick<Step, 'placements' | 'eliminations'>[] }
  /** null where Load would refuse the puzzle */
  | { id: number; type: 'previewed'; preview: Previewed | null }
  | { id: number; type: 'developerRating'; result: DeveloperRating | null }
  | { id: number; type: 'explained'; answer: Explained };

/** Developer mode's path cost (src/ui/DeveloperTools.tsx): the sum of the step prices of sudokUI's own solution. Not the sudokUI rating (src/sudokuiRating/). */
export interface DeveloperRating {
  score: number;
  steps: number;
  ms: number;
}

/** From the original givens with the full sudokUI order. Keep solutions
 * and technique names out of the developer panel while playing. */
export function developerRating(puzzle: string): DeveloperRating | null {
  const started = performance.now();
  const path = ratePuzzle(puzzle);
  return path?.solvable ? { score: path.score, steps: path.steps.length, ms: performance.now() - started } : null;
}

export type GenerationRequest = Exclude<WorkerRequest, { kind: 'cancel' | 'justify' | 'preview' | 'explain' | 'developerRating' | 'aim' }>;
export type AimRequest = Extract<WorkerRequest, { kind: 'aim' }>;
export type JustifyRequest = Extract<WorkerRequest, { kind: 'justify' }>;
export type RateRequest = Extract<WorkerRequest, { kind: 'preview' | 'explain' }>;

/** Serve a rate request: a preview's as previewRating has it, the rating page's as explainRating has it. */
export function serveRate(req: RateRequest, post: (msg: WorkerResponse) => void): void {
  if (req.kind === 'explain') {
    post({ id: req.id, type: 'explained', answer: explainRating(req.puzzle) });
    return;
  }
  post({ id: req.id, type: 'previewed', preview: previewRating(req.puzzle) });
}

/**
 * What the Import dialog's preview (src/ui/importRating.ts) gets back for
 * a puzzle: the level and score the game holds once loaded, the same for
 * every player (the owner's decision of 18 December 2026,
 * docs/hodoku-comparison-2026-12.md). The figures alone: no technique, no
 * step, nothing of the path or the solution.
 */
export interface Previewed {
  score: number;
  level: Level;
}

/**
 * The rating a puzzle opened by Load puzzle would show, or null where
 * Load would refuse it: checked as Load checks it (validity.ts) and rated
 * HoDoKu's way, as Load rates it (gameStore.ts, validatePuzzleOff, which
 * asks this very function through src/state/rateOff.ts).
 */
export function previewRating(puzzle: string): Previewed | null {
  if (puzzleFault(puzzle)) return null;
  return hodokuFigure(puzzle);
}

/**
 * What the rating page (src/ratePage/ratePage.ts) gets back for a pasted
 * puzzle: why Load would refuse it (src/engine/validity.ts; `unrated`, the
 * one solution found but no rating), or its published rating, HoDoKu's
 * figure, as Load rates it (gameStore.ts, validatePuzzle) and as HoDoKu
 * rates, and the technique of its crux: the single most expensive step of
 * HoDoKu's solving path, the one whose technique scores highest
 * (published.ts, hodokuCrux), so the crux and the figure come from the one
 * path; null for a path of singles alone, which has no crux. Until 19
 * December 2026 the crux was taken on sudokUI's path, which can differ. The
 * page keeps the crux to itself until the visitor asks for it. Nothing
 * else of the path, and nothing of the solution. A grid already solved is
 * the one that Load refuses and the page rates: HoDoKu's Easy 0, and of our
 * own rating it says that there is nothing to rate (ratePage.ts, ownPart).
 */
export type Explained =
  | { fault: PuzzleFault }
  | { unrated: true }
  | { score: number; level: Level; crux: Tech | null };

export function explainRating(puzzle: string): Explained {
  const fault = puzzleFault(puzzle);
  if (fault && fault.fault !== 'solved') return { fault };
  // the figure and the crux both HoDoKu's, from its one path, so the crux
  // revealed is the step the rating shown is about
  const rated = hodokuCrux(puzzle);
  return rated ? { score: rated.score, level: rated.level, crux: rated.crux } : { unrated: true };
}

/** The ordinary move tally accepts a proof that reaches a technique later.
 * A drill begun at the givens needs a step already available on this board.
 * This extra check runs only for a matching credit, in the worker. */
function practiceStep(g: Grid, proof: Step) {
  const covers = (elims: CellDigit[]) => proof.eliminations.every(p =>
    elims.some(c => c.cell === p.cell && c.digit === p.digit));
  const now = findStep(proof.tech, g, covers);
  return now && proof.placements.every(p =>
    now.placements.some(c => c.cell === p.cell && c.digit === p.digit)) ? now : null;
}

/** Serve a justify request: the position rebuilt from the message, the verdict posted. */
export function serveJustify(req: JustifyRequest, post: (msg: WorkerResponse) => void): void {
  const g = parseGrid(req.values);
  if (!g) {
    post({ id: req.id, type: 'justified', tech: null, direct: false, steps: 0 });
    return;
  }
  for (let i = 0; i < 81; i++) if (!g.values[i] && req.cands[i]) g.cands[i] &= req.cands[i];
  const j = justify(g, req.move, req.budget, req.noUniqueness ? NO_UNIQUENESS_ORDER : SOLVE_ORDER);
  const steps = j.steps.filter((s) => s.tech === j.tech);
  let did = steps.map((s) => ({ placements: s.placements, eliminations: s.eliminations }));
  if (j.tech && req.fromStart === j.tech && TECHS[j.tech].category !== 'Singles' && steps.length) {
    const proof = steps.find(s => (req.move.placed ? s.placements : s.eliminations)
      .some(p => p.cell === req.move.cell && p.digit === req.move.digit)) ?? steps[steps.length - 1];
    const active = proof === j.steps[0] ? proof : practiceStep(g, proof);
    did = active ? [{ placements: active.placements, eliminations: active.eliminations }] : [];
  }
  post({ id: req.id, type: 'justified', tech: j.tech, direct: j.direct, steps: j.steps.length, did });
}

/** work per macrotask, so a cancel message gets through within this long */
const SLICE_MS = 40;

/** A rated puzzle as the pools keep it. */
export function toEntry({ puzzle, rating }: GeneratedPuzzle): PoolEntry {
  const fit = fitForLevel(puzzle, rating);
  return {
    puzzle,
    score: rating.score,
    level: rating.level,
    // pool under *clean* techniques only, so practice puzzles never need
    // something harder than the target before it appears
    techs: cleanTechniques(rating),
    fit
  };
}

/**
 * Serve one request: seeds first, then generation, in time slices until a
 * puzzle hits the target or the attempts run out (seeds do not count as
 * attempts). Every rated puzzle that is not the answer is reported for
 * pooling, once per slice; the answer is reported once, as done, so the
 * player does not meet it again from the pool.
 */
export function serve(
  req: GenerationRequest,
  post: (msg: WorkerResponse) => void,
  schedule: (next: () => void) => void,
  cancelled: () => boolean
): void {
  const target: Target = req.kind === 'level' ? { kind: 'level', level: req.level } : { kind: 'tech', tech: req.tech };
  const maxAttempts = req.maxAttempts ?? (req.kind === 'tech' ? 3000 : 400);
  const seeds = [...(req.seeds ?? [])];
  const limit = limitFor(target);
  let attempts = 0;

  /** a candidate, rated (capped at the target where a player is waiting) */
  const next = (): GeneratedPuzzle | null => {
    const seed = seeds.pop();
    if (seed === undefined) {
      attempts++;
      return attemptFor(target, !!req.urgent);
    }
    const puzzle = transformPuzzle(seed);
    const rating = publishedRating(puzzle, limit);
    return rating ? { puzzle, rating } : null;
  };

  const slice = () => {
    if (cancelled()) return;
    const end = performance.now() + SLICE_MS;
    const entries: PoolEntry[] = [];
    const flush = () => entries.length && post({ id: req.id, type: 'candidates', entries });
    do {
      // A zero generation budget still permits every supplied seed, even
      // when trying them takes more than one slice.
      if (!seeds.length && attempts >= maxAttempts) break;
      const seeded = seeds.length > 0;
      const started = req.profile ? performance.now() : undefined;
      const result = next();
      if (!result) continue;
      const entry = toEntry(result);
      if (started !== undefined) entry.generation = { ms: performance.now() - started, seeded };
      if (hits(target, result.puzzle, result.rating)) {
        flush();
        post({ id: req.id, type: 'done', entry });
        return;
      }
      entries.push(entry);
    } while (performance.now() < end);
    flush();
    if (!seeds.length && attempts >= maxAttempts) {
      post({ id: req.id, type: 'failed', attempts });
      return;
    }
    post({ id: req.id, type: 'progress', attempts });
    schedule(slice);
  };
  slice();
}

/**
 * Serve a search for a rating: generation in time slices, every candidate
 * rated in full, until one hits the aim: of the level asked for, or of any, fit to be
 * served for its level and rated within the aim's window (src/engine/aim.ts,
 * aimWithin).
 * The answer is reported once, as done; every other rated puzzle for
 * pooling, once per slice; and each puzzle nearer the aim than any before
 * it as the closest so far, which the player may choose to play. The
 * search has no end of its own: whoever asked stops it (a cancel), as New
 * game does after a minute. `attempt` makes one candidate: the
 * generator's, or a test's own.
 */
export function serveAim(
  req: AimRequest,
  post: (msg: WorkerResponse) => void,
  schedule: (next: () => void) => void,
  cancelled: () => boolean,
  attempt: () => GeneratedPuzzle | null = attemptInFull
): void {
  const aim: Aim = { level: req.level, rating: req.rating };
  const within = aimWithin(aim.rating);
  let attempts = 0;
  let nearest = Infinity;

  const slice = () => {
    if (cancelled()) return;
    const end = performance.now() + SLICE_MS;
    const entries: PoolEntry[] = [];
    const flush = () => entries.length && post({ id: req.id, type: 'candidates', entries });
    do {
      attempts++;
      const started = req.profile ? performance.now() : undefined;
      const result = attempt();
      if (!result) continue;
      const entry = toEntry(result);
      if (started !== undefined) entry.generation = { ms: performance.now() - started, seeded: false };
      const gap = gapOf(aim, entry);
      if (gap !== null && gap <= within) {
        flush();
        post({ id: req.id, type: 'done', entry });
        return;
      }
      entries.push(entry);
      if (gap !== null && gap < nearest) {
        nearest = gap;
        post({ id: req.id, type: 'closest', entry });
      }
    } while (performance.now() < end);
    flush();
    post({ id: req.id, type: 'progress', attempts });
    schedule(slice);
  };
  slice();
}

// ---- the worker itself ----

const cancelled = new Set<number>();

if (typeof self !== 'undefined' && typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = (e: MessageEvent<WorkerRequest>) => {
    const req = e.data;
    if (req.kind === 'cancel') {
      cancelled.add(req.id);
      return;
    }
    if (req.kind === 'developerRating') {
      postMessage({ id: req.id, type: 'developerRating', result: developerRating(req.puzzle) } satisfies WorkerResponse);
      return;
    }
    if (req.kind === 'justify') {
      serveJustify(req, (msg) => postMessage(msg));
      return;
    }
    if (req.kind === 'preview' || req.kind === 'explain') {
      serveRate(req, (msg) => postMessage(msg));
      return;
    }
    if (req.kind === 'aim') {
      serveAim(
        req,
        (msg) => postMessage(msg),
        (next) => setTimeout(next, 0),
        () => cancelled.delete(req.id)
      );
      return;
    }
    serve(
      req,
      (msg) => postMessage(msg),
      (next) => setTimeout(next, 0),
      () => cancelled.delete(req.id)
    );
  };
}
