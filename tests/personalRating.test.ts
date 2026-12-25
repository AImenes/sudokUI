import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { report, type Parts } from '../src/sudokuiRating';
import { creditFor, NO_HELP, prices, type Help } from '../src/personalRating/credit';
import { gameOf, joinLines, lineText, nextPlace, readLine, type Line } from '../src/personalRating/history';
import { bestFive, numberAfter, told, type Game } from '../src/personalRating/number';

/** the puzzle worked by hand in docs/sudokui-rating.md, rated 1730 */
const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const parts = (digits: number, simple: number, hard: number, open: number, simpleRounds: number, hardRounds: number): Parts => ({ digits, simple, hard, open, simpleRounds, hardRounds });
const help = (h: Partial<Help>): Help => ({ ...NO_HELP, ...h });

describe('the credit for a finished puzzle (docs/sudokui-rating-app.md, section 3, "The exact rule")', () => {
  it('is the puzzle’s own rating when it was solved alone', () => {
    const { answer, parts } = report(WORKED);
    expect(answer).toMatchObject({ rating: 1730 });
    expect(creditFor(parts!, NO_HELP)).toBe(1730);
  });

  it.each([
    ['4, a hint on a hard step', parts(404216, 57800, 540312, 53, 1, 1), { hard: 2 }, 1250],
    ['7, a hint on a simple step', parts(480000, 210000, 492000, 51, 3, 1), { simple: 2 }, 1800],
    ['12, a hint for one digit', parts(428000, 0, 0, 51, 0, 0), { digits: 1 }, 1190],
    ['20, a hint on one of three hard steps', parts(640000, 480000, 1500000, 54, 3, 3), { hard: 2 }, 2240],
    ['21, a hard step named and not shown', parts(520000, 400000, 1590000, 53, 2, 2), { hard: 1 }, 2230]
  ])('game %s', (_, puzzle, h, credit) => expect(creditFor(puzzle, help(h))).toBe(credit));

  it('takes 100 for pencil marks written by the app and 10 for each Check', () => {
    const { parts } = report(WORKED);
    expect(creditFor(parts!, help({ marks: true, checks: 5 }))).toBe(1580);
  });

  it('brings a puzzle above 3000 down to 3000 before help is taken off', () => {
    // 3900: 500 x log2(1 + work / 100), so this many seconds
    const work = Math.round((2 ** (3900 / 500) - 1) * 100) * 1000;
    const over = parts(work, 0, 0, 50, 0, 0);
    expect(creditFor(over, NO_HELP)).toBe(3000);
    expect(creditFor(over, help({ marks: true, checks: 5 }))).toBe(2850);
    expect(creditFor(over, help({ digits: 25 }))).toBe(2620);
  });

  it('a hint for every digit leaves nothing, and no help ever leaves less than nothing', () => {
    const { parts } = report(WORKED);
    expect(creditFor(parts!, help({ digits: 81 }))).toBe(0);
    expect(creditFor(parts!, help({ digits: 81, marks: true, checks: 99 }))).toBe(0);
  });

  it('more help never leaves more, and a kind that is used up costs nothing more', () => {
    const { parts: p } = report(WORKED);
    const steps = [0, 1, 2, 3, 9];
    for (const digits of steps) for (const simple of steps) for (const hard of steps) {
      const here = creditFor(p!, help({ digits, simple, hard }));
      expect(creditFor(p!, help({ digits: digits + 1, simple, hard }))).toBeLessThanOrEqual(here);
      expect(creditFor(p!, help({ digits, simple: simple + 1, hard }))).toBeLessThanOrEqual(here);
      expect(creditFor(p!, help({ digits, simple, hard: hard + 1 }))).toBeLessThanOrEqual(here);
    }
    expect(creditFor(p!, help({ hard: 99 }))).toBe(creditFor(p!, help({ hard: 2 * p!.hardRounds })));
  });

  it('tells every price at once, and none for a kind the puzzle has not', () => {
    expect(prices(report(WORKED).parts!)).toEqual({ digit: 10, simple: expect.any(Number), hard: 480 });
    expect(prices(parts(428000, 0, 0, 51, 0, 0))).toEqual({ digit: 10, simple: null, hard: null });
  });
});

describe('the number (docs/sudokui-rating-app.md, section 3, "The number")', () => {
  /** a puzzle solved alone */
  const alone = (rating: number): Game => ({ rating, credit: Math.min(rating, 3000), alone: true, shown: false, stepsTook: 0 });
  /** a puzzle where a step was shown, which took some points */
  const shown = (rating: number, stepsTook: number): Game => ({ rating, credit: rating - stepsTook, alone: false, shown: true, stepsTook });
  const times = (n: number, game: Game) => Array.from({ length: n }, () => game);
  const TEN = [1000, 1400, 1500, 1600, 1100, 1500, 1200, 1300, 1700, 1500].map(alone);

  it('comes with the fifth puzzle, and is the third best until the tenth', () => {
    expect(numberAfter(TEN.slice(0, 4))).toBeNull();
    expect(numberAfter(TEN.slice(0, 5))).toBe(1400);
    expect(numberAfter(TEN)).toBe(1500);
  });

  it('then moves a tenth of the way up, 50 at most, and one 2200 makes nobody a 2200 player', () => {
    expect(numberAfter([...TEN, alone(1700)])).toBe(1520);
    expect(numberAfter([...TEN, alone(2200)])).toBe(1550);
    expect(numberAfter([...TEN, ...times(10, alone(2200))])).toBeGreaterThan(1900);
    expect(numberAfter([...TEN, ...times(10, alone(2200))])).toBeLessThan(1960);
  });

  it('an easier puzzle, a hard one solved with much help, or a hint on a much easier one changes nothing', () => {
    for (const game of [alone(900), shown(2200, 900), shown(1200, 500), { ...alone(1490), credit: 1380, alone: false }]) expect(numberAfter([...TEN, game])).toBe(1500);
  });

  it('a step shown on a puzzle a little under it takes a tenth of what the step took: 20 at most, and never past that puzzle', () => {
    expect(numberAfter([...TEN, shown(1300, 100)])).toBe(1490);
    expect(numberAfter([...TEN, shown(1300, 600)])).toBe(1480);
    expect(numberAfter([...TEN, shown(1490, 600)])).toBe(1490);
  });

  it('never moves by more than 50 up or 20 down from the eleventh puzzle on, and stays on the scale', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const games = Array.from({ length: 2000 }, () => (random(3) ? alone(400 + random(260) * 10) : shown(400 + random(260) * 10, random(40) * 10)));
    let last = numberAfter(games.slice(0, 10))!;
    for (let n = 11; n <= games.length; n += 1 + random(9)) {
      const before = numberAfter(games.slice(0, n - 1))!;
      const now = numberAfter(games.slice(0, n))!;
      expect(now - before).toBeLessThanOrEqual(50);
      expect(before - now).toBeLessThanOrEqual(20);
      expect(now).toBeGreaterThanOrEqual(0);
      expect(now).toBeLessThanOrEqual(3000);
      last = now;
    }
    expect(last).toBeGreaterThan(0);
  });

  it('is told to the nearest 50', () => expect([1524, 1525, 1549.9, 3000].map(told)).toEqual([1500, 1550, 1550, 3000]));

  it('the two lists hold five each, by how the puzzle was solved', () => {
    const { alone: a, helped } = bestFive([...TEN, shown(2000, 200), shown(500, 500)]);
    expect(a).toEqual({ credits: [1700, 1600, 1500, 1500, 1500], average: 1560 });
    expect(helped).toEqual({ credits: [1800], average: null });
  });
});

describe('the lines a number is worked out from', () => {
  const FORM = report(WORKED).fixedForm!;
  const line = (id: string, more: Partial<Line> = {}): Line => ({ id: id.padEnd(8, '0'), puzzle: FORM, day: '2026-12-25', no: 1, alone: true, ...more });
  /** other text for a legal puzzle: the first one with its digits renamed */
  const other = (k: number): string => FORM.replace(/[1-9]/g, (c) => String(((Number(c) + k - 1) % 9) + 1));

  it('are written as text and read back the same', () => {
    const lines: Line[] = [
      line('a'),
      line('b', { alone: false }),
      line('c', { alone: false, help: help({ digits: 1, simple: 2, hard: 3, marks: true, checks: 4, shown: true }), parts: report(WORKED).parts }),
      line('d', { parts: null })
    ];
    for (const one of lines) expect(readLine(lineText(one))).toEqual(one);
    expect(lineText(lines[0]).length).toBeLessThan(90);
  });

  it('nothing else is read as one', () => {
    const good = lineText(line('a'));
    for (const bad of [
      null, 7, '', good.slice(0, 40), `${good} more`, good.replace('2026-12-25', '2026-02-30'), good.replace(' 1 ', ' 0 '), good.replace(' 1 ', ' -1 '),
      good.replace('a0000000', '<script>'), good.replace('alone', '1.2.3'), good.replace('alone', '1.2.3.4.5.6'), `${good}1.2.3.4.5.6`,
      lineText(line('a', { puzzle: `11${'0'.repeat(79)}` })), lineText(line('a', { puzzle: `11${FORM.slice(2)}` }))
    ])
      expect(readLine(bad), String(bad)).toBeNull();
  });

  it('are joined the same in any order: each puzzle once, the first time it was finished', () => {
    const [a, b, c, d] = [
      line('a', { day: '2026-12-20', no: 4 }),
      line('b', { day: '2026-12-20', no: 3, alone: false }),
      line('c', { puzzle: other(1), day: '2026-12-01', no: 9 }),
      line('d', { puzzle: other(2), day: '2026-12-20', no: 3 })
    ];
    const joined = joinLines([a, c], [b, d]);
    expect(joined.map((l) => l.id[0])).toEqual(['c', 'b', 'd']);
    for (const copies of [[[b, d], [a, c]], [[d], [c], [b], [a]], [[a, b, c, d], [a, b, c, d]], [joined, joined, [a]]]) expect(joinLines(...copies)).toEqual(joined);
    // parts one copy has already worked out are not worked out again
    const { parts } = report(WORKED);
    expect(joinLines([b], [{ ...a, parts }])).toEqual([{ ...b, parts }]);
  });

  it('a new line always comes last, whatever the clock says', () => {
    const lines = [line('a', { day: '2026-12-25', no: 7 }), line('b', { puzzle: other(1), day: '2027-01-02', no: 3 })];
    expect(nextPlace(lines, '2026-12-26')).toEqual({ day: '2027-01-02', no: 8 });
    expect(nextPlace([], '2026-12-26')).toEqual({ day: '2026-12-26', no: 1 });
  });

  it('a line is worth what its help left', () => {
    const { parts } = report(WORKED);
    expect(gameOf(line('a', { parts }))).toEqual({ rating: 1730, credit: 1730, alone: true, shown: false, stepsTook: 0 });
    const had = help({ hard: 2, shown: true, checks: 1 });
    expect(gameOf(line('b', { parts, alone: false, help: had }))).toEqual({ rating: 1730, credit: 1240, alone: false, shown: true, stepsTook: 480 });
    expect(gameOf(line('c'))).toBeNull();
    expect(gameOf(line('d', { parts: null }))).toBeNull();
  });

  it('the parts are the same for every turned and relabelled copy', () => expect(report(FORM).parts).toEqual(report(WORKED).parts));
});

describe('the worked examples, game by game (docs/sudokui-rating-app.md, section 3)', () => {
  const doc = readFileSync('docs/sudokui-rating-app.md', 'utf8');
  const rows = [...doc.matchAll(/^\| (\d+) \| (\d+) \| ([a-z][^|]*) \| ([^|]+) \|([^|]*)\|([^|]*)\|([^|]*)\|$/gm)].map(([, ...cells]) => cells.map((c) => c.trim()));
  /** the parts the document gives for the puzzles solved with help, by game */
  const given = new Map([...doc.matchAll(/^\| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|$/gm)].map(([, game, d, s, h, open, nS, nH]) => [+game, parts(+d, +s, +h, +open, +nS, +nH)]));
  const HELP: Record<string, Partial<Help>> = {
    'a hint on a hard step (W-Wing)': { hard: 2, shown: true },
    'a hint on a simple step (Naked Pair)': { simple: 2, shown: true },
    'a hint for one digit': { digits: 1 },
    'with Auto candidates': { marks: true },
    'puzzle 17 again, started over and finished alone': { checks: 2 },
    'a hint on one of its three hard steps': { hard: 2, shown: true },
    'a hard step named, not shown, asked twice': { hard: 1 },
    'a hint for every digit': { digits: 51 }
  };
  const list = ({ credits, average }: { credits: number[]; average: number | null }) => (average === null ? `${credits.length} of 5` : `${average}`);

  it('are what the code answers', () => {
    expect(rows).toHaveLength(22);
    const games: Game[] = [];
    for (const [no, puzzle, what, counts, number, alone, helped] of rows) {
      const work = Math.round((2 ** (+puzzle / 500) - 1) * 100) * 1000;
      const p = given.get(+no) ?? parts(work, 0, 0, 51, 0, 0);
      if (/^\d/.test(counts)) games.push(gameOf({ id: 'x', puzzle: '', day: '2026-12-25', no: +no, alone: !HELP[what], help: HELP[what] && help(HELP[what]), parts: p })!);
      else expect(counts, no).toBe('nothing');
      if (counts !== 'nothing') expect(games.at(-1)!.rating, `game ${no}`).toBe(Math.min(+puzzle, 3000));
      if (counts !== 'nothing') expect(`${games.at(-1)!.credit}${HELP[what] ? '*' : ''}`, `game ${no}`).toBe(counts);
      const now = numberAfter(games);
      expect([now === null ? '' : `${Math.round(now)} (${told(now)})`, list(bestFive(games).alone), list(bestFive(games).helped)], `game ${no}`).toEqual([number, alone, helped]);
    }
  });
});
