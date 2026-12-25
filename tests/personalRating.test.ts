import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { report, type Parts } from '../src/sudokuiRating';
import { creditFor, NO_HELP, prices, type Help } from '../src/personalRating/credit';
import { copyText, readCopy } from '../src/personalRating/copy';
import { afterHelp, newAccount, type Act } from '../src/personalRating/help';
import type { Step } from '../src/engine/steps';
import { gameOf, joinLines, lineText, nextPlace, readLine, type Line } from '../src/personalRating/history';
import { bestFive, numberAfter, told, type Game } from '../src/personalRating/number';
import { titleAfter, titleOf, wayToNext, TITLE_FROM } from '../src/personalRating/titles';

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
const times = (n: number, game: Game) => Array.from({ length: n }, () => game);

describe('the number (docs/sudokui-rating-app.md, section 3, "The number")', () => {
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

  it('go by the number as it is told, to the point', () => {
    expect(TITLE_FROM.slice(1).flatMap((from) => [titleOf(from - 50), titleOf(from), titleOf(from + 50)])).toEqual(Array.from({ length: 8 }, (_, i) => [i, i + 1, i + 1]).flat());
    // the number that is told as 1800 has the title from 1800, and the one just under it has not
    expect(titleAfter(times(5, alone(1770)))).toBe(4);
    expect(titleAfter(times(5, alone(1780)))).toBe(5);
    expect(titleAfter(times(5, alone(0)))).toBe(0);
    expect(titleAfter(times(5, alone(3900)))).toBe(8);
  });

  it('come with the number, at the fifth puzzle', () => {
    expect(titleAfter(times(4, alone(2600)))).toBeNull();
    expect(titleAfter(times(5, alone(2600)))).toBe(8);
  });

  it('one hard puzzle gives nobody a title it is far above', () => expect(titleAfter([...times(10, alone(1500)), alone(3000)])).toBe(titleAfter(times(10, alone(1500)))));

  it('can go up by two at once while the number is being found', () => {
    const start = [alone(1000), alone(1000), alone(1300), alone(1700), alone(1700)];
    expect(titleAfter(start)).toBe(2);
    expect(titleAfter([...start, alone(1700)])).toBe(4);
  });

  it('are kept when the number goes down again, and the way to the next one is told from the number', () => {
    const top = times(10, alone(1800));
    const after = [...top, ...times(5, shown(1600, 500))];
    expect(told(numberAfter(after)!)).toBe(1700);
    expect(titleAfter(after)).toBe(5);
    expect(wayToNext(1700, 5)).toEqual({ points: 300, done: 0 });
    // and never fall for anything that can be finished
    let seed = 11;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const games = Array.from({ length: 300 }, () => (random(3) ? alone(900 + random(180) * 10) : shown(900 + random(180) * 10, random(40) * 10)));
    let last = 0;
    for (let n = 5; n <= games.length; n++) {
      const now = titleAfter(games.slice(0, n))!;
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });

  it('the way to the next title, and none after the last', () => {
    expect(wayToNext(1750, 4)).toEqual({ points: 50, done: 0.75 });
    expect(wayToNext(900, 0)).toEqual({ points: 100, done: 0.5 });
    expect(wayToNext(700, 0)).toEqual({ points: 300, done: 0 });
    expect(wayToNext(2500, 8)).toBeNull();
    expect(wayToNext(2300, 8)).toBeNull();
  });

  it('ten puzzles give the same title in any order (Astra’s Easy and Hard S 1 to 5)', () => {
    const [easy, hard] = [[920, 1010, 860, 830, 950], [1560, 1580, 1650, 1680, 1590]].map((list) => list.map(alone));
    expect(titleAfter([...easy, ...hard])).toBe(4);
    expect(titleAfter([...hard, ...easy])).toBe(4);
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

  it('a step shown is free when a part of it has been done, and when Undo brings a part back', () => {
    const once = acts(shown(wing));
    expect(once).toMatchObject({ hard: 2, shown: true });
    expect(afterHelp(afterHelp(once, named(part)), shown(part))).toBe(once);
    const small = acts(shown(part));
    const { seen, ...costs } = small;
    expect(afterHelp(small, shown(wing))).toMatchObject(costs);
  });

  it('a name told is half, however much of the step is left when it is shown', () => {
    expect(acts(named(wing), shown(part))).toMatchObject({ hard: 2 });
    expect(acts(named(part), named(wing))).toMatchObject({ hard: 1, shown: false });
  });

  it('a step that tells nothing new is free under any name, and one that tells more is not', () => {
    const once = acts(shown(wing));
    expect(afterHelp(once, shown(step('SKYSCRAPER', [[1, 2], [5, 2]])))).toBe(once);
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

  it('a step that puts down many digits gives only those the player had not', () => {
    const [few, more] = [step('CELL_FORCING_CHAIN', [], [[1, 2], [3, 4]]), step('UNIT_FORCING_CHAIN', [], [[1, 2], [3, 4], [5, 6]])];
    expect(acts(shown(few), shown(more))).toMatchObject({ digits: 3 });
  });

  it('a digit given is one digit, whatever single it is called when it comes back', () => {
    const once = acts(shown(step('HIDDEN_SINGLE', [], [[9, 4]])));
    expect(once).toMatchObject({ digits: 1, simple: 0, hard: 0, shown: false });
    expect(afterHelp(once, shown(step('FULL_HOUSE', [], [[9, 4]])))).toBe(once);
    expect(afterHelp(once, shown(step('FULL_HOUSE', [], [[9, 5]])))).toMatchObject({ digits: 2 });
  });

  it('a Check’s board is never taken for a step', () => {
    const once = acts({ act: 'check', board: 'X_WING' });
    expect(afterHelp(once, shown(wing))).toMatchObject({ checks: 1, hard: 2 });
  });
});

describe('the copy a player keeps', () => {
  const line = readFileSync('docs/sudokui-rating-app.md', 'utf8').match(/^```\n(\w+ [\da-z]+ 2026-12-25 .*)\n```$/m)![1];
  const copy = { engine: '1.0', lines: [readLine(line)!], notes: { [report(WORKED).fixedForm!]: { ...newAccount(), hard: 2, shown: true, noCredit: true as const } } };

  it('is what the document says it is', () => {
    expect(copy.lines[0]).toMatchObject({ puzzle: report(WORKED).fixedForm, parts: report(WORKED).parts, help: help({ hard: 2, shown: true }) });
    expect(JSON.parse(copyText(copy))).toEqual({ kind: 'sudokUI rating history', format: 1, engine: '1.0', finished: [line], helped: [`${report(WORKED).fixedForm} 0 0 2 0 0 1 1`] });
    expect(readCopy(copyText(copy))).toEqual(copy);
  });

  it('says why a file is not taken: cut off, newer, or something else', () => {
    const text = copyText(copy);
    expect(readCopy(text.slice(0, 150))).toBe('damaged');
    expect(readCopy(text.replace('"format": 1', '"format": 2'))).toBe('newer');
    expect(readCopy(text.replace('2026-12-25', '2026-13-25'))).toBe('damaged');
    for (const other of ['', '{', '[]', 'null', '{"kind": "a shopping list"}']) expect(readCopy(other), other).toBe('other');
  });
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
    'a hint for every digit': { digits: 51 },
    'a hint on its one hard step': { hard: 2, shown: true }
  };
  const list = ({ credits, average }: { credits: number[]; average: number | null }) => (average === null ? `${credits.length} of 5` : `${average}`);

  it('are what the code answers', () => {
    expect(rows).toHaveLength(24);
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
