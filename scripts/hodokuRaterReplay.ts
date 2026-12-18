// HoDoKu's paths replayed through the HoDoKu-compatible rater's own state
// (src/rater/), for scripts/hodoku-rater-singles.ts and the rater's tests
// (docs/hodoku-rater.md).
import { HodokuSudoku, type Single } from '../src/rater/hodokuSudoku';
import { cellName } from '../src/engine/board';
import { SINGLES, cellIndex, sameEffects, type Puzzle } from './hodokuOutput';
import { HODOKU_STEPS } from '../src/rater/hodokuSteps';
import { findRaterStep, applyRaterStep, describeRaterStep, type RaterStep } from '../src/rater/rate';

export interface SinglesMismatch {
  label: string;
  /** the step's number on HoDoKu's path, from 1 */
  step: number;
  hodoku: string;
  rater: string;
}
export interface SinglesReplay {
  puzzles: number;
  positions: number;
  mismatches: SinglesMismatch[];
}

const name = (s: Single | null) => (s ? `${s.tech} ${cellName(s.cell)}=${s.digit}` : 'none');

/**
 * At each step of each HoDoKu path, the single the rater takes there, asked
 * as HoDoKu's solver asks (Full House, Naked Single, Hidden Single), against
 * HoDoKu's step: its single, or none where HoDoKu took another technique.
 * Then HoDoKu's step is played, its removals in the order HoDoKu prints them.
 */
export function replaySingles(puzzles: Puzzle[]): SinglesReplay {
  let positions = 0;
  const mismatches: SinglesMismatch[] = [];
  for (const p of puzzles) {
    const s = HodokuSudoku.fromString(p.givens);
    p.steps.forEach((h, k) => {
      const ours = name(s.findFullHouse() ?? s.findNakedSingle() ?? s.findHiddenSingle());
      const theirs = SINGLES.has(h.tech) ? `${h.tech} ${h.place[0]}` : 'none';
      positions++;
      if (ours !== theirs)
        mismatches.push({
          label: p.label,
          step: k + 1,
          hodoku: h.raw,
          rater: ours
        });
      for (const e of h.elim) s.delCandidate(cellIndex(e), Number(e.slice(-1)));
      for (const e of h.place) s.setCell(cellIndex(e), Number(e.slice(-1)));
    });
  }
  return { puzzles: puzzles.length, positions, mismatches };
}

/** the techniques the rater has ported from HoDoKu (src/rater/), the rest being sudokUI's finders */
export const PORTED = new Set([
  'FULL_HOUSE',
  'NAKED_SINGLE',
  'HIDDEN_SINGLE',
  'LOCKED_PAIR',
  'LOCKED_TRIPLE',
  'LOCKED_CANDIDATES_1',
  'LOCKED_CANDIDATES_2',
  'NAKED_PAIR',
  'NAKED_TRIPLE',
  'HIDDEN_PAIR',
  'HIDDEN_TRIPLE',
  'NAKED_QUADRUPLE',
  'HIDDEN_QUADRUPLE',
  'BUG_PLUS_1',
  'X_CHAIN',
  'XY_CHAIN',
  'REMOTE_PAIR',
  'TURBOT_FISH',
  'NICE_LOOP',
  'GROUPED_NICE_LOOP',
  'XY_WING',
  'XYZ_WING',
  'W_WING',
  'SKYSCRAPER',
  'TWO_STRING_KITE',
  'EMPTY_RECTANGLE',
  'SUE_DE_COQ',
  'SIMPLE_COLORS',
  'MULTI_COLORS',
  'UNIQUENESS_1',
  'UNIQUENESS_2',
  'UNIQUENESS_3',
  'UNIQUENESS_4',
  'UNIQUENESS_5',
  'UNIQUENESS_6',
  'HIDDEN_RECTANGLE',
  'AVOIDABLE_RECTANGLE_1',
  'AVOIDABLE_RECTANGLE_2',
  'ALS_XZ',
  'ALS_XY_WING',
  'ALS_XY_CHAIN',
  'X_WING',
  'SWORDFISH',
  'JELLYFISH',
  'FINNED_X_WING',
  'FINNED_SWORDFISH',
  'FINNED_JELLYFISH',
  'SASHIMI_X_WING',
  'SASHIMI_SWORDFISH',
  'SASHIMI_JELLYFISH',
  'FRANKEN_X_WING',
  'FRANKEN_SWORDFISH',
  'FINNED_FRANKEN_X_WING',
  'FINNED_FRANKEN_SWORDFISH',
  'FORCING_CHAIN',
  'FORCING_NET'
]);

export interface PortedMismatch {
  label: string;
  step: number;
  hodoku: string;
  /** the ported technique and what it found there, or 'none' */
  rater: string;
}

/**
 * HoDoKu's paths replayed through the rater, its ported finders asked at
 * every position in HoDoKu's order, as HoDoKu's solver asks: up to HoDoKu's
 * own technique, each must find nothing; HoDoKu's own technique, if ported,
 * must find HoDoKu's very step. Where it does, the step is played with the
 * rater's removals, in HoDoKu's order; otherwise as HoDoKu prints them.
 */
export function replayPorted(puzzles: Puzzle[]): { positions: number; checked: number; mismatches: PortedMismatch[] } {
  let positions = 0;
  let checked = 0;
  const mismatches: PortedMismatch[] = [];
  const typeOf = (tech: string) =>
    ({ AIC: 'NICE_LOOP', AIC_GROUPED: 'GROUPED_NICE_LOOP', '(Forcing Chain)': 'FORCING_CHAIN' })[tech] ?? tech;
  for (const p of puzzles) {
    const s = HodokuSudoku.fromString(p.givens);
    p.steps.forEach((h, k) => {
      positions++;
      const theirs = typeOf(h.tech);
      let played: RaterStep | null = null;
      for (const cfg of HODOKU_STEPS) {
        const own = cfg.type === theirs;
        if (PORTED.has(cfg.type)) {
          const found = findRaterStep(s, cfg.type, []);
          if (own) {
            checked++;
            const ok =
              found &&
              sameEffects(h, {
                place: found.place.map(([c, d]) => `${cellName(c)}=${d}`),
                elim: found.elim.map(([c, d]) => `${cellName(c)}<>${d}`)
              });
            if (ok) played = found;
            else
              mismatches.push({
                label: p.label,
                step: k + 1,
                hodoku: h.raw,
                rater: found ? describeRaterStep(found) : 'none'
              });
          } else if (found)
            mismatches.push({ label: p.label, step: k + 1, hodoku: h.raw, rater: describeRaterStep(found) });
        }
        if (own) break;
      }
      if (played) applyRaterStep(s, played);
      else {
        for (const e of h.elim) s.delCandidate(cellIndex(e), Number(e.slice(-1)));
        for (const e of h.place) s.setCell(cellIndex(e), Number(e.slice(-1)));
      }
    });
  }
  return { positions, checked, mismatches };
}
