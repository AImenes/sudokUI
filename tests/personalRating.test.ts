import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { report, type Parts } from '../src/sudokuiRating';
import { creditFor, NO_HELP, prices, type Help } from '../src/personalRating/credit';
import { afterHelp, joinAccounts, newAccount, type Account, type Act } from '../src/personalRating/help';
import type { Step } from '../src/engine/steps';
import { gameOf, joinLines, lineText, nextPlace, readLine, type Line } from '../src/personalRating/history';
import { bestFive, lastMove, numberAfter, told, type Game } from '../src/personalRating/number';
import { copyText, readCopy, type Copy } from '../src/progress/copy';
import { firstRuleTitle } from '../src/personalRating/firstRule';
import { nearestAbove, TITLE_FROM, titleAfter, wayTo } from '../src/personalRating/titles';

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
    expect(prices(report(WORKED).parts!)).toEqual({ digit: 10, simple: 40, hard: 480, marks: 100, check: 10 });
    expect(prices(parts(428000, 0, 0, 51, 0, 0))).toEqual({ digit: 10, simple: null, hard: null, marks: 100, check: 10 });
  });

  it('the price of the next one is told after the help there was, and is what it then takes', () => {
    const three = parts(640000, 480000, 1500000, 54, 3, 3);
    const first = prices(three).hard!;
    const had = help({ hard: 2, marks: true, shown: true });
    expect(prices(three, had).hard).toBeGreaterThan(first);
    expect(prices(three, had).hard).toBe(creditFor(three, had) - creditFor(three, { ...had, hard: 4 }));
    expect(prices(three, had).marks).toBe(0);
    expect(prices(three, help({ hard: 6 })).hard).toBe(0);
  });
});

/** a puzzle solved alone */
const alone = (rating: number): Game => ({ rating, credit: Math.min(rating, 3000), alone: true, shown: false, stepsTook: 0 });
/** a puzzle where a step was shown, which took some points */
const shown = (rating: number, stepsTook: number): Game => ({ rating, credit: rating - stepsTook, alone: false, shown: true, stepsTook });
/** a finished puzzle with these parts and this help */
const played = (parts: Parts, help: Help): Line => ({ id: 'played00', puzzle: '', day: '2026-12-25', no: 11, alone: help === NO_HELP, help, parts });
const times = (n: number, game: Game) => Array.from({ length: n }, () => game);

describe('the number (docs/sudokui-rating-app.md, section 3, "The number")', () => {
  const TEN = [1000, 1400, 1500, 1600, 1100, 1500, 1200, 1300, 1700, 1500].map(alone);
  /** ten more that leave the number at 1500: it is set by now */
  const TWENTY = [...TEN, ...times(10, alone(900))];

  it('comes with the tenth puzzle, and is the fifth best until the twentieth, in whatever order they came', () => {
    expect(numberAfter(TEN.slice(0, 9))).toBeNull();
    expect(numberAfter(TEN)).toBe(1500);
    expect(numberAfter(TWENTY)).toBe(1500);
    expect(numberAfter([...TWENTY].reverse())).toBe(1500);
    expect(numberAfter([...TEN, ...times(9, alone(900)), alone(1700)])).toBe(1500);
    expect(numberAfter([...TEN, ...times(7, alone(900)), ...times(3, alone(1700))])).toBe(1600);
  });

  it('then moves a tenth of the way up, 50 at most, and one 2200 makes nobody a 2200 player', () => {
    expect(numberAfter([...TWENTY, alone(1700)])).toBe(1520);
    expect(numberAfter([...TWENTY, alone(2200)])).toBe(1550);
    expect(numberAfter([...TWENTY, ...times(10, alone(2200))])).toBeGreaterThan(1900);
    expect(numberAfter([...TWENTY, ...times(10, alone(2200))])).toBeLessThan(1960);
  });

  it('an easier puzzle, a hard one solved with much help, or a hint on a much easier one changes nothing', () => {
    for (const game of [alone(900), shown(2200, 900), shown(1200, 500), { ...alone(1490), credit: 1380, alone: false }]) expect(numberAfter([...TWENTY, game])).toBe(1500);
  });

  it('a step shown on a puzzle a little under it takes a tenth of what the step took: 20 at most, and never past that puzzle', () => {
    expect(numberAfter([...TWENTY, shown(1300, 100)])).toBe(1490);
    expect(numberAfter([...TWENTY, shown(1300, 600)])).toBe(1480);
    expect(numberAfter([...TWENTY, shown(1490, 600)])).toBe(1490);
  });

  it('more help on a puzzle that counts never leaves a higher number', () => {
    let seed = 11;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    let lowered = 0;
    for (let i = 0; i < 4000; i++) {
      const hardRounds = random(4);
      const simpleRounds = random(5);
      const p = parts(200000 + random(500000), simpleRounds * (20000 + random(90000)), hardRounds * (60000 + random(500000)), 45 + random(15), simpleRounds, hardRounds);
      const rating = creditFor(p, NO_HELP);
      // the number the twenty before it leave stands a little under, at or a little over the puzzle
      const before20 = times(20, alone(rating - 100 + 10 * random(45)));
      const before = numberAfter(before20)!;
      let had: Help = { ...NO_HELP };
      let last = numberAfter([...before20, gameOf(played(p, had))!])!;
      for (let more = 0; more < 12; more++) {
        const kind = random(6);
        had =
          kind === 0 ? { ...had, digits: had.digits + 1 + random(4) }
          : kind === 1 && simpleRounds ? { ...had, simple: had.simple + 2, shown: true }
          : kind === 2 && hardRounds ? { ...had, hard: had.hard + 2, shown: true }
          : kind === 3 && hardRounds ? { ...had, hard: had.hard + 1 }
          : kind === 4 ? { ...had, marks: true }
          : { ...had, checks: had.checks + 1 };
        const game = gameOf(played(p, had));
        if (!game) break;
        const now = numberAfter([...before20, game])!;
        expect(now, JSON.stringify({ p, had })).toBeLessThanOrEqual(last);
        if (now < before) lowered++;
        last = now;
      }
    }
    expect(lowered).toBeGreaterThan(1000);
  });

  it('a digit asked for after a step was shown doesn’t soften what the step took', () => {
    const p = report(WORKED).parts!;
    const before20 = times(20, alone(1850));
    const step = help({ simple: 2, shown: true });
    const number = numberAfter([...before20, gameOf(played(p, step))!]);
    expect(number).toBe(1846);
    for (const more of [{ digits: 9 }, { digits: 45 }, { marks: true }, { checks: 20 }, { digits: 45, marks: true, checks: 20 }]) expect(numberAfter([...before20, gameOf(played(p, { ...step, ...more }))!])).toBe(number);
  });

  it('tells which way the last puzzle moved it, and nothing where it did not move or had not been told yet', () => {
    expect(lastMove([])).toBeNull();
    expect(lastMove(TEN)).toBeNull();
    expect(lastMove([...TWENTY, alone(1501)])).toBe('up');
    expect(lastMove([...TWENTY, shown(1300, 100)])).toBe('down');
    // while it is being found it can only go up
    expect(lastMove([...TEN, ...times(3, alone(1700))])).toBe('up');
    for (const game of [alone(1500), alone(900), shown(2200, 900)]) expect(lastMove([...TWENTY, alone(2200), game])).toBeNull();
  });

  it('never moves by more than 50 up or 20 down from the twenty-first puzzle on, and stays on the scale', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const games = Array.from({ length: 2000 }, () => (random(3) ? alone(400 + random(260) * 10) : shown(400 + random(260) * 10, random(40) * 10)));
    let last = numberAfter(games.slice(0, 20))!;
    for (let n = 21; n <= games.length; n += 1 + random(9)) {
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

  it('is told down to a whole 50', () => expect([1500, 1525, 1549.9, 1550, 3000].map(told)).toEqual([1500, 1500, 1500, 1550, 3000]));

  it('the two lists hold five each, by how the puzzle was solved', () => {
    const { alone: a, helped } = bestFive([...TEN, shown(2000, 200)]);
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
      lineText(line('a', { puzzle: `11${'0'.repeat(79)}` })), lineText(line('a', { puzzle: `11${FORM.slice(2)}` })),
      // a full grid has nothing left to solve
      lineText(line('a', { puzzle: '123456789456789123789123456214365897365897214897214365531642978642978531978531642' }))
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
    // after the last place there is, a line can still be written and read
    const last = line('c', { no: 999_999_999 });
    const next = { ...line('d', { puzzle: other(2) }), ...nextPlace([last], '2026-12-26') };
    expect(readLine(lineText(next))).toEqual(next);
  });

  it('three copies that know different things of one line agree in any order, an edited one too', () => {
    const copies = [[line('a')], [line('a', { parts: null })], [line('a', { alone: false })]];
    const all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((order) => joinLines(...order.map((i) => copies[i])));
    for (const one of all) expect(one).toEqual(all[0]);
    expect(all[0][0].parts).toBeNull();
  });

  it('a line is worth what its help left', () => {
    const { parts } = report(WORKED);
    expect(gameOf(line('a', { parts }))).toEqual({ rating: 1730, credit: 1730, alone: true, shown: false, stepsTook: 0 });
    const had = help({ hard: 2, shown: true, checks: 1 });
    expect(gameOf(line('b', { parts, alone: false, help: had }))).toEqual({ rating: 1730, credit: 1240, alone: false, shown: true, stepsTook: 480 });
    expect(gameOf(line('c'))).toBeNull();
    expect(gameOf(line('d', { parts: null }))).toBeNull();
    // help that left nothing was the solution, one digit at a time
    expect(gameOf(line('e', { parts, alone: false, help: help({ digits: 53 }) }))).toBeNull();
  });

  it('the parts are the same for every turned and relabelled copy', () => expect(report(FORM).parts).toEqual(report(WORKED).parts));
});

describe('the nine titles (docs/sudokui-rating-app.md, section 3, "Nine titles")', () => {
  it('begin at the numbers in the document’s table', () => {
    const table = readFileSync('docs/sudokui-rating-app.md', 'utf8').match(/^\| [1-9] \| [A-Z][a-z]+ \| (?:under|from) \d+ \|/gm)!;
    expect(table.map((row) => (row.includes('under') ? 0 : Number(row.match(/from (\d+)/)![1])))).toEqual([...TITLE_FROM]);
    expect(TITLE_FROM).toHaveLength(9);
  });

  /** a puzzle solved with this left to the player's credit */
  const helped = (rating: number, credit: number): Game => ({ rating, credit, alone: false, shown: true, stepsTook: rating - credit });
  const easy = times(10, alone(900));

  it('come with the number, at the tenth puzzle', () => {
    expect(titleAfter([])).toBeNull();
    expect(titleAfter(times(9, alone(2600)))).toBeNull();
    expect(titleAfter(times(10, alone(2600)))).toBe(8);
    expect(titleAfter(easy)).toBe(0);
    expect(titleAfter(times(10, alone(3900)))).toBe(8);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('title %i takes five puzzles that counted as much, to the point', (title) => {
    const from = TITLE_FROM[title];
    expect(titleAfter([...easy, ...times(4, alone(from)), alone(from - 10)])).toBeLessThan(title);
    expect(titleAfter([...easy, ...times(5, alone(from))])).toBe(title);
  });

  it('every one of them, the highest too, takes graded help: a puzzle counts as the player’s own part', () => {
    expect(titleAfter([...easy, ...times(5, helped(2900, 2500))])).toBe(8);
    expect(titleAfter([...easy, ...times(5, helped(2900, 2490))])).toBe(7);
  });

  it('look at the last twenty challenges, which an easier puzzle takes no place among', () => {
    const spread = (between: Game) => [alone(2000), ...times(4, between), alone(2000), ...times(4, between), alone(2000), ...times(4, between), alone(2000), ...times(5, between), alone(2000)];
    // four, four, four and five between them: the five are 22 apart from the first to the last
    expect(titleAfter([...easy, ...spread(alone(1590))])).toBe(6);
    expect(titleAfter([...easy, ...spread(alone(1600))])).toBe(4);
    // fifteen between them: exactly twenty
    const within = [alone(2000), ...times(15, alone(1600)), ...times(4, alone(2000))];
    expect(titleAfter([...easy, ...within])).toBe(6);
    expect(titleAfter([...easy, alone(2000), ...times(16, alone(1600)), ...times(4, alone(2000))])).toBe(4);
    // a hard puzzle solved with much help is a challenge too
    expect(titleAfter([...easy, alone(2000), ...times(16, helped(2400, 900)), ...times(4, alone(2000))])).toBeLessThan(6);
  });

  it('are never lost, whatever is finished after them', () => {
    let seed = 11;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const games = Array.from({ length: 400 }, () => (random(3) ? alone(900 + random(180) * 10) : shown(900 + random(180) * 10, random(40) * 10)));
    let last = 0;
    for (let n = 10; n <= games.length; n++) {
      const now = titleAfter(games.slice(0, n))!;
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    const top = [...easy, ...times(5, alone(1800))];
    expect(titleAfter([...top, ...times(60, shown(1600, 700))])).toBe(5);
  });

  it('say the same as the number until the twentieth puzzle, and can differ after it, both ways', () => {
    let seed = 5;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const titleOf = (number: number) => TITLE_FROM.filter((from) => number >= from).length - 1;
    for (let i = 0; i < 200; i++) {
      const games = Array.from({ length: 20 }, () => (random(3) ? alone(700 + random(220) * 10) : shown(900 + random(200) * 10, random(60) * 10)));
      for (let n = 10; n <= 20; n++) expect(titleAfter(games.slice(0, n)), `${i}: ${n}`).toBe(titleOf(told(numberAfter(games.slice(0, n))!)));
    }
    // thirty easy ones and then five hard: the title keeps up, the number moves slowly
    const late = [...times(30, alone(1100)), ...times(5, alone(2000))];
    expect([titleAfter(late), titleOf(told(numberAfter(late)!))]).toEqual([6, 2]);
    // and now and then a harder one: the number creeps up, and no title comes of it
    const slow = [...times(20, alone(1300)), ...Array.from({ length: 60 }, () => [alone(1500), ...times(6, alone(1300))]).flat()];
    expect([titleAfter(slow), titleOf(told(numberAfter(slow)!))]).toEqual([2, 3]);
  });

  it('come in either order (Astra’s case: a few hard ones and many easy)', () => {
    const [low, high] = [times(10, alone(920)), times(3, alone(2500))];
    expect(titleAfter([...low, ...high])).toBe(titleAfter([...high, ...low]));
    const [more, five] = [times(20, alone(920)), times(5, alone(2500))];
    expect([titleAfter([...more, ...five]), titleAfter([...five, ...more])]).toEqual([8, 8]);
  });

  it('the way to a title is told by the puzzles that count towards it now', () => {
    expect(wayTo(6, [...easy, ...times(3, alone(2100))])).toEqual({ title: 6, done: 3, takes: 5 });
    expect(wayTo(6, [...easy, ...times(3, alone(2100)), ...times(17, alone(1700))])).toMatchObject({ done: 3 });
    expect(wayTo(6, [...easy, ...times(3, alone(2100)), ...times(18, alone(1700))])).toMatchObject({ done: 2 });
    expect(wayTo(6, [...easy, ...times(3, alone(2100)), ...times(99, alone(1500))])).toMatchObject({ done: 3 });
    expect(wayTo(1, times(12, alone(1500)))).toMatchObject({ done: 5 });
    expect(wayTo(9, easy)).toBeNull();
  });

  it('the next title is the nearest one: a higher one that comes first is the one to tell of', () => {
    // five of 2300 among twenty easier ones of 1500 to 1700: Master (2250) comes before Strategist and Expert
    const strong = [...times(16, alone(1650)), ...times(4, alone(2300))];
    expect(titleAfter(strong)).toBe(4);
    expect([5, 6, 7, 8].map((title) => wayTo(title, strong)!.done)).toEqual([4, 4, 4, 0]);
    // as many done: the lowest of them
    expect(nearestAbove(4, strong)).toEqual({ title: 5, done: 4, takes: 5 });
    expect(titleAfter([...strong, alone(2300)])).toBe(7);
    // two of the four fall out of the last twenty for the lower title, and not for the higher one
    const later = [...strong, ...times(18, alone(1650))];
    expect([5, 6, 7].map((title) => wayTo(title, later)!.done)).toEqual([2, 2, 4]);
    expect(nearestAbove(4, later)).toEqual({ title: 7, done: 4, takes: 5 });
    expect(titleAfter([...later, alone(2300)])).toBe(7);
    expect(nearestAbove(8, strong)).toBeNull();
  });
});

describe('the title a tester had by the first rule (firstRule.ts)', () => {
  /** lines that count as these ratings, solved alone */
  const lines = (...ratings: number[]): Line[] =>
    ratings.map((rating, i) => ({ id: `${i}`.padStart(8, '0'), puzzle: '', day: '2026-12-25', no: i + 1, alone: true, parts: parts(Math.round(100_000 * (2 ** (rating / 500) - 1)), 0, 0, 51, 0, 0) }));
  const of = (n: number, rating: number): number[] => Array(n).fill(rating);

  it('came at the fifth puzzle, by the third best of ten told to the nearest 50', () => {
    expect(firstRuleTitle(lines(...of(4, 2600)))).toBeNull();
    expect(firstRuleTitle(lines(...of(5, 2600)))).toBe(8);
    expect(firstRuleTitle(lines(...of(5, 1770)))).toBe(4);
    expect(firstRuleTitle(lines(...of(5, 1780)))).toBe(5);
    expect(firstRuleTitle(lines(...of(3, 2500), ...of(10, 900)))).toBe(8);
    expect(firstRuleTitle(lines(...of(10, 900), ...of(3, 2500)))).toBe(1);
    // the third, not the second, and of ten, not of nine or eleven
    expect(firstRuleTitle(lines(2500, 2500, 1500, 900, 900))).toBe(3);
    expect(firstRuleTitle(lines(...of(7, 900), ...of(3, 2500)))).toBe(8);
    expect(firstRuleTitle(lines(...of(8, 900), ...of(3, 2500)))).toBe(0);
  });

  it('was the highest the number had come to, also where the steps shown were weighed the way they first were', () => {
    // game 6 of this list had a step and every other help: from what that had left, the step took less
    const p = parts(404216, 57800, 540312, 53, 1, 1);
    const had = (help: Help): Line => ({ ...played(p, help), alone: false });
    const twice = [...lines(...of(10, 1790)), had(help({ simple: 2, shown: true, digits: 40 })), ...lines(1790, 1790, 1790)];
    expect(firstRuleTitle(twice)).toBe(5);
    expect(firstRuleTitle([...twice, ...lines(...of(30, 900))])).toBe(5);
    // two such puzzles take the number from 1780 to 1740 as it was measured later, and what was told before stands
    const steps = [had(help({ shown: true, hard: p.hard })), had(help({ shown: true, hard: p.hard }))];
    expect(firstRuleTitle([...lines(...of(10, 1780)), ...steps])).toBe(5);
    // from 1960 it falls too, and the next does not bring it to 2000. From 2220 a puzzle of 1730 is too far down to take anything
    expect(firstRuleTitle([...lines(...of(10, 1960)), ...steps, ...lines(2200)])).toBe(5);
    expect(firstRuleTitle(lines(...of(10, 1960), 2200))).toBe(6);
    expect(firstRuleTitle([...lines(...of(10, 2220)), ...steps, ...lines(2420)])).toBe(7);
    // with the other help weighed last, as at first, the step took less, and six of 2000 were enough
    const first = had(help({ simple: 2, shown: true, digits: 40 }));
    expect(firstRuleTitle([...lines(...of(10, 1960)), first, first, ...lines(...of(6, 2000))])).toBe(6);
  });
});

describe('what help a puzzle has had', () => {
  const step = (tech: Step['tech'], eliminations: [number, number][], placements: [number, number][] = []): Step =>
    ({ tech, eliminations: eliminations.map(([cell, digit]) => ({ cell, digit })), placements: placements.map(([cell, digit]) => ({ cell, digit })) }) as Step;
  const acts = (...list: Act[]) => list.reduce(afterHelp, newAccount());
  const shown = (s: Step): Act => ({ act: 'shown', step: s });
  const named = (s: Step): Act => ({ act: 'named', step: s });
  const wing = step('X_WING', [[1, 2], [3, 2], [5, 2]]);
  const part = step('X_WING', [[3, 2]]);
  /** what an account costs, whatever it remembers having shown */
  const costs = ({ seen: _, ...all }: Account) => all;

  it('a step shown is free when a part of it has been done, and when Undo brings a part back', () => {
    const once = acts(shown(wing));
    expect(once).toMatchObject({ hard: 2, shown: true });
    const again = afterHelp(once, named(part));
    expect(costs(again)).toEqual(costs(once));
    expect(afterHelp(afterHelp(again, shown(part)), shown(wing))).toBe(again);
    const small = acts(shown(part));
    expect(costs(afterHelp(small, shown(wing)))).toEqual(costs(small));
  });

  it('a name told is half, however much of the step is left when it is shown', () => {
    expect(acts(named(wing), shown(part))).toMatchObject({ hard: 2 });
    expect(acts(named(part), named(wing))).toMatchObject({ hard: 1, shown: false });
  });

  it('a step that tells nothing new is free under any name, and one that tells more is not', () => {
    const once = acts(shown(wing));
    expect(costs(afterHelp(once, shown(step('SKYSCRAPER', [[1, 2], [5, 2]]))))).toEqual(costs(once));
    expect(afterHelp(once, shown(step('SKYSCRAPER', [[1, 2], [7, 2]])))).toMatchObject({ hard: 4 });
    // its name alone gave none of it away
    expect(acts(named(wing), shown(step('SKYSCRAPER', [[1, 2]])))).toMatchObject({ hard: 3 });
  });

  it('what a step has grown by is known from then on', () => {
    // a part of it, the whole of it after Undo, then the other part
    const [left, right] = [step('LOCKED_CANDIDATES_1', [[1, 9]]), step('LOCKED_CANDIDATES_1', [[2, 9]])];
    const both = step('LOCKED_CANDIDATES_1', [[1, 9], [2, 9]]);
    expect(acts(shown(left), shown(both), shown(right))).toMatchObject({ simple: 2 });
    expect(acts(named(left), named(both), named(right))).toMatchObject({ simple: 1 });
    // but a name that grew showed nothing new: the new part is still to be paid for when it is shown
    expect(acts(shown(left), named(both), shown(right))).toMatchObject({ simple: 3 });
  });

  it('a step that was free is a step shown all the same: it stays free when it grows', () => {
    const [free, bigger] = [step('SKYSCRAPER', [[1, 2], [5, 2]]), step('SKYSCRAPER', [[1, 2], [5, 2], [7, 2]])];
    const once = acts(shown(wing), shown(free));
    expect(costs(afterHelp(once, shown(bigger)))).toEqual(costs(once));
    // its name alone, told while all of it was known, tells nothing new either
    expect(costs(acts(shown(wing), named(free), shown(bigger)))).toEqual(costs(once));
    // and by the technique's own name: a part of what was shown, then grown another way
    const [part, other] = [step('X_WING', [[1, 2]]), step('X_WING', [[1, 2], [8, 2]])];
    expect(acts(shown(wing), shown(other))).toMatchObject({ hard: 4 });
    expect(acts(shown(wing), shown(part), shown(other))).toMatchObject({ hard: 2 });
    // (what it grew by was only named, so another step with it is still to be paid for)
    expect(acts(shown(wing), shown(part), named(other), shown(step('SKYSCRAPER', [[8, 2]])))).toMatchObject({ hard: 4 });
  });

  it('a step that puts down many digits gives only those the player had not', () => {
    const [few, more] = [step('CELL_FORCING_CHAIN', [], [[1, 2], [3, 4]]), step('UNIT_FORCING_CHAIN', [], [[1, 2], [3, 4], [5, 6]])];
    expect(acts(shown(few), shown(more))).toMatchObject({ digits: 3 });
  });

  it('a digit given is one digit, whatever single it is called when it comes back', () => {
    const once = acts(shown(step('HIDDEN_SINGLE', [], [[9, 4]])));
    expect(once).toMatchObject({ digits: 1, simple: 0, hard: 0, shown: false });
    expect(costs(afterHelp(once, shown(step('FULL_HOUSE', [], [[9, 4]]))))).toEqual(costs(once));
    expect(afterHelp(once, shown(step('FULL_HOUSE', [], [[9, 5]])))).toMatchObject({ digits: 2 });
  });

  it('a Check’s board is never taken for a step', () => {
    const once = acts({ act: 'check', board: 'X_WING' });
    expect(afterHelp(once, shown(wing))).toMatchObject({ checks: 1, hard: 2 });
  });
});

describe('two accounts of one puzzle, from two devices', () => {
  const account = (more: Partial<Account>): Account => ({ ...newAccount(), ...more });

  it('make one with the larger of each count, the same in any order and twice over', () => {
    const [a, b] = [account({ digits: 3, hard: 1, marks: true, seen: { X_WING: 1 } }), account({ digits: 1, simple: 2, checks: 4, shown: true, noCredit: true, seen: { NAKED_PAIR: 2 } })];
    const both = { digits: 3, simple: 2, hard: 1, marks: true, checks: 4, shown: true, noCredit: true, seen: { X_WING: 1, NAKED_PAIR: 2 } };
    expect(joinAccounts(a, b)).toEqual(both);
    expect(joinAccounts(b, a)).toEqual(both);
    expect(joinAccounts(joinAccounts(a, b), b)).toEqual(both);
    expect(joinAccounts(a, newAccount())).toEqual(a);
  });

  it('a step whose name one had heard and the other had seen has been seen, whichever is asked', () => {
    const [named, seen] = [account({ hard: 1, seen: { 'X_WING -12': 1 } }), account({ hard: 2, shown: true, seen: { 'X_WING -12': 2 } })];
    for (const joined of [joinAccounts(named, seen), joinAccounts(seen, named)]) expect(joined).toEqual(seen);
  });

  it('the last Check stays this device’s own', () => {
    const [here, there] = [account({ checks: 1, seen: { check: 'here' } }), account({ checks: 2, seen: { check: 'there' } })];
    expect(joinAccounts(here, there)).toMatchObject({ checks: 2, seen: { check: 'here' } });
  });
});

// (what a copy may hold and what is refused: tests/progressCopy.test.ts)
describe('what is kept, as the document shows it (docs/sudokui-rating-app.md)', () => {
  const doc = readFileSync('docs/sudokui-rating-app.md', 'utf8');

  it('a finished puzzle’s line is the worked puzzle after one hint on a hard step', () => {
    const line = doc.match(/^```\n(\w+ [\da-z]+ 2026-12-25 .*)\n```$/m)![1];
    const read = readLine(line)!;
    expect(read).toMatchObject({ puzzle: report(WORKED).fixedForm, parts: report(WORKED).parts, alone: false, help: help({ hard: 2, shown: true }) });
    expect(lineText(read)).toBe(line);
  });

  it('the copy a player keeps is, to the letter, what the app writes, and reads back', () => {
    const file = doc.match(/^```json\n(\{\n "kind": "sudokUI history",\n[^]*?\n\}\n)```$/m)![1];
    const { made } = JSON.parse(file);
    const copy = readCopy(file, made) as Copy;
    expect(copy).toMatchObject({ engine: '1.0', lines: [{ alone: true }, { alone: false, help: help({ hard: 2, shown: true }) }] });
    expect(copyText(copy, made)).toBe(file);
  });
});

describe('the worked examples, game by game (docs/sudokui-rating-app.md, section 3)', () => {
  const doc = readFileSync('docs/sudokui-rating-app.md', 'utf8');
  const rows = [...doc.matchAll(/^\| (\d+) \| (\d+) \| ([a-z][^|]*) \| ([^|]+) \|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|$/gm)].map(([, ...cells]) => cells.map((c) => c.trim()));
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
    'a hint for every digit': { digits: 51 },
    'a hint on its one hard step': { hard: 2, shown: true }
  };
  /** the names, from the document's own table */
  const NAMES = [...doc.matchAll(/^\| [1-9] \| ([A-Z][a-z]+) \| (?:under|from) \d+ \|/gm)].map(([, name]) => name);
  const list = ({ credits, average }: { credits: number[]; average: number | null }) => (average === null ? `${credits.length} of 5` : `${average}`);

  it('are what the code answers', () => {
    expect(rows).toHaveLength(29);
    const games: Game[] = [];
    for (const [no, puzzle, what, counts, number, title, alone, helped] of rows) {
      const work = Math.round((2 ** (+puzzle / 500) - 1) * 100) * 1000;
      const p = given.get(+no) ?? parts(work, 0, 0, 51, 0, 0);
      if (/^\d/.test(counts)) games.push(gameOf({ id: 'x', puzzle: '', day: '2026-12-25', no: +no, alone: !HELP[what], help: HELP[what] && help(HELP[what]), parts: p })!);
      else expect(counts, no).toBe('nothing');
      if (counts !== 'nothing') expect(games.at(-1)!.rating, `game ${no}`).toBe(Math.min(+puzzle, 3000));
      if (counts !== 'nothing') expect(`${games.at(-1)!.credit}${HELP[what] ? '*' : ''}`, `game ${no}`).toBe(counts);
      const [now, reached] = [numberAfter(games), titleAfter(games)];
      expect([now === null ? '' : `${Math.round(now)} (${told(now)})`, reached === null ? '' : NAMES[reached], list(bestFive(games).alone), list(bestFive(games).helped)], `game ${no}`).toEqual([number, title, alone, helped]);
    }
  });
});
