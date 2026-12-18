import { Grid, UNITS, digitsOf, popcount, cellName, boxOf } from '../board';
import { Step, CellDigit } from '../steps';
import { combinations } from './subsets';
import { tr, listAnd, unitName } from '../text';

/**
 * Sue de Coq. The basic form first (per sudokuwiki.org/Sue_De_Coq), then,
 * where it finds nothing, the general form HoDoKu finds (below):
 *
 * - C: 2-3 empty cells in the intersection of a box and a line, with
 *   candidate union V where |V| = |C| + 2.
 * - D: a bivalue cell in the line outside the box, cands(D) ⊆ V.
 * - E: a bivalue cell in the box outside the line, cands(E) ⊆ V.
 * - cands(D) ∩ cands(E) = ∅.
 *
 * Then C∪{D,E} is |C|+2 cells holding exactly the |C|+2 digits of V, one
 * each. Digits of D (or V \ cands(E)) are confined to the line inside the
 * pattern -> removed from the rest of the line; digits of E (or
 * V \ cands(D)) are confined to the box -> removed from the rest of the box.
 *
 * The hint colours the digits by where they are locked, as HoDoKu does
 * (docs/hint-readability-2026-11.md M3): the line and its digits (D's) in
 * the pattern's colour, the box and its digits (E's) in the acts-through
 * colour, with the line's band solid and the box's dashed, and the digit
 * only C holds as the exception; its walk names C, D and E and why each
 * digit is locked where it is (H1).
 */
export function findSueDeCoq(g: Grid): Step | null {
  for (let line = 0; line < 18; line++) {
    const lineCells = UNITS[line];
    // the three boxes this line crosses
    const boxes = [...new Set(lineCells.map(boxOf))];
    for (const b of boxes) {
      const inter = lineCells.filter(
        (c) => boxOf(c) === b && g.values[c] === 0
      );
      if (inter.length < 2) continue;
      for (const size of [2, 3]) {
        if (inter.length < size) continue;
        for (const C of combinations(inter, size)) {
          let V = 0;
          for (const c of C) V |= g.cands[c];
          if (popcount(V) !== size + 2) continue;

          const lineRest = lineCells.filter(
            (c) => boxOf(c) !== b && g.values[c] === 0
          );
          const boxRest = UNITS[18 + b].filter(
            (c) => !lineCells.includes(c) && g.values[c] === 0
          );
          for (const D of lineRest) {
            const dMask = g.cands[D];
            if (popcount(dMask) !== 2 || (dMask & ~V) !== 0) continue;
            for (const E of boxRest) {
              const eMask = g.cands[E];
              if (popcount(eMask) !== 2 || (eMask & ~V) !== 0) continue;
              if (dMask & eMask) continue;

              const lineDigits = dMask | (V & ~eMask); // confined to the line
              const boxDigits = eMask | (V & ~dMask); // confined to the box
              const elims: CellDigit[] = [];
              for (const c of lineRest) {
                if (c === D) continue;
                for (const d of digitsOf(g.cands[c] & lineDigits))
                  elims.push({ cell: c, digit: d });
              }
              for (const c of boxRest) {
                if (c === E) continue;
                for (const d of digitsOf(g.cands[c] & boxDigits))
                  elims.push({ cell: c, digit: d });
              }
              if (!elims.length) continue;
              return sueDeCoqStep(g, line, b, C, D, E, V, elims);
            }
          }
        }
      }
    }
  }
  return findGeneralSueDeCoq(g);
}

/**
 * Sue de Coq in its general form, as HoDoKu finds it
 * (solver/MiscellaneousSolver.java, checkIntersection and checkHouses),
 * tried only where the basic form above finds nothing, so a path that
 * took the basic form takes it still.
 *
 * - C: 2 or 3 empty cells where a line meets a box, holding the digits V,
 *   at least two more digits than cells (n = |V| - |C| >= 2).
 * - A: any empty cells of the line outside C (another cell of the
 *   intersection may be one), holding digits a. B: any empty cells of the
 *   box outside C and A, holding digits b, with no digit of a ∩ V.
 * - Each digit A can take outside V it takes at most once (A is in one
 *   line), so at least |A| - |a \ V| of A's cells take digits of V, all
 *   different, which C (in the same line) then cannot take. Likewise B in
 *   the box, with digits of V that A lacks. When those two counts add up
 *   to n, C is left with exactly one digit a cell, and every count is
 *   tight: each digit of V is used once in the pattern, each extra digit
 *   once in A or in B (an extra both hold, once in each).
 * - So the digits of V ∪ a that B lacks, with the extras both hold, are
 *   used inside the pattern in the line: the other cells of the line lose
 *   them. Likewise the box loses the digits of V ∪ b that A lacks, with
 *   the shared extras.
 *
 * C, then A, then B are tried smallest first, so the pattern found is the
 * smallest that removes anything.
 */
function findGeneralSueDeCoq(g: Grid): Step | null {
  const subsetsBySize = (cells: number[]) => {
    const masks: number[] = [];
    for (let m = 1; m < 1 << cells.length; m++) masks.push(m);
    return masks.sort((x, y) => popcount(x) - popcount(y) || x - y);
  };
  const pick = (cells: number[], m: number) => cells.filter((_, i) => m & (1 << i));
  const candsOf = (cells: number[]) => cells.reduce((acc, c) => acc | g.cands[c], 0);
  for (let line = 0; line < 18; line++) {
    const lineCells = UNITS[line];
    const boxes = [...new Set(lineCells.map(boxOf))];
    for (const b of boxes) {
      const boxCells = UNITS[18 + b];
      const inter = lineCells.filter((c) => boxOf(c) === b && g.values[c] === 0);
      if (inter.length < 2) continue;
      for (const size of [2, 3]) {
        if (inter.length < size) continue;
        for (const C of combinations(inter, size)) {
          const V = candsOf(C);
          const n = popcount(V) - size;
          if (n < 2) continue;
          const lineSrc = lineCells.filter((c) => g.values[c] === 0 && !C.includes(c));
          for (const am of subsetsBySize(lineSrc)) {
            const A = pick(lineSrc, am);
            const a = candsOf(A);
            const aExtra = a & ~V;
            const usedA = A.length - popcount(aExtra);
            if (!(a & V) || usedA < 1 || usedA >= n) continue;
            const boxSrc = boxCells.filter((c) => g.values[c] === 0 && !C.includes(c) && !A.includes(c));
            for (const bm of subsetsBySize(boxSrc)) {
              const B = pick(boxSrc, bm);
              const bb = candsOf(B);
              if (bb & a & V || !(bb & V)) continue;
              if (B.length - popcount(bb & ~V) !== n - usedA) continue;
              const shared = a & bb;
              const lineDigits = ((V | a) & ~bb) | shared;
              const boxDigits = ((V | bb) & ~a) | shared;
              const elims: CellDigit[] = [];
              const seen = new Set<number>();
              for (const c of lineCells) {
                if (g.values[c] !== 0 || C.includes(c) || A.includes(c)) continue;
                for (const d of digitsOf(g.cands[c] & lineDigits)) {
                  seen.add(c * 9 + d);
                  elims.push({ cell: c, digit: d });
                }
              }
              for (const c of boxCells) {
                if (g.values[c] !== 0 || C.includes(c) || B.includes(c)) continue;
                for (const d of digitsOf(g.cands[c] & boxDigits)) {
                  if (seen.has(c * 9 + d)) continue;
                  elims.push({ cell: c, digit: d });
                }
              }
              if (!elims.length) continue;
              return generalSueDeCoqStep(g, line, b, C, A, B, V, lineDigits, boxDigits, elims);
            }
          }
        }
      }
    }
  }
  return null;
}

/** the general form's step: C where the line meets box b, A in the line, B in the box */
function generalSueDeCoqStep(
  g: Grid,
  line: number,
  b: number,
  C: number[],
  A: number[],
  B: number[],
  V: number,
  lineDigits: number,
  boxDigits: number,
  elims: CellDigit[]
): Step {
  const a = A.reduce((acc, c) => acc | g.cands[c], 0);
  const bb = B.reduce((acc, c) => acc | g.cands[c], 0);
  // the digits only C holds: placed where the line meets the box, so in both
  const xMask = V & ~a & ~bb;
  const where = (cells: number[], mask: number) => cells.flatMap((cell) => digitsOf(g.cands[cell] & mask).map((digit) => ({ cell, digit })));
  const lineName = unitName(line);
  const box = unitName(18 + b);
  const cells = listAnd(C.map(cellName));
  const aCells = listAnd(A.map(cellName));
  const bCells = listAnd(B.map(cellName));
  const aExtra = digitsOf(a & ~V);
  const bExtra = digitsOf(bb & ~V);
  const lineList = listAnd(digitsOf(lineDigits));
  const boxList = listAnd(digitsOf(boxDigits));
  return {
    tech: 'SUE_DE_COQ',
    placements: [],
    eliminations: elims,
    primary: [...where(C, a), ...where(A, a)],
    secondary: [...where(C, bb), ...where(B, bb)],
    ...(xMask && { fins: where(C, xMask) }),
    units: [
      { unit: line, role: 'primary' },
      { unit: 18 + b, role: 'secondary' }
    ],
    labels: {
      primary: tr`${listAnd(digitsOf(a))} in ${lineName}: in ${aCells} or where it meets ${box}`,
      secondary: tr`${listAnd(digitsOf(bb))} in ${box}: in ${bCells} or where it meets ${lineName}`,
      ...(xMask && { fins: tr`${listAnd(digitsOf(xMask))}: only where ${lineName} meets ${box}, so in both` })
    },
    walk: {
      frames: [
        {
          text: aExtra.length
            ? tr`In ${lineName}, ${aCells} hold only digits of ${cells} and ${listAnd(aExtra)}. Every digit of ${cells} they take is one ${cells} cannot take, and they can take ${listAnd(aExtra)} only once each.`
            : tr`In ${lineName}, ${aCells} hold only digits of ${cells}. Every digit they take is one ${cells} cannot take.`,
          show: ['primary']
        },
        {
          text: bExtra.length
            ? tr`In ${box}, ${bCells} hold only digits of ${cells} that ${aCells} lack, and ${listAnd(bExtra)}. Every digit of ${cells} they take is one more ${cells} cannot take, and they can take ${listAnd(bExtra)} only once each.`
            : tr`In ${box}, ${bCells} hold only digits of ${cells} that ${aCells} lack. Every digit they take is one more ${cells} cannot take.`,
          show: ['secondary']
        }
      ],
      lead: tr`So ${cells} have just one digit left for each of their cells, and every digit counted is used: ${lineList} inside the pattern in ${lineName}, and ${boxList} inside it in ${box}.`
    },
    description: tr`Sue de Coq: ${cells}, in both ${lineName} and ${box}, hold only ${listAnd(digitsOf(V))}. ${aCells} in ${lineName} and ${bCells} in ${box} take enough of those digits that ${cells} are left with one for each cell, so every digit is used inside the pattern: the other cells of ${lineName} lose ${lineList}, and those of ${box} lose ${boxList}.`
  };
}

/** the step: C where the line meets box b, D in the line, E in the box, V the digits C holds */
function sueDeCoqStep(g: Grid, line: number, b: number, C: number[], D: number, E: number, V: number, elims: CellDigit[]): Step {
  const dMask = g.cands[D];
  const eMask = g.cands[E];
  // the digit only C holds (C of three cells), locked in the line and the box alike
  const xMask = V & ~dMask & ~eMask;
  const where = (cells: number[], mask: number) => cells.flatMap((cell) => digitsOf(g.cands[cell] & mask).map((digit) => ({ cell, digit })));
  const [a, bb] = digitsOf(dMask);
  const [c, d] = digitsOf(eMask);
  const [x] = digitsOf(xMask);
  const lineName = unitName(line);
  const box = unitName(18 + b);
  const [nD, nE] = [cellName(D), cellName(E)];
  const cells = listAnd(C.map(cellName));
  const three = C.length === 3;
  return {
    tech: 'SUE_DE_COQ',
    placements: [],
    eliminations: elims,
    primary: [...where(C, dMask), ...where([D], dMask)],
    secondary: [...where(C, eMask), ...where([E], eMask)],
    ...(xMask && { fins: where(C, xMask) }),
    units: [
      { unit: line, role: 'primary' },
      { unit: 18 + b, role: 'secondary' }
    ],
    labels: {
      primary: tr`${a} and ${bb} in ${lineName}: one in ${nD}, the other where it meets ${box}`,
      secondary: tr`${c} and ${d} in ${box}: one in ${nE}, the other where it meets ${lineName}`,
      ...(xMask && { fins: tr`${x}: where ${lineName} meets ${box}, so in both` })
    },
    walk: {
      frames: [
        { text: tr`In ${lineName}, ${nD} holds only ${a} and ${bb}. Whichever it is, ${cells} can take at most one of ${a} and ${bb}.`, show: ['primary'] },
        {
          text: three
            ? tr`The three cells are in ${box} too, where ${nE} holds only ${c} and ${d}, so they can take at most one of ${c} and ${d} as well.`
            : tr`The two cells are in ${box} too, where ${nE} holds only ${c} and ${d}, so they can take at most one of ${c} and ${d} as well. They hold no other digit, and two cells need two digits: one of ${a} and ${bb}, and one of ${c} and ${d}.`,
          show: ['secondary']
        },
        ...(three
          ? [
              {
                text: tr`Their only other digit is ${x}, which they can take at most once. Three cells need three digits, so they hold one of ${a} and ${bb}, one of ${c} and ${d}, and the ${x}.`,
                show: ['fins' as const]
              }
            ]
          : [])
      ],
      lead: three
        ? tr`Then ${nD} and the three cells hold both ${a} and ${bb}, ${nE} and the three cells both ${c} and ${d}, and the three cells the ${x}.`
        : tr`Then ${nD} and the two cells hold both ${a} and ${bb}, and ${nE} and the two cells both ${c} and ${d}.`
    },
    description: three
      ? tr`Sue de Coq: ${cells}, in both ${lineName} and ${box}, hold only ${listAnd(digitsOf(V))}. ${nD} in ${lineName} takes ${a} or ${bb}, and ${nE} in ${box} takes ${c} or ${d}, so the three cells hold one of ${a} and ${bb}, one of ${c} and ${d}, and the ${x}. The other cells of ${lineName} outside ${box} lose ${listAnd(digitsOf(dMask | xMask))}, and those of ${box} outside ${lineName} lose ${listAnd(digitsOf(eMask | xMask))}.`
      : tr`Sue de Coq: ${cells}, in both ${lineName} and ${box}, hold only ${listAnd(digitsOf(V))}. ${nD} in ${lineName} takes ${a} or ${bb}, and ${nE} in ${box} takes ${c} or ${d}, so the two cells hold one of ${a} and ${bb} and one of ${c} and ${d}. The other cells of ${lineName} outside ${box} lose ${listAnd(digitsOf(dMask))}, and those of ${box} outside ${lineName} lose ${listAnd(digitsOf(eMask))}.`
  };
}
