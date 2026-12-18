// Step 2 of docs/hodoku-comparison-2026-12.md, its first measurement: at
// every position on HoDoKu's own solve path, what would a rater built from
// sudokUI's finders in HoDoKu's order pick? Read-only: it calls the
// engine's public functions and changes nothing in it.
//
// Each position (singles included: HoDoKu prices a Hidden Single at 14, a
// Naked Single and a Full House at 4) falls in one class:
//   same         HoDoKu's technique, HoDoKu's very step
//   sameTech     HoDoKu's technique, another instance of it
//   oursEarlier  a technique HoDoKu tries before its own pick fires here
//                (HoDoKu's finder misses it, or reads the pattern otherwise)
//   oursLater    sudokUI's finder misses HoDoKu's step and a later one fires
//   none         nothing fires
// The score only counts techniques, so a run of "same" and "sameTech" keeps
// the score; but another instance moves the path, and the steps after it
// may differ.
//
//   npx vite-node scripts/hodoku-rater-diagnostic.ts -- <HoDoKu output> [--workers 4] [--out positions.json]
import { writeFileSync, readFileSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { parseGrid, cloneGrid } from "../src/engine/board";
import { solve } from "../src/engine/bruteForce";
import { findNextStep } from "../src/engine/humanSolver";
import { TECHS } from "../src/engine/ratings";
import {
  HODOKU_ORDER,
  SINGLES,
  cls,
  effectsOf,
  sameEffects,
  applyHodoku,
  readHodokuFile,
  isTech,
} from "./hodokuOutput";

const args = process.argv.slice(2).filter((a) => a !== "--");
const option = (f: string) => {
  const k = args.indexOf(f);
  return k >= 0 ? args[k + 1] : undefined;
};
const input =
  args.find((a, k) => !a.startsWith("--") && !args[k - 1]?.startsWith("--")) ??
  "tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz";
const workers = Number(option("--workers") ?? 4);
const shard = option("--shard");
const outPath = option("--out");

interface Position {
  k: number;
  hodoku: string;
  hodokuTech: string;
  sudokui: string | null;
  cls: "same" | "sameTech" | "oursEarlier" | "oursLater" | "none";
}
interface PuzzleResult {
  label: string;
  level: string;
  score: number;
  positions: Position[];
  error?: string;
}

const index = (t: string) =>
  isTech(t) ? TECHS[t].index : Number.MAX_SAFE_INTEGER;

function run(k: number, n: number): PuzzleResult[] {
  const out: PuzzleResult[] = [];
  readHodokuFile(input).forEach((p, j) => {
    if (j % n !== k) return;
    const start = parseGrid(p.givens);
    const solution = start && solve(start);
    if (!start || !solution) {
      out.push({
        label: p.label,
        level: p.level,
        score: p.score,
        positions: [],
        error: "not a puzzle with one solution",
      });
      return;
    }
    const g = cloneGrid(start);
    const positions: Position[] = [];
    let error: string | undefined;
    for (const [i, h] of p.steps.entries()) {
      const u = findNextStep(g, HODOKU_ORDER);
      let c: Position["cls"];
      if (!u) c = "none";
      else if (cls(u.tech) === cls(h.tech))
        c = sameEffects(h, effectsOf(u)) ? "same" : "sameTech";
      else c = index(u.tech) < index(h.tech) ? "oursEarlier" : "oursLater";
      positions.push({
        k: i,
        hodoku: h.raw,
        hodokuTech: h.tech,
        sudokui: u ? `${u.tech}: ${u.description}` : null,
        cls: c,
      });
      error = applyHodoku(g, h, solution) ?? undefined;
      if (error) break;
    }
    out.push({
      label: p.label,
      level: p.level,
      score: p.score,
      positions,
      error,
    });
  });
  return out;
}

function summary(results: PuzzleResult[]) {
  const top = (o: Record<string, number>, n = 30) =>
    Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n);
  const byClass: Record<string, number> = {};
  const pairs: Record<string, number> = {};
  const first: Record<string, number> = {};
  const instance: Record<string, number> = {};
  let typeKept = 0;
  for (const p of results) {
    let firstOff: string | null = null;
    for (const x of p.positions) {
      const kind = SINGLES.has(x.hodokuTech) ? "single" : "other";
      byClass[`${kind} ${x.cls}`] = (byClass[`${kind} ${x.cls}`] ?? 0) + 1;
      if (x.cls === "sameTech")
        instance[x.hodokuTech] = (instance[x.hodokuTech] ?? 0) + 1;
      if (x.cls === "same" || x.cls === "sameTech") continue;
      const key = `${x.hodokuTech} -> ${x.sudokui?.split(":")[0] ?? "(nothing)"}`;
      pairs[key] = (pairs[key] ?? 0) + 1;
      if (!firstOff) first[(firstOff = key)] = (first[key] ?? 0) + 1;
    }
    if (!firstOff && !p.error) typeKept++;
  }
  const errors = results.filter((p) => p.error);
  console.log(
    `${results.length} puzzles from ${input}; replay errors ${errors.length}`,
  );
  console.log("positions by class:");
  for (const [k, v] of top(byClass))
    console.log(`  ${String(v).padStart(7)}  ${k}`);
  console.log(
    `puzzles where every position picks HoDoKu's technique: ${typeKept} (${((100 * typeKept) / results.length).toFixed(1)}%)`,
  );
  console.log(
    "\nfirst position per puzzle where the technique differs (HoDoKu's -> sudokUI's):",
  );
  for (const [k, v] of top(first))
    console.log(`  ${String(v).padStart(7)}  ${k}`);
  console.log("\nevery position where the technique differs:");
  for (const [k, v] of top(pairs))
    console.log(`  ${String(v).padStart(7)}  ${k}`);
  console.log("\nHoDoKu's technique, another instance of it:");
  for (const [k, v] of top(instance))
    console.log(`  ${String(v).padStart(7)}  ${k}`);
}

if (shard) {
  const [k, n] = shard.split("/").map(Number);
  writeFileSync(outPath!, JSON.stringify(run(k, n)));
} else {
  const t0 = Date.now();
  const parts = Array.from(
    { length: workers },
    (_, k) => `${outPath ?? "hodoku-rater-diagnostic.json"}.${k}.part`,
  );
  await Promise.all(
    parts.map(
      (part, k) =>
        new Promise<void>((done, fail) =>
          spawn(
            "npx",
            [
              "vite-node",
              "scripts/hodoku-rater-diagnostic.ts",
              "--",
              input,
              "--shard",
              `${k}/${workers}`,
              "--out",
              part,
            ],
            {
              stdio: "inherit",
            },
          ).on("exit", (code) =>
            code === 0 ? done() : fail(new Error(`worker ${k} exited ${code}`)),
          ),
        ),
    ),
  );
  const results = parts.flatMap(
    (part) => JSON.parse(readFileSync(part, "utf8")) as PuzzleResult[],
  );
  for (const part of parts) rmSync(part);
  if (outPath) writeFileSync(outPath, JSON.stringify(results));
  summary(results);
  console.log(`\n${Math.round((Date.now() - t0) / 1000)} s`);
}
