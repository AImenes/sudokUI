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
import { SCAN_TECHS } from '../src/engine/humanSolver';
import { techStatus } from '../src/content/categories';
import { share, frequencyParts } from '../src/content/frequency';

describe('the practice list', () => {
  it('holds every practisable technique, the 62 of them, by level and in solve order within each', () => {
    const sections = practiceSections();
    const listed = sections.flatMap((s) => s.rows.map((r) => r.tech));
    expect(listed).toHaveLength(62);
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

  it('marks a technique rare when used in fewer than 1 puzzle in 100, and keeps it in the list', () => {
    const rows = practiceSections().flatMap((s) => s.rows);
    // rare by the figure the row shows: "1 in N" with N over 100, or none met
    for (const r of rows) {
      const p = frequencyParts(r.tech)!;
      expect(r.rare, r.tech).toBe((p.kind === 'count' && p.count / p.sample < RARE_BELOW) || (p.kind === 'oneIn' && p.n > 100));
      // and that is the share's own line, but for a share that rounds to 1 in 100
      if (!(p.kind === 'oneIn' && p.n === 100)) expect(r.rare, r.tech).toBe(share(r.tech) < RARE_BELOW);
    }
    expect(RARE_BELOW).toBe(0.01);
    // some of each, so the label is tested both ways
    expect(rows.filter((r) => r.rare).length).toBeGreaterThan(10);
    expect(rows.filter((r) => !r.rare).length).toBeGreaterThan(10);
    expect(isRare('NAKED_SINGLE')).toBe(false);
    expect(isRare('HIDDEN_QUADRUPLE')).toBe(true);
    expect(rows.map((r) => r.tech)).toContain('HIDDEN_QUADRUPLE');
  });

  it('never says "1 in 100 puzzles" and "rare" at once: a share just under 1% that rounds to 1 in 100 is not rare', () => {
    const f = (count: number) => ({ sample: 100_000, counts: { UNIQUENESS_4: count } });
    const at = (count: number) => [frequencyParts('UNIQUENESS_4', f(count)), isRare('UNIQUENESS_4', f(count))];
    // 1 in 100, 1 in 101 and 1 in 104.9 all show as 1 in 100, none rare
    expect(at(1000)).toEqual([{ kind: 'oneIn', n: 100 }, false]);
    expect(at(988)).toEqual([{ kind: 'oneIn', n: 100 }, false]);
    expect(at(954)).toEqual([{ kind: 'oneIn', n: 100 }, false]);
    // 1 in 105.3 shows as 1 in 110: rare
    expect(at(950)).toEqual([{ kind: 'oneIn', n: 110 }, true]);
    // 1 in 99 and 1 in 10 are not; none in the sample is
    expect(at(1010)).toEqual([{ kind: 'oneIn', n: 99 }, false]);
    expect(at(10_000)).toEqual([{ kind: 'share', percent: 10 }, false]);
    expect(at(0)).toEqual([{ kind: 'count', sample: 100_000, count: 0 }, true]);
    expect(at(1)).toEqual([{ kind: 'count', sample: 100_000, count: 1 }, true]);
    expect(isRare('SK_LOOP')).toBe(false);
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

  it('lists the 20 techniques that cannot be practised apart, each with its reason', () => {
    const list = unpractisable();
    expect(list).toHaveLength(20);
    expect(list.length + PRACTICE_TECHS.length).toBe(ALL_TECHS.length);
    expect(list.map((u) => u.tech)).toEqual(ALL_TECHS.filter((t) => !PRACTICE_TECHS.includes(t)));
    const kind = Object.fromEntries(list.map((u) => [u.tech, u.kind]));
    expect(kind).toEqual({
      BRUTE_FORCE: 'fallback',
      DIGIT_FORCING_CHAIN: 'forcing',
      NISHIO_FORCING_CHAIN: 'forcing',
      CELL_FORCING_CHAIN: 'forcing',
      UNIT_FORCING_CHAIN: 'forcing',
      FORCING_NET: 'forcing',
      PATTERN_OVERLAY: 'overlay',
      EXOCET: 'rare',
      X_CYCLES: 'no-puzzles',
      TRIDAGON: 'no-puzzles',
      FRANKEN_X_WING: 'no-puzzles',
      FRANKEN_SWORDFISH: 'no-puzzles',
      FINNED_FRANKEN_X_WING: 'no-puzzles',
      SQUIRMBAG: 'disabled',
      WHALE: 'disabled',
      LEVIATHAN: 'disabled',
      DOUBLE_EXOCET: 'disabled',
      SK_LOOP: 'guide-only',
      TWINNED_XY_CHAIN: 'guide-only',
      FORCING_CHAIN: 'family'
    });
    for (const tech of ALL_TECHS) {
      expect(techStatus(tech) === null, tech).toBe(PRACTICE_TECHS.includes(tech));
      expect(kind[tech] === 'no-puzzles', tech).toBe(!!NOT_PRACTISABLE[tech]);
      expect(kind[tech] === 'disabled', tech).toBe(!TECHS[tech].enabled);
    }
  });

  it('offers Scan for each enabled finder, including techniques without practice puzzles', () => {
    expect(SCAN_TECHS).toEqual(SOLVE_ORDER.filter((tech) => tech !== 'BRUTE_FORCE'));
    expect(SCAN_TECHS).toHaveLength(74);
    for (const tech of PRACTICE_TECHS) expect(SCAN_TECHS, tech).toContain(tech);
  });
});
