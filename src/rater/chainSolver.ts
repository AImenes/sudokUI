// HoDoKu's simple chains for the HoDoKu-compatible rater
// (docs/hodoku-rater.md, part 3b): X-Chain, XY-Chain, Remote Pair and
// Turbot Fish. Ported from HoDoKu 2.2's ChainSolver (GPLv3). Frozen.
//
// HoDoKu does not take the first chain it finds. For each kind of chain it
// collects every chain from every start (cells in order, candidates in
// order, links in the order getAllLinks lists them, depth first), keeps a
// chain only if no chain found before it removes the same candidates in as
// few links, sorts them (SolutionStep.compareTo) and takes the first. The
// search, the links and their order are ported as they are, so that the
// same chains, with the same lengths, are there to sort.
import { PEERS, UNITS, CELL_UNITS, bit, popcount, rowOf, colOf } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const X_CHAIN = 0;
const XY_CHAIN = 1;
const REMOTE_PAIR = 2;
const TURBOT_FISH = 4;
type Kind = typeof X_CHAIN | typeof XY_CHAIN | typeof REMOTE_PAIR | typeof TURBOT_FISH;

/** Chain.makeSEntry for a plain node: cell, digit and whether the link into it is strong */
const STRONG = 0x10;
const entry = (cell: number, digit: number, strong: boolean) => (cell << 5) | digit | (strong ? STRONG : 0);
const cellOf = (e: number) => (e >> 5) & 0x7f;
const digitOf = (e: number) => e & 0xf;
const isStrong = (e: number) => (e & STRONG) !== 0;

/** Options: restrictChainSize is on by default, chains of at most 20 links (Turbot Fish: 3) */
const MAX_CHAIN_LENGTH = 2 * 81;
const RESTRICT_CHAIN_LENGTH = 20;

interface ChainStep {
  type: string;
  /** the candidates removed, sorted by digit then cell and without repeats (getCandidateString sorts them) */
  elim: [number, number][];
  /** the digits of the step (SolutionStep.values) */
  values: number[];
  /** Chain.getLength: the number of entries */
  length: number;
}

/** SolutionStep.getIndexSumme: each removal weighted by its place in the list */
function indexSum(elim: [number, number][]): number {
  let sum = 0;
  let offset = 1;
  for (const [c, d] of elim) {
    sum += c * offset + d;
    offset += 80;
  }
  return sum;
}

/** SEES[a * 81 + b]: a and b share a house */
const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;

const key = (elim: [number, number][]) => elim.map(([c, d]) => `${d}:${c}`).join(' ');

/**
 * SolutionStep.compareTo for two chain steps of one kind: most removals
 * first; between other removals, the shorter chain, then the lower weighted
 * sum of the removals; between the same removals, the shorter chain, then
 * the lower sum of the digits.
 */
export function compareChainSteps(a: ChainStep, b: ChainStep): number {
  const r = b.elim.length - a.elim.length;
  if (r !== 0) return r;
  if (key(a.elim) !== key(b.elim)) {
    const lengths = a.length - b.length;
    if (lengths !== 0) return lengths;
    return indexSum(a.elim) - indexSum(b.elim);
  }
  const lengths = a.length - b.length;
  if (lengths !== 0) return lengths;
  const va = new Set(a.values);
  const same = a.values.length === b.values.length && b.values.every((v) => va.has(v));
  if (!same) return a.values.reduce((x, y) => x + y, 0) - b.values.reduce((x, y) => x + y, 0);
  return 0;
}

interface StackEntry {
  cell: number;
  digit: number;
  strongOnly: boolean;
  next: number;
  end: number;
}

class Search {
  private links: number[] = [];
  private starts = new Int32Array(810);
  private ends = new Int32Array(810);
  private chain = new Int32Array(MAX_CHAIN_LENGTH);
  private stack: StackEntry[] = Array.from({ length: MAX_CHAIN_LENGTH }, () => ({
    cell: 0,
    digit: 0,
    strongOnly: false,
    next: 0,
    end: 0
  }));
  private level = 0;
  private maxLength = 0;
  private chainCells = new Set<number>();
  private startCell = 0;
  private startDigit = 0;
  private startDigit2 = 0;
  private rpCell = 0;
  /** the cells holding the start digit that see the start cell (startCellSet), and for a Remote Pair the second digit's */
  private startSees: number[] = [];
  private startSees2: number[] = [];
  private deletes = new Map<string, number>();
  readonly steps: ChainStep[] = [];

  constructor(
    private s: HodokuSudoku,
    private kind: Kind
  ) {}

  /** ChainSolver.getAllLinks */
  private allLinks(): void {
    const { s, kind } = this;
    this.links = [];
    for (let cell = 0; cell < 81; cell++) {
      const mask = s.cells[cell];
      if (mask === 0 || ((kind === REMOTE_PAIR || kind === XY_CHAIN) && popcount(mask) !== 2)) continue;
      for (let d = 1; d <= 9; d++) {
        const at = cell * 10 + d;
        this.starts[at] = this.links.length;
        if (!(mask & bit(d))) {
          this.ends[at] = this.links.length;
          continue;
        }
        if (popcount(mask) === 2 && kind !== X_CHAIN && kind !== TURBOT_FISH) {
          const other = 31 - Math.clz32(mask & ~bit(d)) + 1;
          this.links.push(entry(cell, other, true));
        }
        for (let k = 0; k < 3; k++) {
          const house = CELL_UNITS[cell][k];
          const strong = s.free[house * 10 + d] === 2 && (kind === X_CHAIN || kind === TURBOT_FISH);
          for (const other of UNITS[house]) {
            if (other === cell || !(s.cells[other] & bit(d))) continue;
            const mask2 = s.cells[other];
            if (kind === REMOTE_PAIR && mask2 !== mask) continue;
            if (kind === XY_CHAIN && popcount(mask2) !== 2) continue;
            if (k === 2 && (rowOf(cell) === rowOf(other) || colOf(cell) === colOf(other))) continue;
            this.links.push(entry(other, d, strong));
          }
        }
        this.ends[at] = this.links.length;
      }
    }
  }

  /** ChainSolver.getChains */
  run(): void {
    const { s, kind } = this;
    this.allLinks();
    this.maxLength = kind === TURBOT_FISH ? 3 : RESTRICT_CHAIN_LENGTH;
    for (this.startCell = 0; this.startCell < 81; this.startCell++) {
      if (s.values[this.startCell] !== 0) continue;
      for (let d = 1; d <= 9; d++) {
        if (!(s.cells[this.startCell] & bit(d))) continue;
        this.startDigit = d;
        const at = this.startCell * 10 + d;
        for (let li = this.starts[at]; li < this.ends[at]; li++) {
          const link = this.links[li];
          if (!isStrong(link)) continue;
          if ((kind === X_CHAIN || kind === TURBOT_FISH) && digitOf(link) !== d) continue;
          if ((kind === XY_CHAIN || kind === REMOTE_PAIR) && popcount(s.cells[cellOf(link)]) !== 2) continue;
          if ((kind === XY_CHAIN || kind === REMOTE_PAIR) && cellOf(link) !== this.startCell) continue;
          if (kind === REMOTE_PAIR) {
            this.rpCell = s.cells[this.startCell];
            const both = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => this.rpCell & bit(x));
            this.startDigit2 = both[0] !== d ? both[0] : both[1];
          }
          this.level = 1;
          this.chain[0] = entry(this.startCell, d, false);
          this.chain[1] = link;
          const e = this.stack[1];
          e.cell = cellOf(link);
          e.digit = digitOf(link);
          e.strongOnly = !isStrong(link);
          e.next = this.starts[e.cell * 10 + e.digit];
          e.end = this.ends[e.cell * 10 + e.digit];
          this.chainCells.clear();
          this.chainCells.add(this.startCell);
          this.startSees = PEERS[this.startCell].filter((c) => s.cells[c] & bit(d));
          if (kind === REMOTE_PAIR)
            this.startSees2 = PEERS[this.startCell].filter((c) => s.cells[c] & bit(this.startDigit2));
          this.chainFrom(e);
        }
      }
    }
  }

  /** ChainSolver.getChain: the depth-first search, as HoDoKu walks it */
  private chainFrom(e: StackEntry): void {
    const { s, kind } = this;
    for (;;) {
      while (e.next >= e.end) {
        this.level--;
        e = this.stack[this.level];
        this.chainCells.delete(e.cell);
        if (this.level <= 0) return;
      }
      let link = this.links[e.next++];
      let strong = isStrong(link);
      if (e.strongOnly && !strong) continue;
      const cell = cellOf(link);
      const digit = digitOf(link);
      if (e.cell === cell && e.digit === digit) continue;
      if (kind === REMOTE_PAIR && s.cells[cell] !== this.rpCell) continue;
      if ((kind === X_CHAIN || kind === TURBOT_FISH) && digit !== this.startDigit) continue;
      if ((kind === XY_CHAIN || kind === REMOTE_PAIR) && popcount(s.cells[cell]) !== 2) continue;
      if ((kind === XY_CHAIN || kind === REMOTE_PAIR) && e.strongOnly && cell !== e.cell) continue;
      let isLoop = false;
      if (this.chainCells.has(cell)) {
        if (this.startCell !== cell) continue;
        isLoop = true;
      }
      this.chainCells.add(e.cell);
      if (!e.strongOnly && strong) {
        link &= ~STRONG;
        strong = false;
      }
      this.chain[++this.level] = link;
      if (this.level > 1 && strong && digit === this.startDigit) {
        const ends = this.startSees.filter((c) => SEES[cell * 81 + c]);
        if (ends.length) {
          if (kind === X_CHAIN) this.xChain(ends, false);
          else if (kind === TURBOT_FISH) {
            if (this.level === 3) this.xChain(ends, true);
          } else if (kind === XY_CHAIN) this.xyChain(ends);
          else if (this.level >= 7) this.remotePair(ends, cell);
        }
      }
      const oldStrongOnly = e.strongOnly;
      e = this.stack[this.level];
      if (this.level < this.maxLength && !isLoop) {
        e.cell = cell;
        e.digit = digit;
        e.strongOnly = !oldStrongOnly;
        e.next = this.starts[cell * 10 + digit];
        e.end = this.ends[cell * 10 + digit];
      } else e.next = e.end;
    }
  }

  /** the step, unless a chain found before removes the same candidates in no more links */
  private add(type: string, elim: [number, number][], values: number[]): void {
    const sorted = [...new Map(elim.map(([c, d]) => [`${d}:${c}`, [c, d] as [number, number]])).values()].sort(
      (a, b) => a[1] - b[1] || a[0] - b[0]
    );
    if (type !== 'TURBOT_FISH') {
      const k = key(sorted);
      const old = this.deletes.get(k);
      if (old !== undefined && old <= this.level) return;
      this.deletes.set(k, this.level);
    }
    this.steps.push({ type, elim: sorted, values, length: this.level + 1 });
  }

  /** ChainSolver.checkXChain */
  private xChain(ends: number[], turbot: boolean): void {
    this.add(
      turbot ? 'TURBOT_FISH' : 'X_CHAIN',
      ends.map((c) => [c, this.startDigit]),
      [this.startDigit]
    );
  }

  /** ChainSolver.checkXYChain */
  private xyChain(ends: number[]): void {
    this.add(
      'XY_CHAIN',
      ends.map((c) => [c, this.startDigit]),
      [this.startDigit]
    );
  }

  /** ChainSolver.checkRemotePairs */
  private remotePair(ends: number[], endCell: number): void {
    const { s } = this;
    const cand1 = new Set<number>();
    const cand2 = new Set<number>();
    if (this.level > 7) {
      for (let i = 0; i <= this.level; i += 2)
        for (let j = i + 6; j <= this.level; j += 4) {
          const a = cellOf(this.chain[i]);
          const b = cellOf(this.chain[j]);
          for (const c of PEERS[a]) {
            if (!SEES[b * 81 + c]) continue;
            if (s.cells[c] & bit(this.startDigit)) cand1.add(c);
            if (s.cells[c] & bit(this.startDigit2)) cand2.add(c);
          }
        }
    } else {
      for (const c of ends) cand1.add(c);
      for (const c of this.startSees2) if (SEES[endCell * 81 + c]) cand2.add(c);
    }
    const elim: [number, number][] = [
      ...[...cand1].sort((a, b) => a - b).map((c) => [c, this.startDigit] as [number, number]),
      ...[...cand2].sort((a, b) => a - b).map((c) => [c, this.startDigit2] as [number, number])
    ];
    this.add('REMOTE_PAIR', elim, [this.startDigit, this.startDigit2]);
  }
}

const KINDS: Record<string, Kind> = { X_CHAIN, XY_CHAIN, REMOTE_PAIR, TURBOT_FISH };

/** every chain HoDoKu collects for `type`, in the order it collects them (before sorting) */
export function collectChains(s: HodokuSudoku, type: string): ChainStep[] {
  const search = new Search(s, KINDS[type]);
  search.run();
  return search.steps;
}

/**
 * ChainSolver.getXChains, getXYChains, getRemotePairs, getTurbotChains: the
 * first chain after sorting (Java's sort is stable: among equals, the first
 * collected)
 */
export function findChain(
  s: HodokuSudoku,
  type: 'X_CHAIN' | 'XY_CHAIN' | 'REMOTE_PAIR' | 'TURBOT_FISH'
): RaterStep | null {
  const steps = collectChains(s, type);
  if (!steps.length) return null;
  const best = [...steps].sort(compareChainSteps)[0];
  return { type: best.type, place: [], elim: best.elim };
}
