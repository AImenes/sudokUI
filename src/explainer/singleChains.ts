// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// Chaining, ChainingHint, CycleHint, ForcingChainHint and
// SingleHintAccumulator: of Chaining getHints, getLoopHintList,
// doUnaryChaining, doCycles and doForcingChains, and of ChainingHint equals.
// The notice named the Lesser General Public License (LGPL). Section 3 of the
// LGPL 2.1 allows the GNU General Public License, version 3, in its place, and
// this copy is under that one: see LICENSE. No warranty.
//
// Bidirectional cycles and forcing chains of a single strand, for the
// Explainer-compatible rater: ratings 6.5 to 7.x. Frozen: the module is meant
// to BE Sudoku Explainer 1.2.1, not to be improved.
//
// The Java finds every such chain, rates and sorts them all, and takes the
// first. Here a search is given up as soon as nothing it can still find would
// come before what is there already. The searches go breadth first, so what
// they find only gets longer, and the choice is the same.
import { cellName } from '../engine/board';
import { ChainLinks, weakLink } from './chainLinks';
import { RuleParents } from './chainParents';
import type { Clock } from './clock';
import { COUNT, LOWEST, VISIBLE_CELLS, type ExplainerGrid } from './grid';
import type { ExplainerHint, Removal } from './hint';
import { hashOrder } from './javaOrder';
import { CELL_OF, DIGIT_OF, NO_CAUSE, lengthDifficulty, potentialText, type Leaning } from './potential';
import { SEEN_CELLS } from './visible';

/** a hint in the making: a CycleHint or a ForcingChainHint */
interface Chain {
  isCycle: boolean;
  /** its place in the Java's sort: difficulty, then complexity, then sort key, then the order found in */
  difficulty: number;
  complexity: number;
  sortKey: number;
  order: number;
  /** the potentials from the target back to the assumption, and what each was deduced by; a cycle ends where it begins */
  links: number[];
  causes: number[];
  removals: Removal[];
}

/** a kind of chain: links within a cell ("Y"), within a region ("X"), or both */
interface Kind {
  isY: boolean;
  isX: boolean;
  cycle: number;
  chain: number;
  /** getSortKey, for both kinds of hint */
  sortKey: number;
}

const X_KIND: Kind = { isY: false, isX: true, cycle: 6.5, chain: 6.6, sortKey: 2 };
const Y_KIND: Kind = { isY: true, isX: false, cycle: 6.5, chain: 6.6, sortKey: 3 };
const XY_KIND: Kind = { isY: true, isX: true, cycle: 7.0, chain: 7.0, sortKey: 4 };
const KINDS = [X_KIND, Y_KIND, XY_KIND];

/** whether a chain of that rating would come before `other`, found earlier */
function comesFirst(base: number, complexity: number, sortKey: number, other: Chain | null | undefined): boolean {
  if (!other) return true;
  const difficulty = base + lengthDifficulty(complexity);
  if (difficulty !== other.difficulty) return difficulty < other.difficulty;
  if (complexity !== other.complexity) return complexity < other.complexity;
  return sortKey < other.sortKey;
}

export class SingleChains {
  private readonly links = new ChainLinks();
  /** the search queue: a potential's candidate, the entry it came from, the cause */
  private readonly who = new Uint16Array(4096);
  private readonly from = new Int16Array(4096);
  private readonly how = new Uint8Array(4096);
  /** toOn and toOff, by candidate: in the set when the stamp is the current one */
  private readonly on = new Uint32Array(729);
  private readonly off = new Uint32Array(729);
  /** the candidates that a strong link ties to the source */
  private readonly tied = new Uint32Array(729);
  /** the candidates that a weak link ties to the source */
  private readonly near = new Uint32Array(729);
  private readonly seenBack = new Uint32Array(81 * 9);
  private readonly seenForward = new Uint32Array(81 * 9);
  /** for removesAny: by digit, the cells seen by a link that is off, then those seen by one that is on (SEEN_CELLS) */
  private readonly sides = new Int32Array(9 * 6);
  private readonly inside = new Int32Array(3);
  private stamp = 0;
  private found = 0;

  /** the one hint the solver takes */
  private best: Chain | null = null;
  /** or, for a chain that leans on these: by what they remove, the first with each removal (ChainingHint.equals) */
  private all: Map<number | string, Chain> | null = null;

  constructor(private readonly clock: Clock) {}

  /** Chaining.getHints with a SingleHintAccumulator */
  first(grid: ExplainerGrid): ExplainerHint | null {
    this.best = this.all = null;
    this.search(grid);
    return this.best && hintOf(this.best);
  }

  /** the same with every hint, for the chains that lean on this rule: what the hints that `source` did not have turn off */
  leanings(grid: ExplainerGrid, source: ExplainerGrid): Leaning[] {
    this.best = null;
    this.all = new Map();
    this.search(grid);
    const chains = [...this.all.values()].sort(
      (a, b) => a.difficulty - b.difficulty || a.complexity - b.complexity || a.sortKey - b.sortKey || a.order - b.order
    );
    const result: Leaning[] = [];
    for (const chain of chains) {
      const { links, causes } = chain;
      const parents = new RuleParents(source, grid);
      links.forEach((link, i) => parents.link(link, causes[i]));
      let key = links.join();
      if (chain.isCycle) {
        // a cycle's second chain is the first one reversed, with the causes left where they were
        for (let i = links.length - 2; i > 0; i--) parents.link(links[i] ^ 1, causes[i]);
        key += '/';
      }
      if (parents.parents.length === 0) continue;
      const nested = { complexity: chain.complexity, key };
      for (const { cell, values } of chain.removals)
        for (let m = values; m; m &= m - 1)
          result.push({ potential: (cell * 9 + LOWEST[m]) * 2, parents: parents.parents, nested });
    }
    return result;
  }

  /** Chaining.getHintList and getLoopHintList */
  private search(grid: ExplainerGrid): void {
    this.found = 0;
    for (const kind of KINDS) {
      this.links.read(grid, kind.isY, kind.isX);
      for (let cell = 0; cell < 81; cell++) {
        const values = grid.candidates[cell];
        if (COUNT[values] < 2) continue;
        // Y-cycles can only start if the cell has 2 potential values
        if (!kind.isX && COUNT[values] > 2) continue;
        this.clock.check();
        for (let m = values; m; m &= m - 1) {
          const candidate = cell * 9 + LOWEST[m];
          // without a strong link nothing gets back to the candidate being on
          const isTied = this.links.strongTo[candidate] > this.links.strongFrom[candidate];
          if (isTied) this.cycles(grid, candidate, kind);
          if (!kind.isX) continue; // forcing Y-chains do not exist
          this.forcingChain(grid, candidate, true, kind);
          if (isTied) this.forcingChain(grid, candidate, false, kind);
        }
      }
    }
  }

  /** Chaining.doCycles, from `source` on back to `source` on */
  private cycles(grid: ExplainerGrid, source: number, kind: Kind): void {
    const { weak, weakFrom, weakTo, weakCause, strong, strongFrom, strongTo, strongCause } = this.links;
    const { who, from, how, on, off, tied } = this;
    const stamp = ++this.stamp;
    for (let i = strongFrom[source]; i < strongTo[source]; i++) tied[strong[i]] = stamp;
    who[0] = source;
    from[0] = -1;
    how[0] = NO_CAUSE;
    on[source] = stamp;
    let next = 0;
    let end = 1;
    for (let length = 2; next < end; length += 2) {
      if (length >= 4 && !comesFirst(kind.cycle, length, kind.sortKey, this.best)) return;
      for (const last = end; next < last; next++) {
        const p = who[next];
        for (let i = weakFrom[p]; i < weakTo[p]; i++) {
          const to = weak[i];
          if (off[to] === stamp) {
            // The Java follows it again unless it is its own ancestor. All it
            // leads to is known by then, so that matters only at the source.
            if (tied[to] !== stamp || this.isAncestor(next, to)) continue;
          }
          off[to] = stamp;
          who[end] = to;
          from[end] = next;
          how[end++] = weakCause[i];
        }
      }
      for (const last = end; next < last; next++) {
        const p = who[next];
        for (let i = strongFrom[p]; i < strongTo[p]; i++) {
          const to = strong[i];
          if (to === source && length >= 4) this.cycle(grid, next, strongCause[i], length, kind);
          if (on[to] === stamp) continue;
          on[to] = stamp;
          who[end] = to;
          from[end] = next;
          how[end++] = strongCause[i];
        }
      }
    }
  }

  /** Chaining.isParent, for an entry that is on and a candidate that is off */
  private isAncestor(entry: number, candidate: number): boolean {
    for (let at = this.from[entry]; at >= 0; at = this.from[this.from[at]]) if (this.who[at] === candidate) return true;
    return false;
  }

  /** the chain that ends with `target`, deduced from a queue entry; entries take turns being on and off */
  private trace(target: number, cause: number, entry: number, chain: Chain): void {
    chain.links.push(target);
    chain.causes.push(cause);
    let isOn = (target & 1) ^ 1;
    for (let at = entry; at >= 0; at = this.from[at]) {
      chain.links.push(this.who[at] * 2 + isOn);
      chain.causes.push(this.how[at]);
      isOn ^= 1;
    }
  }

  /**
   * whether a cycle closed by the potential off at `entry` removes anything.
   * Most do not, and this spares building them; cycle() has the rule.
   */
  private removesAny(grid: ExplainerGrid, entry: number): boolean {
    const { who, from, sides, inside } = this;
    sides.fill(0);
    inside.fill(0);
    // who[0] is the source, on; entries take turns, and the last one is off
    for (let at = entry, isOn = 0; at >= 0; at = from[at], isOn ^= 1) {
      const cell = CELL_OF[who[at]];
      const side = DIGIT_OF[who[at]] * 6 + isOn * 3;
      inside[Math.floor(cell / 27)] |= 1 << (cell % 27);
      for (let k = 0; k < 3; k++) sides[side + k] |= SEEN_CELLS[cell * 3 + k];
    }
    for (let digit = 0; digit < 9; digit++)
      for (let k = 0; k < 3; k++) {
        const both = sides[digit * 6 + k] & sides[digit * 6 + 3 + k] & ~inside[k];
        for (let m = both; m; m &= m - 1)
          if (grid.candidates[k * 27 + 31 - Math.clz32(m & -m)] & (1 << digit)) return true;
      }
    return false;
  }

  /** Chaining.createCycleHint, for a cycle closed by the potential off at `entry` */
  private cycle(grid: ExplainerGrid, entry: number, cause: number, length: number, kind: Kind): void {
    if (!comesFirst(kind.cycle, length, kind.sortKey, this.best) || !this.removesAny(grid, entry)) return;
    const { who, seenBack, seenForward } = this;
    const source = who[0];
    const chain: Chain = {
      isCycle: true,
      difficulty: kind.cycle + lengthDifficulty(length),
      complexity: length,
      sortKey: kind.sortKey,
      order: this.found++,
      links: [],
      causes: [],
      removals: []
    };
    this.trace(source * 2 + 1, cause, entry, chain);
    // what both directions remove: seen by a link that is on and by one that is off, outside the cycle's cells
    const stamp = ++this.stamp;
    const inCycle = new Uint8Array(81);
    for (const link of chain.links) inCycle[CELL_OF[link >> 1]] = 1;
    for (let i = 1; i < length; i += 2) {
      const candidate = chain.links[i] >> 1;
      const digit = DIGIT_OF[candidate];
      for (const cell of VISIBLE_CELLS[CELL_OF[candidate]]) seenBack[cell * 9 + digit] = stamp;
    }
    const masks = new Map<number, number>();
    for (let i = 0; i < length; i += 2) {
      const candidate = chain.links[i] >> 1;
      const digit = DIGIT_OF[candidate];
      for (const cell of VISIBLE_CELLS[CELL_OF[candidate]]) {
        if (inCycle[cell] || !(grid.candidates[cell] & (1 << digit))) continue;
        const at = cell * 9 + digit;
        if (seenBack[at] !== stamp || seenForward[at] === stamp) continue;
        seenForward[at] = stamp;
        masks.set(cell, (masks.get(cell) ?? 0) | (1 << digit));
      }
    }
    chain.removals = hashOrder([...masks.keys()], (cell) => cell).map((cell) => ({ cell, values: masks.get(cell)! }));
    this.keep(chain);
  }

  /**
   * Chaining.doForcingChains and createForcingChainHint: from `source` on to
   * itself off, or from `source` off to itself on. The first chain that gets
   * there is the only one the Java keeps.
   */
  private forcingChain(grid: ExplainerGrid, source: number, isOn: boolean, kind: Kind): void {
    const { links, who, from, how, on, off, near } = this;
    const cell = CELL_OF[source];
    const digit = 1 << DIGIT_OF[source];
    const values = isOn ? digit : grid.candidates[cell] & ~digit;
    const rival = this.all ? this.all.get(cell * 512 + values) : this.best;
    const stamp = ++this.stamp;
    who[0] = source;
    from[0] = -1;
    how[0] = NO_CAUSE;
    (isOn ? on : off)[source] = stamp;
    // the weak links back to the source, which may be missing from the lists
    if (isOn) {
      if (kind.isY) for (let m = grid.candidates[cell] & ~digit; m; m &= m - 1) near[cell * 9 + LOWEST[m]] = stamp;
      for (const other of VISIBLE_CELLS[cell]) near[other * 9 + DIGIT_OF[source]] = stamp;
    }
    let next = 0;
    let end = 1;
    let turnOff = isOn;
    // the potentials found in this round end chains of so many links
    for (let complexity = 2; next < end; complexity++) {
      if (!comesFirst(kind.chain, complexity, kind.sortKey, rival)) return;
      const first = turnOff ? links.weakFrom : links.strongFrom;
      const stop = turnOff ? links.weakTo : links.strongTo;
      const to = turnOff ? links.weak : links.strong;
      const cause = turnOff ? links.weakCause : links.strongCause;
      const known = turnOff ? off : on;
      const last = end;
      for (; next < last; next++) {
        const p = who[next];
        if (near[p] === stamp && turnOff)
          return this.close(source * 2, weakLink(p, source), next, complexity, kind, { cell, values });
        for (let i = first[p]; i < stop[p]; i++) {
          const q = to[i];
          if (q === source && !turnOff && !isOn)
            return this.close(source * 2 + 1, cause[i], next, complexity, kind, { cell, values });
          if (known[q] === stamp) continue;
          known[q] = stamp;
          who[end] = q;
          from[end] = next;
          how[end++] = cause[i];
        }
      }
      turnOff = !turnOff;
    }
  }

  private close(target: number, cause: number, entry: number, complexity: number, kind: Kind, removal: Removal): void {
    const chain: Chain = {
      isCycle: false,
      difficulty: kind.chain + lengthDifficulty(complexity),
      complexity,
      sortKey: kind.sortKey,
      order: this.found++,
      links: [],
      causes: [],
      removals: [removal]
    };
    this.trace(target, cause, entry, chain);
    this.keep(chain);
  }

  private keep(chain: Chain): void {
    const { difficulty, complexity, sortKey } = chain;
    if (!this.all) {
      this.best = chain;
      return;
    }
    const key = removalKey(chain.removals);
    const rival = this.all.get(key);
    if (rival) {
      if (difficulty > rival.difficulty) return;
      if (difficulty === rival.difficulty) {
        if (complexity > rival.complexity) return;
        if (complexity === rival.complexity && sortKey >= rival.sortKey) return;
      }
    }
    this.all.set(key, chain);
  }
}

/**
 * What makes two chaining hints equal in the Java's LinkedHashSet: the same
 * removals (ChainingHint.equals) and the same hash code. The hash is made of
 * the first three cells in the order of the map, and that order can differ
 * between equal maps, so a hint can be there twice.
 */
export function removalKey(removals: readonly Removal[]): number | string {
  if (removals.length === 1) return removals[0].cell * 512 + removals[0].values;
  const hash = removals.slice(0, 3).reduce((sum, r) => sum ^ r.cell, 0);
  const sorted = removals.map((r) => r.cell * 512 + r.values).sort((a, b) => a - b);
  return `${hash}:${sorted.join()}`;
}

/** CycleHint and ForcingChainHint, as the solver plays them */
function hintOf(chain: Chain): ExplainerHint {
  const { difficulty, links, removals, sortKey } = chain;
  if (!chain.isCycle) {
    const target = links[0];
    const isOn = (target & 1) === 1;
    const name = sortKey === XY_KIND.sortKey ? 'Forcing Chain' : links.length === 6 ? 'Turbot Fish' : 'Forcing X-Chain';
    return {
      difficulty,
      cell: isOn ? CELL_OF[target >> 1] : -1,
      value: isOn ? DIGIT_OF[target >> 1] + 1 : 0,
      removals,
      text: () => `${name}: ${potentialText(target)}`
    };
  }
  // CycleHint.getSelectedCells: along the cycle from the assumption on, without it
  const cells = [
    ...new Set(
      links
        .slice(0, -1)
        .reverse()
        .map((link) => CELL_OF[link >> 1])
    )
  ];
  const name =
    sortKey === XY_KIND.sortKey
      ? 'Bidirectional Cycle'
      : sortKey === Y_KIND.sortKey
        ? 'Bidirectional Y-Cycle'
        : cells.length === 4
          ? 'Generalized X-Wing'
          : 'Bidirectional X-Cycle';
  return { difficulty, cell: -1, value: 0, removals, text: () => `${name}: ${cells.map(cellName).join(',')}` };
}
