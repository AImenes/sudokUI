// HoDoKu's ALS-XZ, ALS-XY-Wing and ALS-XY-Chain, for the HoDoKu-compatible
// rater (docs/hodoku-rater.md, part 3c). Ported from HoDoKu 2.2's AlsSolver,
// Als, RestrictedCommon and SudokuStepFinder.getAlses /
// getRestrictedCommons (GPLv3). Frozen.
//
// Kept as HoDoKu has them, by its default options (no overlap between ALSs,
// one chain per set of removals):
// - The ALSs are found house by house, rows, columns, boxes, each house's
//   subsets depth first ({c0}, {c0, c1}, …), a set of cells kept once.
// - Restricted commons only go forward, from an ALS to a later one in that
//   list (setRcOnlyForward(true)), so an ALS-XY-Chain only goes forward too.
// - ALS-XZ and ALS-XY-Wing take the first step their search meets.
//   ALS-XY-Chain collects every chain of up to 50 links and takes the first
//   after HoDoKu's AlsComparator.
// - RestrictedCommon.checkRC, for a link used by both its digits, checks
//   the next link against the first digit twice, as HoDoKu does.
import { PEERS, UNITS, bit, popcount } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & bit(d));
const asc = (a: number, b: number) => a - b;
const MAX_RC = 50;

interface Als {
  /** cells, in order */
  indices: number[];
  candidates: number;
  /** per digit: the ALS's cells holding it */
  indicesPer: number[][];
  /** per digit: the cells outside the ALS holding it and seeing all of the ALS's cells that hold it */
  buddiesPer: number[][];
  /** per digit: buddiesPer and indicesPer together */
  buddiesAlsPer: Set<number>[];
  /** all of buddiesPer together */
  buddies: Set<number>;
  /** the ALS's cells as bits */
  own: Bits;
  /** per digit: buddiesAlsPer and indicesPer as bits */
  buddiesAlsBits: Bits[];
  indicesBits: Bits[];
}

interface RC {
  als1: number;
  als2: number;
  cand1: number;
  cand2: number;
  actualRC: number;
}

// cell sets as three words of 27 bits (rows 0-2, 3-5, 6-8)
type Bits = [number, number, number];
const cellBits = (c: number): Bits => {
  const b: Bits = [0, 0, 0];
  b[Math.floor(c / 27)] = 1 << (c % 27);
  return b;
};
const PEER_BITS: Bits[] = Array.from({ length: 81 }, (_, c) => {
  const b: Bits = [0, 0, 0];
  for (const p of PEERS[c]) b[Math.floor(p / 27)] |= 1 << (p % 27);
  return b;
});
const ALL_BITS = 0x7ffffff;
const bitsToCells = (b: Bits): number[] => {
  const out: number[] = [];
  for (let w = 0; w < 3; w++) for (let i = 0; i < 27; i++) if (b[w] & (1 << i)) out.push(w * 27 + i);
  return out;
};

/**
 * SudokuStepFinder.doGetAlses with Als.computeFields. HoDoKu walks each
 * house from every start cell; the walks from the later cells only find
 * sets the first walk found, so the first walk alone gives the same list in
 * the same order.
 */
function getAlses(s: HodokuSudoku): Als[] {
  const seen = new Set<string>();
  const raw: [number[], number][] = [];
  for (const house of UNITS) {
    const cells: number[] = [];
    const walk = (count: number, start: number, mask: number) => {
      count++;
      if (count > house.length - 1) return;
      for (let i = start; i < house.length; i++) {
        const c = house[i];
        if (s.values[c] !== 0) continue;
        const m = mask | s.cells[c];
        cells.push(c);
        if (popcount(m) - count === 1) {
          const sorted = [...cells].sort(asc);
          const key = sorted.join(',');
          if (!seen.has(key)) {
            seen.add(key);
            raw.push([sorted, m]);
          }
        }
        walk(count, i + 1, m);
        cells.pop();
      }
    };
    walk(0, 0, 0);
  }
  // the cells holding each digit
  const holding: Bits[] = [];
  for (let d = 1; d <= 9; d++) {
    const b: Bits = [0, 0, 0];
    for (let c = 0; c < 81; c++) if (s.cells[c] & bit(d)) b[Math.floor(c / 27)] |= 1 << (c % 27);
    holding[d] = b;
  }
  return raw.map(([indices, candidates]) => {
    const indicesPer: number[][] = [];
    const buddiesPer: number[][] = [];
    const buddiesAlsPer: Set<number>[] = [];
    const buddiesAlsBits: Bits[] = [];
    const indicesBits: Bits[] = [];
    const buddies = new Set<number>();
    const own: Bits = [0, 0, 0];
    for (const c of indices) own[Math.floor(c / 27)] |= 1 << (c % 27);
    for (const d of digitsOf(candidates)) {
      const inAls = indices.filter((c) => s.cells[c] & bit(d));
      indicesPer[d] = inAls;
      const inBits: Bits = [0, 0, 0];
      for (const c of inAls) inBits[Math.floor(c / 27)] |= 1 << (c % 27);
      indicesBits[d] = inBits;
      const b: Bits = [ALL_BITS, ALL_BITS, ALL_BITS];
      for (const a of inAls) {
        b[0] &= PEER_BITS[a][0];
        b[1] &= PEER_BITS[a][1];
        b[2] &= PEER_BITS[a][2];
      }
      for (let w = 0; w < 3; w++) b[w] &= holding[d][w] & ~own[w];
      const cellsOf = bitsToCells(b);
      buddiesPer[d] = cellsOf;
      buddiesAlsPer[d] = new Set([...cellsOf, ...inAls]);
      buddiesAlsBits[d] = [b[0] | inBits[0], b[1] | inBits[1], b[2] | inBits[2]];
      for (const c of cellsOf) buddies.add(c);
    }
    return { indices, candidates, indicesPer, buddiesPer, buddiesAlsPer, buddies, own, buddiesAlsBits, indicesBits };
  });
}

/** SudokuStepFinder.doGetRestrictedCommons, forward only, no overlap */
function getRCs(alses: Als[]): { rcs: RC[]; starts: number[]; ends: number[] } {
  const rcs: RC[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  for (let i = 0; i < alses.length; i++) {
    const a1 = alses[i];
    starts[i] = rcs.length;
    for (let j = i + 1; j < alses.length; j++) {
      const a2 = alses[j];
      if ((a1.own[0] & a2.own[0]) | (a1.own[1] & a2.own[1]) | (a1.own[2] & a2.own[2])) continue;
      const common = a1.candidates & a2.candidates;
      if (!common) continue;
      let rc: RC | null = null;
      for (const d of digitsOf(common)) {
        const b1 = a1.buddiesAlsBits[d];
        const b2 = a2.buddiesAlsBits[d];
        const i1 = a1.indicesBits[d];
        const i2 = a2.indicesBits[d];
        let ok = true;
        for (let w = 0; w < 3 && ok; w++) if ((i1[w] | i2[w]) & ~(b1[w] & b2[w])) ok = false;
        if (ok) {
          if (!rc) {
            rc = { als1: i, als2: j, cand1: d, cand2: 0, actualRC: 0 };
            rcs.push(rc);
          } else rc.cand2 = d;
        }
      }
    }
    ends[i] = rcs.length;
  }
  return { rcs, starts, ends };
}

/** the ALSs and restricted commons of a position, kept while it does not change (HoDoKu caches them by step number) */
let cache: { s: HodokuSudoku; version: number; alses: Als[]; rcs: ReturnType<typeof getRCs> } | null = null;
function alsesAndRCs(s: HodokuSudoku) {
  if (!cache || cache.s !== s || cache.version !== s.version) {
    const alses = getAlses(s);
    cache = { s, version: s.version, alses, rcs: getRCs(alses) };
  }
  return { alses: cache.alses, ...cache.rcs };
}

/** RestrictedCommon.checkRCInt */
function checkRCInt(c11: number, c12: number, c21: number, c22: number): number {
  if (c12 === 0) {
    if (c22 === 0) return c11 === c21 ? 0 : 1;
    if (c11 === c22) return 1;
    if (c11 === c21) return 2;
    return 3;
  }
  if (c22 === 0) return c11 === c21 || c12 === c21 ? 0 : 1;
  if ((c11 === c21 && c12 === c22) || (c11 === c22 && c12 === c21)) return 0;
  if (c11 === c22 || c12 === c22) return 1;
  if (c11 === c21 || c12 === c21) return 2;
  return 3;
}

/** RestrictedCommon.checkRC (case 3 passes rc.cand1 twice, as HoDoKu does) */
function checkRC(rc: RC, last: RC | null, firstTry: boolean): boolean {
  rc.actualRC = rc.cand2 === 0 ? 1 : 3;
  if (last === null) {
    if (rc.cand2 !== 0) rc.actualRC = firstTry ? 1 : 2;
    return rc.actualRC !== 0;
  }
  switch (last.actualRC) {
    case 1:
      rc.actualRC = checkRCInt(last.cand1, 0, rc.cand1, rc.cand2);
      break;
    case 2:
      rc.actualRC = checkRCInt(last.cand2, 0, rc.cand1, rc.cand2);
      break;
    case 3:
      rc.actualRC = checkRCInt(last.cand1, last.cand1, rc.cand1, rc.cand2);
      break;
  }
  return rc.actualRC !== 0;
}

/** AlsSolver.checkCandidatesToDelete: the common digits but the restricted ones, seen by both ALSs */
function commonRemovals(a1: Als, a2: Als, restricted: number[], elim: [number, number][]): void {
  let possible = a1.candidates & a2.candidates;
  for (const r of restricted) if (r > 0) possible &= ~bit(r);
  if (!possible) return;
  if (![...a1.buddies].some((c) => a2.buddies.has(c))) return;
  for (const d of digitsOf(possible)) {
    const b2 = new Set(a2.buddiesPer[d]);
    for (const c of a1.buddiesPer[d]) if (b2.has(c)) elim.push([c, d]);
  }
}

/** AlsSolver.checkDoublyLinkedAls */
function doublyLinked(a1: Als, a2: Als, rc1: number, rc2: number, elim: [number, number][]): void {
  const possible = a1.candidates & ~bit(rc1) & ~bit(rc2);
  for (const d of digitsOf(possible)) for (const c of a1.buddiesPer[d]) if (!a2.indices.includes(c)) elim.push([c, d]);
}

/** AlsSolver.getAlsXZInt: the first */
export function findAlsXZ(s: HodokuSudoku): RaterStep | null {
  const { alses, rcs } = alsesAndRCs(s);
  for (const rc of rcs) {
    const a1 = alses[rc.als1];
    const a2 = alses[rc.als2];
    const elim: [number, number][] = [];
    commonRemovals(a1, a2, [rc.cand1], elim);
    if (rc.cand2 !== 0) {
      commonRemovals(a1, a2, [rc.cand2], elim);
      doublyLinked(a1, a2, rc.cand1, rc.cand2, elim);
      doublyLinked(a2, a1, rc.cand1, rc.cand2, elim);
    }
    if (elim.length) return { type: 'ALS_XZ', place: [], elim };
  }
  return null;
}

/** AlsSolver.getAlsXYWingInt: the first */
export function findAlsXYWing(s: HodokuSudoku): RaterStep | null {
  const { alses, rcs } = alsesAndRCs(s);
  for (let i = 0; i < rcs.length; i++) {
    const rc1 = rcs[i];
    for (let j = i + 1; j < rcs.length; j++) {
      const rc2 = rcs[j];
      if (rc1.cand2 === 0 && rc2.cand2 === 0 && rc1.cand1 === rc2.cand1) continue;
      if (
        !(
          (rc1.als1 === rc2.als1 && rc1.als2 !== rc2.als2) ||
          (rc1.als2 === rc2.als1 && rc1.als1 !== rc2.als2) ||
          (rc1.als1 === rc2.als2 && rc1.als2 !== rc2.als1) ||
          (rc1.als2 === rc2.als2 && rc1.als1 !== rc2.als1)
        )
      )
        continue;
      let a = -1;
      let b = -1;
      if (rc1.als1 === rc2.als1) {
        a = rc1.als2;
        b = rc2.als2;
      }
      if (rc1.als1 === rc2.als2) {
        a = rc1.als2;
        b = rc2.als1;
      }
      if (rc1.als2 === rc2.als1) {
        a = rc1.als1;
        b = rc2.als2;
      }
      if (rc1.als2 === rc2.als2) {
        a = rc1.als1;
        b = rc2.als1;
      }
      const A = alses[a];
      const B = alses[b];
      if (A.indices.some((c) => B.indices.includes(c))) continue;
      const union = new Set([...A.indices, ...B.indices]);
      if (union.size === A.indices.length || union.size === B.indices.length) continue;
      const elim: [number, number][] = [];
      commonRemovals(A, B, [rc1.cand1, rc1.cand2, rc2.cand1, rc2.cand2], elim);
      if (elim.length) return { type: 'ALS_XY_WING', place: [], elim };
    }
  }
  return null;
}

interface ChainStep {
  elim: [number, number][];
  /** the ALSs of the chain, start first */
  alses: number[];
}

/** AlsSolver.getAlsXYChainInt and getAlsXYChainRecursive: every chain, then the first after sorting */
export function findAlsXYChain(s: HodokuSudoku): RaterStep | null {
  const { alses, rcs, starts, ends } = alsesAndRCs(s);
  const steps: ChainStep[] = [];
  const deletesMap = new Map<string, number>();
  const chain: RC[] = [];
  const inChain = new Uint8Array(alses.length);
  let startAls = 0;
  let firstRC: RC | null = null;
  const alsesIndexCount = (st: ChainStep) => st.alses.reduce((n, i) => n + alses[i].indices.length, 0);

  const recurse = (alsIndex: number, lastRC: RC | null): void => {
    if (chain.length >= MAX_RC) return;
    let firstTry = true;
    for (let i = starts[alsIndex]; i < ends[alsIndex]; i++) {
      const rc = rcs[i];
      if (chain.length >= MAX_RC || !checkRC(rc, lastRC, firstTry)) continue;
      if (inChain[rc.als2]) continue;
      if (chain.length === 0) firstRC = rc;
      chain.push(rc);
      inChain[rc.als2] = 1;
      if (chain.length >= 3) {
        const f = firstRC!;
        let c1 = f.cand1;
        let c2 = f.cand2;
        if (f.actualRC === 1) c2 = 0;
        else if (f.actualRC === 2) c1 = 0;
        let c3 = 0;
        let c4 = 0;
        if (rc.actualRC === 1) c3 = rc.cand1;
        else if (rc.actualRC === 2) c3 = rc.cand2;
        else if (rc.actualRC === 3) {
          c3 = rc.cand1;
          c4 = rc.cand2;
        }
        const elim: [number, number][] = [];
        commonRemovals(alses[startAls], alses[rc.als2], [c1, c2, c3, c4], elim);
        if (elim.length) {
          // getCandidateString sorts the removals (digit, then cell) and drops repeats
          const sorted = [...new Map(elim.map(([c, d]) => [`${d}:${c}`, [c, d] as [number, number]])).values()].sort(
            (x, y) => x[1] - y[1] || x[0] - y[0]
          );
          const step: ChainStep = { elim: sorted, alses: [startAls, ...chain.map((r) => r.als2)] };
          const key = sorted.map(([c, d]) => `${d}:${c}`).join(' ');
          const there = deletesMap.get(key);
          if (there === undefined) {
            steps.push(step);
            deletesMap.set(key, steps.length - 1);
          } else if (alsesIndexCount(steps[there]) > alsesIndexCount(step)) steps[there] = step;
        }
      }
      recurse(rc.als2, rc);
      inChain[rc.als2] = 0;
      chain.pop();
      if (lastRC === null) {
        if (rc.cand2 !== 0 && firstTry) {
          firstTry = false;
          i--;
        } else firstTry = true;
      }
    }
  };

  for (let i = 0; i < alses.length; i++) {
    startAls = i;
    inChain.fill(0);
    inChain[i] = 1;
    firstRC = null;
    recurse(i, null);
  }
  if (!steps.length) return null;
  const best = [...steps].sort((x, y) => compareAlsSteps(x, y, alsesIndexCount))[0];
  return { type: 'ALS_XY_CHAIN', place: [], elim: best.elim };
}

function indexSum(elim: [number, number][]): number {
  let sum = 0;
  let offset = 1;
  for (const [c, d] of elim) {
    sum += c * offset + d;
    offset += 80;
  }
  return sum;
}

/** AlsSolver.AlsComparator for ALS-XY-Chains */
function compareAlsSteps(a: ChainStep, b: ChainStep, count: (s: ChainStep) => number): number {
  const r = b.elim.length - a.elim.length;
  if (r !== 0) return r;
  const key = (st: ChainStep) => st.elim.map(([c, d]) => `${d}:${c}`).join(' ');
  if (key(a) !== key(b)) return indexSum(a.elim) - indexSum(b.elim);
  const n = a.alses.length - b.alses.length;
  if (n !== 0) return n;
  return count(a) - count(b);
}
