/**
 * The daily puzzle derived from the date: the fallback for a day the
 * published list (src/content/dailies.ts, dailies.json) does not cover,
 * which has no global statistics. The date key seeds a PRNG that
 * temporarily stands in for Math.random while the ordinary generator runs,
 * so two devices derive an identical grid from the same key, as long as
 * the generator and the engine do not change. Aimed at the comfortable
 * middle bands (Medium–Hard): approachable for a shared ritual, meaty
 * enough to talk about.
 *
 * The day's puzzle is picked by sudokUI's own path, as it always was, so no
 * day's puzzle moved when the app took HoDoKu's rating (docs/hodoku-rater.md,
 * step 3, the owner's decision of 19 December 2026: a daily keeps its
 * puzzle); the figure shown is HoDoKu's, as everywhere.
 */
import { generatePuzzle } from './generator';
import { ratePuzzle } from './humanSolver';
import { hodokuFigure } from './published';
import { gridToString } from './board';
import { Level } from './ratings';

/** mulberry32 stream, seeded from the date string via FNV-1a. */
function seededRandom(key: string): () => number {
  let h = 2166136261;
  for (const ch of key) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DailyPuzzle {
  puzzle: string;
  score: number;
  level: Level;
  /** the UTC day this puzzle belongs to, e.g. "2026-07-14" */
  dateKey: string;
}

export function dailyPuzzle(date = new Date()): DailyPuzzle {
  // UTC so the whole world shares one puzzle per calendar day
  const dateKey = date.toISOString().slice(0, 10);
  const rng = seededRandom(dateKey);
  const original = Math.random;
  Math.random = rng;
  try {
    const shown = (puzzle: string): DailyPuzzle => ({ puzzle, ...hodokuFigure(puzzle)!, dateKey });
    let fallback: string | null = null;
    for (let i = 0; i < 60; i++) {
      const p = generatePuzzle(i % 2 ? 'rotational' : 'none');
      const r = ratePuzzle(p);
      if (!r) continue;
      // HoDoKu's Medium and Hard hold exactly the puzzles of the three bands
      // this aimed at before (Medium, Tricky, Hard), so no day's puzzle moved
      if (r.solvable && ['Medium', 'Hard'].includes(r.level)) return shown(gridToString(p));
      fallback = fallback ?? gridToString(p);
    }
    // 60 straight misses of the target bands is astronomically unlikely, but
    // determinism must never fail: the first rated puzzle stands in
    return shown(fallback!);
  } finally {
    Math.random = original;
  }
}
