// Reads Sudoku Explainer's own paths, as printed by the serate command of
// SukakuExplainer 1.18.1 (commit 362854e), set to the rules of 1.2.1:
//   java -Xmx1g -cp <classes> diuf.sudoku.test.serate
//     --techs=1111111111010111011011011011000010100010111111
//     --islkSudokuBUG=0 --islkSudokuURUL=0
//     --start="PUZZLE %g%n" --after="%r|%s%n" --format="FINAL %r %p %d"
//     --input=<a puzzle on each line> --output=<key file>
// src/explainer/README.md says where it comes from and what the options do.
// In serate `%n` is not a new line but the puzzle's number in its run,
// counted from 1, so that number ends the PUZZLE line and every step. The
// fixtures leave it out.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { formatTenths } from '../src/explainer/hint';
import type { ExplainerRating } from '../src/explainer/rate';

export interface KeyPuzzle {
  /** "file:number", the number counted from 1 as serate counts */
  label: string;
  puzzle: string;
  /** "1.2|Hidden Single: r1c2: 6 in block", as Explainer prints its steps */
  steps: string[];
  /** as Explainer prints them: "7.2" */
  er: string;
  ep: string;
  ed: string;
}

/** the finished puzzles of a key file, gzipped or not; one still being written, or cut short, is left out */
export function readKeyFile(path: string): KeyPuzzle[] {
  const puzzles: KeyPuzzle[] = [];
  let number = '';
  let puzzle = '';
  let steps: string[] = [];
  const file = readFileSync(path);
  for (const line of (path.endsWith('.gz') ? gunzipSync(file) : file).toString('utf8').split('\n')) {
    if (line.startsWith('PUZZLE ')) {
      puzzle = line.slice(7, 88);
      number = line.slice(88).trim();
      steps = [];
    } else if (line.startsWith('FINAL ')) {
      const [, er, ep, ed] = line.trim().split(' ');
      puzzles.push({ label: `${path.split('/').pop()}:${number || puzzles.length + 1}`, puzzle, steps, er, ep, ed });
    } else if (line.includes('|')) {
      if (!line.endsWith(number)) throw new Error(`${path}: a step without the number ${number}: ${line}`);
      steps.push(line.slice(0, line.length - number.length));
    }
  }
  return puzzles;
}

/** the rule's name in a step line: "Hidden Single" */
export const keyRule = (step: string) => step.slice(step.indexOf('|') + 1).split(':')[0];

/** what kind of step a line is, its rule and its rating: "1.2 Hidden Single" */
export const keyKind = (step: string) => `${step.slice(0, step.indexOf('|'))} ${keyRule(step)}`;

/** our own path, as Explainer prints its */
export const printPath = (rating: ExplainerRating) =>
  rating.steps.map((step) => `${formatTenths(step.tenths)}|${step.text}`);

/** the first place where two paths differ; -1 when they are the same */
export function firstDifference(ours: readonly string[], key: readonly string[]): number {
  const length = Math.max(ours.length, key.length);
  for (let i = 0; i < length; i++) if (ours[i] !== key[i]) return i;
  return -1;
}
