/**
 * The figures of a player's history (src/progress/counts.ts;
 * docs/sudokui-rating-app.md, section 5): that figures counted under names
 * join the same in any order, that nothing is counted twice, and that a text
 * gives back exactly the figures it was made from, or none at all.
 */
import { describe, expect, it } from 'vitest';
import {
  bandsWith, baseName, bestsOf, beyond, countsOf, countsText, FIGURES, holds, isBase, isName, isNone, joinBests, joinNamed, larger, plus, readCounts, techsWith,
  type Bands, type Bests, type Counts, type Named, type Techs
} from '../src/progress/counts';
import { LEVELS, TECHS } from '../src/engine/ratings';

/** the same numbers in every run */
function dice(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const upTo = (n: number) => Math.floor(next() * n);
  return { next, upTo, of: <T>(list: readonly T[]): T => list[upTo(list.length)] };
}

const ALL = [...FIGURES];
/** counts as a device can have them: a level's timed games never without their time */
function someCounts(d: ReturnType<typeof dice>): Counts {
  const out: Counts = {};
  for (const level of LEVELS) {
    if (d.next() < 0.5) continue;
    const solved = 1 + d.upTo(4);
    const timed = d.upTo(solved + 1);
    out[`${level}.solved`] = solved;
    if (d.next() < 0.7) out[`${level}.alone`] = 1 + d.upTo(solved);
    if (timed) {
      out[`${level}.timed`] = timed;
      out[`${level}.ms`] = 1 + d.upTo(5) * 1000;
    }
    if (d.next() < 0.2) out[`${level}.before`] = 1 + d.upTo(9) * 500;
  }
  for (const tech of ['X_WING', 'NAKED_PAIR']) if (d.next() < 0.4) out[`${tech}.${d.of(['own', 'hint'])}`] = 1 + d.upTo(5);
  return out;
}
const NAMES = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb', 'cccccccccccc', 'ddddddddddddd'];
const someNames = (d: ReturnType<typeof dice>): Named => Object.fromEntries(NAMES.filter(() => d.next() < 0.6).map((name) => [name, someCounts(d)]));
/** without the figures that are nothing, which say the same as none */
const plain = (counts: Counts) => Object.fromEntries(Object.entries(counts).filter(([, n]) => n));
const plainNames = (all: Named) => Object.fromEntries(Object.entries(all).map(([name, counts]) => [name, plain(counts)]));

const band = (solves: number, unassisted: number, timed: [number, number, number] | null, before: [number, number] = [0, 0]) => ({
  solves,
  unassisted,
  bestMs: before[0],
  totalMs: before[1],
  ...(timed ? { timed: { solves: timed[0], bestMs: timed[1], totalMs: timed[2] } } : {})
});

describe('figures put together', () => {
  it('names join the same in any order and any grouping, and a second time changes nothing', () => {
    const d = dice(1);
    for (let i = 0; i < 400; i++) {
      const [a, b, c] = [someNames(d), someNames(d), someNames(d)];
      const all = plainNames(joinNamed(joinNamed(a, b), c));
      expect(plainNames(joinNamed(a, joinNamed(b, c)))).toEqual(all);
      expect(plainNames(joinNamed(joinNamed(c, b), a))).toEqual(all);
      expect(plainNames(joinNamed(joinNamed(b, a), joinNamed(c, a)))).toEqual(all);
      expect(plainNames(joinNamed(joinNamed(joinNamed(a, b), c), b))).toEqual(all);
    }
  });

  it('of two versions of one name the later is the larger, whichever comes first', () => {
    const early = { 'Hard.solved': 3, 'Hard.timed': 3, 'Hard.ms': 900, 'X_WING.own': 2 };
    const late = plus([early, { 'Hard.solved': 1, 'Hard.timed': 1, 'Hard.ms': 100, 'X_WING.hint': 1 }]);
    expect(larger(early, late)).toEqual(late);
    expect(larger(late, early)).toEqual(late);
    expect(holds(late, early)).toBe(true);
    expect(holds(early, late)).toBe(false);
  });

  it('a level’s timed games and their time stay together, so their average is one that was', () => {
    // three slow games on one phone, four quick ones on its copy
    const [slow, quick] = [{ 'Easy.timed': 3, 'Easy.ms': 3000 }, { 'Easy.timed': 4, 'Easy.ms': 400 }];
    expect(larger(slow, quick)).toEqual(quick);
    expect(larger(quick, slow)).toEqual(quick);
    // as many of both: the longer time, from either side
    expect(larger({ 'Easy.timed': 3, 'Easy.ms': 10 }, { 'Easy.timed': 3, 'Easy.ms': 20 })).toEqual({ 'Easy.timed': 3, 'Easy.ms': 20 });
  });

  it('what is beyond a start put to it again is what there was', () => {
    const d = dice(2);
    for (let i = 0; i < 300; i++) {
      const [start, more] = [someCounts(d), someCounts(d)];
      const total = plus([start, more]);
      expect(beyond(total, start)).toEqual(more);
      expect(plus([start, beyond(total, start)])).toEqual(total);
      expect(holds(total, start) && holds(total, more)).toBe(true);
      expect(beyond(start, total)).toEqual({});
    }
    expect(isNone({})).toBe(true);
    expect(isNone({ 'Easy.solved': 0 })).toBe(true);
    expect(isNone({ 'Easy.solved': 1 })).toBe(false);
  });

  it('touches nothing it is given', () => {
    const d = dice(3);
    const [a, b] = [someNames(d), someNames(d)];
    const was = JSON.stringify([a, b]);
    joinNamed(a, b);
    plus(Object.values(a));
    for (const name of NAMES) if (a[name] && b[name]) larger(a[name], b[name]);
    expect(JSON.stringify([a, b])).toBe(was);
  });
});

describe('a record as figures, and figures as a record', () => {
  const bands: Bands = {
    Easy: band(3, 2, [2, 90_000, 200_000]),
    Medium: band(7, 7, null, [60_000, 700_000]),
    Extreme: band(9, 1, [4, 500_000, 4_000_000], [300_000, 6_000_000])
  };
  const techs: Techs = { X_WING: { unaided: 3, hinted: 1, lastUsed: '2026-12-01' }, NAKED_PAIR: { unaided: 0, hinted: 2, lastUsed: '2026-12-02' } };

  it('says every figure of the record once', () => {
    expect(countsOf({ bands, techs })).toEqual({
      'Easy.solved': 3, 'Easy.alone': 2, 'Easy.timed': 2, 'Easy.ms': 200_000,
      'Medium.solved': 7, 'Medium.alone': 7, 'Medium.before': 700_000,
      'Extreme.solved': 9, 'Extreme.alone': 1, 'Extreme.timed': 4, 'Extreme.ms': 4_000_000, 'Extreme.before': 6_000_000,
      'X_WING.own': 3, 'X_WING.hint': 1, 'NAKED_PAIR.hint': 2
    });
    expect(countsOf({ bands: {}, techs: {} })).toEqual({});
  });

  it('put to an empty record they come to the record they were made from', () => {
    const [more, bests] = [countsOf({ bands, techs }), bestsOf(bands)];
    expect(bandsWith({}, more, bests)).toEqual(bands);
    expect(techsWith({}, more)).toEqual({ X_WING: { unaided: 3, hinted: 1, lastUsed: '' }, NAKED_PAIR: { unaided: 0, hinted: 2, lastUsed: '' } });
    // and a record brought up to its own figures is left as it stands
    expect(bandsWith(bands, more, bests)).toEqual(bands);
    expect(techsWith(techs, more)).toEqual(techs);
  });

  it('the best of two times is the faster, and none is never faster than one', () => {
    const [a, b]: Bests[] = [{ Easy: [500, 0], Hard: [0, 900] }, { Easy: [400, 300], Medium: [1, 0], Hard: [700, 1000] }];
    const both = { Easy: [400, 300], Medium: [1, 0], Hard: [700, 900] };
    expect(joinBests(a, b)).toEqual(both);
    expect(joinBests(b, a)).toEqual(both);
    expect(joinBests(joinBests(a, b), b)).toEqual(both);
    expect(bandsWith({ Easy: band(1, 1, [1, 450, 450]) }, countsOf({ bands: { Easy: band(1, 1, [1, 450, 450]) }, techs: {} }), { Easy: [400, 0] }).Easy).toMatchObject({ solves: 1, bestMs: 0, timed: { solves: 1, bestMs: 400, totalMs: 450 } });
  });
});

describe('figures as text', () => {
  it('come back exactly as they were, and always in one order', () => {
    const d = dice(4);
    for (let i = 0; i < 300; i++) {
      const counts = Object.fromEntries(ALL.filter(() => d.next() < 0.1).map((key) => [key, 1 + d.upTo(10 ** (1 + d.upTo(13)) - 1)]));
      const text = countsText(counts);
      expect(readCounts(text)).toEqual(counts);
      const turned = Object.fromEntries(Object.entries(counts).reverse());
      expect(countsText(turned)).toBe(text);
    }
    expect(countsText({ 'Easy.solved': 0 })).toBe('');
    expect(readCounts('')).toEqual({});
    expect(readCounts('  Easy.solved=2   Hard.solved=1 ')).toEqual({ 'Easy.solved': 2, 'Hard.solved': 1 });
  });

  it('a figure this version does not know is passed over, also one named like a part of every object', () => {
    expect(readCounts('Fiendish.solved=3 Easy.solved=2 Easy.streak=9 NEW_TECH.own=1')).toEqual({ 'Easy.solved': 2 });
    expect(readCounts('constructor.own=1 __proto__.own=1 toString.hint=2 hasOwnProperty.solved=1')).toEqual({});
    expect(readCounts('Easy.solved=0')).toEqual({});
    // a figure that a number cannot hold as it stands would come out as another
    expect(readCounts(`Easy.solved=${Number.MAX_SAFE_INTEGER}`)).toEqual({ 'Easy.solved': Number.MAX_SAFE_INTEGER });
    expect(readCounts('Easy.solved=9999999999999999')).toBeNull();
    expect(({} as Record<string, unknown>).own).toBeUndefined();
  });

  it.each([
    ['a figure below nothing', 'Easy.solved=-1'],
    ['a part of one', 'Easy.solved=1.5'],
    ['one with a power', 'Easy.solved=1e5'],
    ['more digits than a number holds', 'Easy.solved=99999999999999999999'],
    ['no number', 'Easy.solved='],
    ['a word', 'Easy.solved=many'],
    ['one that is not one', 'Easy.solved=NaN'],
    ['no figure', '=3'],
    ['a level alone', 'Easy=3'],
    ['two dots', 'Easy.solved.x=3'],
    ['one right and one wrong', 'Easy.solved=3 Hard.solved=x'],
    ['another line', 'Easy.solved=3\nHard.solved=2'],
    ['digits of another script', 'Easy.solved=٣']
  ])('says nothing at all with %s in it', (_, text) => {
    expect(readCounts(text)).toBeNull();
  });

  it('and what is no text says nothing', () => {
    for (const value of [undefined, null, 3, true, {}, [], ['Easy.solved=1']]) expect(readCounts(value)).toBeNull();
  });
});

describe('the name of what was there before names', () => {
  const now = { 'Easy.solved': 3, 'Easy.timed': 3, 'Easy.ms': 600 };

  it('is a name of its own kind, the same for the same figures in any order', () => {
    const d = dice(5);
    const names = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const counts = { 'Easy.solved': 1 + i, 'Easy.ms': d.upTo(1e9) };
      const name = baseName(counts, {});
      expect(isName(name) && isBase(name)).toBe(true);
      expect(baseName(Object.fromEntries(Object.entries(counts).reverse()), {})).toBe(name);
      names.add(name);
    }
    expect(names.size).toBe(2000);
    expect(isBase('abcdefghijkl')).toBe(false);
    for (const bad of ['', 'abc', 'ABCDEFGHIJKL', 'abcdefghijk-', '__proto__', 'constructor', 'abcdefghijklmn', 'abcdefghijkl\n']) expect(isName(bad), bad).toBe(false);
  });

  it('goes by the times from before 2.0.0 alone where there are any, as they have stood still since', () => {
    const old = { ...now, 'Easy.before': 5000 };
    const later = { ...old, 'Easy.solved': 9, 'Hard.solved': 1, 'X_WING.own': 4 };
    const bests: Bests = { Easy: [100, 400] };
    expect(baseName(later, { Easy: [50, 400], Hard: [1, 0] })).toBe(baseName(old, bests));
    expect(baseName(old, { Easy: [100, 399] })).not.toBe(baseName(old, bests));
    // and by every figure where there are none
    expect(baseName({ ...now, 'X_WING.own': 1 }, {})).not.toBe(baseName(now, {}));
  });

  it('every technique has its two figures, and every level its five', () => {
    expect(FIGURES.size).toBe(LEVELS.length * 5 + Object.keys(TECHS).length * 2);
  });
});
