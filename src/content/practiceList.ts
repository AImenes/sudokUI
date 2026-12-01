// The practice list (Learn → Practice, src/ui/Practice.tsx): every
// technique that can be practised, by level and in the order the solver
// needs them, with where the player stands on each from their own play
// (docs/technique-stats.md). Not a course: no technique comes "next" and
// none is held back. A technique few puzzles need is marked rare, not
// hidden; one the player has used unaided a few times gets a quiet ✓.
// The catalogue's other techniques are listed apart, each with the reason
// it cannot be practised.
import { Tech, TECHS, LEVELS, PRACTICE_TECHS, ALL_TECHS, NOT_PRACTISABLE, Level } from '../engine/ratings';
import { frequencyParts, Frequency, FREQUENCY } from './frequency';
import { TOO_RARE_TO_PRACTISE } from './categories';
import type { TechStat } from '../state/stats';

/** below this share of generated puzzles, as the row shows it, a technique is marked rare */
export const RARE_BELOW = 0.01;
/** unaided uses that earn the quiet ✓ */
export const LEARNED_AT = 3;

/**
 * Needed in fewer than one generated puzzle in a hundred (frequency.json),
 * as the figure beside it says it: "1 in 110 puzzles" is rare, "1 in 100"
 * is not, even when the count behind it is a hair under 1% (Unique
 * Rectangle Type 4, 1 in 101, which two significant digits show as 1 in
 * 100), so a row never reads "1 in 100 puzzles · rare". A share that near
 * the line is within the sample's noise either way (docs/frequency.md).
 */
export function isRare(tech: Tech, f: Frequency = FREQUENCY): boolean {
  const p = frequencyParts(tech, f);
  if (!p || p.kind === 'fewer') return true;
  return p.kind === 'oneIn' && p.n > 1 / RARE_BELOW;
}

export interface PracticeRow {
  tech: Tech;
  level: Level;
  rare: boolean;
  /** used unaided LEARNED_AT times or more */
  learned: boolean;
  unaided: number;
  hinted: number;
}

export interface PracticeSection {
  level: Level;
  rows: PracticeRow[];
}

/**
 * Every practisable technique (PRACTICE_TECHS, which is in solve order),
 * in one section per level, the levels from Easy up and each section's
 * rows in the order the solver needs them.
 */
export function practiceSections(techs: Partial<Record<Tech, TechStat>> = {}): PracticeSection[] {
  const rows: PracticeRow[] = PRACTICE_TECHS.map((tech) => {
    const unaided = techs[tech]?.unaided ?? 0;
    const hinted = techs[tech]?.hinted ?? 0;
    return { tech, level: TECHS[tech].level, rare: isRare(tech), learned: unaided >= LEARNED_AT, unaided, hinted };
  });
  return LEVELS.map((level) => ({ level, rows: rows.filter((r) => r.level === level) })).filter((s) => s.rows.length);
}

/**
 * Why a catalogued technique cannot be practised, as the practice list
 * says it (the same reasons the Theory page's marks give):
 * - `no-pattern`: a last resort the solver uses on the hardest puzzles,
 *   with nothing to spot (it tries candidates and follows them);
 * - `too-rare`: a last resort with a pattern, but so few puzzles need it
 *   that none can be made to practise on (TOO_RARE_TO_PRACTISE);
 * - `not-practisable`: the solver has it, but a reason of its own in
 *   NOT_PRACTISABLE (never needed, or only in puzzles made by hand);
 * - `redundant`: implemented but switched off, as easier techniques
 *   always find what it finds;
 * - `not-implemented`: left out on purpose, as the chain techniques
 *   find everything it can.
 */
export type UnpractisableKind = 'no-pattern' | 'too-rare' | 'not-practisable' | 'redundant' | 'not-implemented';

export interface Unpractisable {
  tech: Tech;
  kind: UnpractisableKind;
  /** NOT_PRACTISABLE's own words, for `not-practisable` */
  reason?: string;
}

/** the catalogue's techniques that cannot be practised, in catalogue order, each with why */
export function unpractisable(): Unpractisable[] {
  return ALL_TECHS.filter((tech) => !PRACTICE_TECHS.includes(tech)).map((tech): Unpractisable => {
    const info = TECHS[tech];
    if (NOT_PRACTISABLE[tech]) return { tech, kind: 'not-practisable', reason: NOT_PRACTISABLE[tech] };
    if (!info.implemented) return { tech, kind: 'not-implemented' };
    if (!info.enabled) return { tech, kind: 'redundant' };
    if (TOO_RARE_TO_PRACTISE.includes(tech)) return { tech, kind: 'too-rare' };
    return { tech, kind: 'no-pattern' };
  });
}
