// HoDoKu's Sue de Coq, for the HoDoKu-compatible rater (docs/hodoku-rater.md,
// part 3c). Ported from HoDoKu 2.2's MiscellaneousSolver (GPLv3). Frozen.
// HoDoKu takes the first Sue de Coq its search meets: rows against boxes,
// then columns against boxes; in each intersection, pairs and triples of
// its cells in order; then the line's subsets, then the box's, each in the
// depth-first order of HoDoKu's explicit stack.
import { UNITS, popcount } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const MAX_MASK = 0x1ff;
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1)));

class Search {
  private nonBlockSet: number[] = [];
  private blockSet: number[] = [];
  private intersectionAct: number[] = [];
  private intersectionActCands = 0;
  private nonBlockAct: number[] = [];
  private nonBlockActCands = 0;

  constructor(private s: HodokuSudoku) {}

  /** getSueDeCoqInt: the line `line` (0-8 rows, 9-17 columns) against every box */
  run(lineBase: number): RaterStep | null {
    const { s } = this;
    for (let i = 0; i < 9; i++) {
      this.nonBlockSet = UNITS[lineBase + i].filter((c) => s.values[c] === 0).sort((a, b) => a - b);
      for (let j = 0; j < 9; j++) {
        this.blockSet = UNITS[18 + j].filter((c) => s.values[c] === 0).sort((a, b) => a - b);
        const inter = this.nonBlockSet.filter((c) => this.blockSet.includes(c));
        if (inter.length < 2) continue;
        const step = this.checkIntersection(inter);
        if (step) return step;
      }
    }
    return null;
  }

  /** checkIntersection: pairs, then (inside each pair) triples of the intersection's cells */
  private checkIntersection(inter: number[]): RaterStep | null {
    const { s } = this;
    const max = inter.length;
    for (let i1 = 0; i1 < max - 1; i1++) {
      const cand1 = s.cells[inter[i1]];
      for (let i2 = i1 + 1; i2 < max; i2++) {
        const cand2 = cand1 | s.cells[inter[i2]];
        let nPlus = popcount(cand2) - 2;
        if (nPlus >= 2) {
          this.intersectionAct = [inter[i1], inter[i2]];
          const step = this.checkHouses(nPlus, cand2);
          if (step) return step;
        }
        for (let i3 = i2 + 1; i3 < max; i3++) {
          const cand3 = cand2 | s.cells[inter[i3]];
          nPlus = popcount(cand3) - 3;
          if (nPlus >= 2) {
            this.intersectionAct = [inter[i1], inter[i2], inter[i3]];
            const step = this.checkHouses(nPlus, cand3);
            if (step) return step;
          }
        }
      }
    }
    return null;
  }

  private checkHouses(nPlus: number, cands: number): RaterStep | null {
    this.intersectionActCands = cands;
    const source = this.nonBlockSet.filter((c) => !this.intersectionAct.includes(c));
    return this.subsets(nPlus, source, MAX_MASK, false);
  }

  /**
   * checkHouses(nPlus, sourceSet, allowedCandSet, onlyOne, secondCheck): the
   * subsets of `source` in HoDoKu's depth-first order ({0}, {0,1}, {0,1,2}, …)
   */
  private subsets(nPlus: number, source: number[], allowed: number, second: boolean): RaterStep | null {
    const { s } = this;
    if (!source.length) return null;
    const max = source.length;
    const akt = new Int32Array(max + 2);
    const sets: number[][] = [[]];
    const cands = new Int32Array(max + 2);
    let level = 1;
    akt[0] = -1;
    akt[1] = -1;
    for (;;) {
      while (akt[level] >= max - 1) {
        level--;
        if (level <= 0) return null;
      }
      akt[level]++;
      sets[level] = [...sets[level - 1], source[akt[level]]];
      cands[level] = cands[level - 1] | s.cells[source[akt[level]]];
      if ((cands[level] & ~allowed & MAX_MASK) === 0) {
        const anzContained = popcount(cands[level] & this.intersectionActCands);
        const extra = cands[level] & ~this.intersectionActCands & MAX_MASK;
        const anzExtra = popcount(extra);
        if (!second) {
          if (anzContained > 0 && level > anzExtra && level - anzExtra < nPlus) {
            this.nonBlockAct = sets[level];
            this.nonBlockActCands = cands[level];
            const blockSource = this.blockSet.filter(
              (c) => !this.intersectionAct.includes(c) && !this.nonBlockAct.includes(c)
            );
            const blockAllowed = ~(this.nonBlockActCands & ~extra) & MAX_MASK;
            const step = this.subsets(nPlus - (this.nonBlockAct.length - anzExtra), blockSource, blockAllowed, true);
            if (step) return step;
          }
        } else if (anzContained > 0 && sets[level].length - anzExtra === nPlus) {
          const step = this.step(sets[level], cands[level]);
          if (step) return step;
        }
      }
      if (akt[level] < max - 1) {
        level++;
        akt[level] = akt[level - 1];
      }
    }
  }

  /** the removals: the box's other cells first, then the line's */
  private step(blockAct: number[], blockActCands: number): RaterStep | null {
    const { s } = this;
    const both = blockActCands & this.nonBlockActCands;
    const elim: [number, number][] = [];
    const remove = (cells: number[], mask: number) => {
      if (!cells.length || popcount(mask) === 0) return;
      for (const c of cells) for (const d of digitsOf(s.cells[c] & mask)) elim.push([c, d]);
    };
    remove(
      this.blockSet.filter((c) => !blockAct.includes(c) && !this.intersectionAct.includes(c)),
      ((this.intersectionActCands | blockActCands) & ~this.nonBlockActCands) | both
    );
    remove(
      this.nonBlockSet.filter((c) => !this.nonBlockAct.includes(c) && !this.intersectionAct.includes(c)),
      ((this.intersectionActCands | this.nonBlockActCands) & ~blockActCands) | both
    );
    return elim.length ? { type: 'SUE_DE_COQ', place: [], elim } : null;
  }
}

/** MiscellaneousSolver.getSueDeCoq: rows against boxes, then columns against boxes */
export function findSueDeCoq(s: HodokuSudoku): RaterStep | null {
  const search = new Search(s);
  return search.run(0) ?? search.run(9);
}
