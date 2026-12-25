/**
 * The published simulation behind Your rating
 * (scripts/personal-rating-simulation.py, docs/sudokui-rating-app.md, "Why
 * this rule") has the rule in Python. Here it works out random histories, and
 * every figure must be the one src/personalRating gives. It needs python3
 * with numpy, and is skipped, and says so, where they are missing. On
 * GitHub, which installs them (.github/workflows/ci.yml), it never is.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { logoPuzzle } from '../src/content/logoPuzzles';
import type { Level, Tech } from '../src/engine/ratings';
import type { Step } from '../src/engine/steps';
import { creditFor, NO_HELP, stepsTook } from '../src/personalRating/credit';
import { afterHelp, newAccount, type Act } from '../src/personalRating/help';
import { bestFive, numbersAfter, told, TOLD_FROM, type Game } from '../src/personalRating/number';
import { titleAfter, TITLE_FROM } from '../src/personalRating/titles';
import { report, VERSION, type Parts } from '../src/sudokuiRating';

const SCRIPT = join(process.cwd(), 'scripts/personal-rating-simulation.py');
const POOL = JSON.parse(readFileSync('scripts/personal-rating-puzzles.json', 'utf8')) as { engine: string; groups: string[]; puzzles: number[][] };

const python = spawnSync('python3', ['-B', '-c', 'import numpy'], { encoding: 'utf8' });
const missing = python.error ? 'python3 is not installed here' : python.status ? 'numpy is not installed here' : '';
if (missing) console.warn(`tests/personalRatingSimulation.test.ts: the Python rule was NOT compared with the app's: ${missing}`);

/** the same luck every time (mulberry32) */
let state = 20261225;
const random = (): number => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const upTo = (most: number): number => Math.floor(random() * (most + 1));
const oneIn = (many: number): boolean => random() * many < 1;

const byRating = [...POOL.puzzles].sort((a, b) => a[1] - b[1]);
/** a stored puzzle from this part of the scale (0 to 1) or, one time in six, parts of any size, far above the scale too and often with a kind of step missing */
function anyParts(from: number): Parts {
  if (!oneIn(6)) {
    const place = Math.min(0.999, from + random() * (from ? 0.2 : 0.03));
    const [, , digits, simple, hard, open, simpleRounds, hardRounds] = byRating[Math.floor(place * byRating.length)];
    return { digits, simple, hard, open, simpleRounds, hardRounds };
  }
  const [simpleRounds, hardRounds] = [oneIn(2) ? 0 : 1 + upTo(5), oneIn(2) ? 0 : 1 + upTo(8)];
  return { digits: 1 + upTo(1_500_000), simple: simpleRounds && upTo(2_000_000), hard: hardRounds && upTo(oneIn(4) ? 60_000_000 : 5_000_000), open: 20 + upTo(44), simpleRounds, hardRounds };
}

/** steps that have nothing in common: how the simulation has them */
const stepOf = (tech: Tech, n: number): Step => {
  const spot = { cell: n % 81, digit: 1 + (Math.floor(n / 81) % 9) };
  return { tech, placements: tech === 'NAKED_SINGLE' ? [spot] : [], eliminations: tech === 'NAKED_SINGLE' ? [] : [spot] } as unknown as Step;
};

interface Asked {
  parts: Parts;
  /** digits shown, simple steps named and shown, hard steps named and shown, marks, Checks */
  hints: number[];
  /** the same as the app meets them, in any order; a step may be named before it is shown */
  acts: Act[];
}
function anyGame(from: number): Asked {
  const parts = anyParts(from);
  if (oneIn(3)) return { parts, hints: [0, 0, 0, 0, 0, 0, 0], acts: [] };
  const few = (): number => (oneIn(2) ? 0 : upTo(oneIn(10) ? 30 : 4));
  const hints = [oneIn(30) ? 81 : few(), few(), few(), few(), few(), +oneIn(3), few()];
  let n = 0;
  const steps = (tech: Tech, many: number, last: 'named' | 'shown'): Act[][] =>
    Array.from({ length: many }, () => {
      const step = stepOf(tech, n++);
      return last === 'shown' && oneIn(3) ? [{ act: 'named', step }, { act: 'shown', step }] : [{ act: last, step }];
    });
  const groups: Act[][] = [
    ...steps('NAKED_SINGLE', hints[0], 'shown'),
    ...steps('NAKED_SINGLE', oneIn(4) ? 1 : 0, 'named'),
    ...steps('LOCKED_CANDIDATES_1', hints[1], 'named'),
    ...steps('NAKED_PAIR', hints[2], 'shown'),
    ...steps('X_WING', hints[3], 'named'),
    ...steps('W_WING', hints[4], 'shown'),
    ...(hints[5] ? [[{ act: 'marks' } as Act]] : []),
    ...Array.from({ length: hints[6] }, (_, i): Act[] => [{ act: 'check', board: String(i) }])
  ];
  for (let i = groups.length - 1; i > 0; i--) {
    const j = upTo(i);
    [groups[i], groups[j]] = [groups[j], groups[i]];
  }
  return { parts, hints, acts: groups.flat() };
}

describe('the published simulation (scripts/personal-rating-simulation.py)', () => {
  it.skipIf(!!missing && !process.env.CI)(`has the app's own rule${missing && ` (not compared: ${missing})`}`, () => {
    const histories = Array.from({ length: 100 }, (_, i) => {
      const from = i % 4 ? random() : i % 8 ? 0 : 0.95;
      return Array.from({ length: 1 + upTo(i % 5 ? 60 : 9) }, () => anyGame(from));
    });

    const wanted = histories.map((history) => {
      const lines = history.map(({ parts, acts }) => {
        const help = acts.reduce(afterHelp, newAccount());
        return { help, rating: creditFor(parts, NO_HELP), credit: creditFor(parts, help), took: stepsTook(parts, help), alone: !acts.length };
      });
      // as gameOf in history.ts: a puzzle whose credit is 0 doesn't count, and the figures stay as they were
      const games: Game[] = [];
      const after = lines.map(({ help, rating, credit, took, alone }) => {
        if (credit) games.push({ rating, credit, alone, shown: help.shown, stepsTook: took });
        const numbers = numbersAfter(games);
        return { number: numbers.at(-1) ?? null, title: titleAfter(games) ?? -1 };
      });
      const lists = bestFive(games);
      return {
        help: lines.map(({ help }) => [help.digits, help.simple, help.hard, +help.marks, help.checks, +help.shown]),
        rating: lines.map(({ rating }) => rating),
        credit: lines.map(({ credit }) => credit),
        took: lines.map(({ took }) => took),
        numbers: after.map(({ number }) => number),
        told: after.map(({ number }) => (number === null ? null : told(number))),
        titles: after.map(({ title }) => title),
        best: [lists.alone.average, lists.helped.average]
      };
    });
    // the histories do reach what they are to compare
    const flat = wanted.flatMap(({ numbers }) => numbers.map((n, i) => [numbers[i - 1] ?? null, n]).slice(TOLD_FROM + 6));
    expect(flat.filter(([a, b]) => a !== null && b! > a).length).toBeGreaterThan(200);
    expect(flat.filter(([a, b]) => a !== null && b! < a).length).toBeGreaterThan(50);
    expect(wanted.some(({ credit }) => credit.includes(0))).toBe(true);
    expect(new Set(wanted.flatMap(({ titles }) => titles)).size).toBe(TITLE_FROM.length + 1);

    const input = JSON.stringify(histories.map((history) => history.map(({ parts: p, hints, acts }) => ({ parts: [p.digits, p.simple, p.hard, p.open, p.simpleRounds, p.hardRounds], hints, alone: !acts.length }))));
    const run = spawnSync('python3', ['-B', SCRIPT, '--check'], { input, encoding: 'utf8', maxBuffer: 1 << 26 });
    expect(run.stderr).toBe('');
    expect(run.status).toBe(0);
    const got = JSON.parse(run.stdout) as typeof wanted;
    expect(got).toHaveLength(wanted.length);
    got.forEach((history, i) => {
      // the script keeps the average as it is; the app tells it to the nearest point
      expect({ ...history, best: history.best.map((n) => n && Math.round(n)) }, `history ${i}`).toEqual(wanted[i]);
    });
  });

  it('is played on the app’s stored puzzles, as this version of the engine rates them', () => {
    expect(POOL.engine).toBe(VERSION);
    expect(POOL.puzzles.every(([, rating, digits, simple, hard, open, simpleRounds, hardRounds]) => rating >= creditFor({ digits, simple, hard, open, simpleRounds, hardRounds }, NO_HELP))).toBe(true);
    const rows = new Set(POOL.puzzles.map((row) => row.join()));
    const stored = (['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'] as Level[]).map((level) => [level, logoPuzzle(level, 0).puzzle]);
    const dailies = JSON.parse(readFileSync('src/content/dailies.json', 'utf8')) as { puzzle: string }[];
    for (const [group, puzzle] of [...stored, ...dailies.filter((_, i) => i % 150 === 0).map((d) => ['Daily', d.puzzle])]) {
      const { answer, parts: p } = report(puzzle);
      const rating = answer.status === 'rated' ? answer.rating : NaN;
      expect(rows, `run scripts/build-personal-rating-puzzles.ts again: ${group} ${rating}`).toContain([POOL.groups.indexOf(group), rating, p!.digits, p!.simple, p!.hard, p!.open, p!.simpleRounds, p!.hardRounds].join());
    }
  });
});
