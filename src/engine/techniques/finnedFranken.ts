/**
 * Finned Franken fish (HoDoKu's Finned Franken X-Wing and Swordfish,
 * solver/FishSolver.java getAnyFish with fins over rows or columns and
 * boxes), sudokUI's from 17 December 2026 (docs/hodoku-comparison-2026-12.md).
 *
 * A Franken fish whose base holds candidates its covers do not account for:
 * exo fins, base candidates in no cover set, and endo fins, candidates in two
 * base sets (where a row or column meets a box). With no fin the fish is the
 * plain Franken fish (src/engine/techniques/complexFish.ts), found earlier.
 */
import { Grid, UNITS, PEERS, bit, cellNames } from '../board';
import type { CellDigit, Step } from '../steps';
import type { Tech } from '../ratings';
import { tr, unitName } from '../text';
import { combinations } from './subsets';

/** HoDoKu's defaults (Options.java MAX_FINS, MAX_ENDO_FINS) */
export const MAX_FINS = 5;
export const MAX_ENDO_FINS = 2;

/** a set of cells as three 27-bit words */
type Cells = [number, number, number];
const EMPTY = (): Cells => [0, 0, 0];
const add = (s: Cells, c: number) => {
  s[(c / 27) | 0] |= 1 << c % 27;
};
const or = (a: Cells, b: Cells): Cells => [a[0] | b[0], a[1] | b[1], a[2] | b[2]];
const and = (a: Cells, b: Cells): Cells => [a[0] & b[0], a[1] & b[1], a[2] & b[2]];
const minus = (a: Cells, b: Cells): Cells => [a[0] & ~b[0], a[1] & ~b[1], a[2] & ~b[2]];
const empty = (a: Cells) => !(a[0] | a[1] | a[2]);
const pop = (x: number) => {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};
const size = (a: Cells) => pop(a[0]) + pop(a[1]) + pop(a[2]);
const cellsOf = (a: Cells) => {
  const out: number[] = [];
  for (let w = 0; w < 3; w++) for (let x = a[w]; x; x &= x - 1) out.push(w * 27 + 31 - Math.clz32(x & -x));
  return out;
};
/** each cell's peers, as a set */
const PEER_SETS: Cells[] = PEERS.map((ps) => {
  const s = EMPTY();
  for (const p of ps) add(s, p);
  return s;
});

export interface FinnedFrankenFind {
  digit: number;
  base: number[];
  cover: number[];
  /** the base's candidates of the digit */
  baseCells: number[];
  /** base candidates outside every cover set */
  exoFins: number[];
  /** candidates in two base sets */
  endoFins: number[];
  eliminations: CellDigit[];
}

/**
 * Size 2 or 3, digit by digit; rows (or columns) and boxes as the base, the
 * other lines and boxes as the cover, with a box on one side at least (with
 * none it is a basic finned fish, found earlier). Base sets may share at most
 * MAX_ENDO_FINS candidates, each an endo fin; base candidates in no cover set
 * are exo fins; one fin at least, MAX_FINS exo fins at most. If no fin is
 * true, the base places the digit in `size` distinct cells inside the covers,
 * which fills every cover: a cover candidate outside the base is false, and
 * so is a base candidate in two cover sets (it would fill two covers at once).
 * If a fin is true, whatever sees every fin is false anyway. So the
 * candidates that see every fin are removed.
 */
export function findFinnedFranken(g: Grid, n: 2 | 3): FinnedFrankenFind | null {
  for (let d = 1; d <= 9; d++) {
    const mask = bit(d);
    const unit: Cells[] = UNITS.map((u) => {
      const s = EMPTY();
      for (const c of u) if (g.values[c] === 0 && g.cands[c] & mask) add(s, c);
      return s;
    });
    const count = unit.map(size);
    for (const rowsAsBase of [true, false]) {
      const lines = rowsAsBase ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [9, 10, 11, 12, 13, 14, 15, 16, 17];
      const others = rowsAsBase ? [9, 10, 11, 12, 13, 14, 15, 16, 17] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
      const boxes = [18, 19, 20, 21, 22, 23, 24, 25, 26];
      const baseUnits = [...lines, ...boxes].filter((u) => count[u] >= 2);
      const coverUnits = [...others, ...boxes].filter((u) => count[u] >= 1);
      for (const base of combinations(baseUnits, n)) {
        let baseSet = EMPTY();
        let endo = EMPTY();
        for (const u of base) {
          endo = or(endo, and(baseSet, unit[u]));
          baseSet = or(baseSet, unit[u]);
        }
        // no candidate in three base sets (n = 3): it would be in two endo pairs
        if (n === 3 && !empty(and(and(unit[base[0]], unit[base[1]]), unit[base[2]]))) continue;
        if (size(endo) > MAX_ENDO_FINS) continue;
        const relevant = coverUnits.filter((u) => !base.includes(u) && !empty(and(unit[u], baseSet)));
        if (relevant.length < n) continue;
        for (const cover of combinations(relevant, n)) {
          if (![...base, ...cover].some((u) => u >= 18)) continue;
          let coverSet = EMPTY();
          let twice = EMPTY();
          for (const u of cover) {
            twice = or(twice, and(coverSet, unit[u]));
            coverSet = or(coverSet, unit[u]);
          }
          const exo = minus(baseSet, coverSet);
          if (size(exo) > MAX_FINS) continue;
          const fins = or(exo, endo);
          if (empty(fins)) continue; // no fin: the plain Franken fish, found earlier
          // what sees every fin
          let seesAll: Cells = [0x7ffffff, 0x7ffffff, 0x7ffffff];
          for (const f of cellsOf(fins)) seesAll = and(seesAll, PEER_SETS[f]);
          const targets = and(minus(or(minus(coverSet, baseSet), and(twice, baseSet)), fins), seesAll);
          if (empty(targets)) continue;
          return {
            digit: d,
            base,
            cover,
            baseCells: cellsOf(baseSet),
            exoFins: cellsOf(exo),
            endoFins: cellsOf(endo),
            eliminations: cellsOf(targets).map((cell) => ({ cell, digit: d }))
          };
        }
      }
    }
  }
  return null;
}

/** the step for a find: the base's candidates the fish's, the fins purple, the base and cover sets as bands */
function finnedFrankenStep(f: FinnedFrankenFind, n: 2 | 3): Step {
  const tech: Tech = n === 2 ? 'FINNED_FRANKEN_X_WING' : 'FINNED_FRANKEN_SWORDFISH';
  // the name stays English in every language (docs/translations.md)
  const name = n === 2 ? tr`Finned Franken X-Wing` : tr`Finned Franken Swordfish`;
  const d = f.digit;
  const fins = [...new Set([...f.exoFins, ...f.endoFins])].sort((a, b) => a - b);
  const fish = f.baseCells.filter((c) => !fins.includes(c));
  const base = f.base.map(unitName).join(', ');
  const cover = f.cover.map(unitName).join(', ');
  const finNames = cellNames(fins);
  const removed = cellNames(f.eliminations.map((e) => e.cell));
  const one = fins.length === 1;
  return {
    tech,
    placements: [],
    eliminations: f.eliminations,
    primary: fish.map((cell) => ({ cell, digit: d })),
    fins: fins.map((cell) => ({ cell, digit: d })),
    units: [
      ...f.base.map((unit) => ({ unit, role: 'primary' as const })),
      ...f.cover.map((unit) => ({ unit, role: 'secondary' as const }))
    ],
    labels: {
      primary: tr`base sets (${base}): the ${d}s of the fish`,
      secondary: tr`cover sets (${cover}): where the base's ${d}s must land`,
      fins: one ? tr`the fin: if it is not ${d}, the fish holds` : tr`the fins: if none of them is ${d}, the fish holds`
    },
    walk: {
      frames: [
        { text: tr`In ${base}, the ${d}s lie in ${cellNames(f.baseCells)}.`, show: ['primary'] },
        { text: one ? tr`All but the fin lie in ${cover}.` : tr`All but the fins lie in ${cover}.`, show: ['secondary'] },
        { text: one ? tr`The fin is ${finNames}.` : tr`The fins are ${finNames}.`, show: ['fins'] }
      ],
      lead: one
        ? tr`If the fin is not ${d}, the bases place their ${d}s in ${cover}, one per cover. This rules out ${d} in cover cells outside the bases and in base cells in two covers. If the fin is ${d}, every cell seeing it loses ${d}. The plain fish excludes ${d} at ${removed}, and each target sees the fin.`
        : tr`If no fin is ${d}, the bases place their ${d}s in ${cover}, one per cover. This rules out ${d} in cover cells outside the bases and in base cells in two covers. If a fin is ${d}, every cell seeing it loses ${d}. The plain fish excludes ${d} at ${removed}, and each target sees every fin.`
    },
    description: one
      ? tr`${name} on ${d}. The ${d}s in the bases (${base}) lie in the covers (${cover}) apart from the fin (${finNames}). If the fin is not ${d}, the bases fill each cover with ${d}. If the fin is true, every cell seeing it loses ${d}. The plain fish excludes ${d} at ${removed}, and each target sees the fin.`
      : tr`${name} on ${d}. The ${d}s in the bases (${base}) lie in the covers (${cover}) apart from the fins (${finNames}). If no fin is ${d}, the bases fill each cover with ${d}. If a fin is true, every cell seeing it loses ${d}. The plain fish excludes ${d} at ${removed}, and each target sees every fin.`
  };
}

export function findFinnedFrankenFish(g: Grid, n: 2 | 3): Step | null {
  const f = findFinnedFranken(g, n);
  return f && finnedFrankenStep(f, n);
}
