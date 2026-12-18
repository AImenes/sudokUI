// HoDoKu's Unique Rectangles (types 1 to 6), Hidden Rectangle and
// Avoidable Rectangles, for the HoDoKu-compatible rater
// (docs/hodoku-rater.md, part 3c). Ported from HoDoKu 2.2's UniquenessSolver
// (GPLv3). Frozen.
//
// At a position HoDoKu's first uniqueness search (Unique Rectangle 1) scans
// every rectangle, returns the first type 1 it meets and keeps every other
// step it meets; the searches for the other types, at the same position,
// take the first kept step of their type (UniquenessSolver.getUniqueness
// and its cachedSteps). So each type gets the first step of that type in
// one complete scan, which is what `scan` returns. Avoidable Rectangles have
// a scan of their own.
//
// Kept as HoDoKu has them: rectangles are told apart by their four cells
// only, with HoDoKu's key ((a·10 + b)·10 + c)·10 + d, which can take two
// rectangles for one, in a list of 400 (checkRect); with HoDoKu's default
// allowUniquenessMissingCandidates, a corner counts if its digits are
// allowed (no placed digit sees it), and the second corner of the far side
// is checked for the second digit twice, the first not at all.
import { PEERS, UNITS, bit, popcount, rowOf, colOf, boxOf } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & bit(d));
const asc = (a: number, b: number) => a - b;

interface Found {
  type: string;
  elim: [number, number][];
}

/** SudokuStepFinder.getCandidatesAllowed: the empty cells no placed `d` sees */
function allowedSets(s: HodokuSudoku): Uint8Array[] {
  const out = Array.from({ length: 10 }, () => new Uint8Array(81));
  for (let d = 1; d <= 9; d++) for (let c = 0; c < 81; c++) out[d][c] = s.values[c] === 0 ? 1 : 0;
  for (let c = 0; c < 81; c++) if (s.values[c] !== 0) for (const p of PEERS[c]) out[s.values[c]][p] = 0;
  return out;
}

class Scan {
  readonly found: Found[] = [];
  private rectangles: number[] = [];
  private cand1 = 0;
  private cand2 = 0;
  private two: number[] = [];
  private add: number[] = [];
  /** the rectangle being checked: start cell, its partner in the box, the far pair (indexe) */
  private corners: number[] = [];
  private has: (c: number, d: number) => boolean;

  constructor(private s: HodokuSudoku) {
    this.has = (c, d) => (s.cells[c] & bit(d)) !== 0;
  }

  /** checkRect: false if these four cells were met before (by HoDoKu's key) */
  private checkRect(a: number, b: number, c: number, d: number): boolean {
    const r = [a, b, c, d].sort(asc);
    const key = ((r[0] * 10 + r[1]) * 10 + r[2]) * 10 + r[3];
    if (this.rectangles.includes(key)) return false;
    if (this.rectangles.length < 400) this.rectangles.push(key);
    return true;
  }

  /** getAllUniquenessInternal: from every bivalue cell, its two digits */
  uniqueness(): void {
    const { s } = this;
    const allowed = allowedSets(s);
    for (let i = 0; i < 81; i++) {
      if (popcount(s.cells[i]) !== 2) continue;
      [this.cand1, this.cand2] = digitsOf(s.cells[i]);
      const a1 = allowed[this.cand1];
      const a2 = allowed[this.cand2];
      this.fromStart(
        i,
        (i12) => s.values[i12] === 0 && a1[i12] === 1 && a2[i12] === 1,
        (i21, i22) => a1[i21] === 1 && a1[i22] === 1 && a2[i22] === 1,
        () => this.checkUR()
      );
    }
  }

  /** getAllAvoidableRectangles: from every placed cell that is not a given */
  avoidable(): void {
    const { s } = this;
    for (let i = 0; i < 81; i++) {
      if (s.values[i] === 0 || s.given[i]) continue;
      this.cand1 = s.values[i];
      const v = s.values;
      const pairOk = (c: number, d: number) => v[c] === 0 && this.has(c, d) && popcount(s.cells[c]) === 2;
      this.fromStart(
        i,
        (i12) => {
          if (v[i12] === 0 || s.given[i12]) return false;
          this.cand2 = v[i12];
          return true;
        },
        (i21, i22) =>
          (v[i21] === this.cand2 && !s.given[i21] && pairOk(i22, this.cand1)) ||
          (v[i22] === this.cand1 && !s.given[i22] && pairOk(i21, this.cand2)) ||
          (pairOk(i21, this.cand2) && pairOk(i22, this.cand1)),
        (i21, i22) => this.checkAR(i21, i22)
      );
    }
  }

  /** findUniquenessForStartCell */
  private fromStart(
    i11: number,
    secondOk: (i12: number) => boolean,
    farOk: (i21: number, i22: number) => boolean,
    check: (i21: number, i22: number) => void
  ): void {
    const box11 = boxOf(i11);
    for (const i12 of UNITS[18 + box11]) {
      if (i12 === i11) continue;
      if (rowOf(i11) !== rowOf(i12) && colOf(i11) !== colOf(i12)) continue;
      if (!secondOk(i12)) continue;
      const isLines = rowOf(i11) === rowOf(i12);
      const unit11 = isLines ? UNITS[9 + colOf(i11)] : UNITS[rowOf(i11)];
      const unit12 = isLines ? UNITS[9 + colOf(i12)] : UNITS[rowOf(i12)];
      for (let j = 0; j < 9; j++) {
        const i21 = unit11[j];
        const i22 = unit12[j];
        if (boxOf(i21) === box11) continue;
        if (!farOk(i21, i22)) continue;
        if (!this.checkRect(i11, i12, i21, i22)) continue;
        this.corners = [i11, i12, i21, i22];
        check(i21, i22);
      }
    }
  }
  private push(type: string, elim: [number, number][]): void {
    if (elim.length) this.found.push({ type, elim });
  }

  /** checkURForStep: types 1, 2/5, 3, 4, 6 and the Hidden Rectangle, in HoDoKu's order */
  private checkUR(): void {
    const { s, cand1, cand2 } = this;
    const urMask = bit(cand1) | bit(cand2);
    this.two = this.corners.filter((c) => (s.cells[c] & ~urMask) === 0).sort(asc);
    this.add = this.corners.filter((c) => (s.cells[c] & ~urMask) !== 0).sort(asc);
    const { two, add } = this;
    if (two.length === 3) {
      const del = add[0];
      const elim: [number, number][] = [];
      if (this.has(del, cand1)) elim.push([del, cand1]);
      if (this.has(del, cand2)) elim.push([del, cand2]);
      this.push('UNIQUENESS_1', elim);
    }
    if (two.length === 2 || two.length === 1) {
      let addMask = 0;
      let cells: number[] | null = null;
      for (const a of add) {
        addMask |= s.cells[a] & ~urMask;
        if (popcount(addMask) > 1) break;
        cells = cells === null ? [...PEERS[a]] : cells.filter((c) => SEES[a * 81 + c]);
      }
      if (popcount(addMask) === 1) {
        const addCand = digitsOf(addMask)[0];
        const elim = (cells ?? []).filter((c) => this.has(c, addCand)).sort(asc);
        if (elim.length) {
          const [i1, i2] = add;
          const type =
            add.length === 3 || (rowOf(i1) !== rowOf(i2) && colOf(i1) !== colOf(i2)) ? 'UNIQUENESS_5' : 'UNIQUENESS_2';
          this.push(
            type,
            elim.map((c) => [c, addCand])
          );
        }
      }
    }
    if (two.length === 2) {
      let u3Cands = 0;
      for (const a of add) u3Cands |= s.cells[a] & ~urMask;
      const [i1, i2] = add;
      if (rowOf(i1) === rowOf(i2)) this.uniqueness3('row', UNITS[rowOf(i1)], u3Cands, urMask);
      if (colOf(i1) === colOf(i2)) this.uniqueness3('col', UNITS[9 + colOf(i1)], u3Cands, urMask);
      if (boxOf(i1) === boxOf(i2)) this.uniqueness3('box', UNITS[18 + boxOf(i1)], u3Cands, urMask);
    }
    if (two.length === 2) {
      const [i1, i2] = add;
      if (rowOf(i1) === rowOf(i2) || colOf(i1) === colOf(i2)) {
        const both = PEERS[i1].filter((c) => SEES[i2 * 81 + c]);
        let delCand = -1;
        if (!both.some((c) => this.has(c, cand1))) delCand = cand2;
        else if (!both.some((c) => this.has(c, cand2))) delCand = cand1;
        if (delCand !== -1) {
          const elim: [number, number][] = [];
          if (this.has(i1, delCand)) elim.push([i1, delCand]);
          if (this.has(i2, delCand)) elim.push([i2, delCand]);
          this.push('UNIQUENESS_4', elim);
        }
      }
    }
    if (two.length === 2) {
      const [i1, i2] = add;
      if (rowOf(i1) !== rowOf(i2) && colOf(i1) !== colOf(i2)) {
        const lines = new Set([
          ...UNITS[rowOf(i1)],
          ...UNITS[9 + colOf(i1)],
          ...UNITS[rowOf(i2)],
          ...UNITS[9 + colOf(i2)]
        ]);
        for (const c of [...add, ...two]) lines.delete(c);
        let delCand = -1;
        if (![...lines].some((c) => this.has(c, cand1))) delCand = cand1;
        else if (![...lines].some((c) => this.has(c, cand2))) delCand = cand2;
        if (delCand !== -1) {
          const elim: [number, number][] = [];
          if (this.has(i1, delCand)) elim.push([i1, delCand]);
          if (this.has(i2, delCand)) elim.push([i2, delCand]);
          this.push('UNIQUENESS_6', elim);
        }
      }
    }
    if (two.length === 2 || two.length === 1) {
      const [i1, i2] = two;
      const doCheck = !(two.length === 2 && (rowOf(i1) === rowOf(i2) || colOf(i1) === colOf(i2)));
      if (doCheck) {
        this.hiddenRectangle(i1);
        if (two.length === 2) this.hiddenRectangle(i2);
      }
    }
  }

  /** checkHiddenRectangle: the corner opposite `corner`, from the additional cells' lines */
  private hiddenRectangle(corner: number): void {
    const [a1, a2] = this.add;
    const line = rowOf(a1) === rowOf(corner) ? rowOf(a2) : rowOf(a1);
    const col = colOf(a1) === colOf(corner) ? colOf(a2) : colOf(a1);
    this.hiddenFor(line, col, this.cand1, this.cand2);
    this.hiddenFor(line, col, this.cand2, this.cand1);
  }

  /** checkCandForHiddenRectangle */
  private hiddenFor(line: number, col: number, c1: number, c2: number): void {
    const corners = new Set([...this.two, ...this.add]);
    if (UNITS[line].some((c) => this.has(c, c1) && !corners.has(c))) return;
    if (UNITS[9 + col].some((c) => this.has(c, c1) && !corners.has(c))) return;
    const del = line * 9 + col;
    this.push('HIDDEN_RECTANGLE', this.has(del, c2) ? [[del, c2]] : []);
  }

  /** checkUniqueness3: a naked subset of the two additional cells (as one) and other cells of the house */
  private uniqueness3(type: 'row' | 'col' | 'box', unit: number[], u3Cands: number, urMask: number): void {
    const { s } = this;
    const corners = new Set([...this.two, ...this.add]);
    const u3 = unit.filter((c) => s.cells[c] !== 0 && (s.cells[c] & urMask) === 0 && !corners.has(c)).sort(asc);
    if (u3.length) this.uniqueness3From(type, unit, u3, u3Cands, [...this.add], 0);
  }

  private uniqueness3From(
    type: 'row' | 'col' | 'box',
    unit: number[],
    u3: number[],
    candsIncluded: number,
    indicesIncluded: number[],
    start: number
  ): void {
    const { s } = this;
    for (let i = start; i < u3.length; i++) {
      const aktCands = candsIncluded | s.cells[u3[i]];
      const aktIndices = [...indicesIncluded, u3[i]].sort(asc);
      const sameLineOrCol =
        aktIndices.every((c) => rowOf(c) === rowOf(aktIndices[0])) ||
        aktIndices.every((c) => colOf(c) === colOf(aktIndices[0]));
      if ((type !== 'box' || !sameLineOrCol) && popcount(aktCands) === aktIndices.length - 1) {
        const elim: [number, number][] = [];
        for (const c of unit)
          if (s.values[c] === 0 && !aktIndices.includes(c))
            for (const d of digitsOf(s.cells[c] & aktCands)) elim.push([c, d]);
        if (elim.length) {
          if (type !== 'box' && aktIndices.every((c) => boxOf(c) === boxOf(aktIndices[0])))
            for (const c of UNITS[18 + boxOf(aktIndices[0])])
              if (s.values[c] === 0 && !aktIndices.includes(c))
                for (const d of digitsOf(s.cells[c] & aktCands)) elim.push([c, d]);
          this.push('UNIQUENESS_3', elim);
        }
      }
      this.uniqueness3From(type, unit, u3, aktCands, aktIndices, i + 1);
    }
  }

  /** checkAvoidableRectangle */
  private checkAR(i21: number, i22: number): void {
    const { s, cand1, cand2 } = this;
    if (s.values[i21] !== 0 || s.values[i22] !== 0) {
      const elim: [number, number][] = [];
      if (s.values[i21] !== 0) {
        if (this.has(i22, cand1)) elim.push([i22, cand1]);
      } else if (this.has(i21, cand2)) elim.push([i21, cand2]);
      this.push('AVOIDABLE_RECTANGLE_1', elim);
      return;
    }
    const cands = digitsOf(s.cells[i21]);
    const additional = cands[0] === cand2 ? cands[1] : cands[0];
    if (!this.has(i22, additional)) return;
    const elim = PEERS[i21].filter((c) => SEES[i22 * 81 + c] && this.has(c, additional));
    this.push(
      'AVOIDABLE_RECTANGLE_2',
      elim.map((c) => [c, additional])
    );
  }
}

/** UniquenessSolver.getStep for a uniqueness type: the first step of that type in HoDoKu's scan */
export function findUniqueness(s: HodokuSudoku, type: string): RaterStep | null {
  const scan = new Scan(s);
  if (type === 'AVOIDABLE_RECTANGLE_1' || type === 'AVOIDABLE_RECTANGLE_2') scan.avoidable();
  else scan.uniqueness();
  const f = scan.found.find((x) => x.type === type);
  return f ? { type, place: [], elim: f.elim } : null;
}
