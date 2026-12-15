// Measures New game's "Aim for a rating" (docs/new-game.md): how long the
// search takes to find a puzzle of a level rated within an aim's window
// (within ten, or within 2% above 500: src/engine/aim.ts, aimWithin), as
// the worker searches (src/engine/worker.ts, serveAim): one candidate after
// another, each rated in full, for a minute at the most.
//
//   npx vite-node scripts/bench-aim.ts Hard:850 Hard:1570 Any:300      5 searches each
//   npx vite-node scripts/bench-aim.ts 9 Extreme:4000                  9 searches
//
// An aim is a level, or Any, and a rating; 4000 is the scale's end, "4000 or
// above".
import { attemptInFull } from '../src/engine/generator';
import { toEntry } from '../src/engine/worker';
import { Aim, gapOf, aimWithin } from '../src/engine/aim';
import { asLevel } from '../src/engine/ratings';
import { AIM_SEARCH_MS } from '../src/state/aimSearch';

const args = process.argv.slice(2);
const runs = /^\d+$/.test(args[0] ?? '') ? Number(args.shift()) : 5;
const s = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

console.log(`| Aim | Found | Time to a hit, median | Longest | Candidates, median | Closest when none |`);
console.log('| --- | --- | --- | --- | --- | --- |');
for (const arg of args) {
  const [name, rating] = arg.split(':');
  const aim: Aim = { level: asLevel(name), rating: Number(rating) };
  const times: number[] = [];
  const tried: number[] = [];
  const misses: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    let n = 0;
    let nearest = Infinity;
    let hit = false;
    while (!hit && performance.now() - start < AIM_SEARCH_MS) {
      n++;
      const made = attemptInFull();
      const gap = made && gapOf(aim, toEntry(made));
      if (gap === null || gap === undefined) continue;
      nearest = Math.min(nearest, gap);
      hit = gap <= aimWithin(aim.rating);
    }
    if (hit) {
      times.push(performance.now() - start);
      tried.push(n);
    } else misses.push(nearest);
  }
  console.log(
    `| ${name} ${rating} | ${times.length} of ${runs} | ${times.length ? s(mid(times)) : '-'} | ${times.length ? s(Math.max(...times)) : '-'} | ${tried.length ? mid(tried) : '-'} | ${misses.length ? misses.map((g) => `${g} off`).join(', ') : '-'} |`
  );
}
