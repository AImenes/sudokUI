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
  cruxIndex,
  fitForLevel,
  hits,
  limitFor,
  GeneratedPuzzle,
  Target
} from './generator';
import { ratePuzzle, Rating } from './humanSolver';
import { transformPuzzle } from './transform';
import { parseGrid } from './board';
import { justify, Move, Budget } from './justify';
import type { Step } from './steps';
import { Level, LevelPick, Tech, TECHS, SOLVE_ORDER, NO_UNIQUENESS_ORDER } from './ratings';
import { puzzleFault } from './validity';
import type { PuzzleFault } from './validity';
import { Aim, gapOf, aimWithin } from './aim';

export interface PoolEntry {
  puzzle: string;
  score: number;
  level: Level;
  techs: Tech[];
  /** passes its band's filters, so it may be served for the band; absent means yes */
  fit?: boolean;
  /**
   * The rating without the uniqueness techniques, for a player who does
   * not use them (settings.useUniqueness), where it is known: the entry's
   * own when its path takes no uniqueness step (the path is then the same
   * without them), else worked out for a request from such a player.
   * Absent, the puzzle is not served to that player by level.
   */
  plain?: { score: number; level: Level; fit: boolean };
}

export type WorkerRequest =
  /** noUniqueness: the player does not use uniqueness, so the level must hold without it (docs/architecture.md) */
  | { id: number; kind: 'level'; level: LevelPick; maxAttempts?: number; urgent?: boolean; seeds?: string[]; noUniqueness?: boolean }
  | { id: number; kind: 'tech'; tech: Tech; maxAttempts?: number; urgent?: boolean; seeds?: string[] }
  /** a puzzle of a level, or of any (null), rated within a rating's window (src/engine/aim.ts, aimWithin); noUniqueness as a level request has it */
  | { id: number; kind: 'aim'; level: Level | null; rating: number; noUniqueness?: boolean }
  /** what justifies a move in a position: the values as 81 characters and
   *  the candidates of the empty cells as masks (src/engine/justify.ts) */
  | { id: number; kind: 'justify'; values: string; cands: number[]; move: Move; budget?: Budget; noUniqueness?: boolean }
  /** a puzzle's rating, with or without the uniqueness techniques: off the main thread, since a hard one takes a second */
  | { id: number; kind: 'rate'; puzzle: string; noUniqueness: boolean }
  /** the rating the Import dialog shows before a puzzle is loaded: checked as Load checks it first (previewRating) */
  | { id: number; kind: 'preview'; puzzle: string; noUniqueness: boolean }
  /** the rating page's rating of a pasted puzzle, with its crux, or why Load would refuse it (explainRating) */
  | { id: number; kind: 'explain'; puzzle: string }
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
  /** null when the puzzle could not be rated (not one solution) */
  | { id: number; type: 'rated'; rating: { score: number; level: Level } | null }
  /** null where Load would refuse the puzzle */
  | { id: number; type: 'previewed'; preview: Previewed | null }
  | { id: number; type: 'explained'; answer: Explained };

export type GenerationRequest = Exclude<WorkerRequest, { kind: 'cancel' | 'justify' | 'rate' | 'preview' | 'explain' | 'aim' }>;
export type AimRequest = Extract<WorkerRequest, { kind: 'aim' }>;
export type JustifyRequest = Extract<WorkerRequest, { kind: 'justify' }>;
export type RateRequest = Extract<WorkerRequest, { kind: 'rate' | 'preview' | 'explain' }>;

/** Serve a rate request: the puzzle rated in full in the order asked for; a preview's as previewRating has it, the rating page's as explainRating has it. */
export function serveRate(req: RateRequest, post: (msg: WorkerResponse) => void): void {
  if (req.kind === 'explain') {
    post({ id: req.id, type: 'explained', answer: explainRating(req.puzzle) });
    return;
  }
  if (req.kind === 'preview') {
    post({ id: req.id, type: 'previewed', preview: previewRating(req.puzzle, req.noUniqueness) });
    return;
  }
  const r = ratePuzzle(req.puzzle, req.noUniqueness ? NO_UNIQUENESS_ORDER : SOLVE_ORDER);
  post({ id: req.id, type: 'rated', rating: r ? { score: r.score, level: r.level } : null });
}

/** does a solve path take a uniqueness step: only then can its rating without them differ */
export const usesUniqueness = (r: Rating): boolean => r.steps.some((s) => TECHS[s.tech].category === 'Uniqueness');

/**
 * What the Import dialog's preview (src/ui/importRating.ts) gets back for
 * a puzzle: the level and score for the player's setting, and HoDoKu's,
 * the figure the game holds once loaded, which a figure of the player's
 * own is marked against on the top bar (ratingNote). The figures alone:
 * no technique, no step, nothing of the path or the solution.
 */
export interface Previewed {
  score: number;
  level: Level;
  hodoku: { score: number; level: Level };
}

/**
 * The rating a puzzle opened by Load puzzle would show, or null where
 * Load would refuse it: checked as Load checks it (validity.ts) and rated
 * HoDoKu's way, as Load rates it (gameStore.ts, validatePuzzle); for a
 * player who does not use uniqueness (noUniqueness), whose board shows
 * the rating without it (playerRating.ts), rated again without it where
 * its path takes a uniqueness step (a path without one is the same path
 * either way, as toEntry has it). Both figures are needed: the second is
 * the one shown, and the first says whether it is marked as the player's
 * own.
 */
export function previewRating(puzzle: string, noUniqueness: boolean): Previewed | null {
  if (puzzleFault(puzzle)) return null;
  const hodoku = ratePuzzle(puzzle, SOLVE_ORDER);
  if (!hodoku) return null;
  const shown = noUniqueness && usesUniqueness(hodoku) ? ratePuzzle(puzzle, NO_UNIQUENESS_ORDER) : hodoku;
  return shown && { score: shown.score, level: shown.level, hodoku: { score: hodoku.score, level: hodoku.level } };
}

/**
 * What the rating page (src/ratePage/ratePage.ts) gets back for a pasted
 * puzzle: why Load would refuse it (src/engine/validity.ts; `unrated`, the
 * one solution found but no rating), or its published rating, HoDoKu's
 * figure with the uniqueness techniques on, as Load rates it
 * (gameStore.ts, validatePuzzle) and as HoDoKu rates, and the technique of
 * its crux: the single most expensive step of the solving path, the one
 * whose technique scores highest, as the Steps panel marks it
 * (generator.ts, cruxIndex); null for a path of singles alone, which has
 * no crux. The page keeps the crux to itself until the visitor asks for
 * it. Nothing else of the path, and nothing of the solution.
 */
export type Explained =
  | { fault: PuzzleFault }
  | { unrated: true }
  | { score: number; level: Level; crux: Tech | null };

export function explainRating(puzzle: string): Explained {
  const fault = puzzleFault(puzzle);
  if (fault) return { fault };
  const rating = ratePuzzle(puzzle, SOLVE_ORDER);
  if (!rating) return { unrated: true };
  const at = cruxIndex(rating.steps);
  return { score: rating.score, level: rating.level, crux: at >= 0 ? rating.steps[at].tech : null };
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
  const did = j.steps.filter((s) => s.tech === j.tech).map((s) => ({ placements: s.placements, eliminations: s.eliminations }));
  post({ id: req.id, type: 'justified', tech: j.tech, direct: j.direct, steps: j.steps.length, did });
}

/** work per macrotask, so a cancel message gets through within this long */
const SLICE_MS = 40;

/**
 * A rated puzzle as the pools keep it. `plain` is its rating without the
 * uniqueness techniques where one was worked out; without it, the entry's
 * own stands in when its path takes no uniqueness step.
 */
export function toEntry({ puzzle, rating }: GeneratedPuzzle, plain: Rating | null = null): PoolEntry {
  const fit = fitForLevel(puzzle, rating);
  const without = plain ?? (usesUniqueness(rating) ? null : rating);
  return {
    puzzle,
    score: rating.score,
    level: rating.level,
    // pool under *clean* techniques only, so practice puzzles never need
    // something harder than the target before it appears
    techs: cleanTechniques(rating),
    fit,
    ...(without && { plain: { score: without.score, level: without.level, fit: without === rating ? fit : fitForLevel(puzzle, without) } })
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
  // a level for a player who does not use uniqueness: the level must hold
  // without it. A waiting player's candidates (and every seed) are rated
  // without it alone, capped at the level, and only the answer is rated
  // HoDoKu's way as well; a background top-up rates HoDoKu's way in full
  // and again without uniqueness where the path takes a uniqueness step
  const plainLevel = req.kind === 'level' && !!req.noUniqueness;
  let attempts = 0;

  /** a candidate: rated HoDoKu's way, or (plainFirst) without uniqueness only, capped */
  const next = (): (GeneratedPuzzle & { plainFirst: boolean }) | null => {
    const seed = seeds.pop();
    if (seed === undefined) {
      attempts++;
      const plainFirst = plainLevel && !!req.urgent;
      const result = attemptFor(target, !!req.urgent, plainFirst ? NO_UNIQUENESS_ORDER : SOLVE_ORDER);
      return result && { ...result, plainFirst };
    }
    const puzzle = transformPuzzle(seed);
    const rating = ratePuzzle(puzzle, plainLevel ? NO_UNIQUENESS_ORDER : SOLVE_ORDER, limit);
    return rating ? { puzzle, rating, plainFirst: plainLevel } : null;
  };

  const slice = () => {
    if (cancelled()) return;
    const end = performance.now() + SLICE_MS;
    const entries: PoolEntry[] = [];
    const flush = () => entries.length && post({ id: req.id, type: 'candidates', entries });
    do {
      const result = next();
      if (!result) continue;
      const { puzzle, plainFirst } = result;
      // the rating the target is judged by, and the one without uniqueness
      const plain = plainFirst ? result.rating : plainLevel && usesUniqueness(result.rating) ? ratePuzzle(puzzle, NO_UNIQUENESS_ORDER) : null;
      if (hits(target, puzzle, plain ?? result.rating)) {
        const rating = plainFirst ? ratePuzzle(puzzle) : result.rating;
        if (rating) {
          flush();
          post({ id: req.id, type: 'done', entry: toEntry({ puzzle, rating }, plain) });
          return;
        }
      }
      // a candidate rated without uniqueness alone has no HoDoKu rating to be pooled by
      if (!plainFirst) entries.push(toEntry(result, plain));
    } while (attempts < maxAttempts && performance.now() < end);
    flush();
    if (attempts >= maxAttempts) {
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
 * rated in full (and again without uniqueness where the player does not
 * use it and the path takes a uniqueness step, as a level's top-up does),
 * until one hits the aim: of the level asked for, or of any, fit to be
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
  const noUniqueness = !!req.noUniqueness;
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
      const result = attempt();
      if (!result) continue;
      const plain = noUniqueness && usesUniqueness(result.rating) ? ratePuzzle(result.puzzle, NO_UNIQUENESS_ORDER) : null;
      const entry = toEntry(result, plain);
      const gap = gapOf(aim, entry, noUniqueness);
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
    if (req.kind === 'justify') {
      serveJustify(req, (msg) => postMessage(msg));
      return;
    }
    if (req.kind === 'rate' || req.kind === 'preview' || req.kind === 'explain') {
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
