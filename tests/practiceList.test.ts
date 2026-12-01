/**
 * The practice list (src/content/practiceList.ts): every technique that
 * can be practised, by level and in solve order; rare below 1 puzzle in
 * 100, never hidden; a quiet ✓ after a few unaided uses, and no course
 * (nothing is "next"); the catalogue's other techniques apart, each with
 * its reason.
 */
import { describe, it, expect } from 'vitest';
import { practiceSections, unpractisable, isRare, LEARNED_AT, RARE_BELOW } from '../src/content/practiceList';
import { PRACTICE_TECHS, SOLVE_ORDER, ALL_TECHS, TECHS, LEVELS, NOT_PRACTISABLE } from '../src/engine/ratings';
import { share } from '../src/content/frequency';

describe('the practice list', () => {
  it('holds every practisable technique, the 61 of them, by level and in solve order within each', () => {
    const sections = practiceSections();
    const listed = sections.flatMap((s) => s.rows.map((r) => r.tech));
    expect(listed).toHaveLength(61);
    expect(new Set(listed)).toEqual(new Set(PRACTICE_TECHS));
    // the levels from Easy up, each once
    const levels = sections.map((s) => s.level);
    expect(levels).toEqual([...levels].sort((a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b)));
    expect(new Set(levels).size).toBe(levels.length);
    for (const { level, rows } of sections) {
      expect(rows.every((r) => r.level === level && TECHS[r.tech].level === level)).toBe(true);
      const order = rows.map((r) => SOLVE_ORDER.indexOf(r.tech));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
    expect(listed.slice(0, 3)).toEqual(['FULL_HOUSE', 'NAKED_SINGLE', 'HIDDEN_SINGLE']);
  });

  it('marks a technique rare when fewer than 1 puzzle in 100 needs it, and keeps it in the list', () => {
    const rows = practiceSections().flatMap((s) => s.rows);
    for (const r of rows) expect(r.rare).toBe(share(r.tech) < RARE_BELOW);
    expect(RARE_BELOW).toBe(0.01);
    // some of each, so the label is tested both ways
    expect(rows.filter((r) => r.rare).length).toBeGreaterThan(10);
    expect(rows.filter((r) => !r.rare).length).toBeGreaterThan(10);
    expect(isRare('NAKED_SINGLE')).toBe(false);
    expect(isRare('HIDDEN_QUADRUPLE')).toBe(true);
    expect(rows.map((r) => r.tech)).toContain('HIDDEN_QUADRUPLE');
  });

  it('a fresh player: nothing marked, nothing touched, and nothing is next', () => {
    const rows = practiceSections({}).flatMap((s) => s.rows);
    expect(rows.every((r) => !r.learned && r.unaided === 0 && r.hinted === 0)).toBe(true);
    // a row says what it is, not where a course stands
    expect(Object.keys(rows[0]).sort()).toEqual(['hinted', 'learned', 'level', 'rare', 'tech', 'unaided']);
  });

  it('a quiet ✓ after LEARNED_AT unaided uses; hints alone never earn it', () => {
    const stat = (unaided: number, hinted = 0) => ({ unaided, hinted, lastUsed: '' });
    const rows = practiceSections({
      NAKED_SINGLE: stat(40),
      HIDDEN_SINGLE: stat(LEARNED_AT),
      LOCKED_CANDIDATES_1: stat(LEARNED_AT - 1),
      X_WING: stat(0, 9)
    }).flatMap((s) => s.rows);
    const by = Object.fromEntries(rows.map((r) => [r.tech, r]));
    expect(by.NAKED_SINGLE.learned).toBe(true);
    expect(by.HIDDEN_SINGLE.learned).toBe(true);
    expect(by.LOCKED_CANDIDATES_1.learned).toBe(false);
    expect(by.X_WING).toMatchObject({ learned: false, unaided: 0, hinted: 9, level: TECHS.X_WING.level });
  });

  it('lists the 19 techniques that cannot be practised apart, each with its reason', () => {
    const list = unpractisable();
    expect(list).toHaveLength(19);
    expect(list.length + PRACTICE_TECHS.length).toBe(ALL_TECHS.length);
    expect(list.map((u) => u.tech)).toEqual(ALL_TECHS.filter((t) => !PRACTICE_TECHS.includes(t)));
    const kind = Object.fromEntries(list.map((u) => [u.tech, u.kind]));
    expect(kind).toMatchObject({
      BRUTE_FORCE: 'no-pattern',
      DIGIT_FORCING_CHAIN: 'no-pattern',
      PATTERN_OVERLAY: 'no-pattern',
      EXOCET: 'too-rare',
      X_CYCLES: 'not-practisable',
      TRIDAGON: 'not-practisable',
      SQUIRMBAG: 'redundant',
      DOUBLE_EXOCET: 'redundant',
      SK_LOOP: 'not-implemented',
      FORCING_CHAIN: 'not-implemented'
    });
    for (const u of list.filter((u) => u.kind === 'not-practisable')) expect(u.reason).toBe(NOT_PRACTISABLE[u.tech]);
  });
});
