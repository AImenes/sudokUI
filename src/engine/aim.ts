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

/** how near the aim a puzzle's rating must be to be the answer: within this, either way */
export const AIM_WITHIN = 10;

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
 * is fit to be served for its level (generator.ts, fitForLevel). For a
 * player who does not use uniqueness (noUniqueness) all three are the
 * ones without the uniqueness techniques, as a level asked for must hold
 * for that player (worker.ts, PoolEntry.plain); null where those are not
 * known.
 */
export function judged(entry: PoolEntry, noUniqueness: boolean): { score: number; level: Level; fit: boolean } | null {
  if (noUniqueness) return entry.plain ?? null;
  return { score: entry.score, level: entry.level, fit: entry.fit !== false };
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

/** is a puzzle the answer to an aim: of its level, fit, and rated within AIM_WITHIN of it */
export function hitsAim(aim: Aim, entry: PoolEntry, noUniqueness = false): boolean {
  const gap = gapOf(aim, entry, noUniqueness);
  return gap !== null && gap <= AIM_WITHIN;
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
