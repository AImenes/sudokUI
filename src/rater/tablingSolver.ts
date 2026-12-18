// HoDoKu's tabling, for the HoDoKu-compatible rater (docs/hodoku-rater.md,
// part 3b'): Nice Loops and AICs, as HoDoKu 2.2's TablingSolver finds them
// (GPLv3). Frozen.
//
// HoDoKu does not search chains here. For every candidate it fills a table
// of what setting it ("on") and removing it ("off") implies directly
// (fillTables), expands each table with the tables of its implications
// (expandTables), and reads loops and AICs off the tables (checkNiceLoops,
// checkAics). Each chain is rebuilt from the table entries' back pointers
// (buildChain, addChain), kept if it removes something and no chain found
// before it removes the same candidates in as few links (deletesMap), and
// the steps are sorted (SolutionStep.compareTo); the first is taken.
//
// TableEntry's packing is kept with its limits (a table holds at most 1,000
// entries, a distance 9 bits), since they decide which chain is rebuilt.
import { PEERS, UNITS, CELL_UNITS, bit, popcount } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

// ---- Chain's node encoding (sudoku/Chain.java) ----
const CAND_MASK = 0xf;
const STRONG_MASK = 0x10;
const INDEX_MASK = 0x7f;
const INDEX1_OFFSET = 5;
const INDEX2_OFFSET = 12;
const INDEX3_OFFSET = 19;
const MODE_OFFSET = 26;
const MODE_MASK = 0x3c000000;
const NO_INDEX = 0x7f;
export const NORMAL_NODE = 0;
export const GROUP_NODE = 1;

export function makeEntry(c1: number, c2: number, c3: number, cand: number, strong: boolean, nodeType: number): number {
  let e = (c1 << INDEX1_OFFSET) | cand;
  if (strong) e |= STRONG_MASK;
  if (nodeType !== NORMAL_NODE) e |= nodeType << MODE_OFFSET;
  if (c2 === -1) c2 = nodeType === NORMAL_NODE ? 0 : NO_INDEX;
  if (c3 === -1) c3 = nodeType === NORMAL_NODE ? 0 : NO_INDEX;
  return e | (c2 << INDEX2_OFFSET) | (c3 << INDEX3_OFFSET);
}
const plain = (cell: number, cand: number, set: boolean) => makeEntry(cell, -1, -1, cand, set, NORMAL_NODE);
const abs = (e: number) => (e > 0 ? e : -e);
export const cellOf = (e: number) => (abs(e) >> INDEX1_OFFSET) & INDEX_MASK;
export const cell2Of = (e: number) => {
  const r = (abs(e) >> INDEX2_OFFSET) & INDEX_MASK;
  return r === INDEX_MASK ? -1 : r;
};
export const cell3Of = (e: number) => {
  const r = (abs(e) >> INDEX3_OFFSET) & INDEX_MASK;
  return r === INDEX_MASK ? -1 : r;
};
export const candOf = (e: number) => abs(e) & CAND_MASK;
export const strongOf = (e: number) => (abs(e) & STRONG_MASK) !== 0;
export const nodeTypeOf = (e: number) => (abs(e) & MODE_MASK) >> MODE_OFFSET;

// ---- TableEntry (solver/TableEntry.java) ----
const MAX_TABLE_ENTRY_LENGTH = 1000;

export class TableEntry {
  index = 0;
  readonly entries = new Int32Array(MAX_TABLE_ENTRY_LENGTH);
  /** the five back pointers of each entry, as makeSRetIndex leaves them */
  readonly ret = new Int32Array(MAX_TABLE_ENTRY_LENGTH * 5);
  /** 9 bits, as in the packed long */
  readonly distance = new Uint16Array(MAX_TABLE_ENTRY_LENGTH);
  /** EXPANDED 1, ON_TABLE 2, EXTENDED_TABLE 4 */
  readonly flags = new Uint8Array(MAX_TABLE_ENTRY_LENGTH);
  readonly onSets = new Uint8Array(10 * 81);
  readonly offSets = new Uint8Array(10 * 81);
  readonly indices = new Map<number, number>();

  /** as HoDoKu's reset: nothing is ever written past `index`, so clearing up to it clears everything */
  reset(): void {
    const n = this.index;
    for (let i = 0; i < n; i++) {
      const e = this.entries[i];
      if (nodeTypeOf(e) === NORMAL_NODE) {
        this.onSets[candOf(e) * 81 + cellOf(e)] = 0;
        this.offSets[candOf(e) * 81 + cellOf(e)] = 0;
      }
    }
    this.entries.fill(0, 0, n);
    this.ret.fill(0, 0, n * 5);
    this.distance.fill(0, 0, n);
    this.flags.fill(0, 0, n);
    this.index = 0;
    this.indices.clear();
  }

  /** TableEntry.makeSRetIndex, stored at `at` (flags and distance cleared, as by assigning the long) */
  setRet(at: number, r1: number, r2: number, r3: number, r4: number, r5: number): void {
    if (r1 > 4096) r1 = 0;
    if (r2 > 1023) r2 = 0;
    if (r3 > 1023) r3 = 0;
    if (r4 > 1023) r4 = 0;
    if (r5 > 1023) r5 = 0;
    let t: number;
    if (r2 > r1) {
      t = r2;
      r2 = r1;
      r1 = t;
    }
    if (r3 > r1) {
      t = r3;
      r3 = r1;
      r1 = t;
    }
    if (r4 > r1) {
      t = r4;
      r4 = r1;
      r1 = t;
    }
    if (r5 > r1) {
      t = r5;
      r5 = r1;
      r1 = t;
    }
    const k = at * 5;
    // index1 has 12 bits; 4096 spills into index2's field, as in HoDoKu
    if (r1 === 4096) {
      this.ret[k] = 0;
      r2 = (r2 + 1) & 0x3ff;
    } else this.ret[k] = r1;
    this.ret[k + 1] = r2;
    this.ret[k + 2] = r3;
    this.ret[k + 3] = r4;
    this.ret[k + 4] = r5;
    this.distance[at] = 0;
    this.flags[at] = 0;
  }

  addEntry(
    c1: number,
    c2: number,
    c3: number,
    nodeType: number,
    cand: number,
    set: boolean,
    r1 = 0,
    r2 = 0,
    r3 = 0,
    r4 = 0,
    r5 = 0,
    penalty = 0
  ): void {
    if (this.index >= MAX_TABLE_ENTRY_LENGTH) return;
    if (nodeType === NORMAL_NODE) {
      if ((set && this.onSets[cand * 81 + c1]) || (!set && this.offSets[cand * 81 + c1])) return;
    }
    const e = makeEntry(c1, c2, c3, cand, set, nodeType);
    const at = this.index;
    this.entries[at] = e;
    this.setRet(at, r1, r2, r3, r4, r5);
    if (r1 < MAX_TABLE_ENTRY_LENGTH) this.setDistance(at, this.getDistance(r1) + 1);
    if (nodeType === NORMAL_NODE) {
      if (set) this.onSets[cand * 81 + c1] = 1;
      else this.offSets[cand * 81 + c1] = 1;
    }
    this.setDistance(at, this.getDistance(at) + penalty);
    this.indices.set(e, at);
    this.index++;
  }

  addPlain(cell: number, cand: number, set: boolean, r1 = 0): void {
    this.addEntry(cell, -1, -1, NORMAL_NODE, cand, set, r1);
  }

  getEntryIndex(e: number): number {
    return this.indices.get(e) ?? 0;
  }
  isFull(): boolean {
    return this.index === MAX_TABLE_ENTRY_LENGTH;
  }
  cellIndex(i: number): number {
    return cellOf(this.entries[i]);
  }
  isStrong(i: number): boolean {
    return strongOf(this.entries[i]);
  }
  candidate(i: number): number {
    return candOf(this.entries[i]);
  }
  nodeType(i: number): number {
    return nodeTypeOf(this.entries[i]);
  }
  getRetIndex(i: number, which: number): number {
    return this.ret[i * 5 + which];
  }
  setDistance(i: number, d: number): void {
    this.distance[i] = d & 0x1ff;
  }
  getDistance(i: number): number {
    return this.distance[i];
  }
  isExpanded(i: number): boolean {
    return (this.flags[i] & 1) !== 0;
  }
  setExpanded(i: number): void {
    this.flags[i] |= 1;
  }
  isOnTable(i: number): boolean {
    return (this.flags[i] & 2) !== 0;
  }
  setOnTable(i: number): void {
    this.flags[i] |= 2;
  }
  isExtendedTable(i: number): boolean {
    return (this.flags[i] & 4) !== 0;
  }
  setExtendedTable(i: number): void {
    this.flags[i] |= 4;
  }
}

// ---- the steps and their order ----
export interface TablingStep {
  type: string;
  /** removals, sorted by digit then cell, without repeats (getCandidateString sorts them in place) */
  elim: [number, number][];
  /** the chain, start to end */
  chain: number[];
  /** Chain.getLength: the number of entries (no ALS nodes here) */
  length: number;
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
const delKey = (elim: [number, number][]) => elim.map(([c, d]) => `${d}:${c}`).join(' ');

/**
 * SolutionStep.compareTo for Nice Loop and AIC steps: most removals first;
 * then, the step not being equivalent (another type or other removals), the
 * shorter chain, then the lower weighted sum of the removals; equivalent
 * steps, the shorter chain (their digits and cells are empty).
 */
export function compareTablingSteps(a: TablingStep, b: TablingStep): number {
  const r = b.elim.length - a.elim.length;
  if (r !== 0) return r;
  const equivalent = a.type === b.type && delKey(a.elim) === delKey(b.elim);
  const lengths = a.length - b.length;
  if (!equivalent) {
    if (lengths !== 0) return lengths;
    return indexSum(a.elim) - indexSum(b.elim);
  }
  return lengths;
}

const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;

/** Chain.getSNodeBuddies for normal and group nodes: the cells that see every cell of the node */
function nodeBuddies(e: number): number[] {
  const c1 = cellOf(e);
  if (nodeTypeOf(e) === NORMAL_NODE) return PEERS[c1];
  const c2 = cell2Of(e);
  const c3 = cell3Of(e);
  return PEERS[c1].filter((c) => SEES[c2 * 81 + c] && (c3 === -1 || SEES[c3 * 81 + c]));
}

// ---- GroupNode (solver/GroupNode.java) ----
interface GroupNode {
  cand: number;
  /** the cells, in order */
  indices: number[];
  /** the cells that see every cell of the node, in order */
  buddies: number[];
  /** row, or -1 */
  line: number;
  /** column, or -1 */
  col: number;
  block: number;
  index1: number;
  index2: number;
  /** -1 for a node of two cells */
  index3: number;
}

/** GroupNode.getGroupNodes: two or three cells of a row (then of a column) in one box holding the digit */
function getGroupNodes(s: HodokuSudoku): GroupNode[] {
  const out: GroupNode[] = [];
  for (const base of [0, 9])
    for (let h = 0; h < 9; h++)
      for (let cand = 1; cand <= 9; cand++) {
        const inHouse = UNITS[base + h].filter((c) => s.cells[c] & bit(cand));
        if (!inHouse.length) continue;
        for (let b = 0; b < 9; b++) {
          const cells = inHouse.filter((c) => CELL_UNITS[c][2] === 18 + b).sort((x, y) => x - y);
          if (cells.length < 2) continue;
          const [index1, index2] = cells;
          const index3 = cells.length > 2 ? cells[2] : -1;
          out.push({
            cand,
            indices: cells,
            buddies: PEERS[index1].filter((c) => SEES[index2 * 81 + c] && (index3 === -1 || SEES[index3 * 81 + c])),
            line: CELL_UNITS[index1][0] === CELL_UNITS[index2][0] ? CELL_UNITS[index1][0] : -1,
            col: CELL_UNITS[index1][1] === CELL_UNITS[index2][1] ? CELL_UNITS[index1][1] - 9 : -1,
            block: CELL_UNITS[index1][2] - 18,
            index1,
            index2,
            index3
          });
        }
      }
  return out;
}

export class Tabling {
  readonly onTable: TableEntry[] = Array.from({ length: 810 }, () => new TableEntry());
  readonly offTable: TableEntry[] = Array.from({ length: 810 }, () => new TableEntry());
  /** tables for group nodes (fillTablesWithGroupNodes) */
  extendedTable: TableEntry[] = [];
  extendedTableMap = new Map<number, number>();
  extendedTableIndex = 0;
  withGroupNodes = false;
  private s!: HodokuSudoku;
  private steps: TablingStep[] = [];
  private deletesMap = new Map<string, number>();
  /** buildChain's main chain, end first */
  private chain: number[] = [];
  /** the cells of the main chain (tmpSetC) */
  private chainCells = new Set<number>();

  private cand(cell: number, d: number): boolean {
    return (this.s.cells[cell] & bit(d)) !== 0;
  }
  private candsOf(cell: number): number[] {
    const out: number[] = [];
    for (let d = 1; d <= 9; d++) if (this.s.cells[cell] & bit(d)) out.push(d);
    return out;
  }

  /** TablingSolver.getNiceLoops for NICE_LOOP (no group nodes) or GROUPED_NICE_LOOP */
  niceLoops(s: HodokuSudoku, grouped: boolean): TablingStep | null {
    this.s = s;
    this.withGroupNodes = grouped;
    this.steps = [];
    this.deletesMap.clear();
    this.fillTables();
    if (grouped) this.fillTablesWithGroupNodes();
    this.expandTables(this.onTable);
    this.expandTables(this.offTable);
    this.checkNiceLoops(this.onTable);
    this.checkNiceLoops(this.offTable);
    this.checkAics(this.offTable);
    if (!this.steps.length) return null;
    return [...this.steps].sort(compareTablingSteps)[0];
  }

  /**
   * TablingSolver.getForcingChains (chains only, with group nodes): the step
   * HoDoKu takes. Its TablingComparator puts a step that sets a cell first,
   * the lowest cell first; every other step removes one candidate, the
   * lowest (cell · 10 + digit) first. Equal steps differ only in their
   * chains, so the step taken is fixed by what the tables conclude, and the
   * chains need not be rebuilt.
   */
  forcingChain(s: HodokuSudoku): RaterStep | null {
    this.s = s;
    this.withGroupNodes = true;
    this.fillTables();
    this.fillTablesWithGroupNodes();
    this.expandTables(this.onTable);
    this.expandTables(this.offTable);
    let setCell = -1;
    let setDigit = 0;
    let del = -1;
    const place = (cell: number, d: number) => {
      if (setCell === -1 || cell < setCell) {
        setCell = cell;
        setDigit = d;
      }
    };
    const remove = (cell: number, d: number) => {
      if (del === -1 || cell * 10 + d < del) del = cell * 10 + d;
    };
    for (let i = 0; i < 810; i++) {
      this.checkOneChain(this.onTable[i], place, remove);
      this.checkOneChain(this.offTable[i], place, remove);
    }
    for (let i = 0; i < 810; i++) this.checkTwoChains(this.onTable[i], this.offTable[i], place, remove);
    this.checkAllChainsForHouses(place, remove);
    if (setCell !== -1) return { type: 'FORCING_CHAIN', place: [[setCell, setDigit]], elim: [] };
    if (del !== -1) return { type: 'FORCING_CHAIN', place: [], elim: [[Math.floor(del / 10), del % 10]] };
    return null;
  }

  private onHas(t: TableEntry, d: number, cell: number): boolean {
    return t.onSets[d * 81 + cell] === 1;
  }
  private offHas(t: TableEntry, d: number, cell: number): boolean {
    return t.offSets[d * 81 + cell] === 1;
  }

  /** TablingSolver.checkOneChain: the premise leads to a contradiction, so it is false */
  private checkOneChain(t: TableEntry, place: (c: number, d: number) => void, remove: (c: number, d: number) => void) {
    if (t.index === 0) return;
    const cell0 = t.cellIndex(0);
    const cand0 = t.candidate(0);
    const isOn = t.isStrong(0);
    if (this.contradiction(t, cell0, cand0, isOn)) {
      if (isOn) remove(cell0, cand0);
      else place(cell0, cand0);
    }
  }

  private contradiction(t: TableEntry, cell0: number, cand0: number, isOn: boolean): boolean {
    const { s } = this;
    // the premise itself turned the other way
    if (isOn ? this.offHas(t, cand0, cell0) : this.onHas(t, cand0, cell0)) return true;
    // a candidate both on and off
    for (let d = 1; d <= 9; d++)
      for (let c = 0; c < 81; c++) if (this.onHas(t, d, c) && this.offHas(t, d, c)) return true;
    // two digits on in one cell
    for (let c = 0; c < 81; c++) {
      let n = 0;
      for (let d = 1; d <= 9; d++) if (this.onHas(t, d, c)) n++;
      if (n > 1) return true;
    }
    // a digit on twice in a house (checkHouseSet)
    for (let d = 1; d <= 9; d++)
      for (const house of UNITS) {
        let n = 0;
        for (const c of house) if (this.onHas(t, d, c)) n++;
        if (n > 1) return true;
      }
    // an empty cell with every candidate off
    for (let c = 0; c < 81; c++) {
      if (s.values[c] !== 0) continue;
      let all = true;
      for (let d = 1; d <= 9 && all; d++) if (this.cand(c, d) && !this.offHas(t, d, c)) all = false;
      if (!all) continue;
      let anyOn = false;
      for (let d = 1; d <= 9; d++) if (this.onHas(t, d, c)) anyOn = true;
      if (!anyOn) return true;
    }
    // a house where every cell the digit is allowed in is off (checkHouseDel)
    const allowed = this.allowed();
    for (let d = 1; d <= 9; d++)
      for (const house of UNITS) {
        const cells = house.filter((c) => allowed[d][c]);
        if (cells.length && cells.every((c) => this.offHas(t, d, c))) return true;
      }
    return false;
  }

  /** SudokuStepFinder.getCandidatesAllowed for the current grid */
  private allowedCache: { s: HodokuSudoku; version: number; sets: Uint8Array[] } | null = null;
  private allowed(): Uint8Array[] {
    const { s } = this;
    if (this.allowedCache && this.allowedCache.s === s && this.allowedCache.version === s.version)
      return this.allowedCache.sets;
    const sets = Array.from({ length: 10 }, () => new Uint8Array(81));
    for (let d = 1; d <= 9; d++) for (let c = 0; c < 81; c++) sets[d][c] = s.values[c] === 0 ? 1 : 0;
    for (let c = 0; c < 81; c++) if (s.values[c] !== 0) for (const p of PEERS[c]) sets[s.values[c]][p] = 0;
    this.allowedCache = { s, version: s.version, sets };
    return sets;
  }

  /** TablingSolver.checkTwoChains: what a candidate on and off both imply */
  private checkTwoChains(
    on: TableEntry,
    off: TableEntry,
    place: (c: number, d: number) => void,
    remove: (c: number, d: number) => void
  ) {
    if (on.index === 0 || off.index === 0) return;
    const cell0 = on.cellIndex(0);
    for (let d = 1; d <= 9; d++)
      for (let c = 0; c < 81; c++) {
        if (c === cell0) continue;
        if (this.onHas(on, d, c) && this.onHas(off, d, c)) place(c, d);
        if (this.offHas(on, d, c) && this.offHas(off, d, c)) remove(c, d);
      }
  }

  /** TablingSolver.checkAllChainsForHouse: what every candidate of a cell, or every place of a digit in a house, implies */
  private checkAllChainsForHouses(place: (c: number, d: number) => void, remove: (c: number, d: number) => void) {
    const { s } = this;
    const lists: TableEntry[][] = [];
    for (let c = 0; c < 81; c++) {
      if (s.values[c] !== 0) continue;
      lists.push(this.candsOf(c).map((d) => this.onTable[c * 10 + d]));
    }
    for (const base of [0, 9, 18])
      for (let h = 0; h < 9; h++)
        for (let d = 1; d <= 9; d++) {
          const cells = UNITS[base + h].filter((c) => this.cand(c, d)).sort((a, b) => a - b);
          if (cells.length) lists.push(cells.map((c) => this.onTable[c * 10 + d]));
        }
    for (const list of lists)
      for (let d = 1; d <= 9; d++)
        for (let c = 0; c < 81; c++) {
          if (list.every((t) => this.onHas(t, d, c))) place(c, d);
          if (list.every((t) => this.offHas(t, d, c))) remove(c, d);
        }
  }

  // ---- Forcing Net (TablingSolver.getForcingNets) ----

  /**
   * TablingSolver.getForcingNets: the tables filled by playing each premise
   * forward with singles (fillTables, nets), group nodes added, expanded; the
   * same conclusions as for the Forcing Chain, but only a step whose chains
   * branch (a net) is kept (replaceOrCopyStep drops the others). The step
   * taken is then fixed by its conclusion, as for the Forcing Chain.
   */
  forcingNet(s: HodokuSudoku): RaterStep | null {
    this.s = s;
    this.withGroupNodes = true;
    this.fillTablesNets(s);
    this.fillTablesWithGroupNodes();
    this.expandTables(this.onTable);
    this.expandTables(this.offTable);
    let setCell = -1;
    let setDigit = 0;
    let del = -1;
    type Spec = [TableEntry, number, number, boolean];
    const step = (isSet: boolean, cell: number, d: number, specs: Spec[]) => {
      if (!specs.some(([t, c, x, on]) => this.branches(t, c, x, on))) return;
      if (isSet) {
        if (setCell === -1 || cell < setCell) {
          setCell = cell;
          setDigit = d;
        }
      } else if (del === -1 || cell * 10 + d < del) del = cell * 10 + d;
    };
    for (let i = 0; i < 810; i++) {
      this.netOneChain(this.onTable[i], step);
      this.netOneChain(this.offTable[i], step);
    }
    for (let i = 0; i < 810; i++) {
      const on = this.onTable[i];
      const off = this.offTable[i];
      if (on.index === 0 || off.index === 0) continue;
      const cell0 = on.cellIndex(0);
      for (let d = 1; d <= 9; d++)
        for (let c = 0; c < 81; c++)
          if (c !== cell0 && this.onHas(on, d, c) && this.onHas(off, d, c))
            step(true, c, d, [
              [on, c, d, true],
              [off, c, d, true]
            ]);
      for (let d = 1; d <= 9; d++)
        for (let c = 0; c < 81; c++)
          if (c !== cell0 && this.offHas(on, d, c) && this.offHas(off, d, c))
            step(false, c, d, [
              [on, c, d, false],
              [off, c, d, false]
            ]);
    }
    for (const list of this.entryLists())
      for (let d = 1; d <= 9; d++) {
        for (let c = 0; c < 81; c++)
          if (list.every((t) => this.onHas(t, d, c)))
            step(
              true,
              c,
              d,
              list.map((t) => [t, c, d, true] as Spec)
            );
        for (let c = 0; c < 81; c++)
          if (list.every((t) => this.offHas(t, d, c)))
            step(
              false,
              c,
              d,
              list.map((t) => [t, c, d, false] as Spec)
            );
      }
    if (setCell !== -1) return { type: 'FORCING_NET', place: [[setCell, setDigit]], elim: [] };
    if (del !== -1) return { type: 'FORCING_NET', place: [], elim: [[Math.floor(del / 10), del % 10]] };
    return null;
  }

  /** checkAllChainsForHouse's lists: the candidates of each empty cell, then each digit's places in each row, column, box */
  private entryLists(): TableEntry[][] {
    const { s } = this;
    const lists: TableEntry[][] = [];
    for (let c = 0; c < 81; c++) {
      if (s.values[c] !== 0) continue;
      lists.push(this.candsOf(c).map((d) => this.onTable[c * 10 + d]));
    }
    for (const base of [0, 9, 18])
      for (let h = 0; h < 9; h++)
        for (let d = 1; d <= 9; d++) {
          const cells = UNITS[base + h].filter((c) => this.cand(c, d)).sort((a, b) => a - b);
          if (cells.length) lists.push(cells.map((c) => this.onTable[c * 10 + d]));
        }
    return lists;
  }

  /** TablingSolver.checkOneChain, step by step with the chains each step shows */
  private netOneChain(
    t: TableEntry,
    step: (isSet: boolean, cell: number, d: number, specs: [TableEntry, number, number, boolean][]) => void
  ): void {
    const { s } = this;
    if (t.index === 0) return;
    const cell0 = t.cellIndex(0);
    const cand0 = t.candidate(0);
    const isOn = t.isStrong(0);
    // the premise is false: an on premise removes its candidate, an off premise sets it
    const conclude = (specs: [TableEntry, number, number, boolean][]) => step(!isOn, cell0, cand0, specs);
    if (isOn ? this.offHas(t, cand0, cell0) : this.onHas(t, cand0, cell0)) conclude([[t, cell0, cand0, !isOn]]);
    for (let d = 1; d <= 9; d++) {
      let first = -1;
      for (let c = 0; c < 81 && first === -1; c++) if (this.onHas(t, d, c) && this.offHas(t, d, c)) first = c;
      if (first !== -1)
        conclude([
          [t, first, d, false],
          [t, first, d, true]
        ]);
    }
    for (let i = 1; i <= 9; i++)
      for (let j = i + 1; j <= 9; j++) {
        let first = -1;
        for (let c = 0; c < 81 && first === -1; c++) if (this.onHas(t, i, c) && this.onHas(t, j, c)) first = c;
        if (first !== -1)
          conclude([
            [t, first, i, true],
            [t, first, j, true]
          ]);
      }
    for (const base of [0, 9, 18])
      for (let d = 1; d <= 9; d++)
        for (let h = 0; h < 9; h++) {
          const on = UNITS[base + h].filter((c) => this.onHas(t, d, c)).sort((a, b) => a - b);
          if (on.length > 1) conclude(on.map((c) => [t, c, d, true]));
        }
    for (let c = 0; c < 81; c++) {
      if (s.values[c] !== 0) continue;
      let all = true;
      for (let d = 1; d <= 9 && all; d++) if (this.cand(c, d) && !this.offHas(t, d, c)) all = false;
      if (!all) continue;
      let anyOn = false;
      for (let d = 1; d <= 9; d++) if (this.onHas(t, d, c)) anyOn = true;
      if (!anyOn) conclude(this.candsOf(c).map((d) => [t, c, d, false]));
    }
    const allowed = this.allowed();
    for (const base of [0, 9, 18])
      for (let d = 1; d <= 9; d++)
        for (let h = 0; h < 9; h++) {
          const cells = UNITS[base + h].filter((c) => allowed[d][c]).sort((a, b) => a - b);
          if (cells.length && cells.every((c) => this.offHas(t, d, c))) conclude(cells.map((c) => [t, c, d, false]));
        }
  }

  /**
   * Whether the chain buildChain rebuilds for this conclusion branches: its
   * walk back meets an entry with more than one predecessor, which records a
   * net part ("min") that addChain joins to the chain (SolutionStep.isNet)
   */
  private branches(entry: TableEntry, cell: number, cand: number, set: boolean): boolean {
    const target = plain(cell, cand, set);
    let index = -1;
    for (let i = 0; i < MAX_TABLE_ENTRY_LENGTH; i++)
      if (entry.entries[i] === target) {
        index = i;
        break;
      }
    if (index === -1) return false;
    let firstEntryIndex = index;
    let expanded = false;
    const orgEntry = entry;
    let length = 1;
    while (firstEntryIndex !== 0 && length < MAX_TABLE_ENTRY_LENGTH) {
      if (entry.isExpanded(firstEntryIndex)) {
        const r0 = orgEntry.getRetIndex(firstEntryIndex, 0);
        if (entry.isExtendedTable(firstEntryIndex)) entry = this.extendedTable[r0];
        else if (entry.isOnTable(firstEntryIndex)) entry = this.onTable[r0];
        else entry = this.offTable[r0];
        expanded = true;
        firstEntryIndex = entry.getEntryIndex(orgEntry.entries[firstEntryIndex]);
      }
      const at = firstEntryIndex;
      for (let i = 1; i < 5; i++) if (entry.getRetIndex(at, i) !== 0) return true;
      firstEntryIndex = entry.getRetIndex(at, 0);
      length++;
      if (expanded && firstEntryIndex === 0) {
        const retEntry = entry.entries[0];
        entry = orgEntry;
        firstEntryIndex = entry.getEntryIndex(retEntry);
        expanded = false;
      }
    }
    return false;
  }

  /** TablingSolver.fillTables for nets: each premise played forward on a copy of the grid */
  private fillTablesNets(saved: HodokuSudoku): void {
    for (let i = 0; i < 810; i++) {
      this.onTable[i].reset();
      this.offTable[i].reset();
    }
    this.extendedTableMap.clear();
    this.extendedTableIndex = 0;
    for (let i = 0; i < 81; i++) {
      if (saved.values[i] !== 0) continue;
      for (const cand of this.candsOf(i)) {
        this.getTableEntry(this.onTable[i * 10 + cand], saved.clone(), saved, i, cand, true);
        this.getTableEntry(this.offTable[i * 10 + cand], saved.clone(), saved, i, cand, false);
      }
    }
  }

  /** TablingSolver.getTableEntry: the premise, then four rounds of all singles (ANZ_TABLE_LOOK_AHEAD) */
  private getTableEntry(
    entry: TableEntry,
    work: HodokuSudoku,
    saved: HodokuSudoku,
    cell: number,
    cand: number,
    set: boolean
  ) {
    if (set) this.netSetCell(entry, work, saved, cell, cand, false, false);
    else {
      work.delCandidate(cell, cand);
      entry.addPlain(cell, cand, false, 0);
      if (popcount(work.cells[cell]) === 1)
        this.netSetCell(entry, work, saved, cell, 31 - Math.clz32(work.cells[cell]) + 1, false, true);
    }
    for (let j = 0; j < 4; j++) {
      const singles: [number, number, boolean][] = [];
      // SimpleSolver.findAllNakedSingles: the naked single queue, read in order (the sort keeps it)
      for (let k = work.ns.first(); k !== -1; k = work.ns.next()) {
        const c = work.ns.cellAt(k);
        if (work.values[c] === 0) singles.push([c, work.ns.digitAt(k), true]);
      }
      // SimpleSolver.findAllHiddenSingles: the hidden single queue, one per cell
      const found = new Uint8Array(81);
      for (let k = work.hs.first(); k !== -1; k = work.hs.next()) {
        const c = work.hs.cellAt(k);
        const d = work.hs.digitAt(k);
        if (work.values[c] !== 0 || found[c]) continue;
        for (const h of CELL_UNITS[c])
          if (work.free[h * 10 + d] === 1) {
            singles.push([c, d, false]);
            found[c] = 1;
            break;
          }
      }
      for (const [c, d, naked] of singles) this.netSetCell(entry, work, saved, c, d, true, naked);
    }
  }

  /**
   * TablingSolver.setCell for nets: the cell set on the copy, its entry with
   * the entries it follows from (a Naked Single: the cell's other candidates
   * off; a Hidden Single: the digit off in the house's other cells), then
   * the digit off in its peers and the cell's other candidates off. The
   * position's own candidates are read where HoDoKu reads its finder's
   * (cached for the position, not the copy).
   */
  private netSetCell(
    entry: TableEntry,
    work: HodokuSudoku,
    saved: HodokuSudoku,
    cell: number,
    cand: number,
    getRetIndices: boolean,
    nakedSingle: boolean
  ): void {
    const peers = PEERS[cell].filter((p) => saved.cells[p] & bit(cand));
    const cands = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => work.cells[cell] & bit(d));
    const [row, col, box] = CELL_UNITS[cell];
    let house = row;
    let free = work.free[row * 10 + cand];
    if (work.free[col * 10 + cand] < free) {
      house = col;
      free = work.free[col * 10 + cand];
    }
    if (work.free[box * 10 + cand] < free) house = box;
    work.setCell(cell, cand);
    const retIndex = entry.index;
    if (getRetIndices) {
      const r = [0, 0, 0, 0, 0];
      let ri = 0;
      if (nakedSingle) {
        for (let d = 1; d <= 9 && ri < 5; d++)
          if (saved.cells[cell] & bit(d) && d !== cand) r[ri++] = entry.getEntryIndex(plain(cell, d, false));
      } else {
        const others = UNITS[house].filter((c) => c !== cell && saved.cells[c] & bit(cand)).sort((a, b) => a - b);
        for (const c of others) {
          if (ri >= 5) break;
          r[ri++] = entry.getEntryIndex(plain(c, cand, false));
        }
      }
      entry.addEntry(cell, -1, -1, NORMAL_NODE, cand, true, r[0], r[1], r[2], r[3], r[4]);
    } else entry.addPlain(cell, cand, true);
    for (const p of peers) entry.addPlain(p, cand, false, retIndex);
    for (const d of cands) if (d !== cand) entry.addPlain(cell, d, false, retIndex);
  }

  /** TablingSolver.fillTables, chainsOnly: the direct implications of each candidate on and off */
  private fillTables(): void {
    const { s } = this;
    for (let i = 0; i < 810; i++) {
      this.onTable[i].reset();
      this.offTable[i].reset();
    }
    this.extendedTableMap.clear();
    this.extendedTableIndex = 0;
    for (let i = 0; i < 81; i++) {
      if (s.values[i] !== 0) continue;
      const cands = this.candsOf(i);
      for (const cand of cands) {
        const on = this.onTable[i * 10 + cand];
        const off = this.offTable[i * 10 + cand];
        on.addPlain(i, cand, true);
        off.addPlain(i, cand, false);
        for (const other of cands) {
          if (other === cand) continue;
          on.addPlain(i, other, false);
          if (cands.length === 2) off.addPlain(i, other, true);
        }
        for (let k = 0; k < 3; k++) {
          const constr = CELL_UNITS[i][k];
          const anz = s.free[constr * 10 + cand];
          if (anz < 2) continue;
          const others = UNITS[constr].filter((c) => c !== i && this.cand(c, cand)).sort((a, b) => a - b);
          if (!others.length) continue;
          for (const c of others) on.addPlain(c, cand, false);
          if (anz === 2) off.addPlain(others[0], cand, true);
        }
      }
    }
  }

  /** the extended table at `i`, made or reused (getNextExtendedTableEntry) */
  private nextExtendedTable(i: number): TableEntry {
    if (i >= this.extendedTable.length) {
      const t = new TableEntry();
      this.extendedTable.push(t);
      return t;
    }
    const t = this.extendedTable[i];
    t.reset();
    return t;
  }

  /** TablingSolver.fillTablesWithGroupNodes */
  private fillTablesWithGroupNodes(): void {
    const groupNodes = getGroupNodes(this.s);
    for (let i = 0; i < groupNodes.length; i++) {
      const gn = groupNodes[i];
      const onEntry = this.nextExtendedTable(this.extendedTableIndex);
      onEntry.addEntry(gn.index1, gn.index2, gn.index3, GROUP_NODE, gn.cand, true);
      this.extendedTableMap.set(onEntry.entries[0], this.extendedTableIndex++);
      const offEntry = this.nextExtendedTable(this.extendedTableIndex);
      offEntry.addEntry(gn.index1, gn.index2, gn.index3, GROUP_NODE, gn.cand, false);
      this.extendedTableMap.set(offEntry.entries[0], this.extendedTableIndex++);
      // the candidates that see every cell of the group node
      const seeing = gn.buddies.filter((c) => this.cand(c, gn.cand));
      if (seeing.length) {
        for (const c of seeing) {
          onEntry.addPlain(c, gn.cand, false);
          this.onTable[c * 10 + gn.cand].addEntry(gn.index1, gn.index2, gn.index3, GROUP_NODE, gn.cand, false);
        }
        for (const house of [UNITS[18 + gn.block], gn.line !== -1 ? UNITS[gn.line] : UNITS[9 + gn.col]]) {
          const inHouse = seeing.filter((c) => house.includes(c));
          if (inHouse.length === 1) {
            offEntry.addPlain(inHouse[0], gn.cand, true);
            this.offTable[inHouse[0] * 10 + gn.cand].addEntry(
              gn.index1,
              gn.index2,
              gn.index3,
              GROUP_NODE,
              gn.cand,
              true
            );
          }
        }
      }
      // group node to group node: same digit, sharing a house, not overlapping
      let lineAnz = 0;
      let line1Index = -1;
      let colAnz = 0;
      let col1Index = -1;
      let blockAnz = 0;
      let block1Index = -1;
      for (let j = 0; j < groupNodes.length; j++) {
        const gn2 = groupNodes[j];
        if (j === i || gn.cand !== gn2.cand) continue;
        if (gn.indices.some((c) => gn2.indices.includes(c))) continue;
        if (gn.line !== -1 && gn.line === gn2.line) {
          if (++lineAnz === 1) line1Index = j;
          onEntry.addEntry(gn2.index1, gn2.index2, gn2.index3, GROUP_NODE, gn.cand, false);
        }
        if (gn.col !== -1 && gn.col === gn2.col) {
          if (++colAnz === 1) col1Index = j;
          onEntry.addEntry(gn2.index1, gn2.index2, gn2.index3, GROUP_NODE, gn.cand, false);
        }
        if (gn.block === gn2.block) {
          if (++blockAnz === 1) block1Index = j;
          onEntry.addEntry(gn2.index1, gn2.index2, gn2.index3, GROUP_NODE, gn.cand, false);
        }
      }
      // the only other group node in a house, with no other candidate there, is on when this one is off
      const onlyOther = (count: number, at: number, house: number[]) => {
        if (count !== 1) return;
        const gn2 = groupNodes[at];
        const rest = house.filter((c) => this.cand(c, gn.cand) && !gn.indices.includes(c) && !gn2.indices.includes(c));
        if (!rest.length) offEntry.addEntry(gn2.index1, gn2.index2, gn2.index3, GROUP_NODE, gn.cand, true);
      };
      if (lineAnz === 1) onlyOther(lineAnz, line1Index, UNITS[gn.line]);
      if (colAnz === 1) onlyOther(colAnz, col1Index, UNITS[9 + gn.col]);
      if (blockAnz === 1) onlyOther(blockAnz, block1Index, UNITS[18 + gn.block]);
    }
  }

  /** TablingSolver.expandTables */
  private expandTables(table: TableEntry[]): void {
    for (let i = 0; i < table.length; i++) {
      if (table[i].index === 0) continue;
      const dest = table[i];
      for (let j = 1; j < MAX_TABLE_ENTRY_LENGTH; j++) {
        if (dest.entries[j] === 0) break;
        if (dest.isFull()) break;
        let src: TableEntry;
        let srcTableIndex = dest.cellIndex(j) * 10 + dest.candidate(j);
        let isFromExtendedTable = false;
        let isFromOnTable = false;
        if (nodeTypeOf(dest.entries[j]) !== NORMAL_NODE) {
          const t = this.extendedTableMap.get(dest.entries[j]);
          if (t === undefined) continue;
          srcTableIndex = t;
          src = this.extendedTable[srcTableIndex];
          isFromExtendedTable = true;
        } else {
          src = dest.isStrong(j) ? this.onTable[srcTableIndex] : this.offTable[srcTableIndex];
          isFromOnTable = dest.isStrong(j);
        }
        if (src.index === 0) continue;
        const srcBaseDistance = dest.getDistance(j);
        for (let k = 1; k < src.index; k++) {
          if (src.isExpanded(k)) continue;
          const srcDistance = src.getDistance(k);
          const e = src.entries[k];
          if (dest.indices.has(e)) {
            const orgIndex = dest.getEntryIndex(e);
            if (
              dest.isExpanded(orgIndex) &&
              (dest.getDistance(orgIndex) > srcBaseDistance + srcDistance ||
                (dest.getDistance(orgIndex) === srcBaseDistance + srcDistance &&
                  dest.nodeType(orgIndex) > src.nodeType(k)))
            ) {
              dest.setRet(orgIndex, srcTableIndex, 0, 0, 0, 0);
              dest.setExpanded(orgIndex);
              if (isFromExtendedTable) dest.setExtendedTable(orgIndex);
              else if (isFromOnTable) dest.setOnTable(orgIndex);
              dest.setDistance(orgIndex, srcBaseDistance + srcDistance);
            }
          } else {
            if (nodeTypeOf(e) === NORMAL_NODE) dest.addPlain(cellOf(e), candOf(e), strongOf(e), srcTableIndex);
            else dest.addEntry(cellOf(e), cell2Of(e), cell3Of(e), nodeTypeOf(e), candOf(e), strongOf(e), srcTableIndex);
            dest.setExpanded(dest.index - 1);
            if (isFromExtendedTable) dest.setExtendedTable(dest.index - 1);
            else if (isFromOnTable) dest.setOnTable(dest.index - 1);
            dest.setDistance(dest.index - 1, srcBaseDistance + srcDistance);
          }
        }
      }
    }
  }

  /** TablingSolver.checkNiceLoops */
  private checkNiceLoops(tables: TableEntry[]): void {
    for (let i = 0; i < tables.length; i++) {
      const startIndex = tables[i].cellIndex(0);
      for (let j = 1; j < tables[i].index; j++)
        if (tables[i].nodeType(j) === NORMAL_NODE && tables[i].cellIndex(j) === startIndex)
          this.checkNiceLoop(tables[i], j);
    }
  }

  /** TablingSolver.checkAics (off tables: an AIC starts with a strong link) */
  private checkAics(tables: TableEntry[]): void {
    for (let i = 0; i < tables.length; i++) {
      const t = tables[i];
      const startIndex = t.cellIndex(0);
      const startCandidate = t.candidate(0);
      for (let j = 1; j < t.index; j++) {
        if (t.nodeType(j) !== NORMAL_NODE || !t.isStrong(j) || t.cellIndex(j) === startIndex) continue;
        const end = t.cellIndex(j);
        if (startCandidate === t.candidate(j)) {
          let n = 0;
          for (const c of PEERS[startIndex]) if (SEES[end * 81 + c] && this.cand(c, startCandidate)) n++;
          if (n >= 2) this.checkAic(t, j);
        } else {
          if (!SEES[startIndex * 81 + end]) continue;
          if (this.cand(end, startCandidate) && this.cand(startIndex, t.candidate(j))) this.checkAic(t, j);
        }
      }
    }
  }

  /** TablingSolver.buildChain: the main chain from the entry back to the table's premise, end first */
  private buildChain(entry: TableEntry, cell: number, cand: number, set: boolean): void {
    this.chain = [];
    const target = plain(cell, cand, set);
    let index = -1;
    for (let i = 0; i < MAX_TABLE_ENTRY_LENGTH; i++)
      if (entry.entries[i] === target) {
        index = i;
        break;
      }
    if (index === -1) return;
    this.chainCells.clear();
    this.buildChainFrom(entry, index);
  }

  /** TablingSolver.buildChain(entry, entryIndex, actChain, isMin = false, chainSet) */
  private buildChainFrom(entry: TableEntry, entryIndex: number): void {
    const chain = this.chain;
    chain.push(entry.entries[entryIndex]);
    let firstEntryIndex = entryIndex;
    let expanded = false;
    const orgEntry = entry;
    while (firstEntryIndex !== 0 && chain.length < MAX_TABLE_ENTRY_LENGTH) {
      if (entry.isExpanded(firstEntryIndex)) {
        const r0 = orgEntry.getRetIndex(firstEntryIndex, 0);
        if (entry.isExtendedTable(firstEntryIndex)) entry = this.extendedTable[r0];
        else if (entry.isOnTable(firstEntryIndex)) entry = this.onTable[r0];
        else entry = this.offTable[r0];
        expanded = true;
        firstEntryIndex = entry.getEntryIndex(orgEntry.entries[firstEntryIndex]);
      }
      const tmpEntryIndex = firstEntryIndex;
      // only the first back pointer: the tables of chains hold no others (nets come with part 4)
      const next = entry.getRetIndex(tmpEntryIndex, 0);
      firstEntryIndex = next;
      const e = entry.entries[next];
      chain.push(e);
      this.chainCells.add(cellOf(e));
      if (nodeTypeOf(e) === GROUP_NODE) {
        if (cell2Of(e) !== -1) this.chainCells.add(cell2Of(e));
        if (cell3Of(e) !== -1) this.chainCells.add(cell3Of(e));
      }
      if (expanded && firstEntryIndex === 0) {
        const retEntry = entry.entries[0];
        entry = orgEntry;
        firstEntryIndex = entry.getEntryIndex(retEntry);
        expanded = false;
      }
    }
  }

  /** TablingSolver.addChain: the chain reversed, start first, or null if it is a lasso */
  private addChain(entry: TableEntry, cell: number, cand: number, set: boolean, isNiceLoop: boolean, isAic: boolean) {
    this.buildChain(entry, cell, cand, set);
    const chain = this.chain;
    const lasso = new Set<number>();
    if (isNiceLoop && chain.length > 1 && cellOf(chain[0]) === cellOf(chain[1])) return null;
    let lastCellIndex = -1;
    let lastCellEntry = -1;
    const firstCellIndex = cellOf(chain[chain.length - 1]);
    const out: number[] = [];
    for (let i = chain.length - 1; i >= 0; i--) {
      const oldEntry = chain[i];
      const newCellIndex = cellOf(oldEntry);
      if (isNiceLoop || isAic) {
        if (lasso.has(newCellIndex)) return null;
        if (lastCellIndex !== -1 && (lastCellIndex !== firstCellIndex || isAic)) {
          lasso.add(lastCellIndex);
          if (nodeTypeOf(lastCellEntry) === GROUP_NODE) {
            if (cell2Of(lastCellEntry) !== -1) lasso.add(cell2Of(lastCellEntry));
            if (cell3Of(lastCellEntry) !== -1) lasso.add(cell3Of(lastCellEntry));
          }
        }
      }
      lastCellIndex = newCellIndex;
      lastCellEntry = oldEntry;
      out.push(oldEntry);
    }
    return out.length ? out : null;
  }

  /** the step, unless one found before removes the same candidates with no longer a chain */
  private addStep(type: string, elim: [number, number][], chain: number[]): void {
    const sorted = [...new Map(elim.map(([c, d]) => [`${d}:${c}`, [c, d] as [number, number]])).values()].sort(
      (a, b) => a[1] - b[1] || a[0] - b[0]
    );
    let grouped = false;
    for (const e of chain) if (nodeTypeOf(e) !== NORMAL_NODE) grouped = true;
    if (grouped) type = `GROUPED_${type}`;
    const k = delKey(sorted);
    const old = this.deletesMap.get(k);
    if (old !== undefined && this.steps[old].length <= chain.length) return;
    this.deletesMap.set(k, this.steps.length);
    this.steps.push({ type, elim: sorted, chain, length: chain.length });
  }

  /** TablingSolver.checkNiceLoop */
  private checkNiceLoop(entry: TableEntry, entryIndex: number): void {
    if (entry.getDistance(entryIndex) <= 2) return;
    const nl = this.addChain(
      entry,
      entry.cellIndex(entryIndex),
      entry.candidate(entryIndex),
      entry.isStrong(entryIndex),
      true,
      false
    );
    if (!nl) return;
    if (cellOf(nl[0]) === cellOf(nl[1])) return;
    const nlChainIndex = nl.length - 1;
    const firstLinkStrong = entry.isStrong(1);
    const lastLinkStrong = entry.isStrong(entryIndex);
    const startCandidate = entry.candidate(0);
    const endCandidate = entry.candidate(entryIndex);
    const startIndex = entry.cellIndex(0);
    const elim: [number, number][] = [];
    let type = 'DISCONTINUOUS_NICE_LOOP';
    if (!firstLinkStrong && !lastLinkStrong && startCandidate === endCandidate) {
      elim.push([startIndex, startCandidate]);
    } else if (firstLinkStrong && lastLinkStrong && startCandidate === endCandidate) {
      for (const d of this.candsOf(startIndex)) if (d !== startCandidate) elim.push([startIndex, d]);
    } else if (firstLinkStrong !== lastLinkStrong && startCandidate !== endCandidate) {
      elim.push(!firstLinkStrong ? [startIndex, startCandidate] : [startIndex, endCandidate]);
    } else if (
      (!firstLinkStrong &&
        !lastLinkStrong &&
        popcount(this.s.cells[startIndex]) === 2 &&
        startCandidate !== endCandidate) ||
      (firstLinkStrong && lastLinkStrong && startCandidate !== endCandidate) ||
      (firstLinkStrong !== lastLinkStrong && startCandidate === endCandidate)
    ) {
      type = 'CONTINUOUS_NICE_LOOP';
      for (let i = 0; i <= nlChainIndex; i++) {
        if (
          (i === 0 && firstLinkStrong && lastLinkStrong) ||
          (i > 0 && strongOf(nl[i]) && i <= nlChainIndex - 2 && cellOf(nl[i - 1]) !== cellOf(nl[i]))
        ) {
          if (
            i === 0 ||
            (!strongOf(nl[i + 1]) &&
              cellOf(nl[i]) === cellOf(nl[i + 1]) &&
              strongOf(nl[i + 2]) &&
              cellOf(nl[i + 1]) !== cellOf(nl[i + 2]))
          ) {
            let c1 = candOf(nl[i]);
            let c2 = candOf(nl[i + 2]);
            if (i === 0) {
              c1 = startCandidate;
              c2 = endCandidate;
            }
            const at = cellOf(nl[i]);
            for (const d of this.candsOf(at)) if (d !== c1 && d !== c2) elim.push([at, d]);
          }
        }
        if (i > 0 && !strongOf(nl[i]) && cellOf(nl[i - 1]) !== cellOf(nl[i])) {
          const actCand = candOf(nl[i]);
          const a = nodeBuddies(nl[i - 1]);
          const b = new Set(nodeBuddies(nl[i]));
          const cells = a
            .filter((c) => b.has(c) && !this.chainCells.has(c) && c !== startIndex && this.cand(c, actCand))
            .sort((x, y) => x - y);
          for (const c of cells) elim.push([c, actCand]);
        }
      }
    }
    if (elim.length) this.addStep(type, elim, nl);
  }

  /** TablingSolver.checkAic */
  private checkAic(entry: TableEntry, entryIndex: number): void {
    if (entry.getDistance(entryIndex) <= 2) return;
    const startCandidate = entry.candidate(0);
    const endCandidate = entry.candidate(entryIndex);
    const startIndex = entry.cellIndex(0);
    const endIndex = entry.cellIndex(entryIndex);
    const elim: [number, number][] = [];
    if (startCandidate === endCandidate) {
      const both = PEERS[startIndex].filter((c) => SEES[endIndex * 81 + c] && this.cand(c, startCandidate));
      if (both.length > 1) for (const c of both) if (c !== startIndex) elim.push([c, startCandidate]);
    } else {
      if (this.cand(startIndex, endCandidate)) elim.push([startIndex, endCandidate]);
      if (this.cand(endIndex, startCandidate)) elim.push([endIndex, startCandidate]);
    }
    if (!elim.length) return;
    const chain = this.addChain(entry, endIndex, endCandidate, entry.isStrong(entryIndex), false, true);
    if (!chain) return;
    this.addStep('AIC', elim, chain);
  }
}

const shared = new Tabling();

/** TablingSolver.getStep for NICE_LOOP and GROUPED_NICE_LOOP: the first step after sorting */
/** TablingSolver.getStep for FORCING_NET */
export function findForcingNet(s: HodokuSudoku): RaterStep | null {
  return shared.forcingNet(s);
}

/** TablingSolver.getStep for FORCING_CHAIN */
export function findForcingChain(s: HodokuSudoku): RaterStep | null {
  return shared.forcingChain(s);
}

export function findNiceLoop(s: HodokuSudoku, type: 'NICE_LOOP' | 'GROUPED_NICE_LOOP'): RaterStep | null {
  const step = shared.niceLoops(s, type === 'GROUPED_NICE_LOOP');
  return step ? { type, place: [], elim: step.elim } : null;
}
