/**
 * The generator's promises (docs/generator.md): every puzzle it digs is
 * proper and minimal; a capped rating agrees with a full one wherever it
 * does not stop; the filters mean what they say; and an isomorphism of a
 * puzzle is the same puzzle in every way that matters.
 */
import { describe, it, expect } from 'vitest';
import { parseGrid, gridToString } from '../src/engine/board';
import { countSolutions, solve } from '../src/engine/bruteForce';
import {
  generatePuzzle,
  isMinimal,
  hasSymmetry,
  cruxIndex,
  hardestIndex,
  hardestEmpties,
  clueCount,
  fitForLevel,
  cleanTechniques,
  generateFor,
  hits,
  HARDEST_MIN_EMPTIES, practiceCeiling, limitFor } from '../src/engine/generator';
import { ratePuzzle } from '../src/engine/humanSolver';
import { publishedRating } from '../src/engine/published';
import { LEVELS, TECHS, Tech, pickLevel, inPick } from '../src/engine/ratings';
import { applyIsomorphism, randomIsomorphism, transformPuzzle, IDENTITY } from '../src/engine/transform';

describe('digging', () => {
  it('leaves a proper puzzle in which every clue is needed', () => {
    for (let i = 0; i < 12; i++) {
      const g = generatePuzzle('none');
      expect(countSolutions(g, 2)).toBe(1);
      expect(isMinimal(g)).toBe(true);
    }
  });

  it('with symmetry, leaves a symmetric proper puzzle that is minimal as pairs', () => {
    let spare = 0;
    for (let i = 0; i < 12; i++) {
      const g = generatePuzzle('rotational');
      expect(countSolutions(g, 2)).toBe(1);
      expect(hasSymmetry(g, 'rotational')).toBe(true);
      expect(isMinimal(g, 'rotational')).toBe(true);
      // by hand: no pair can go
      const s = gridToString(g);
      for (let c = 0; c <= 40; c++) {
        if (s[c] === '.') continue;
        const chars = s.split('');
        chars[c] = '.';
        chars[80 - c] = '.';
        expect(countSolutions(parseGrid(chars.join(''))!, 2), `pair ${c}`).toBe(2);
      }
      if (!isMinimal(g)) spare++;
    }
    // which is weaker than minimal: most symmetric puzzles keep a clue
    // that only the symmetry needs (docs/generator.md)
    expect(spare).toBeGreaterThan(0);
  });

  it('isMinimal tells a spare clue from a needed one', () => {
    const g = generatePuzzle('none');
    expect(isMinimal(g)).toBe(true);
    // put one solved digit back: now that clue is spare
    const sol = solve(g)!;
    const s = gridToString(g);
    const empty = s.indexOf('.');
    const chars = s.split('');
    chars[empty] = String(sol.values[empty]);
    expect(isMinimal(parseGrid(chars.join(''))!)).toBe(false);
  });
});

describe('capped rating', () => {
  it('agrees with the full rating whenever it does not stop, and stops only past the cap', () => {
    let stopped = 0;
    let kept = 0;
    for (let i = 0; i < 40; i++) {
      const g = generatePuzzle(i % 2 ? 'rotational' : 'none');
      const full = ratePuzzle(g)!;
      for (const level of LEVELS) {
        const capped = ratePuzzle(g, undefined, { maxLevel: level });
        const over = LEVELS.indexOf(full.level) > LEVELS.indexOf(level);
        if (over) {
          expect(capped, `${full.level} rated under a ${level} cap`).toBeNull();
          stopped++;
        } else {
          expect(capped, `${full.level} rated under a ${level} cap`).not.toBeNull();
          expect(capped!.score).toBe(full.score);
          expect(capped!.level).toBe(full.level);
          expect(capped!.steps.length).toBe(full.steps.length);
          kept++;
        }
      }
    }
    expect(stopped).toBeGreaterThan(0);
    expect(kept).toBeGreaterThan(0);
  });

  it('for a technique, stops exactly when the technique can no longer come cleanly', () => {
    const techs: Tech[] = ['NAKED_PAIR', 'LOCKED_CANDIDATES_1', 'X_WING', 'XY_WING'];
    let stopped = 0;
    for (let i = 0; i < 40; i++) {
      const g = generatePuzzle(i % 2 ? 'rotational' : 'none');
      const full = ratePuzzle(g)!;
      const clean = cleanTechniques(full);
      for (const tech of techs) {
        const capped = ratePuzzle(g, undefined, { cleanTech: tech });
        // a path on which nothing harder than the technique comes before
        // it (or nothing harder at all) rates in full
        const idx = TECHS[tech].index;
        let harderFirst = false;
        for (const step of full.steps) {
          if (step.tech === tech) break;
          if (TECHS[step.tech].index > idx) {
            harderFirst = true;
            break;
          }
        }
        if (harderFirst) {
          expect(capped, `${tech}: a harder step came first`).toBeNull();
          expect(clean).not.toContain(tech);
          stopped++;
        } else {
          expect(capped, `${tech}: nothing harder first`).not.toBeNull();
          expect(capped!.score).toBe(full.score);
        }
      }
    }
    expect(stopped).toBeGreaterThan(0);
  });
});

describe('filters and targets', () => {
  it('the practice ceiling is Easy for singles, one level above the class for Medium and Hard, and the top for Unfair and above', () => {
    expect(practiceCeiling('FULL_HOUSE')).toBe('Easy');
    expect(practiceCeiling('X_WING')).toBe(LEVELS[LEVELS.indexOf(TECHS.X_WING.level) + 1]);
    expect(practiceCeiling('BUG_PLUS_1')).toBe('Unfair');
    expect(practiceCeiling('AIC')).toBe('Extreme');
    expect(practiceCeiling('FIREWORKS')).toBe('Extreme');
    expect(limitFor({ kind: 'tech', tech: 'X_WING' })).toEqual({ cleanTech: 'X_WING', maxLevel: practiceCeiling('X_WING') });
  });

  it('the filters’ hardest technique is the first step of the latest technique by solver order, and hardestEmpties counts the empties there', () => {
    const g = generatePuzzle('none');
    const puzzle = gridToString(g);
    const r = ratePuzzle(puzzle)!;
    const hardest = Math.max(...r.steps.map((s) => TECHS[s.tech].index));
    const at = hardestIndex(r.steps);
    expect(TECHS[r.steps[at].tech].index).toBe(hardest);
    expect(r.steps.findIndex((s) => TECHS[s.tech].index === hardest)).toBe(at);
    expect(hardestIndex([])).toBe(-1);
    // replay to it and count by hand
    let empties = 81 - clueCount(puzzle);
    for (let i = 0; i < at; i++) empties -= r.steps[i].placements.length;
    expect(hardestEmpties(r, clueCount(puzzle))).toBe(empties);
    expect(empties).toBeGreaterThan(0);
    expect(empties).toBeLessThanOrEqual(81 - clueCount(puzzle));
  });

  it('the crux is the single most expensive step, as the glossary says: the technique that scores highest, not the one latest in solver order', () => {
    // its path takes a WXYZ-Wing (200) before Unique Rectangle Type 3 and
    // BUG+1 (100 each), which come later in HoDoKu's order
    const puzzle = '.8.5.6........817..3.9...8..71...2....9...5....3...84..6...5.1..926........3.4.9.';
    const r = ratePuzzle(puzzle)!;
    expect(r.steps[hardestIndex(r.steps)].tech).not.toBe('WXYZ_WING');
    const at = cruxIndex(r.steps);
    expect(r.steps[at].tech).toBe('WXYZ_WING');
    // the first of the priciest: no step before it costs as much, none after it more
    const top = TECHS[r.steps[at].tech].score;
    expect(r.steps.slice(0, at).every((s) => TECHS[s.tech].score < top)).toBe(true);
    expect(r.steps.every((s) => TECHS[s.tech].score <= top)).toBe(true);
    // a path of singles alone has none, as the Steps panel marks none
    const singles = ratePuzzle('..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..')!;
    expect(singles.steps.every((s) => TECHS[s.tech].category === 'Singles')).toBe(true);
    expect(cruxIndex(singles.steps)).toBe(-1);
    expect(cruxIndex([])).toBe(-1);
    // on any generated puzzle, the same rule
    for (let i = 0; i < 6; i++) {
      const steps = ratePuzzle(gridToString(generatePuzzle('none')))!.steps;
      const max = Math.max(...steps.map((s) => TECHS[s.tech].score));
      const first = steps.findIndex((s) => TECHS[s.tech].score === max);
      expect(cruxIndex(steps)).toBe(TECHS[steps[first].tech].category === 'Singles' ? -1 : first);
    }
  });

  it('a band puzzle whose hardest technique is BUG+1 does not fit, whatever the empties', () => {
    // a singles-only path with its first step relabelled: BUG+1 is then the
    // hardest technique, met with the whole board still open
    const res = generateFor({ kind: 'level', level: 'Beginner' }, 100)!;
    const r = res.rating;
    const bug = { ...r, steps: r.steps.map((s, i) => (i === 0 ? { ...s, tech: 'BUG_PLUS_1' as const } : s)) };
    expect(hardestIndex(bug.steps)).toBe(0);
    expect(hardestEmpties(bug, clueCount(res.puzzle))).toBeGreaterThanOrEqual(HARDEST_MIN_EMPTIES);
    expect(fitForLevel(res.puzzle, r)).toBe(true);
    expect(fitForLevel(res.puzzle, bug)).toBe(false);
  });

  it('a generated puzzle for a band is in the band and passes the filters', () => {
    for (const level of ['Beginner', 'Medium', 'Hard'] as const) {
      const res = generateFor({ kind: 'level', level }, 400);
      expect(res, level).not.toBeNull();
      expect(res!.rating.level).toBe(pickLevel(level));
      expect(inPick(level, res!.rating.level, res!.rating.score)).toBe(true);
      expect(fitForLevel(res!.puzzle, res!.rating)).toBe(true);
      expect(hardestEmpties(res!.rating, clueCount(res!.puzzle))).toBeGreaterThanOrEqual(HARDEST_MIN_EMPTIES);
      // and the rating, HoDoKu's, reproduces from the string, uncapped
      const again = publishedRating(res!.puzzle)!;
      expect(again.score).toBe(res!.rating.score);
      expect(again.level).toBe(pickLevel(level));
    }
  });

  it('a generated puzzle for a technique needs it with nothing harder first', () => {
    const res = generateFor({ kind: 'tech', tech: 'NAKED_PAIR' }, 400);
    expect(res).not.toBeNull();
    expect(cleanTechniques(res!.rating)).toContain('NAKED_PAIR');
    expect(hits({ kind: 'tech', tech: 'NAKED_PAIR' }, res!.puzzle, res!.rating)).toBe(true);
  });
});

describe('isomorphisms', () => {
  it('the identity changes nothing', () => {
    const p = gridToString(generatePuzzle('none'));
    expect(applyIsomorphism(p, IDENTITY)).toBe(p);
  });

  it('map the solution with the puzzle, and keep it proper and minimal', () => {
    for (let i = 0; i < 8; i++) {
      const g = generatePuzzle(i % 2 ? 'rotational' : 'none');
      const p = gridToString(g);
      const sol = gridToString(solve(g)!);
      const iso = randomIsomorphism();
      const q = applyIsomorphism(p, iso);
      expect(clueCount(q)).toBe(clueCount(p));
      const qg = parseGrid(q)!;
      expect(countSolutions(qg, 2)).toBe(1);
      expect(gridToString(solve(qg)!)).toBe(applyIsomorphism(sol, iso));
      if (i % 2 === 0) expect(isMinimal(qg)).toBe(true);
    }
  });

  it('a random isomorph is almost never the puzzle itself', () => {
    const p = gridToString(generatePuzzle('none'));
    const same = Array.from({ length: 20 }, () => transformPuzzle(p)).filter((q) => q === p);
    expect(same.length).toBe(0);
  });
});
