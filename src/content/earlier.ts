// Candidates a board no longer shows, and why. A worked example is a
// position in the middle of a puzzle's solve path, so some candidates its
// digits allow are gone already: earlier steps of the path removed them.
// From the digits alone a reader expects them there (the XY-Wing
// example's pivot r7c7 allows 7/8/9; a W-Wing removed the 8 one step
// before). Each example stores those earlier steps
// (src/content/examples.json, `earlier`, found by scripts/hunt-examples.ts
// replaying the solve path, and held to it by tests/examples.test.ts), and
// the Learn pages name them above the explanation and draw the candidates
// faintly struck through (src/content/boardSvg.ts). In a game, a hint that
// needs a cell to hold only the digits it names there, where the player's
// board shows the cell without such a candidate, says so under the hint
// (src/ui/HintPanel.tsx).
import { PEERS, bit, cellName } from '../engine/board';
import type { CellDigit, ChainLink, Step } from '../engine/steps';
import type { Tech } from '../engine/ratings';
import type { LearnText } from './learnLocale';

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

/** digits and the cells they are all gone from */
export interface Removal {
  digits: number[];
  cells: number[];
}

/**
 * Candidates as removals: each digit's cells, and digits gone from the
 * same cells together ("2 and 4 from r7c9 and r8c9"), in the order of
 * their first digit; digits and cells ascending
 */
export function removalsOf(cds: readonly CellDigit[]): Removal[] {
  const cells = new Map<number, Set<number>>();
  for (const { cell, digit } of cds) {
    if (!cells.has(digit)) cells.set(digit, new Set());
    cells.get(digit)!.add(cell);
  }
  const out: Removal[] = [];
  for (const digit of [...cells.keys()].sort((a, b) => a - b)) {
    const these = [...cells.get(digit)!].sort((a, b) => a - b);
    const same = out.find((r) => r.cells.join() === these.join());
    if (same) same.digits.push(digit);
    else out.push({ digits: [digit], cells: these });
  }
  return out;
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
  return order.map((tech) => ({ tech, removals: removalsOf(of.get(tech)!) }));
}

/** how many candidates a list of removals names */
export const countOf = (removals: readonly Removal[]) => removals.reduce((n, r) => n + r.digits.length * r.cells.length, 0);

/** how many candidates a line names before it folds the rest away */
export const FEW = 3;

/**
 * The removals a line names, in order, and the rest: a removal is named
 * while the line names at most `few` candidates (the first always is,
 * however many it has), and once one is left out, so is every one after
 * it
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
      const n = countOf([r]);
      if (!full && (named === 0 || named + n <= few)) {
        keep.push(r);
        named += n;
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
  /** "8 from r7c7": one digit */
  one: (d: number, cells: string) => string;
  /** "2 and 4 from r7c9": several */
  many: (digits: string, cells: string) => string;
  /** "r7c7 and r9c7": the last item joined on */
  and: (list: string, last: string) => string;
}

/** "a", "a and b", "a, b and c" */
export function listWith(items: readonly (string | number)[], w: RemovalWords): string {
  return items.length < 2 ? items.join('') : w.and(items.slice(0, -1).join(', '), String(items[items.length - 1]));
}

/** "8 from r7c7 and r9c7, 2 and 4 from r2c3" */
export function removalsText(removals: readonly Removal[], w: RemovalWords, name: (cell: number) => string = cellName): string {
  return removals
    .map((r) => {
      const cells = listWith(r.cells.map(name), w);
      return r.digits.length === 1 ? w.one(r.digits[0], cells) : w.many(listWith(r.digits, w), cells);
    })
    .join(', ');
}

/**
 * The roles in which a technique names cells for where a digit can go in
 * a house, never for what else the cells hold: a hidden subset's cells,
 * Fireworks' cells, the box cells a Chute Remote Pair names. Such a cell
 * that shows only the named digits does so by chance; the step would hold
 * as well if it showed more
 */
const PLACES: Partial<Record<Tech, readonly ('primary' | 'secondary' | 'fins')[]>> = {
  HIDDEN_SINGLE: ['primary', 'secondary', 'fins'],
  HIDDEN_PAIR: ['primary', 'secondary', 'fins'],
  HIDDEN_TRIPLE: ['primary', 'secondary', 'fins'],
  HIDDEN_QUADRUPLE: ['primary', 'secondary', 'fins'],
  FIREWORKS: ['primary', 'secondary', 'fins'],
  CHUTE_REMOTE_PAIR: ['secondary']
};

/** a strong link inside one cell: the cell holds those two digits and no other */
const bivalueLink = (l: ChainLink) => l.strong && l.from.length === 1 && l.to.length === 1 && l.from[0].cell === l.to[0].cell;

/**
 * The cells a step uses whole: empty cells it needs to hold the digits it
 * names there and nothing else, where the board it was found on shows
 * nothing else. Those are a pattern's cells (its primary, secondary and
 * fin candidates) where the step names every candidate the cell shows (a
 * naked single's cell, a subset's cells, a wing's pivot and pincers, a
 * unique rectangle's corners), a chain's or a colouring's cells with a
 * strong link inside them (a bivalue cell), and an almost locked set's
 * cells. A chain's candidates in a cell do not make it one (a weak link
 * inside a cell holds whatever else the cell shows), nor does a pattern
 * cell the step names only some candidates of (a hidden single's cell, a
 * fish's corners, the box's cells in Pointing), nor a cell named for
 * where a digit goes (PLACES)
 */
export function wholeCells(step: Step, values: ArrayLike<number>, cands: ArrayLike<number>): number[] {
  const named = new Map<number, number>();
  const name = ({ cell, digit }: CellDigit) => named.set(cell, (named.get(cell) ?? 0) | bit(digit));
  const places = PLACES[step.tech] ?? [];
  // an AIC-form chain's primary candidates are its nodes
  if (step.truth !== 'derived') for (const role of ['primary', 'secondary', 'fins'] as const) if (!places.includes(role)) step[role]?.forEach(name);
  for (const l of step.links ?? []) if (bivalueLink(l)) [l.from[0], l.to[0]].forEach(name);
  for (const set of step.sets ?? []) if (set.kind === 'als') set.members.forEach(name);
  return [...named].filter(([cell, digits]) => !values[cell] && cands[cell] && !(cands[cell] & ~digits)).map(([cell]) => cell);
}

/** every digit a step names anywhere: its pattern, its links, its sets and its colours */
function stepDigits(step: Step): number {
  let all = 0;
  const cds = [
    ...(step.primary ?? []),
    ...(step.secondary ?? []),
    ...(step.fins ?? []),
    ...(step.links ?? []).flatMap((l) => [...l.from, ...l.to]),
    ...(step.sets ?? []).flatMap((s) => s.members),
    ...(step.colouring?.clusters ?? []).flatMap((c) => [...c.dark, ...c.light])
  ];
  for (const { digit } of cds) all |= bit(digit);
  return all;
}

/**
 * The candidates a hint relies on that the board it was found on lacks,
 * though the placed digits allow them: in the cells it uses whole
 * (wholeCells), digits the step names nowhere, whatever removed them (the
 * player, or a step applied before). With one back, such a cell would
 * hold a digit its pattern has no room for. A digit the step names
 * elsewhere is left out: a naked triple's cell may lack a digit its
 * partners hold, and an almost locked set's cell one its other cells
 * hold, and the step stands with it back. What a single-digit step needs
 * gone (its digit, from the other cells of its houses) lies in cells it
 * does not use, and is not named either
 */
export function reliedOn(step: Step, values: ArrayLike<number>, cands: ArrayLike<number>): CellDigit[] {
  const named = stepDigits(step);
  return lacking(values, cands, wholeCells(step, values, cands)).filter(({ digit }) => !(named & bit(digit)));
}

/** a piece of a line: text, or a technique's name, which the page links to its own */
export type Piece = string | { tech: Tech };

/** the line a worked example shows above its explanation, and what it folds away */
export interface EarlierLine {
  /** "Earlier steps already removed 8 from r7c7 (W-Wing).", the technique a link */
  line: Piece[];
  /** the rest, one entry per technique: "6 from r2c3 and r2c5 (Naked Pair)" */
  rest: Piece[][];
  /** how many candidates the rest names */
  more: number;
}

/** "8 from r7c7 (W-Wing)" */
const groupPieces = (g: EarlierGroup, w: RemovalWords): Piece[] => [`${removalsText(g.removals, w)} (`, { tech: g.tech }, ')'];

/** neighbouring text pieces as one */
function joined(pieces: Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const p of pieces) {
    if (p === '') continue;
    if (typeof p === 'string' && typeof out[out.length - 1] === 'string') out[out.length - 1] += p;
    else out.push(p);
  }
  return out;
}

/** where a sentence's list goes, while the sentence is filled in around it */
const HOLE = '\u0001';

/**
 * The line a worked example shows above its explanation, in the Learn
 * section's language (src/content/learnLocale.ts), or null when no earlier
 * step removed anything the position lacks: the first few removals, by
 * technique in the order the solve path first used it, and the rest folded
 * away, one entry per technique
 */
export function earlierLine(earlier: readonly EarlierStep[] | undefined, lt: LearnText): EarlierLine | null {
  if (!earlier?.length) return null;
  const w: RemovalWords = {
    one: (d, cells) => lt.s('{d} from {cells}', { d, cells }),
    many: (digits, cells) => lt.s('{digits} from {cells}', { digits, cells }),
    and: (list, last) => lt.s('{list} and {last}', { list, last })
  };
  const { shown, rest, more } = fold(earlierGroups(earlier));
  const [before, after] = lt.s('Earlier steps already removed {list}.', { list: HOLE }).split(HOLE);
  const list = shown.flatMap((g, i) => [...(i ? ['; '] : []), ...groupPieces(g, w)]);
  return { line: joined([before, ...list, after]), rest: rest.map((g) => joined(groupPieces(g, w))), more };
}

/** a line as plain text, each technique by its name */
export const piecesText = (pieces: readonly Piece[], name: (tech: Tech) => string) =>
  pieces.map((p) => (typeof p === 'string' ? p : name(p.tech))).join('');
