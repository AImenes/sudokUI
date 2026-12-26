// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// UniqueLoops, UniqueLoopHint, UniqueLoopType1Hint, UniqueLoopType2Hint,
// UniqueLoopType3NakedHint, UniqueLoopType3HiddenHint and UniqueLoopType4Hint.
// The notice named the Lesser General Public License (LGPL). Section 3 of the
// LGPL 2.1 allows the GNU General Public License, version 3, in its place, and
// this copy is under that one: see LICENSE. No warranty.
//
// Unique rectangles and loops, types 1 to 4, for the Explainer-compatible
// rater. Frozen: the module is meant to BE Sudoku Explainer 1.2.1, not to be
// improved, its oversights included (see findLoops).
import { digitsOf } from '../engine/board';
import { BLOCK, CELL_POSITIONS, CELL_REGIONS, COLUMN, COUNT, LOWEST, REGION_CELLS, type ExplainerGrid } from './grid';
import { cellsText, type ExplainerHint, type HintProducer, type Removal } from './hint';
import { commonTuple, commonTupleLight, permutations } from './tuples';
import { seenByAll } from './visible';

type LoopType = 1 | 2 | 3 | 4;

interface LoopHint extends ExplainerHint {
  /** UniqueLoopHint.getType */
  type: LoopType;
  /** two hints of one key are equal to the Java (UniqueLoopHint.equals) */
  key: string;
}

/** UniqueLoopHint.getDifficulty: 4.5, 4.6 for six cells, 4.7 for eight, 5.0 from ten on */
function loopRating(size: number): number {
  let rating = 4.5;
  if (size >= 10) rating += 0.3;
  if (size >= 8) rating += 0.2;
  else if (size >= 6) rating += 0.1;
  return rating;
}

/**
 * a UniqueLoopHint. `extra` is what the type adds to the rating, `more` what
 * its equals() compares besides the type and the set of cells.
 */
function loopHint(
  type: LoopType,
  loop: readonly number[],
  v1: number,
  v2: number,
  removals: readonly Removal[],
  extra = 0,
  more = ''
): LoopHint {
  return {
    difficulty: loopRating(loop.length) + extra,
    cell: -1,
    value: 0,
    removals,
    text: () => {
      const name = loop.length > 4 ? `Loop ${loop.length}` : 'Rectangle';
      return `Unique ${name} type ${type}: ${cellsText(loop)} on ${v1}, ${v2}`;
    },
    type,
    key: `${type}${more} ${[...loop].sort((a, b) => a - b).join()}`
  };
}

/**
 * UniqueLoops.checkForLoops: walks on from `cell`, always into another type
 * of region than the last step's, through cells that hold both values of
 * `pair`, and adds a copy of the path to `found` each time it can close.
 * `allowed`: how many more cells may have other candidates, whichever these
 * are; `others`: the other candidates met.
 *
 * `others` also keeps those of the cells tried before `next` from the same
 * cell, whether or not they are on the path. The Java does so (its option
 * islkSudokuURUL, off here, mends it), and it hides some loops.
 */
function findLoops(
  grid: ExplainerGrid,
  cell: number,
  pair: number,
  path: number[],
  allowed: number,
  others: number,
  lastType: number,
  found: number[][]
): void {
  path.push(cell);
  for (let type = BLOCK; type <= COLUMN; type++) {
    if (type === lastType) continue;
    for (const next of REGION_CELLS[CELL_REGIONS[cell * 3 + type]]) {
      if (next === path[0] && path.length >= 4) {
        found.push([...path]);
        continue;
      }
      const candidates = grid.candidates[next];
      if ((candidates & pair) !== pair || path.includes(next)) continue;
      others |= candidates & ~pair;
      const plain = candidates === pair;
      if (plain || COUNT[others] === 1 || allowed > 0)
        findLoops(grid, next, pair, path, plain ? allowed : allowed - 1, others, type, found);
    }
  }
  path.pop();
}

/** UniqueLoops.isValidLoop: each region the loop visits, it visits once with an even cell and once with an odd one */
function isValidLoop(loop: readonly number[]): boolean {
  const visited = [0, 0];
  for (let i = 0; i < loop.length; i++)
    for (let at = loop[i] * 3; at < loop[i] * 3 + 3; at++) {
      const region = 1 << CELL_REGIONS[at];
      if (visited[i & 1] & region) return false;
      visited[i & 1] |= region;
    }
  return visited[0] === visited[1];
}

/** UniqueLoops.createType2Hint: the cells with a third candidate share it */
function type2Hint(grid: ExplainerGrid, loop: number[], extraCells: number[], pair: number, v1: number, v2: number) {
  const value = LOWEST[grid.candidates[extraCells[0]] & ~pair] + 1;
  const removals = seenByAll(extraCells)
    .filter((cell) => grid.has(cell, value))
    .map((cell) => ({ cell, values: 1 << (value - 1) }));
  return loopHint(2, loop, v1, v2, removals);
}

/**
 * UniqueLoops.createType3Hints: the other candidates of c1 and c2 make a
 * naked set with `degree` - 1 other cells of a region they share, or the
 * loop's own two values a hidden set with `degree` - 2 other values.
 */
function type3Hints(grid: ExplainerGrid, loop: number[], c1: number, c2: number, pair: number, v1: number, v2: number) {
  const hints: LoopHint[] = [];
  const extra = (grid.candidates[c1] | grid.candidates[c2]) & ~pair;
  const free = digitsOf(~(pair | extra)).map((value) => 1 << (value - 1));
  for (let degree = COUNT[extra]; degree <= 7; degree++)
    for (let type = BLOCK; type <= COLUMN; type++) {
      const region = CELL_REGIONS[c1 * 3 + type];
      if (region !== CELL_REGIONS[c2 * 3 + type]) continue;
      const empty = grid.emptyCount(region);
      const regionCells = REGION_CELLS[region];
      const bit1 = 1 << CELL_POSITIONS[c1 * 3 + type];
      const bit2 = 1 << CELL_POSITIONS[c2 * 3 + type];

      if (degree * 2 <= empty)
        for (const positions of permutations(degree, 9)) {
          if (!(positions & bit1) || positions & bit2) continue;
          const others = regionCells.filter((cell, i) => positions & (1 << i) && cell !== c1);
          // the values that c1 and c2 share and the other cells must be the whole set
          const covered = others.reduce(
            (mask, cell) => mask | grid.candidates[cell],
            extra & grid.candidates[c1] & grid.candidates[c2]
          );
          if (COUNT[covered] !== degree) continue;
          const naked = commonTuple([extra, ...others.map((cell) => grid.candidates[cell])], degree);
          if (naked === 0) continue;
          const removals = regionCells
            .filter((cell) => cell !== c1 && cell !== c2 && !others.includes(cell) && grid.candidates[cell] & naked)
            .map((cell) => ({ cell, values: grid.candidates[cell] & naked }));
          // a pair adds 0.1, a quad 0.3
          hints.push(
            loopHint(3, loop, v1, v2, removals, (degree - 1) * 0.1, `naked ${region} ${naked} ${others.join()}`)
          );
        }

      if (degree * 2 < empty && degree - 2 <= free.length)
        for (const chosen of permutations(degree - 2, free.length)) {
          const hidden = free.reduce((mask, value, i) => (chosen & (1 << i) ? mask | value : mask), pair);
          const places = commonTupleLight(
            digitsOf(hidden).map((value) => grid.positionsOf(region, value) & ~bit2),
            degree
          );
          if (places === 0) continue;
          const others = places & ~bit1;
          const removals = regionCells
            .filter((cell, i) => others & (1 << i) && grid.candidates[cell] & ~hidden)
            .map((cell) => ({ cell, values: grid.candidates[cell] & ~hidden }));
          // a pair adds nothing, a quad 0.2
          hints.push(
            loopHint(3, loop, v1, v2, removals, (COUNT[others] - 1) * 0.1, `hidden ${region} ${hidden} ${others}`)
          );
        }
    }
  return hints;
}

/**
 * UniqueLoops.createType4Hint: in a region of c1 and c2 one of the two
 * values has no other place, so the other value leaves both. v1 locked is
 * preferred.
 */
function type4Hint(grid: ExplainerGrid, loop: number[], c1: number, c2: number, v1: number, v2: number) {
  let locks1 = false;
  let locks2 = false;
  for (let type = BLOCK; type <= COLUMN; type++) {
    const region = CELL_REGIONS[c1 * 3 + type];
    if (region !== CELL_REGIONS[c2 * 3 + type]) continue;
    const others = ~((1 << CELL_POSITIONS[c1 * 3 + type]) | (1 << CELL_POSITIONS[c2 * 3 + type]));
    if ((grid.positionsOf(region, v1) & others) === 0) locks1 = true;
    if ((grid.positionsOf(region, v2) & others) === 0) locks2 = true;
  }
  if (!locks1 && !locks2) return null;
  const [locked, removed] = locks1 ? [v1, v2] : [v2, v1];
  const removals = [c1, c2].map((cell) => ({ cell, values: 1 << (removed - 1) }));
  return loopHint(4, loop, locked, removed, removals);
}

/** UniqueLoops.getHints(grid): the hints in the order they are found, each once */
function findHints(grid: ExplainerGrid): LoopHint[] {
  const hints: LoopHint[] = [];
  const known = new Set<string>();
  const keep = (hint: LoopHint | null) => {
    if (!hint || hint.removals.length === 0 || known.has(hint.key)) return;
    known.add(hint.key);
    hints.push(hint);
  };
  for (let start = 0; start < 81; start++) {
    const pair = grid.candidates[start];
    if (COUNT[pair] !== 2) continue;
    const [v1, v2] = digitsOf(pair);
    const loops: number[][] = [];
    findLoops(grid, start, pair, [], 2, 0, -1, loops);
    for (const loop of loops) {
      if (!isValidLoop(loop)) continue;
      const extraCells = loop.filter((cell) => COUNT[grid.candidates[cell]] > 2);
      const [c1, c2] = extraCells;
      if (extraCells.length === 1) keep(loopHint(1, loop, v1, v2, [{ cell: c1, values: pair }]));
      else if (extraCells.length > 2) keep(type2Hint(grid, loop, extraCells, pair, v1, v2));
      else if (extraCells.length === 2) {
        if (COUNT[(grid.candidates[c1] | grid.candidates[c2]) & ~pair] === 1)
          keep(type2Hint(grid, loop, extraCells, pair, v1, v2));
        else type3Hints(grid, loop, c1, c2, pair, v1, v2).forEach(keep);
        keep(type4Hint(grid, loop, c1, c2, v1, v2));
      }
      // no such cell at all: two solutions, which is not this rule's business
    }
  }
  return hints;
}

/**
 * UniqueLoops: rectangles 4.5, longer loops 4.6 to 5.0, type 3 more by the
 * size of its set. All are found first, then given out from the lowest
 * rating to the highest, then by type, then as found.
 *
 * The Java keeps the hints of the last grid and gives them again for an
 * equal one; they would be the same.
 */
export const uniqueLoops: HintProducer = (grid, add) => {
  const hints = findHints(grid).sort((a, b) => a.difficulty - b.difficulty || a.type - b.type);
  for (const hint of hints) if (add(hint)) return true;
  return false;
};
