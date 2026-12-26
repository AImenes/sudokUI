/**
 * The file of a player's history (src/progress/copy.ts;
 * docs/sudokui-rating-app.md, section 5): what is written comes back exactly,
 * and whatever a file holds, it is taken whole or not at all, with one word
 * for why, and never stops the page. Passed over are only the things the
 * module names: a day still to come, a level, an S puzzle or a figure of a
 * later version, and the parts another version of the engine worked out.
 */
import { describe, expect, it } from 'vitest';
import { copyText, dayOfNo, doorKey, doorNo, readCopy, type Copy } from '../src/progress/copy';
import { adventNo } from '../src/content/advent';
import dailies from '../src/content/dailies.json';
import { dailyNumber } from '../src/content/dailies';
import { LEVELS } from '../src/engine/ratings';
import { joinLines, type Line } from '../src/personalRating/history';
import { TITLE_FROM } from '../src/personalRating/titles';
import { VERSION } from '../src/sudokuiRating/parameters';

const TODAY = '2026-12-10';
const PUZZLES = dailies.map(({ puzzle }) => puzzle.replaceAll('.', '0'));
const open = (puzzle: string) => puzzle.split('0').length - 1;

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
  return { next, upTo, of: <T>(list: readonly T[]): T => list[upTo(list.length)], word: (n: number) => Array.from({ length: n }, () => upTo(36).toString(36)).join('') };
}
type Dice = ReturnType<typeof dice>;

const lineOf = (d: Dice, puzzle: string, no: number): Line => ({
  id: d.word(12),
  puzzle,
  day: `2026-1${d.upTo(2)}-0${1 + d.upTo(9)}`,
  no,
  ...(d.next() < 0.5
    ? { alone: true }
    : { alone: false, ...(d.next() < 0.9 ? { help: { digits: d.upTo(9), simple: d.upTo(5), hard: d.upTo(5), marks: d.next() < 0.5, checks: d.upTo(4), shown: d.next() < 0.5 } } : {}) }),
  ...(d.next() < 0.8 ? { parts: { open: open(puzzle), digits: d.upTo(90), simple: d.upTo(90), simpleRounds: d.upTo(9), hard: d.upTo(900), hardRounds: d.upTo(9) } } : d.next() < 0.5 ? { parts: null } : {})
});

/** a history with something of every kind in it, another for every seed */
function someCopy(seed: number, lines = 12): Copy {
  const d = dice(seed);
  const at = d.upTo(PUZZLES.length);
  const puzzle = (i: number) => PUZZLES[(at + i) % PUZZLES.length];
  return {
    engine: VERSION,
    title: d.of([null, 0, 3, TITLE_FROM.length - 1]),
    lines: Array.from({ length: lines }, (_, i) => lineOf(d, puzzle(i), i + 1)),
    notes: Object.fromEntries(
      Array.from({ length: 3 }, (_, i) => [
        puzzle(lines + i),
        {
          digits: d.upTo(9), simple: d.upTo(5), hard: d.upTo(5), marks: d.next() < 0.5, checks: d.upTo(4), shown: d.next() < 0.5,
          ...(d.next() < 0.3 ? { noCredit: true as const } : {}),
          seen: (i ? { 'X_WING -123 -456': 2, 'LOCKED_CANDIDATES_1 -809': 1, 'NAKED_SINGLE +11': 2 } : {}) as Copy['notes'][string]['seen']
        }
      ])
    ),
    counts: { [d.word(12)]: { 'Easy.solved': 1 + d.upTo(50), 'Easy.ms': 1 + d.upTo(1e9), 'X_WING.own': 1 + d.upTo(9) }, [d.word(13)]: { 'Hard.solved': 40, 'Hard.before': 4_000_000 } },
    bests: { Easy: [d.upTo(1e6), 0], Extreme: [0, 9_999_999_999] },
    s: { 's1-Easy-1': 61_000, 's1-Extreme-50': null, 's1-Hard-7': 0 },
    days: ['2026-10-01', '2026-10-07', '2026-12-09', '2026-12-10'],
    doors: ['2025-24', '2026-1', '2026-10'],
    helpedDays: [1, dailyNumber(TODAY)!, adventNo(2026, 4)]
  };
}
const FULL = someCopy(7);
const TEXT = copyText(FULL, TODAY);

/** the file with something in it changed, as an editor or a later version would leave it */
const changed = (change: (file: any) => void, from = FULL): string => {
  const file = JSON.parse(copyText(from, TODAY));
  change(file);
  return JSON.stringify(file);
};
const read = (text: string) => readCopy(text, TODAY);
const readChanged = (change: (file: any) => void, from?: Copy) => read(changed(change, from));

describe('a file that is whole', () => {
  it('gives back exactly what was written, whatever it was', () => {
    for (let seed = 0; seed < 60; seed++) {
      const copy = someCopy(seed);
      const back = read(copyText(copy, TODAY));
      expect(back).toEqual(copy);
      expect(copyText(back as Copy, TODAY)).toBe(copyText(copy, TODAY));
    }
  });

  it('also with nothing in it', () => {
    const none: Copy = { engine: VERSION, title: null, lines: [], notes: {}, counts: {}, bests: {}, s: {}, days: [], doors: [], helpedDays: [] };
    expect(read(copyText(none, TODAY))).toEqual(none);
  });

  it('reads by eye: its kind first, and a line for each thing', () => {
    expect(TEXT.split('\n').slice(0, 3)).toEqual(['{', ' "kind": "sudokUI history",', ' "format": 1,']);
    expect(TEXT.endsWith('}\n')).toBe(true);
    expect(TEXT.split('\n').length).toBeGreaterThan(FULL.lines.length + 20);
  });

  it('keeps the last Check of a board to itself: that is of this device alone', () => {
    const [form] = PUZZLES;
    const note = { digits: 0, simple: 0, hard: 0, marks: false, checks: 1, shown: false, seen: { check: 'zk3f9a', 'NAKED_PAIR -12': 1 as const } };
    const text = copyText({ ...FULL, lines: [], notes: { [form]: note } }, TODAY);
    expect(text).not.toContain('zk3f9a');
    expect((read(text) as Copy).notes[form]).toEqual({ ...note, seen: { 'NAKED_PAIR -12': 1 } });
  });

  it('is read the same with other spaces, other line ends and its parts in another order', () => {
    const file = JSON.parse(TEXT);
    const turned = JSON.stringify(Object.fromEntries(Object.entries(file).reverse()));
    expect(read(turned)).toEqual(FULL);
    expect(read(TEXT.replaceAll('\n', '\r\n'))).toEqual(FULL);
    expect(read(` \n${TEXT}\n\n`)).toEqual(FULL);
  });
});

describe('a file that is something else, or newer, or damaged', () => {
  it.each([
    ['nothing', ''],
    ['a word', 'hello'],
    ['null', 'null'],
    ['a number', '3'],
    ['a list', '[]'],
    ['a list of itself', `[${TEXT}]`],
    ['the name alone', '"sudokUI history"'],
    ['an object', '{}'],
    ['another kind', '{"kind":"sudokUI pools","format":1}'],
    ['a kind that is no word', '{"kind":["sudokUI history"],"format":1}'],
    ['a kind on what every object comes from', '{"__proto__":{"kind":"sudokUI history","format":1}}'],
    ['a page', '<!doctype html><title>sudokUI</title>'],
    ['a million brackets', '['.repeat(1_000_000)]
  ])('%s is something else', (_, text) => {
    expect(read(text)).toBe('other');
  });

  it('a later format is newer, and is not looked into', () => {
    for (const format of [2, 1.5, 99, 1e300]) expect(readChanged((f) => (f.format = format))).toBe('newer');
    expect(read('{"kind":"sudokUI history","format":2}')).toBe('newer');
  });

  it('a format that is none is damage', () => {
    for (const format of [0, -1, 0.5, '1', '2', null, [2], {}, true]) expect(readChanged((f) => (f.format = format)), String(format)).toBe('damaged');
    expect(readChanged((f) => delete f.format)).toBe('damaged');
  });

  it('cut off anywhere, it is damaged once its kind can be read, and something else before', () => {
    const named = TEXT.indexOf('"sudokUI history"') + '"sudokUI history"'.length;
    const whole = TEXT.lastIndexOf('}') + 1;
    for (let at = 0; at < whole; at += at < 200 || at > whole - 200 ? 1 : 37) expect(read(TEXT.slice(0, at)), `cut at ${at}`).toBe(at < named ? 'other' : 'damaged');
    expect(read(TEXT.slice(0, whole))).toEqual(FULL);
  });

  const PARTS = ['engine', 'title', 'finished', 'helped', 'counts', 'bests', 's', 'daily', 'doors', 'helpedDaily'] as const;
  it('without one of its parts it is damaged', () => {
    for (const part of PARTS) expect(readChanged((f) => delete f[part]), part).toBe('damaged');
    // (the date and the address are for the eye alone)
    expect(readChanged((f) => (delete f.made, delete f.app))).toEqual(FULL);
  });

  it('with something of another kind in the place of a part it is damaged', () => {
    const strange = [undefined, null, true, -1, 1.5, 1e21, 'length', '', [], [null], [[]], [{}], {}, { length: 3 }, { a: 1 }, { __proto__: null }];
    const right: Record<(typeof PARTS)[number], (v: any) => boolean> = {
      engine: (v) => typeof v === 'string',
      title: (v) => v === null,
      finished: (v) => Array.isArray(v) && !v.length,
      helped: (v) => Array.isArray(v) && !v.length,
      counts: (v) => Array.isArray(v) && !v.length,
      bests: (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length,
      s: (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length,
      daily: (v) => Array.isArray(v) && !v.length,
      doors: (v) => Array.isArray(v) && !v.length,
      helpedDaily: (v) => Array.isArray(v) && !v.length
    };
    for (const part of PARTS)
      for (const value of strange) {
        const got = readChanged((f) => (f[part] = value));
        if (right[part](value)) expect(got, `${part}: ${JSON.stringify(value)}`).not.toBeTypeOf('string');
        else expect(got, `${part}: ${JSON.stringify(value)}`).toBe('damaged');
      }
  });

  it('with one thing in a list that is nothing it is damaged: whole or not at all', () => {
    for (const part of ['finished', 'helped', 'counts', 'daily', 'doors', 'helpedDaily'])
      for (const value of [null, true, -1, 0, 1.5, 1e6, '', ' ', 'x', 'length', '__proto__', [], {}, '2026-02-30', '0 '.repeat(50)])
        expect(readChanged((f) => f[part].push(value)), `${part}: ${JSON.stringify(value)}`).toBe('damaged');
  });

  it('a title is a place among the titles, and no name of anything else', () => {
    TITLE_FROM.forEach((_, title) => expect(readChanged((f) => (f.title = title))).toMatchObject({ title }));
    for (const title of ['length', 'map', '0', '3', -1, TITLE_FROM.length, 0.5, true, false, [], [0], {}]) expect(readChanged((f) => (f.title = title)), JSON.stringify(title)).toBe('damaged');
  });

  it('numbers below nothing, broken or beyond all measure', () => {
    for (const bad of [-1, 0.5, 1e16, 1e300, '5', null, [5], true])
      expect([readChanged((f) => (f.bests.Easy = [bad, 0])), readChanged((f) => (f.bests.Easy = [0, bad]))], `best ${JSON.stringify(bad)}`).toEqual(['damaged', 'damaged']);
    for (const bad of [[], [1], [1, 2, 3], {}, 5, 'x', null]) expect(readChanged((f) => (f.bests.Easy = bad)), `bests ${JSON.stringify(bad)}`).toBe('damaged');
    for (const bad of [-1, 0.5, 1e16, '5', [], {}, true]) expect(readChanged((f) => (f.s['s1-Easy-1'] = bad)), `S ${JSON.stringify(bad)}`).toBe('damaged');
    for (const bad of ['Easy.solved=-1', 'Easy.solved=1e5', 'Easy.solved=1.5', 'Easy.solved=99999999999999999999', 'Easy.solved', 'Easy.solved=NaN', 'Easy.solved=Infinity'])
      expect(readChanged((f) => (f.counts[0] = `abcdefghijkl ${bad}`)), bad).toBe('damaged');
    // JSON has no word for them, so a file with one is no JSON
    expect(read(TEXT.replace('"title": ', '"title": NaN, "x": '))).toBe('damaged');
  });

  it('days that are none', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '2026-00-10', '26-1-1', '2026-1-1', '2026-10-7', '2026/10/07', ' 2026-10-07', '2026-10-07T10:00', '0000-01-01', 'yesterday', 20261007])
      expect(readChanged((f) => f.daily.push(bad)), String(bad)).toBe('damaged');
    for (const bad of ['2026-0', '2026-25', '2026-', '1999-5', '3000-5', '20260-5', '2026-005', '2026-5 ', 302605]) expect(readChanged((f) => f.doors.push(bad)), String(bad)).toBe('damaged');
  });

  it('names that are none, and counts without one', () => {
    for (const bad of ['', 'Easy.solved=3', 'short Easy.solved=3', 'ABCDEFGHIJKL Easy.solved=3', 'abcdefghijklmn Easy.solved=3', '__proto__ Easy.solved=3', 'constructor Easy.solved=3', ' abcdefghijkl Easy.solved=3'])
      expect(readChanged((f) => f.counts.push(bad)), bad).toBe('damaged');
    expect(readChanged((f) => f.counts.push('abcdefghijkl'))).toMatchObject({ counts: { abcdefghijkl: {} } });
  });

  it('lines and notes with one thing wrong in them', () => {
    const [line] = TEXT.match(/(?<=\n {2}")[a-z0-9]{12} [a-z1-9]+ 2026[^"]*/)!;
    const [id, form, day, no, how, work] = line.split(' ');
    const wrong = [
      ['x', form, day, no, how, work],
      ['__proto__', form, day, no, how, work],
      [id, form.replace(/[a-z]/, ''), day, no, how, work],
      [id, form.replace(/[1-9]/, 'a'), day, no, how, work],
      [id, form, '2026-02-31', no, how, work],
      [id, form, day, '0', how, work],
      [id, form, day, '-1', how, work],
      [id, form, day, '1000000000', how, work],
      [id, form, day, no, 'someone', work],
      [id, form, day, no, '1.2.3.4.5.6', work],
      [id, form, day, no, how, '1.2.3.4.5.6'],
      [id, form, day, no, how, '1.2.3'],
      [id, form, day, no, how, work, 'more'],
      [id, form, day, no, how]
    ];
    expect(readChanged((f) => (f.finished = [[id, form, day, no, how, work].join(' ')]))).toMatchObject({ lines: [{ id }] });
    for (const parts of wrong) expect(readChanged((f) => (f.finished = [parts.join(' ')])), parts.join(' ')).toBe('damaged');

    const note = `${PUZZLES[0]} 1 2 3 0 1 0 0`;
    expect(readChanged((f) => (f.helped = [`${note} | 2 X_WING -123`]))).toMatchObject({ notes: { [PUZZLES[0]]: { digits: 1, seen: { 'X_WING -123': 2 } } } });
    for (const bad of [note.slice(1), `${note} 1`, note.replace(' 0 1 0 0', ' 2 1 0 0'), note.replace(' 1 2 3', ' -1 2 3'), note.replace(' 1 2 3', ' 1234567 2 3'), `${note} |`, `${note} | `, `${note} | 3 X_WING`, `${note} | 2 check`, `${note} | 2 __proto__`, `${note} | 2 X_WING -1234`, `${note} | 2 constructor`])
      expect(readChanged((f) => (f.helped = [bad])), bad.slice(80)).toBe('damaged');
  });

  it('keys that every object has are no keys of the record, and change nothing for anybody else', () => {
    for (const part of ['bests', 's'])
      for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty'])
        expect(read(TEXT.replace(`"${part}": {`, `"${part}": {"${key}": [1, 2],`)), `${part}.${key}`).toBe('damaged');
    // Computed keys make __proto__ an ordinary own property in the file.
    const extra = (fields: Record<string, unknown>) => read(JSON.stringify({ ...fields, ...JSON.parse(TEXT) }));
    expect(extra({ ['__proto__']: { finished: 3, polluted: 1 } })).toEqual(FULL);
    expect(extra({ constructor: 3, hasOwnProperty: 1 })).toEqual(FULL);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('two versions of one name are never added up, and a line or a day that stands twice counts once', () => {
    const twice = readChanged((f) => {
      f.counts = ['abcdefghijkl Easy.solved=3', 'abcdefghijkl Easy.solved=2'];
      f.finished.push(...f.finished);
      f.daily.push(...f.daily);
      f.doors.push(...f.doors);
      f.helpedDaily.push(...f.helpedDaily);
    }) as Copy;
    expect(twice.counts.abcdefghijkl['Easy.solved']).toBeLessThanOrEqual(3);
    expect(joinLines(twice.lines)).toHaveLength(FULL.lines.length);
    expect(twice).toMatchObject({ days: FULL.days, doors: FULL.doors, helpedDays: FULL.helpedDays });
  });

  it('a door is one door, however its number is written', () => {
    const got = readChanged((f) => (f.doors = ['2026-5', '2026-05']));
    // one of the two, or no copy at all
    expect(typeof got === 'string' ? got : got.doors).toEqual(typeof got === 'string' ? 'damaged' : ['2026-5']);
  });
});

describe('what is passed over', () => {
  it('a day still to come, but not the one after today: that one is today already further east', () => {
    const later = readChanged((f) => {
      f.daily.push('2026-12-11', '2026-12-12', '2031-01-01', '9999-12-31');
      f.doors.push('2026-11', '2026-12', '2030-1');
      f.helpedDaily.push(dailyNumber('2026-12-11'), dailyNumber('2026-12-12'), adventNo(2026, 11), adventNo(2026, 24), 99_999, 100_000, 100_001, 999_999);
    }) as Copy;
    expect(later.days).toEqual([...FULL.days, '2026-12-11']);
    expect([...later.doors].sort()).toEqual([...FULL.doors, '2026-11'].sort());
    expect(later.helpedDays).toEqual([...FULL.helpedDays, dailyNumber('2026-12-11'), adventNo(2026, 11)]);
  });

  it('over the end of a month and a year', () => {
    const file = changed((f) => (f.daily = ['2026-12-31', '2027-01-01', '2027-01-02']));
    expect(readCopy(file, '2026-12-31')).toMatchObject({ days: ['2026-12-31', '2027-01-01'] });
    expect(readCopy(file, '2026-12-30')).toMatchObject({ days: ['2026-12-31'] });
  });

  it('but a line keeps its day, also one from a clock that was wrong: a new line comes after it (nextPlace)', () => {
    const [first] = FULL.lines;
    expect(read(copyText({ ...FULL, lines: [{ ...first, day: '2031-01-01' }] }, TODAY))).toMatchObject({ lines: [{ day: '2031-01-01' }] });
  });

  it('a level, an S puzzle and a figure of a later version, whatever they say', () => {
    const later = readChanged((f) => {
      f.counts = f.counts.map((one: string) => `${one} Fiendish.solved=4 Easy.streak=2 NEW_TECH.own=1`);
      Object.assign(f.bests, { Fiendish: [1, 2], Devilish: { best: 'of another shape' } });
      Object.assign(f.s, { 's1-Fiendish-1': 5, 's2-Easy-1': 7, 's1-Easy-51': { ms: 1 }, 's1-Easy-0': 3 });
      f.streaks = [1, 2, 3];
    });
    expect(later).toEqual(FULL);
    // a key no version would have is damage all the same
    for (const key of ['easy', 'EASY', 'Easy ', '1', '']) expect(readChanged((f) => (f.bests[key] = [1, 2])), key).toBe('damaged');
    for (const key of ['s1-easy-1', 's1-Easy-', 'x', 's1-Easy-1000']) expect(readChanged((f) => (f.s[key] = 1)), key).toBe('damaged');
  });

  it('the parts another version of the engine worked out, in whatever shape it had them', () => {
    const bare = FULL.lines.map(({ parts: _, ...line }) => line);
    const from = (work: (line: string) => string) => readChanged((f) => Object.assign(f, { engine: 'another', finished: f.finished.map(work) }));
    expect(from((line) => line)).toEqual({ ...FULL, engine: 'another', lines: bare });
    expect(from((line) => line.replace(/ [^ ]*$/, ' 1.2.3.4.5.6.7.8'))).toEqual({ ...FULL, engine: 'another', lines: bare });
    expect(from((line) => line.replace(/ [^ ]*$/, ' {"split":"another-way"}'))).toMatchObject({ lines: bare });
    // the rest of the line is held to the same rules
    expect(from((line) => line.replace(/ \d+ /, ' none '))).toBe('damaged');
    expect(readChanged((f) => Object.assign(f, { engine: 'another', finished: [null] }))).toBe('damaged');
  });
});

describe('doors and days by their numbers', () => {
  it('a door’s key and number lead to each other, and to its day', () => {
    for (const year of [2025, 2026, 2100, 2999]) for (const door of [1, 9, 10, 24]) {
      const no = doorNo(doorKey({ year, door }))!;
      expect(no).toBe(adventNo(year, door));
      expect(dayOfNo(no)).toBe(`${year}-12-${String(door).padStart(2, '0')}`);
    }
    for (const bad of ['', '2026', '2026-0', '2026-25', '1999-1', '2026-1-1', 'length', '-5']) expect(doorNo(bad), bad).toBeNull();
    expect(dayOfNo(dailyNumber(TODAY)!)).toBe(TODAY);
  });
});

describe('any file at all', () => {
  it('a letter changed, lost or put in, two thousand times: never a throw, and what is taken is a whole history', () => {
    const d = dice(11);
    const small = copyText({ ...someCopy(3, 3), helpedDays: [4] }, TODAY);
    const letters = '0123456789abzAZ"{}[],:.-+ \\\n\u0000\u2028é';
    const got = { other: 0, newer: 0, damaged: 0, taken: 0 };
    for (let i = 0; i < 2000; i++) {
      let text = small;
      for (let n = 1 + d.upTo(3); n; n--) {
        const at = d.upTo(text.length);
        text = text.slice(0, at) + d.of(['', d.of([...letters]), d.of([...letters]) + text[at]]) + text.slice(at + 1);
      }
      const copy = read(text);
      if (typeof copy === 'string') {
        got[copy]++;
        continue;
      }
      got.taken++;
      // written again it says the same: nothing half-read has come in
      expect(read(copyText(copy, TODAY))).toEqual(copy);
      for (const counts of Object.values(copy.counts)) for (const n of Object.values(counts)) expect(Number.isSafeInteger(n) && n > 0).toBe(true);
      expect(Object.keys(copy.bests).every((level) => (LEVELS as string[]).includes(level))).toBe(true);
    }
    // (the run does meet both ends of it)
    expect(got.damaged).toBeGreaterThan(400);
    expect(got.taken).toBeGreaterThan(80);
  });

  it('twenty thousand lines are read in a moment, and twenty thousand of nothing are refused as fast', () => {
    const lines = Array.from({ length: 20_000 }, (_, i) => ({ ...FULL.lines[i % FULL.lines.length], id: (i + 36 ** 8).toString(36), no: i + 1 }));
    const text = copyText({ ...FULL, lines }, TODAY);
    const start = performance.now();
    expect((read(text) as Copy).lines).toHaveLength(20_000);
    expect(read(text.replace('"alone', '"nobody').replace(' alone ', ' nobody '))).toBe('damaged');
    // (a tenth of it on a quiet machine: the bound is for work that grows with the square of them)
    expect(performance.now() - start).toBeLessThan(15_000);
  });
});
