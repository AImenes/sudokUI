// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// Chaining, ChainingHint, Potential and LinkedSet: of Chaining doChaining,
// getOnToOff, getOffToOn, addHiddenParentsOfCell and addHiddenParentsOfRegion,
// and of ChainingHint getChain and getAncestorCount. The notice named the
// Lesser General Public License (LGPL). Section 3 of the LGPL 2.1 allows the
// GNU General Public License, version 3, in its place, and this copy is under
// that one: see LICENSE. No warranty.
//
// All that follows from one candidate being on, or off, for the
// Explainer-compatible rater. Frozen: the module is meant to BE Sudoku
// Explainer 1.2.1, not to be improved.
import { CELL_AT, OTHERS } from './chainLinks';
import { CELL_POSITIONS, CELL_REGIONS, COUNT, LOWEST, type ExplainerGrid } from './grid';
import { Marks } from './marks';
import {
  ADVANCED,
  CELL_OF,
  DIGIT_OF,
  HIDDEN,
  NAKED,
  NO_CAUSE,
  POTENTIALS,
  type Leaning,
  type NestedChain
} from './potential';

/**
 * The place of a potential in the arrays below is its number, but for one:
 * a contradiction is a new potential whose opposite is known already. It
 * joins neither set, and is kept here.
 */
const EXTRA = POTENTIALS;

export interface FollowOptions {
  /** candidates that go off leave the grid, so that new links appear (isDynamic) */
  isDynamic: boolean;
  /** links within a cell are left out (isNishio) */
  isNishio: boolean;
  /** getAdvancedPotentials: what other rules take away on the grid as it is by then; null at level 0 */
  lean: (() => readonly Leaning[]) | null;
}

/** for `walk` */
const visited = new Marks(POTENTIALS);
const queue = new Uint16Array(POTENTIALS);

export class Implications {
  /** toOn and toOff, in the order the potentials came in */
  readonly on = new Uint16Array(729);
  onCount = 0;
  readonly off = new Uint16Array(729);
  offCount = 0;
  /** 1 for a potential that is in its set */
  readonly known = new Uint8Array(POTENTIALS);
  /** Potential.cause */
  readonly causes = new Uint8Array(POTENTIALS + 1);
  /** Potential.nestedChain, for the few that have one */
  readonly nested = new Map<number, NestedChain>();
  /** Potential.parents: a stretch of `pool` */
  private readonly parentsFrom = new Int32Array(POTENTIALS + 1);
  private readonly parentsTo = new Int32Array(POTENTIALS + 1);
  private pool = new Uint16Array(2048);
  private pooled = 0;
  /** getAncestorCount, 0 when not asked for yet */
  private readonly counts = new Uint16Array(POTENTIALS);
  /** the potential that is at EXTRA */
  private extra = 0;
  /** what doChaining returns: the places of the potential that is both on and off, or -1 */
  absurdOn = -1;
  absurdOff = -1;

  /**
   * Chaining.doChaining: fills the sets with what follows from `start`. On
   * a contradiction it stops there, with the sets as they are then. `grid`
   * is `source` at the start; a dynamic search changes it, and leaves it to
   * the caller to put back.
   */
  follow(grid: ExplainerGrid, source: ExplainerGrid, start: number, options: FollowOptions): void {
    const { isDynamic, isNishio, lean } = options;
    const { candidates, positions } = grid;
    const { on, off } = this;
    this.known.fill(0);
    this.counts.fill(0);
    this.nested.clear();
    this.onCount = this.offCount = this.pooled = 0;
    this.absurdOn = this.absurdOff = -1;
    this.open(start, start, NO_CAUSE);
    this.close(start);
    let nextOn = 0;
    let nextOff = 0;
    for (;;) {
      if (nextOn < this.onCount) {
        // getOnToOff
        const p = on[nextOn++];
        const cell = CELL_OF[p >> 1];
        const digit = DIGIT_OF[p >> 1];
        if (!isNishio)
          for (let m = candidates[cell] & ~(1 << digit); m; m &= m - 1)
            if (this.turnOff((cell * 9 + LOWEST[m]) * 2, p, NAKED)) return;
        for (let type = 0; type < 3; type++) {
          const region = CELL_REGIONS[cell * 3 + type] * 9;
          for (let m = positions[region + digit] & OTHERS[cell * 3 + type]; m; m &= m - 1)
            if (this.turnOff((CELL_AT[region + LOWEST[m]] * 9 + digit) * 2, p, HIDDEN + type)) return;
        }
        continue;
      }
      if (nextOff < this.offCount) {
        // getOffToOn; the candidates that went off before, and so made the link, are its hidden parents
        const p = off[nextOff++];
        const cell = CELL_OF[p >> 1];
        const digit = DIGIT_OF[p >> 1];
        if (!isNishio && COUNT[candidates[cell]] === 2) {
          const left = candidates[cell];
          const other = LOWEST[left] === digit ? LOWEST[left & (left - 1)] : LOWEST[left];
          const potential = (cell * 9 + other) * 2 + 1;
          const place = this.placeOf(potential);
          if (place >= 0) {
            this.open(place, potential, NAKED);
            this.addParent(p);
            for (let m = source.candidates[cell] & ~left; m; m &= m - 1) this.addParent((cell * 9 + LOWEST[m]) * 2);
            if (this.close(place)) return;
          }
        }
        for (let type = 0; type < 3; type++) {
          const at = cell * 3 + type;
          const region = CELL_REGIONS[at] * 9;
          const left = positions[region + digit];
          const others = left & ~(1 << CELL_POSITIONS[at]);
          if (COUNT[others] !== 1) continue;
          const potential = (CELL_AT[region + LOWEST[others]] * 9 + digit) * 2 + 1;
          const place = this.placeOf(potential);
          if (place < 0) continue;
          this.open(place, potential, HIDDEN + type);
          this.addParent(p);
          for (let m = source.positions[region + digit] & ~left; m; m &= m - 1)
            this.addParent((CELL_AT[region + LOWEST[m]] * 9 + digit) * 2);
          if (this.close(place)) return;
        }
        if (isDynamic) grid.removeCandidates(cell, 1 << digit);
        continue;
      }
      if (!lean) return;
      const before = this.offCount;
      for (const { potential, parents, nested } of lean()) {
        // no look at toOn here: a contradiction shows later
        if (this.known[potential]) continue;
        this.open(potential, potential, ADVANCED);
        for (const parent of parents) this.addParent(parent);
        this.close(potential);
        if (nested) this.nested.set(potential, nested);
      }
      if (this.offCount === before) return;
    }
  }

  private turnOff(potential: number, parent: number, cause: number): boolean {
    const place = this.placeOf(potential);
    if (place < 0) return false;
    this.open(place, potential, cause);
    this.addParent(parent);
    return this.close(place);
  }

  /** where a deduced potential goes: EXTRA when its opposite is known, -1 (nowhere) when it is known itself */
  private placeOf(potential: number): number {
    return this.known[potential ^ 1] ? EXTRA : this.known[potential] ? -1 : potential;
  }

  private open(place: number, potential: number, cause: number): void {
    this.causes[place] = cause;
    this.parentsFrom[place] = this.pooled;
    if (place === EXTRA) this.extra = potential;
  }

  private addParent(potential: number): void {
    if (this.pooled === this.pool.length) {
      const larger = new Uint16Array(this.pool.length * 2);
      larger.set(this.pool);
      this.pool = larger;
    }
    this.pool[this.pooled++] = potential;
  }

  /** the potential's parents are complete: it joins its set, or it is a contradiction (true) */
  private close(place: number): boolean {
    this.parentsTo[place] = this.pooled;
    if (place === EXTRA) {
      this.absurdOn = this.extra & 1 ? EXTRA : this.extra ^ 1;
      this.absurdOff = this.extra & 1 ? this.extra ^ 1 : EXTRA;
      return true;
    }
    this.known[place] = 1;
    if (place & 1) this.on[this.onCount++] = place;
    else this.off[this.offCount++] = place;
    return false;
  }

  /** ChainingHint.getAncestorCount: how many potentials the chain to this place is made of */
  count(place: number): number {
    if (place === EXTRA) return this.walk(place);
    // most potentials have one parent, and are in no chain that leads to them
    const { counts, parentsFrom, parentsTo, pool } = this;
    let links = 0;
    let at = place;
    while (counts[at] === 0 && parentsTo[at] - parentsFrom[at] === 1) {
      links++;
      at = pool[parentsFrom[at]];
    }
    if (counts[at] === 0) counts[at] = parentsTo[at] === parentsFrom[at] ? 1 : this.walk(at);
    const total = counts[at] + links;
    for (let n = total, i = place; counts[i] === 0; i = pool[parentsFrom[i]]) counts[i] = n--;
    return total;
  }

  /**
   * ChainingHint.getChain: the potentials of the chain to this place, from it
   * back to the assumption, breadth first and each once. Returns their number;
   * `visit` gets each with its cause and the nested chain it may stand on.
   */
  walk(place: number, visit?: (potential: number, cause: number, nested: NestedChain | undefined) => void): number {
    const { parentsFrom, parentsTo, pool } = this;
    const seen = visited.at;
    const now = visited.next();
    seen[this.at(place)] = now;
    let end = 0;
    let at = place;
    for (let next = 0; ; at = queue[next++]) {
      if (visit) visit(this.at(at), this.causes[at], this.nested.get(at));
      for (let i = parentsFrom[at]; i < parentsTo[at]; i++) {
        const parent = pool[i];
        if (seen[parent] === now) continue;
        seen[parent] = now;
        queue[end++] = parent;
      }
      if (next === end) return end + 1;
    }
  }

  /** the potential at a place */
  at(place: number): number {
    return place === EXTRA ? this.extra : place;
  }
}
