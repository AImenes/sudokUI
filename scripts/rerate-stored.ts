// Re-rates the stored practice puzzles and seeds as the app now rates them
// (HoDoKu's level and score, sudokUI's path: src/engine/published.ts),
// after a change to a finder (docs/hodoku-comparison-2026-12.md) or to the
// rating (docs/hodoku-rater.md, 3.4). A practice puzzle that no longer
// needs its technique cleanly, or is past the level its technique may lead
// to (practiceCeiling), or a seed no longer in its band (or no longer fit
// for it), is dropped. Any other
// entry keeps its place, with its score, level, techniques and fit as the
// engine now gives them. Each file keeps the fields it stores.
// tests/practicePuzzles.test.ts and tests/seeds.test.ts hold the result.
// scripts/build-practice.ts and scripts/build-seeds.ts top a pool up again.
//
//   npx vite-node scripts/rerate-stored.ts
//   SEEDS_BEFORE=<the seeds file before> npx vite-node scripts/rerate-stored.ts   also moves seeds across bands
import { readFileSync, writeFileSync } from 'node:fs';
import { publishedRating, hodokuFigure } from '../src/engine/published';
import { hits } from '../src/engine/generator';
import { LevelPick, Tech, pickOf } from '../src/engine/ratings';
import { SEEDS_PER_LEVEL } from '../src/content/seeds';
import { toEntry, PoolEntry } from '../src/engine/worker';

type Stored = Record<string, PoolEntry[]>;
const PRACTICE = 'src/content/practicePuzzles.json';
const SEEDS = 'src/content/seeds.json';

/** the engine's entry, with only the fields the stored one has */
function fresh(old: PoolEntry): PoolEntry | null {
  const rating = publishedRating(old.puzzle);
  if (!rating) return null;
  const now = toEntry({ puzzle: old.puzzle, rating }) as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(old)) out[k] = k in now ? now[k] : (old as unknown as Record<string, unknown>)[k];
  return out as unknown as PoolEntry;
}

function rerate(file: string, keep: (key: string, e: PoolEntry) => boolean): void {
  const stored: Stored = JSON.parse(readFileSync(file, 'utf8'));
  for (const [key, list] of Object.entries(stored)) {
    const out: PoolEntry[] = [];
    let dropped = 0;
    let changed = 0;
    for (const old of list) {
      const e = fresh(old);
      if (!e || !keep(key, e)) {
        dropped++;
        continue;
      }
      if (JSON.stringify(e) !== JSON.stringify(old)) changed++;
      out.push(e);
    }
    stored[key] = out;
    if (dropped || changed) console.log(`${file} ${key}: ${changed} re-rated, ${dropped} dropped, ${out.length} kept`);
  }
  writeFileSync(file, JSON.stringify(stored, null, 1) + '\n');
}

rerate(PRACTICE, (tech, e) => hits({ kind: 'tech', tech: tech as Tech }, e.puzzle, publishedRating(e.puzzle)!));
// a seed belongs to the narrowest pick its rating answers (seeds.test.ts), as build-seeds.ts keeps them
const seedFits = (band: string, e: PoolEntry) => pickOf(e.level, e.score) === band && hits({ kind: 'level', level: band as LevelPick }, e.puzzle, publishedRating(e.puzzle)!);
rerate(SEEDS, seedFits);
// a seed that moved to another seeded band joins it, if that band has room
{
  const stored: Stored = JSON.parse(readFileSync(SEEDS, 'utf8'));
  const before: Stored = JSON.parse(readFileSync(process.env.SEEDS_BEFORE ?? SEEDS, 'utf8'));
  for (const list of Object.values(before))
    for (const old of list) {
      const e = fresh(old);
      if (!e) continue;
      const band = pickOf(e.level, e.score);
      const to = stored[band];
      if (!to || to.some((x) => x.puzzle === e.puzzle) || to.length >= SEEDS_PER_LEVEL || !seedFits(band, e)) continue;
      to.push(e);
      to.sort((a, b) => a.score - b.score);
      console.log(`${SEEDS} ${band}: joined by ${e.puzzle} (${e.score})`);
    }
  writeFileSync(SEEDS, JSON.stringify(stored, null, 1) + '\n');
}

// the advent doors keep their puzzles, a published door being a promise, and
// show the app's rating of them (HoDoKu's: the owner's decision of 19
// December 2026, docs/hodoku-rater.md 3.4; the doors of 2026 were found by
// sudokUI's engine's, scripts/adventDoors.ts)
{
  const ADVENT = 'src/content/advent.json';
  const doors: { door: number; date: string; puzzle: string; level: string; score: number }[] = JSON.parse(readFileSync(ADVENT, 'utf8'));
  let relabelled = 0;
  const out = doors.map((d) => {
    const f = hodokuFigure(d.puzzle)!;
    if (f.level === d.level && f.score === d.score) return d;
    relabelled++;
    console.log(`${ADVENT} ${d.date}: ${d.level} ${d.score} -> ${f.level} ${f.score}`);
    return { ...d, level: f.level, score: f.score };
  });
  // one line per door, as scripts/build-advent.ts writes the file
  if (relabelled) writeFileSync(ADVENT, `[\n${out.map((d) => '  ' + JSON.stringify(d)).join(',\n')}\n]\n`);
}
