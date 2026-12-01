// Candidates a board no longer shows, and why. A worked example is a
// position in the middle of a puzzle's solve path, so some candidates its
// digits allow are gone already: earlier steps of the path removed them.
// From the digits alone a reader expects them there (the XY-Wing
// example's pivot r7c7 allows 7/8/9; a W-Wing removed the 8 one step
// before). Each example stores those earlier steps
// (src/content/examples.json, `earlier`, found by scripts/hunt-examples.ts
// replaying the solve path, and held to it by tests/examples.test.ts), and
// the Learn pages name them above the explanation and draw the candidates
// faintly struck through (src/content/boardSvg.ts). In a game, a hint whose
// pattern uses a cell the player's board shows without such a candidate
// says so under the hint (src/ui/HintPanel.tsx).
import { PEERS, bit } from '../engine/board';
import type { CellDigit, Step } from '../engine/steps';
import type { Tech } from '../engine/ratings';

/** one earlier step of the solve path, and the candidates it removed that the example's board would otherwise show */
export interface EarlierStep {
  /** its index in the solve path */
  step: number;
  tech: Tech;
  removed: CellDigit[];
}

/** each cell's candidates as its row, column and box allow them, from the digits alone; 0 for a solved cell */
export function allowedBy(values: ArrayLike<number>): number[] {
  return Array.from({ length: 81 }, (_, cell) => {
    if (values[cell]) return 0;
    let mask = 0x1ff;
    for (const p of PEERS[cell]) if (values[p]) mask &= ~bit(values[p]);
    return mask;
  });
}

/**
 * The candidates the digits allow that a board does not show, in the
 * cells given (every cell when none are), in cell order, digits ascending
 */
export function lacking(values: ArrayLike<number>, cands: ArrayLike<number>, cells?: Iterable<number>): CellDigit[] {
  const allowed = allowedBy(values);
  const out: CellDigit[] = [];
  const which = cells ? [...new Set(cells)].sort((a, b) => a - b) : allowed.map((_, i) => i);
  for (const cell of which) {
    const gone = allowed[cell] & ~cands[cell];
    for (let digit = 1; digit <= 9; digit++) if (gone & bit(digit)) out.push({ cell, digit });
  }
  return out;
}

/** one digit and the cells it is gone from */
export interface Removal {
  digit: number;
  cells: number[];
}

/** candidates by digit, digits ascending, each digit's cells ascending */
export function byDigit(cds: readonly CellDigit[]): Removal[] {
  const cells = new Map<number, Set<number>>();
  for (const { cell, digit } of cds) {
    if (!cells.has(digit)) cells.set(digit, new Set());
    cells.get(digit)!.add(cell);
  }
  return [...cells.keys()].sort((a, b) => a - b).map((digit) => ({ digit, cells: [...cells.get(digit)!].sort((a, b) => a - b) }));
}

/** the removals of one technique's earlier steps */
export interface EarlierGroup {
  tech: Tech;
  removals: Removal[];
}

/** the earlier steps' removals by technique, in the order the solve path first used each */
export function earlierGroups(earlier: readonly EarlierStep[]): EarlierGroup[] {
  const order: Tech[] = [];
  const of = new Map<Tech, CellDigit[]>();
  for (const e of [...earlier].sort((a, b) => a.step - b.step)) {
    if (!of.has(e.tech)) {
      order.push(e.tech);
      of.set(e.tech, []);
    }
    of.get(e.tech)!.push(...e.removed);
  }
  return order.map((tech) => ({ tech, removals: byDigit(of.get(tech)!) }));
}

/** how many candidates a list of removals names */
export const countOf = (removals: readonly Removal[]) => removals.reduce((n, r) => n + r.cells.length, 0);

/** how many candidates a line names before it folds the rest away */
export const FEW = 3;

/**
 * The removals a line names, in order, and the rest: a removal is named
 * while the line names at most `few` candidates (the first always is,
 * however many cells it has), and once one is left out, so is every one
 * after it
 */
export function fold<T extends { removals: Removal[] }>(groups: readonly T[], few = FEW): { shown: T[]; rest: T[]; more: number } {
  const shown: T[] = [];
  const rest: T[] = [];
  let named = 0;
  let full = false;
  for (const g of groups) {
    const keep: Removal[] = [];
    const drop: Removal[] = [];
    for (const r of g.removals) {
      if (!full && (named === 0 || named + r.cells.length <= few)) {
        keep.push(r);
        named += r.cells.length;
      } else {
        full = true;
        drop.push(r);
      }
    }
    if (keep.length) shown.push({ ...g, removals: keep });
    if (drop.length) rest.push({ ...g, removals: drop });
  }
  return { shown, rest, more: rest.reduce((n, g) => n + countOf(g.removals), 0) };
}

/** the words a list of removals is written with, in the reader's language */
export interface RemovalWords {
  /** "8 from r7c7", "8 fra r7c7", "el 8 de r7c7" */
  from: (digit: number, cells: string) => string;
  /** "r7c7 and r9c7": the last item joined on */
  and: (list: string, last: string) => string;
}

/** "a", "a and b", "a, b and c" */
export function listWith(items: readonly string[], w: RemovalWords): string {
  return items.length < 2 ? items.join('') : w.and(items.slice(0, -1).join(', '), items[items.length - 1]);
}

/** "8 from r7c7 and r9c7, 6 from r2c3" */
export function removalsText(removals: readonly Removal[], w: RemovalWords, name: (cell: number) => string): string {
  return removals.map((r) => w.from(r.digit, listWith(r.cells.map(name), w))).join(', ');
}

/** the cells a step's pattern uses: its pattern, the cells it acts through, and its fins */
export function patternCells(step: Step): number[] {
  return [...new Set([...(step.primary ?? []), ...(step.secondary ?? []), ...(step.fins ?? [])].map((cd) => cd.cell))].sort((a, b) => a - b);
}

/**
 * The candidates a hint relies on that the board it was found on lacks,
 * though the placed digits allow them: in the empty cells its pattern
 * uses, whatever removed them (the player, or a step applied before)
 */
export function reliedOn(step: Step, values: ArrayLike<number>, cands: ArrayLike<number>): CellDigit[] {
  return lacking(values, cands, patternCells(step).filter((cell) => !values[cell]));
}
