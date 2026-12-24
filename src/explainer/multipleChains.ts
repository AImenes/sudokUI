// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// Chaining, ChainingHint, BinaryChainingHint, CellChainingHint,
// RegionChainingHint and SingleHintAccumulator: of Chaining getHints,
// getMultipleChainsHintList, getMultipleChainsHintListForCell,
// doBinaryChaining and doRegionChainings, and of ChainingHint equals and
// getNestedComplexity. The notice named the Lesser General Public License
// (LGPL). Section 3 of the LGPL 2.1 allows the GNU General Public License,
// version 3, in its place, and this copy is under that one: see LICENSE. No
// warranty.
//
// Forcing chains of several strands, for the Explainer-compatible rater:
// Nishio (7.5), cell and region forcing chains (8.0), dynamic ones with
// contradictions and double chains (8.5), and those that lean on other rules
// and on chains (9.0 and up). Frozen: the module is meant to BE Sudoku
// Explainer 1.2.1, not to be improved.
//
// The Java follows a candidate anew each time a hint needs what it implies;
// here that is done once for a position. And the Java rates and sorts all
// hints and takes the first: here a hint is dropped as soon as its chains are
// too long to come first. All hints of one rule have the same base rating, so
// their order is that of their complexity, then of their sort key.
import { cellName } from '../engine/board';
import { removalKey } from './singleChains';
import { RuleParents } from './chainParents';
import type { Clock } from './clock';
import { CELL_POSITIONS, CELL_REGIONS, COUNT, ExplainerGrid, LOWEST, REGION_CELLS, REGION_TYPE_NAMES } from './grid';
import type { ExplainerHint, Removal } from './hint';
import { Implications, type FollowOptions } from './implications';
import {
  CELL_OF,
  DIGIT_OF,
  HIDDEN,
  NAKED,
  NO_CAUSE,
  POTENTIALS,
  candidateText,
  lengthDifficulty,
  potentialText,
  type Leaning,
  type NestedChain
} from './potential';

/** the hints by their getSortKey */
const DOUBLE = 1;
const CELL = 5;
const REGION = 6;
const ABSURD = 7;

/** a hint in the making */
interface Chains {
  sortKey: number;
  complexity: number;
  order: number;
  /** each chain's target: a place in the implications of its assumption */
  implied: Implications[];
  places: number[];
  /** the potential the hint proves */
  result: number;
  /** what it starts from: a potential (DOUBLE, ABSURD), a cell (CELL), or a region * 9 + digit (REGION) */
  origin: number;
  removals: Removal[];
}

export interface MultipleOptions {
  isMultiple: boolean;
  isDynamic: boolean;
  isNishio: boolean;
  /** getDifficulty, without the length */
  base: number;
  /** getAdvancedPotentials on the grid as a chain has left it; null at level 0 */
  lean: ((grid: ExplainerGrid, source: ExplainerGrid) => readonly Leaning[]) | null;
}

/** implications not in use, for all the searches: they are large, and a search needs hundreds */
const spare: Implications[] = [];

export class MultipleChains {
  private readonly source = new ExplainerGrid();
  private readonly grid = new ExplainerGrid();
  private readonly follow: FollowOptions;
  /** what each potential implies, once it was asked for */
  private readonly implied: (Implications | null)[] = new Array<Implications | null>(POTENTIALS).fill(null);
  private readonly used: number[] = [];
  private order = 0;
  /** the one hint the solver takes */
  private best: Chains | null = null;
  /** or, for a chain that leans on these: by what they remove, the first with each removal (ChainingHint.equals) */
  private all: Map<number | string, Chains> | null = null;

  constructor(
    private readonly clock: Clock,
    private readonly options: MultipleOptions
  ) {
    const { isDynamic, isNishio, lean } = options;
    this.follow = { isDynamic, isNishio, lean: lean && (() => lean(this.grid, this.source)) };
  }

  /** Chaining.getHints with a SingleHintAccumulator */
  first(grid: ExplainerGrid): ExplainerHint | null {
    this.best = this.all = null;
    this.search(grid);
    const hint = this.best && this.hintOf(this.best);
    this.release();
    return hint;
  }

  /** the same with every hint, for the chains that lean on this rule: what the hints that `source` did not have turn off */
  leanings(grid: ExplainerGrid, source: ExplainerGrid): Leaning[] {
    this.best = null;
    this.all = new Map();
    this.search(grid);
    const result: Leaning[] = [];
    const all = [...this.all.values()].sort(
      (a, b) => a.complexity - b.complexity || a.sortKey - b.sortKey || a.order - b.order
    );
    for (const chains of all) {
      const parents = new RuleParents(source, grid);
      const { implied, places, sortKey } = chains;
      // the assumptions of a cell's or a region's chains have a cause too: one of them is true
      const assumed =
        sortKey === CELL ? NAKED : sortKey === REGION ? HIDDEN + Math.floor(chains.origin / 81) : NO_CAUSE;
      const keys = implied.map((one, i) => {
        const links: number[] = [];
        one.walk(places[i], (potential, cause) => {
          links.push(potential);
          parents.link(potential, cause === NO_CAUSE ? assumed : cause);
        });
        return links.join();
      });
      if (parents.parents.length === 0) continue;
      const nested = { complexity: chains.complexity, key: keys.join(';') };
      for (const { cell, values } of chains.removals)
        for (let m = values; m; m &= m - 1)
          result.push({ potential: (cell * 9 + LOWEST[m]) * 2, parents: parents.parents, nested });
    }
    this.release();
    return result;
  }

  private release(): void {
    for (const potential of this.used) {
      spare.push(this.implied[potential]!);
      this.implied[potential] = null;
    }
    this.used.length = 0;
    this.best = this.all = null;
  }

  /** what follows from a potential in this position (doChaining) */
  private from(potential: number): Implications {
    const known = this.implied[potential];
    if (known) return known;
    this.clock.check();
    const made = spare.pop() ?? new Implications();
    made.follow(this.grid, this.source, potential, this.follow);
    if (this.options.isDynamic) this.source.copyTo(this.grid);
    this.implied[potential] = made;
    this.used.push(potential);
    return made;
  }

  /** Chaining.getMultipleChainsHintList */
  private search(grid: ExplainerGrid): void {
    const { isMultiple, isDynamic, isNishio } = this.options;
    grid.copyTo(this.source);
    grid.copyTo(this.grid);
    this.order = 0;
    for (let cell = 0; cell < 81; cell++) {
      const values = grid.candidates[cell];
      const cardinality = COUNT[values];
      if (cardinality < (isDynamic ? 2 : 3)) continue;
      const strands: Implications[] = [];
      for (let m = values; m; m &= m - 1) {
        const candidate = cell * 9 + LOWEST[m];
        const ifOn = this.from(candidate * 2 + 1);
        strands.push(ifOn);
        // without it nothing asks what follows from "off"
        if (isDynamic) this.binaryChains(candidate, ifOn, this.from(candidate * 2), cardinality >= 3 && !isNishio);
        if (!isNishio) this.regionChains(cell, LOWEST[m], ifOn);
      }
      if (!isNishio && (cardinality === 2 || isMultiple)) this.reductions(CELL, cell, strands);
    }
  }

  /** Chaining.doBinaryChaining */
  private binaryChains(candidate: number, ifOn: Implications, ifOff: Implications, doReduction: boolean): void {
    if (ifOn.absurdOn >= 0)
      this.offer(ABSURD, candidate * 2 + 1, candidate * 2, [ifOn, ifOn], [ifOn.absurdOn, ifOn.absurdOff]);
    if (ifOff.absurdOn >= 0)
      this.offer(ABSURD, candidate * 2, candidate * 2 + 1, [ifOff, ifOff], [ifOff.absurdOn, ifOff.absurdOff]);
    if (doReduction) this.reductions(DOUBLE, candidate * 2 + 1, [ifOn, ifOff]);
  }

  /** Chaining.doRegionChainings: the regions that the cell is the first of to hold the value */
  private regionChains(cell: number, digit: number, ifOn: Implications): void {
    for (let type = 0; type < 3; type++) {
      const region = CELL_REGIONS[cell * 3 + type];
      const positions = this.source.positions[region * 9 + digit];
      const cardinality = COUNT[positions];
      if (!(cardinality === 2 || (this.options.isMultiple && cardinality > 2))) continue;
      if (LOWEST[positions] !== CELL_POSITIONS[cell * 3 + type]) continue;
      const strands = [ifOn];
      for (let m = positions & (positions - 1); m; m &= m - 1)
        strands.push(this.from((REGION_CELLS[region][LOWEST[m]] * 9 + digit) * 2 + 1));
      this.reductions(REGION, region * 9 + digit, strands);
    }
  }

  /** what follows from every one of the assumptions: first what goes on, then what goes off, as the first one found it */
  private reductions(sortKey: number, origin: number, strands: Implications[]): void {
    const [first] = strands;
    this.common(sortKey, origin, strands, first.on, first.onCount);
    this.common(sortKey, origin, strands, first.off, first.offCount);
  }

  private common(
    sortKey: number,
    origin: number,
    strands: Implications[],
    potentials: Uint16Array,
    count: number
  ): void {
    next: for (let i = 0; i < count; i++) {
      const potential = potentials[i];
      for (let s = 1; s < strands.length; s++) if (strands[s].known[potential] === 0) continue next;
      this.offer(sortKey, origin, potential, strands, null);
    }
  }

  /** a hint: kept when it is worth it and comes before what there is. `places` null: the result itself, in every strand. */
  private offer(
    sortKey: number,
    origin: number,
    result: number,
    implied: Implications[],
    places: [number, number] | null
  ): void {
    const cell = CELL_OF[result >> 1];
    const own = 1 << DIGIT_OF[result >> 1];
    const values = result & 1 ? this.source.candidates[cell] & ~own : own;
    if (values === 0) return;
    const order = this.order++;
    const key = cell * 512 + values;
    const rival = this.all ? this.all.get(key) : this.best;
    const comesFirst = (complexity: number) =>
      !rival || complexity < rival.complexity || (complexity === rival.complexity && sortKey < rival.sortKey);
    let complexity = 0;
    for (let i = 0; i < implied.length; i++) {
      complexity += implied[i].count(places ? places[i] : result);
      if (!comesFirst(complexity)) return;
    }
    const targets = places ?? implied.map(() => result);
    if (implied.some((one) => one.nested.size > 0)) {
      complexity += nestedComplexity(implied, targets);
      if (!comesFirst(complexity)) return;
    }
    const chains = {
      sortKey,
      complexity,
      order,
      implied,
      places: targets,
      result,
      origin,
      removals: [{ cell, values }]
    };
    if (this.all) this.all.set(key, chains);
    else this.best = chains;
  }

  /** BinaryChainingHint, CellChainingHint and RegionChainingHint, as the solver plays them */
  private hintOf({ sortKey, complexity, result, origin, implied, places, removals }: Chains): ExplainerHint {
    const isOn = (result & 1) === 1;
    const cell = CELL_OF[result >> 1];
    let text = '';
    if (sortKey === CELL) text = `Cell Forcing Chains: ${cellName(origin)} ==> ${potentialText(result)}`;
    else if (sortKey === REGION) {
      const type = REGION_TYPE_NAMES[Math.floor(origin / 81)];
      text = `Region Forcing Chains: ${(origin % 9) + 1} in ${type} ==> ${potentialText(result)}`;
    } else if (sortKey === DOUBLE)
      text = `Double Forcing Chain: ${candidateText(origin >> 1)} on & off ==> ${potentialText(result)}`;
    else {
      const name = this.options.isNishio ? 'Nishio' : 'Contradiction';
      const clash = candidateText(implied[1].at(places[1]) >> 1);
      text = `${name} Forcing Chain: ${potentialText(origin)} ==> ${clash} both on & off`;
    }
    return {
      difficulty: this.options.base + lengthDifficulty(complexity),
      cell: isOn ? cell : -1,
      value: isOn ? DIGIT_OF[result >> 1] + 1 : 0,
      removals,
      text: () => text
    };
  }
}

/** ChainingHint.getNestedComplexity: the chains that the hint's chains stand on, each counted once */
function nestedComplexity(implied: readonly Implications[], places: readonly number[]): number {
  let complexity = 0;
  const processed = new Set<string>();
  const add = (_potential: number, _cause: number, nested: NestedChain | undefined) => {
    if (!nested || processed.has(nested.key)) return;
    processed.add(nested.key);
    complexity += nested.complexity;
  };
  implied.forEach((one, i) => one.walk(places[i], add));
  return complexity;
}
