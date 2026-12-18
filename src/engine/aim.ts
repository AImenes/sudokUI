// "Aim for a rating" (New game, docs/new-game.md): the player names a
// rating, and a level or none, and a search finds a puzzle of it. Here,
// what an aim is, kept apart from the interface so the generator's worker
// and the puzzle pools judge a puzzle by the same rule.
import type { Level } from './ratings';
import type { PoolEntry } from './worker';

/** the ratings an aim is set in: tens */
export const AIM_STEP = 10;

/**
 * Where the aim's scale ends. Its end means "this or above": the rare
 * ratings past it (Extreme alone has them, about one of its puzzles in
 * six) are asked for together.
 */
export const AIM_TOP = 4000;

/** how near the aim a puzzle's rating must be to be the answer, at the least: within this, either way */
export const AIM_WITHIN = 10;

/**
 * Above 500 the window grows with the aim: within this many per cent of it.
 * The ratings thin out as they rise (ratingSpread.json): within ten of 3000
 * lies one generated puzzle in 2,300, within 2% of it one in 400. Two per
 * cent is ten at 500, so the two rules meet there, and it is the smallest
 * round share at which a minute's search has better than an even chance at
 * every level's upper end and all through Extreme (ratingSpread.ts,
 * reachOf).
 */
export const AIM_WITHIN_PER_CENT = 2;

/** how near an aim a puzzle's rating must be to be its answer: within 10, or within 2% of the aim above 500 */
export const aimWithin = (rating: number): number => Math.max(AIM_WITHIN, Math.floor((rating * AIM_WITHIN_PER_CENT) / 100));

/** how long a search runs before it stops by itself (src/state/aimSearch.ts) */
export const AIM_SEARCH_MS = 60_000;

/** what a player aims for: a rating, in tens, and a level or any (null) */
export interface Aim {
  level: Level | null;
  rating: number;
}

/**
 * How far a rating is from the aim. An aim at the scale's end asks for
 * that rating or any above it, so a rating past the end is no distance
 * from it.
 */
export function aimGap(aim: Aim, score: number): number {
  if (aim.rating >= AIM_TOP && score >= AIM_TOP) return 0;
  return Math.abs(score - aim.rating);
}

/**
 * What a rated puzzle is judged by: its level, its rating and whether it
 * is fit to be served for its level (generator.ts, fitForLevel). The
 * rating is the puzzle's, the same for every player (the owner's decision
 * of 18 December 2026, docs/hodoku-comparison-2026-12.md). For a player
 * who does not use uniqueness (noUniqueness) it is fit only where its level
 * is the same without the uniqueness techniques, fit there too
 * (worker.ts, PoolEntry.plain), so a level asked for holds for that player
 * whose hints never use them; null where that is not known.
 */
export function judged(entry: PoolEntry, noUniqueness: boolean): { score: number; level: Level; fit: boolean } | null {
  const own = { score: entry.score, level: entry.level, fit: entry.fit !== false };
  if (!noUniqueness) return own;
  if (!entry.plain) return null;
  return { ...own, fit: own.fit && entry.plain.fit && entry.plain.level === entry.level };
}

/**
 * How far a rated puzzle is from an aim, or null where it cannot be served
 * for it whatever its rating: not fit for its level, or not of the level
 * asked for.
 */
export function gapOf(aim: Aim, entry: PoolEntry, noUniqueness = false): number | null {
  const j = judged(entry, noUniqueness);
  if (!j || !j.fit) return null;
  if (aim.level && j.level !== aim.level) return null;
  return aimGap(aim, j.score);
}

/** is a puzzle the answer to an aim: of its level, fit, and rated within the aim's window of it (aimWithin) */
export function hitsAim(aim: Aim, entry: PoolEntry, noUniqueness = false): boolean {
  const gap = gapOf(aim, entry, noUniqueness);
  return gap !== null && gap <= aimWithin(aim.rating);
}

/**
 * The nearer of two puzzles to an aim: the one that can be served for it,
 * then the smaller gap, and the first of two as near as each other, so
 * the closest shown to a player changes only for a nearer one.
 */
export function nearerOf(aim: Aim, a: PoolEntry | null, b: PoolEntry | null, noUniqueness = false): PoolEntry | null {
  const ga = a && gapOf(aim, a, noUniqueness);
  const gb = b && gapOf(aim, b, noUniqueness);
  if (ga === null || ga === undefined) return gb === null || gb === undefined ? null : b;
  if (gb === null || gb === undefined) return a;
  return gb < ga ? b : a;
}
