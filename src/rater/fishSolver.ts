// HoDoKu's fish for the HoDoKu-compatible rater (docs/hodoku-rater.md, part
// 3c): X-Wing, Swordfish, Jellyfish, their Finned and Sashimi forms, Franken
// and Finned Franken X-Wing and Swordfish. Ported from HoDoKu 2.2's
// FishSolver (GPLv3), by its default options (at most 5 fins and 2 endo
// fins; templates are not checked for fish this small). Frozen.
//
// HoDoKu takes the first fish its search meets: digit by digit, rows as
// base first then columns, base units chosen depth first, then cover units
// depth first. A Finned search that meets a Sashimi fish keeps it for the
// Sashimi search at the same position, and the other way round
// (FishSolver.cachedSteps), which comes to each search taking the first
// fish of its own kind; a Franken search takes whatever fish it meets.
import { PEERS, UNITS, bit } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const MAX_FINS = 5;
const MAX_ENDO_FINS = 2;

// ---- cell sets: three words of 27 bits ----
type Bits = [number, number, number];
const EMPTY = (): Bits => [0, 0, 0];
const W = 0x7ffffff;
const or = (a: Bits, b: Bits): Bits => [a[0] | b[0], a[1] | b[1], a[2] | b[2]];
const and = (a: Bits, b: Bits): Bits => [a[0] & b[0], a[1] & b[1], a[2] & b[2]];
const andNot = (a: Bits, b: Bits): Bits => [a[0] & ~b[0] & W, a[1] & ~b[1] & W, a[2] & ~b[2] & W];
const isEmpty = (a: Bits) => (a[0] | a[1] | a[2]) === 0;
const pop = (x: number) => {
  let n = 0;
  while (x) {
    x &= x - 1;
    n++;
  }
  return n;
};
const size = (a: Bits) => pop(a[0]) + pop(a[1]) + pop(a[2]);
const cells = (a: Bits): number[] => {
  const out: number[] = [];
  for (let w = 0; w < 3; w++) for (let i = 0; i < 27; i++) if (a[w] & (1 << i)) out.push(w * 27 + i);
  return out;
};
const PEER_BITS: Bits[] = Array.from({ length: 81 }, (_, c) => {
  const b = EMPTY();
  for (const p of PEERS[c]) b[Math.floor(p / 27)] |= 1 << (p % 27);
  return b;
});
/** Sudoku2.getBuddies: the cells that see every cell of the set */
function buddies(set: Bits): Bits {
  let r0 = W;
  let r1 = W;
  let r2 = W;
  for (let w = 0; w < 3; w++) {
    let x = set[w];
    while (x) {
      const low = x & -x;
      const c = w * 27 + (31 - Math.clz32(low));
      r0 &= PEER_BITS[c][0];
      r1 &= PEER_BITS[c][1];
      r2 &= PEER_BITS[c][2];
      x ^= low;
    }
  }
  return [r0, r1, r2];
}

const LINE_MASK = 1;
const COL_MASK = 2;
const BLOCK_MASK = 4;
const unitMask = (used: boolean[]) => {
  let m = 0;
  for (let i = 0; i < 27; i++) if (used[i]) m |= i < 9 ? LINE_MASK : i < 18 ? COL_MASK : BLOCK_MASK;
  return m;
};

type Kind = 'BASIC' | 'FRANKEN';
interface Search {
  size: number;
  withoutFins: boolean;
  withFins: boolean;
  sashimi: boolean;
  withEndoFins: boolean;
  kind: Kind;
}

const SEARCHES: Record<string, Search> = {
  X_WING: { size: 2, withoutFins: true, withFins: false, sashimi: false, withEndoFins: false, kind: 'BASIC' },
  SWORDFISH: { size: 3, withoutFins: true, withFins: false, sashimi: false, withEndoFins: false, kind: 'BASIC' },
  JELLYFISH: { size: 4, withoutFins: true, withFins: false, sashimi: false, withEndoFins: false, kind: 'BASIC' },
  FINNED_X_WING: { size: 2, withoutFins: false, withFins: true, sashimi: false, withEndoFins: false, kind: 'BASIC' },
  FINNED_SWORDFISH: { size: 3, withoutFins: false, withFins: true, sashimi: false, withEndoFins: false, kind: 'BASIC' },
  FINNED_JELLYFISH: { size: 4, withoutFins: false, withFins: true, sashimi: false, withEndoFins: false, kind: 'BASIC' },
  SASHIMI_X_WING: { size: 2, withoutFins: false, withFins: true, sashimi: true, withEndoFins: false, kind: 'BASIC' },
  SASHIMI_SWORDFISH: { size: 3, withoutFins: false, withFins: true, sashimi: true, withEndoFins: false, kind: 'BASIC' },
  SASHIMI_JELLYFISH: { size: 4, withoutFins: false, withFins: true, sashimi: true, withEndoFins: false, kind: 'BASIC' },
  FRANKEN_X_WING: { size: 2, withoutFins: true, withFins: false, sashimi: false, withEndoFins: true, kind: 'FRANKEN' },
  FRANKEN_SWORDFISH: {
    size: 3,
    withoutFins: true,
    withFins: false,
    sashimi: false,
    withEndoFins: true,
    kind: 'FRANKEN'
  },
  FINNED_FRANKEN_X_WING: {
    size: 2,
    withoutFins: false,
    withFins: true,
    sashimi: false,
    withEndoFins: true,
    kind: 'FRANKEN'
  },
  FINNED_FRANKEN_SWORDFISH: {
    size: 3,
    withoutFins: false,
    withFins: true,
    sashimi: false,
    withEndoFins: true,
    kind: 'FRANKEN'
  }
};

/** FishSolver.getAnyFish for one of HoDoKu's default fish */
export function findFish(s: HodokuSudoku, type: string): RaterStep | null {
  const search = SEARCHES[type];
  for (let cand = 1; cand <= 9; cand++) {
    const step = fishFor(s, cand, search, true) ?? fishFor(s, cand, search, false);
    if (step) return { type, place: [], elim: step };
  }
  return null;
}

/** FishSolver.getFishes(lines) for one digit: the first fish met, its removals */
function fishFor(s: HodokuSudoku, cand: number, q: Search, lines: boolean): [number, number][] | null {
  const holding = EMPTY();
  for (let c = 0; c < 81; c++) if (s.cells[c] & bit(cand)) holding[Math.floor(c / 27)] |= 1 << (c % 27);
  // initForCandidat: base and cover units with their cells holding the digit
  const baseUnits: number[] = [];
  const baseCands: Bits[] = [];
  const coverAll: number[] = [];
  const coverAllCands: Bits[] = [];
  const add = (unit: number, set: Bits, base: boolean) => {
    if (base) {
      if (q.withFins || size(set) <= q.size) {
        baseUnits.push(unit);
        baseCands.push(set);
      }
    } else {
      coverAll.push(unit);
      coverAllCands.push(set);
    }
  };
  for (let i = 0; i < 27; i++) {
    if (i >= 18 && q.kind === 'BASIC') continue;
    const set = EMPTY();
    for (const c of UNITS[i])
      if (holding[Math.floor(c / 27)] & (1 << (c % 27))) set[Math.floor(c / 27)] |= 1 << (c % 27);
    if (isEmpty(set)) continue;
    if (i < 9) add(i, set, lines);
    else if (i < 18) add(i, set, !lines);
    else {
      add(i, set, false);
      add(i, set, true);
    }
  }
  const n = q.size;
  const baseUsed = new Array<boolean>(27).fill(false);
  // buffers for the cover search, reused for every base
  const coverUnits = new Int32Array(27);
  const c0 = new Int32Array(27);
  const c1 = new Int32Array(27);
  const c2 = new Int32Array(27);
  const s0 = new Int32Array(28);
  const s1 = new Int32Array(28);
  const s2 = new Int32Array(28);
  const coverUsed = new Array<boolean>(27).fill(false);
  // the base search, depth first, as HoDoKu's baseStack walks it
  const pick: number[] = [];
  const walkBase = (from: number, cands: Bits, endo: Bits): [number, number][] | null => {
    for (let i = from; i < baseUnits.length; i++) {
      const aktEndo = and(cands, baseCands[i]);
      if (!isEmpty(aktEndo)) {
        if (!q.withFins || !q.withEndoFins || size(endo) + size(aktEndo) > MAX_ENDO_FINS) continue;
      }
      const nextCands = or(cands, baseCands[i]);
      const nextEndo = or(endo, aktEndo);
      pick.push(i);
      baseUsed[baseUnits[i]] = true;
      let r: [number, number][] | null = null;
      if (pick.length === n) r = searchCover(nextCands, nextEndo);
      else r = walkBase(i + 1, nextCands, nextEndo);
      baseUsed[baseUnits[i]] = false;
      pick.pop();
      if (r) return r;
    }
    return null;
  };

  const searchCover = (baseSet: Bits, endoFins: Bits): [number, number][] | null => {
    let m = 0;
    for (let i = 0; i < coverAll.length; i++) {
      if (baseUsed[coverAll[i]]) continue;
      const cc = coverAllCands[i];
      if (((baseSet[0] & cc[0]) | (baseSet[1] & cc[1]) | (baseSet[2] & cc[2])) === 0) continue;
      coverUnits[m] = coverAll[i];
      c0[m] = cc[0];
      c1[m] = cc[1];
      c2[m] = cc[2];
      m++;
    }
    const [b0, b1, b2] = baseSet;
    const [e0, e1, e2] = endoFins;
    // what the cover units from i on hold together: a branch that cannot bring the base's uncovered
    // cells within the fins allowed holds no fish, and skipping it leaves the first fish found as it was
    s0[m] = s1[m] = s2[m] = 0;
    for (let i = m - 1; i >= 0; i--) {
      s0[i] = s0[i + 1] | c0[i];
      s1[i] = s1[i + 1] | c1[i];
      s2[i] = s2[i + 1] | c2[i];
    }
    const maxFins = q.withFins ? MAX_FINS : 0;
    let depth = 0;
    const walkCover = (
      from: number,
      v0: number,
      v1: number,
      v2: number,
      k0: number,
      k1: number,
      k2: number
    ): [number, number][] | null => {
      const level = depth + 1;
      for (let i = from; i < m - n + level; i++) {
        // cells covered twice (cannibalistic), and the cover so far
        const a0 = k0 | (v0 & c0[i]);
        const a1 = k1 | (v1 & c1[i]);
        const a2 = k2 | (v2 & c2[i]);
        const w0 = v0 | c0[i];
        const w1 = v1 | c1[i];
        const w2 = v2 | c2[i];
        if (level < n) {
          const r0 = (b0 & ~(w0 | s0[i + 1])) | e0;
          const r1 = (b1 & ~(w1 | s1[i + 1])) | e1;
          const r2 = (b2 & ~(w2 | s2[i + 1])) | e2;
          if (pop(r0 & W) + pop(r1 & W) + pop(r2 & W) > maxFins) continue;
        }
        depth++;
        coverUsed[coverUnits[i]] = true;
        const r = level === n ? checkFish(w0, w1, w2, a0, a1, a2) : walkCover(i + 1, w0, w1, w2, a0, a1, a2);
        coverUsed[coverUnits[i]] = false;
        depth--;
        if (r) return r;
      }
      return null;
    };
    const checkFish = (v0: number, v1: number, v2: number, k0: number, k1: number, k2: number) => {
      // base cells no cover holds: fins, with the endo fins
      const u0 = b0 & ~v0 & W;
      const u1 = b1 & ~v1 & W;
      const u2 = b2 & ~v2 & W;
      const isCovered = (u0 | u1 | u2) === 0;
      const f0 = u0 | e0;
      const f1 = u1 | e1;
      const f2 = u2 | e2;
      if (isCovered && q.withoutFins && (f0 | f1 | f2) === 0) {
        const d: Bits = [v0 & ~b0 & W, v1 & ~b1 & W, v2 & ~b2 & W];
        if (!isEmpty(d) || (k0 | k1 | k2) !== 0) return createStep(false, [f0, f1, f2], d, [k0, k1, k2]);
        return null;
      }
      if (!q.withFins) return null;
      const finSize = pop(f0) + pop(f1) + pop(f2);
      if (finSize === 0 || finSize > MAX_FINS) return null;
      const fb = buddies([f0, f1, f2]);
      if (isEmpty(fb)) return null;
      const d: Bits = [v0 & ~b0 & fb[0], v1 & ~b1 & fb[1], v2 & ~b2 & fb[2]];
      const can: Bits = [k0 & fb[0], k1 & fb[1], k2 & fb[2]];
      if (!isEmpty(d) || !isEmpty(can)) return createStep(true, [f0, f1, f2], d, can);
      return null;
    };
    /** FishSolver.createFishStep: null for a basic fish of the other finned kind (kept for the other search) */
    const createStep = (withFins: boolean, fins: Bits, del: Bits, cannibal: Bits) => {
      const baseMask = unitMask(baseUsed);
      const coverMask = unitMask(coverUsed);
      const basic =
        (baseMask === LINE_MASK && coverMask === COL_MASK) || (baseMask === COL_MASK && coverMask === LINE_MASK);
      let isSashimi = false;
      if (basic)
        for (let i = 0; i < baseUnits.length; i++)
          if (baseUsed[baseUnits[i]] && size(andNot(baseCands[i], fins)) <= 1) {
            isSashimi = true;
            break;
          }
      // HoDoKu tests the step's own withFins here (the parameter), and the search's sashimi
      if (q.kind === 'BASIC' && withFins && q.sashimi !== isSashimi) return null;
      const elim: [number, number][] = [];
      for (const c of cells(del)) elim.push([c, cand]);
      for (const c of cells(cannibal)) elim.push([c, cand]);
      return elim;
    };
    return walkCover(0, 0, 0, 0, 0, 0, 0);
  };

  return walkBase(0, EMPTY(), EMPTY());
}
