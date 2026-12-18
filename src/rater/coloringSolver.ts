// HoDoKu's Simple Colors and Multi Colors, for the HoDoKu-compatible rater
// (docs/hodoku-rater.md, part 3c). Ported from HoDoKu 2.2's ColoringSolver
// (GPLv3). Frozen. HoDoKu takes the first step its search meets: digit by
// digit, cluster by cluster, Wrap before Trap (Simple Colors), and for each
// ordered pair of clusters the "both colours seen" case before the "colours
// see each other" case (Multi Colors).
import { PEERS, UNITS, CELL_UNITS, bit } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;

/** ColoringSolver.doColoring: the clusters of conjugate pairs of `cand`, each as two colours (cells in order) */
function doColoring(s: HodokuSudoku, cand: number): [number[], number[]][] {
  const has = (c: number) => (s.cells[c] & bit(cand)) !== 0;
  const start = new Set<number>();
  for (let c = 0; c < 81; c++) if (has(c) && CELL_UNITS[c].some((h) => s.free[h * 10 + cand] === 2)) start.add(c);
  const conjugate = (index: number, h: number) => {
    if (s.free[h * 10 + cand] !== 2) return -1;
    const two = UNITS[h].filter(has).sort((a, b) => a - b);
    return two[0] === index ? two[1] : two[0];
  };
  const out: [number[], number[]][] = [];
  while (start.size) {
    const c1: number[] = [];
    const c2: number[] = [];
    const color = (index: number, on: boolean) => {
      if (index === -1 || !start.has(index)) return;
      (on ? c1 : c2).push(index);
      start.delete(index);
      for (const h of CELL_UNITS[index]) color(conjugate(index, h), !on);
    };
    color(Math.min(...start), true);
    if (c1.length && c2.length) out.push([c1.sort((a, b) => a - b), c2.sort((a, b) => a - b)]);
  }
  return out;
}

/** two cells of one colour see each other */
function wraps(set: number[]): boolean {
  for (let i = 0; i < set.length - 1; i++)
    for (let j = i + 1; j < set.length; j++) if (SEES[set[i] * 81 + set[j]]) return true;
  return false;
}

/** ColoringSolver.checkCandidateToDelete: the candidates seeing a cell of each set, in order */
function trap(s: HodokuSudoku, set1: number[], set2: number[], cand: number): number[] {
  const del = new Set<number>();
  for (const a of set1)
    for (const b of set2) for (const c of PEERS[a]) if (SEES[b * 81 + c] && s.cells[c] & bit(cand)) del.add(c);
  return [...del].sort((a, b) => a - b);
}

/** ColoringSolver.findSimpleColorSteps */
export function findSimpleColors(s: HodokuSudoku): RaterStep | null {
  for (let cand = 1; cand <= 9; cand++)
    for (const [set1, set2] of doColoring(s, cand)) {
      const wrapped = [...(wraps(set1) ? set1 : []), ...(wraps(set2) ? set2 : [])];
      if (wrapped.length) return { type: 'SIMPLE_COLORS', place: [], elim: wrapped.map((c) => [c, cand]) };
      const trapped = trap(s, set1, set2, cand);
      if (trapped.length) return { type: 'SIMPLE_COLORS', place: [], elim: trapped.map((c) => [c, cand]) };
    }
  return null;
}

/** ColoringSolver.checkMultiColor1: a cell of `set` sees both colours of the other cluster */
function seesBoth(set: number[], s21: number[], s22: number[]): boolean {
  let see21 = false;
  let see22 = false;
  for (const a of set) {
    if (s21.some((b) => SEES[a * 81 + b])) see21 = true;
    if (s22.some((b) => SEES[a * 81 + b])) see22 = true;
    if (see21 && see22) return true;
  }
  return false;
}

/** ColoringSolver.checkMultiColor2: a cell of one set sees a cell of the other */
const linked = (set1: number[], set2: number[]) => set1.some((a) => set2.some((b) => SEES[a * 81 + b]));

/** ColoringSolver.findMultiColorSteps */
export function findMultiColors(s: HodokuSudoku): RaterStep | null {
  for (let cand = 1; cand <= 9; cand++) {
    const clusters = doColoring(s, cand);
    for (let i = 0; i < clusters.length; i++)
      for (let j = 0; j < clusters.length; j++) {
        if (i === j) continue;
        const [set11, set12] = clusters[i];
        const [set21, set22] = clusters[j];
        const elim: number[] = [];
        if (seesBoth(set11, set21, set22)) elim.push(...set11);
        if (seesBoth(set12, set21, set22)) elim.push(...set12);
        if (elim.length) return { type: 'MULTI_COLORS', place: [], elim: elim.map((c) => [c, cand]) };
        if (linked(set11, set21)) elim.push(...trap(s, set12, set22, cand));
        if (linked(set11, set22)) elim.push(...trap(s, set12, set21, cand));
        if (linked(set12, set21)) elim.push(...trap(s, set11, set22, cand));
        if (linked(set12, set22)) elim.push(...trap(s, set11, set21, cand));
        if (elim.length) return { type: 'MULTI_COLORS', place: [], elim: elim.map((c) => [c, cand]) };
      }
  }
  return null;
}
