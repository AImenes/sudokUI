/**
 * Publishes the dailies (docs/online-goals.md, phase 2): one pinned puzzle
 * per calendar day from DAILY_EPOCH to the end date given, written to
 * src/content/dailies.json, which the app loads when a daily starts and
 * the Worker bundles to check submitted results.
 *
 *   npx vite-node scripts/build-dailies.ts [YYYY-MM-DD]   (default: a year on from today)
 *
 * Days already in the file are never touched: a published daily is a
 * promise, and a rating change later must not move it. The script only
 * adds the days that are missing up to the end date, so run it again
 * whenever the file is within a month or two of running out (the test in
 * tests/dailies.test.ts says when). Each day's band comes round in turn
 * (Medium, a gentle Hard, Hard: dailyBand, gentleDaily), each puzzle is generated afresh,
 * checked to have one solution and to rate in its band today, and stored
 * with its band, score, the techniques worth naming and the SHA-256 of
 * its solution, never the solution itself. A day's level and score are the
 * app's rating, HoDoKu's (src/engine/published.ts, from 19 December 2026),
 * and so are the techniques worth naming beside it, from HoDoKu's own path
 * (the owner's rule: what is named beside the rating comes from its path);
 * the gentle Hard's one Hard-class step is counted on sudokUI's path.
 *
 * Once, for the switch to HoDoKu's rating (docs/hodoku-rater.md, 3.4, the
 * owner's decision of 19 December 2026):
 *
 *   npx vite-node scripts/build-dailies.ts --rerate 2026-12-21 [YYYY-MM-DD]
 *
 * gives every day already in the file HoDoKu's level and score; a day up to
 * the date given keeps its puzzle whatever its level (it may have been
 * played), and a later day whose puzzle is out of its band by HoDoKu's
 * rating gets a fresh one, as a new day would. Nobody has played those.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { generateFor, hasSymmetry } from '../src/engine/generator';
import { publishedRating, hodokuFigure, hodokuTechs } from '../src/engine/published';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve, countSolutions } from '../src/engine/bruteForce';
import { techsWorthNaming } from '../src/content/share';
import { DAILY_EPOCH, dailyBand, gentleDaily, dailyDate, dailyNumber, localDateKey, Daily } from '../src/content/dailies';
import { TECHS } from '../src/engine/ratings';
import type { Rating } from '../src/engine/humanSolver';

const FILE = join(process.cwd(), 'src', 'content', 'dailies.json');

const args = process.argv.slice(2);
const rerateAt = args.indexOf('--rerate');
/** with --rerate: the last day that keeps its puzzle whatever HoDoKu rates it */
const keptUntil = rerateAt >= 0 ? args.splice(rerateAt, 2)[1] : null;
if (keptUntil !== null && !dailyNumber(keptUntil)) throw new Error('--rerate: the last day kept, as YYYY-MM-DD');

const until = args[0] ?? (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return localDateKey(d);
})();
const lastNo = dailyNumber(until);
if (!lastNo) throw new Error(`end date: a day from ${DAILY_EPOCH} on, as YYYY-MM-DD`);

const existing: Daily[] = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : [];
const byDate = new Map(existing.map((d) => [d.date, d]));

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** a gentle Hard puzzle, the band once called Tricky: a score up to 1150 and at most one Hard-class step (on sudokUI's path) */
const gentle = (r: Rating) => r.score <= 1150 && r.steps.filter((s) => TECHS[s.tech].level === 'Hard').length <= 1;

/** whether a rated puzzle is what the day's turn asks for */
const inBand = (no: number, r: Rating) => r.solvable && r.level === dailyBand(no) && (!gentleDaily(no) || gentle(r));

/** a fresh puzzle of the band: one solution, rated in the band today, symmetric when the generator finds one in time */
function makeDaily(date: string, no: number): Daily {
  const level = dailyBand(no);
  for (let attempt = 0; attempt < 40; attempt++) {
    const g = generateFor({ kind: 'level', level }, 400);
    if (!g) continue;
    const grid = parseGrid(g.puzzle)!;
    if (countSolutions(grid, 2) !== 1) continue;
    const rating = publishedRating(g.puzzle);
    if (!rating || !inBand(no, rating)) continue;
    // the first ten tries hold out for symmetry, the rest take what comes
    if (attempt < 10 && !hasSymmetry(grid, 'rotational')) continue;
    const solution = gridToString(solve(grid)!);
    return {
      date,
      puzzle: g.puzzle,
      level,
      score: rating.score,
      techs: techsWorthNaming(hodokuTechs(g.puzzle)),
      solutionHash: sha256(solution)
    };
  }
  throw new Error(`${date}: no ${level} puzzle found in 40 tries`);
}

let added = 0;
const started = Date.now();

if (keptUntil !== null) {
  let relabelled = 0;
  let replaced = 0;
  for (const [date, day] of byDate) {
    const no = dailyNumber(date)!;
    const rating = publishedRating(day.puzzle)!;
    if (date > keptUntil && !inBand(no, rating)) {
      const fresh = makeDaily(date, no);
      console.log(`${date}: ${day.level} ${day.score} by sudokUI's engine, ${rating.level} ${rating.score} by HoDoKu's: a fresh ${fresh.level} ${fresh.score}`);
      byDate.set(date, fresh);
      replaced++;
      continue;
    }
    const figure = hodokuFigure(day.puzzle)!;
    // the techniques beside the rating, from its own path too (the puzzle, its hash and its day stay)
    const techs = techsWorthNaming(hodokuTechs(day.puzzle));
    if (figure.level !== day.level || figure.score !== day.score || techs.join() !== day.techs.join()) relabelled++;
    byDate.set(date, { ...day, level: figure.level, score: figure.score, techs });
  }
  console.log(`--rerate: ${relabelled} days relabelled with HoDoKu's figure and techniques, ${replaced} out of their band after ${keptUntil} replaced`);
}
for (let no = 1; no <= lastNo; no++) {
  const date = dailyDate(no);
  if (byDate.has(date)) continue;
  const daily = makeDaily(date, no);
  byDate.set(date, daily);
  added++;
  if (added % 25 === 0) console.log(`${added} added, at ${date} (${Math.round((Date.now() - started) / 1000)} s)`);
}

const all = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
// one line per day, so a diff shows exactly which days were added
const json = `[\n${all.map((d) => '  ' + JSON.stringify(d)).join(',\n')}\n]\n`;
writeFileSync(FILE, json);
console.log(`dailies: ${all.length} days, ${all[0]?.date} to ${all[all.length - 1]?.date}, ${added} added, ${Math.round((Date.now() - started) / 1000)} s`);
