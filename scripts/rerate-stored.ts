// Re-rates the stored practice puzzles and seeds with the engine as it now
// is, after a change to a finder (docs/hodoku-comparison-2026-12.md). A
// practice puzzle that no longer needs its technique cleanly, or a seed no
// longer in its band (or no longer fit for it), is dropped. Any other
// entry keeps its place, with its score, level, techniques and fit as the
// engine now gives them. Each file keeps the fields it stores.
// tests/practicePuzzles.test.ts and tests/seeds.test.ts hold the result.
// scripts/build-practice.ts and scripts/build-seeds.ts top a pool up again.
//
//   npx vite-node scripts/rerate-stored.ts
//   SEEDS_BEFORE=<the seeds file before> npx vite-node scripts/rerate-stored.ts   also moves seeds across bands
import { readFileSync, writeFileSync } from 'node:fs';
import { ratePuzzle } from '../src/engine/humanSolver';
import { cleanTechniques, hits } from '../src/engine/generator';
import { LevelPick, Tech, pickOf } from '../src/engine/ratings';
import { SEEDS_PER_LEVEL } from '../src/content/seeds';
import { toEntry, PoolEntry } from '../src/engine/worker';

type Stored = Record<string, PoolEntry[]>;
const PRACTICE = 'src/content/practicePuzzles.json';
const SEEDS = 'src/content/seeds.json';

/** the engine's entry, with only the fields the stored one has */
function fresh(old: PoolEntry): PoolEntry | null {
  const rating = ratePuzzle(old.puzzle);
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

rerate(PRACTICE, (tech, e) => {
  const rating = ratePuzzle(e.puzzle)!;
  return rating.solvable && cleanTechniques(rating).includes(tech as Tech);
});
// a seed belongs to the narrowest pick its rating answers (seeds.test.ts), as build-seeds.ts keeps them
const seedFits = (band: string, e: PoolEntry) => pickOf(e.level, e.score) === band && hits({ kind: 'level', level: band as LevelPick }, e.puzzle, ratePuzzle(e.puzzle)!);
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
