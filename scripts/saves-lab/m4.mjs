// M4: what the old build's Erase play history has erased stays erased, and
// going back and forth without erasing loses nothing.
import { FIVE, TODAY, dailyOf, easy, fixedFormOf, numberOf, sPuzzle } from './grids.mjs';
import { bare, inShort, lineFor, puzzleOf, same, total } from './copies.mjs';

/** an empty device brings the five solves in */
async function withFive(t, name) {
  const p = t.profile(name);
  await p.open('new');
  const { claimsIn, said } = await p.bringIn(FIVE);
  if (!claimsIn) throw new Error(`LAB: the five solves did not come in: ${said}`);
  return p;
}
async function eraseOnOld(p) {
  await p.open('old');
  await p.erase();
}

/** back on the new build: just this is there. Looked at twice, as the second launch could bring back what the first left */
async function judgeErased(t, p, { solves = 0, dailies = [], s = 0, played = [], old = FIVE }) {
  const oldPuzzles = new Set(old.finished.map(puzzleOf));
  const newPuzzles = new Set(played.map(fixedFormOf));
  let first;
  for (const launch of [1, 2]) {
    await p.open('new');
    const home = await p.home();
    if (launch === 1) await t.shot(p, 'back-on-new', p.you);
    const copy = await p.exported();
    if (launch === 2 && same(copy, first)) return;
    first = copy;
    const time = launch === 1 ? '' : ' at the second launch';
    const is = (what, n, wanted = 0) => t.want(n === wanted, `${n} ${what} instead of ${wanted}${time}`);
    is('solves', total(copy, 'solved'), solves);
    is('old rating lines', copy.finished.filter((line) => oldPuzzles.has(puzzleOf(line)) || !newPuzzles.has(puzzleOf(line))).length);
    is('old notes', copy.helped.length);
    is('daily help', copy.helpedDaily.length);
    is('dailies', copy.daily.length, dailies.length);
    is('doors', copy.doors.length);
    is('S results', Object.keys(copy.s).length, s);
    t.want(copy.title === null, `title ${copy.title} is back${time}`);
    t.want(!Object.values(copy.bests).some(([ms]) => ms === FIVE.bests.Hard[0]), `the old best time is back${time}`);
    if (!solves) t.want(!/Solved|solved/.test(home), `You shows: ${home.slice(0, 90)}${time}`);
    t.note(`after the erase and back${time}: ${inShort(copy)}`);
  }
}

export default {
  'erase-first': {
    wanted: 'five solves brought in, erased on the old build: nothing is there',
    async run(t) {
      const p = await withFive(t, 'erase-first');
      await eraseOnOld(p);
      await judgeErased(t, p, {});
    }
  },
  'erase-first-daily': {
    wanted: 'the same, and one daily solved on the old build since: just that one',
    async run(t) {
      const p = await withFive(t, 'erase-first-daily');
      await eraseOnOld(p);
      await p.solveDaily();
      await judgeErased(t, p, { solves: 1, dailies: [TODAY], played: [dailyOf(TODAY)] });
    }
  },
  'erase-solved': {
    wanted: 'five brought in and one solved, erased on the old build: nothing is there',
    async run(t) {
      const p = await withFive(t, 'erase-solved');
      await p.solvePuzzle(easy(0));
      const old = await p.exported();
      await eraseOnOld(p);
      await judgeErased(t, p, { old });
    }
  },
  'erase-solved-daily': {
    wanted: 'the same, and one daily solved on the old build since: just that one',
    async run(t) {
      const p = await withFive(t, 'erase-solved-daily');
      await p.solvePuzzle(easy(0));
      const old = await p.exported();
      await eraseOnOld(p);
      await p.solveDaily();
      await judgeErased(t, p, { solves: 1, dailies: [TODAY], played: [dailyOf(TODAY)], old });
    }
  },
  'erase-solved-other': {
    wanted: 'the same, and an ordinary puzzle and an S puzzle solved on the old build since: just those',
    async run(t) {
      const p = await withFive(t, 'erase-solved-other');
      await p.solvePuzzle(easy(0));
      const old = await p.exported();
      await eraseOnOld(p);
      const s = sPuzzle('Easy', 0);
      await p.solvePuzzle(easy(1));
      await p.solvePuzzle(s);
      await judgeErased(t, p, { solves: 2, s: 1, played: [easy(1), s], old });
    }
  },
  'erase-help': {
    wanted: 'no solve, only hints on a puzzle and on two dailies; erased, and one of the dailies solved on the old build: no help is remembered',
    async run(t) {
      const p = t.profile('erase-help');
      await p.open('new', `/#p=${easy(3)}`);
      await p.hint();
      for (const day of ['2026-12-24', TODAY]) {
        await p.go(`/daily/${day}`);
        await p.hint();
      }
      const before = await p.exported();
      if (before.helped.length !== 3 || before.helpedDaily.length !== 2) throw new Error(`LAB: the help was not noted: ${inShort(before)}`);
      await eraseOnOld(p);
      await p.solveDaily();
      await judgeErased(t, p, { solves: 1, dailies: [TODAY], played: [dailyOf(TODAY)] });
      const copy = await p.exported();
      t.want(total(copy, 'alone') === 1, 'the daily solved without help since counts as helped');
      t.want(!(await p.save('daily')).played?.[numberOf(TODAY)]?.assisted, 'the daily save says that the daily had help');
    }
  },
  'keep-rollback': {
    wanted: 'solves and a copy on the new build, two solves on the old one: all is there (control)',
    async run(t) {
      const p = t.profile('keep-rollback');
      await p.open('new', `/#p=${easy(0)}`);
      await p.play();
      await p.bringIn(FIVE);
      await p.solvePuzzle(easy(1));
      const before = await p.exported();
      await p.open('old', `/#p=${easy(2)}`);
      await p.play();
      await p.solveDaily();
      await p.open('new');
      await t.shot(p, 'back-on-new');
      const after = await p.exported();
      t.want(total(before, 'solved') === 7, `${total(before, 'solved')} solves before the old build instead of 7`);
      t.want(total(after, 'solved') === 9, `${total(after, 'solved')} solves instead of 9`);
      t.want(total(after, 'alone') === 9, `${total(after, 'alone')} solves without help instead of 9`);
      t.want(before.finished.every((line) => after.finished.map(bare).includes(bare(line))), 'a rating line is gone or changed');
      t.want(after.title === before.title && before.title === FIVE.title, `title ${after.title} instead of ${before.title}`);
      t.want(after.helped.join() === before.helped.join() && after.helped.length === 1, 'the note is gone or changed');
      t.want([...FIVE.daily, TODAY].every((day) => after.daily.includes(day)), `dailies ${after.daily}`);
      t.want(after.helpedDaily.join() === FIVE.helpedDaily.join(), `daily help ${after.helpedDaily}`);
      t.want(after.doors.join() === FIVE.doors.join() && Object.keys(after.s).join() === Object.keys(FIVE.s).join(), 'a door or an S result is gone');
      t.note(`before: ${inShort(before)}; after: ${inShort(after)}`);
    }
  },
  'keep-twice': {
    wanted: 'new, old, new, old, new, with a solve in each: nothing is lost (control)',
    async run(t) {
      const p = t.profile('keep-twice');
      const builds = ['new', 'old', 'new', 'old', 'new'];
      for (const [i, build] of builds.entries()) {
        await p.open(build, `/#p=${easy(i)}`);
        await p.play();
      }
      await p.open('new');
      const copy = await p.exported();
      t.want(total(copy, 'solved') === 5 && total(copy, 'alone') === 5, `${total(copy, 'solved')} solves, ${total(copy, 'alone')} without help, instead of 5`);
      for (const i of [0, 2, 4]) t.want(lineFor(copy, fixedFormOf(easy(i))), `the rating line of solve ${i + 1} is gone`);
      t.note(inShort(copy));
    }
  },
  'keep-two-tabs': {
    wanted: 'two tabs of the new build, solves in both by turns: nothing is lost (control)',
    async run(t) {
      const p = t.profile('keep-two-tabs');
      await p.open('new', `/#p=${easy(0)}`);
      await p.play();
      const first = p.page;
      const second = await p.newTab(`/#p=${easy(1)}`);
      await p.play();
      await p.turnTo(first);
      await p.solvePuzzle(easy(2));
      await p.turnTo(second);
      await p.solvePuzzle(easy(3));
      await p.turnTo(first);
      await p.bringIn(FIVE);
      await p.open('new');
      const copy = await p.exported();
      t.want(total(copy, 'solved') === 9, `${total(copy, 'solved')} solves instead of 9`);
      t.want(copy.finished.length === 9, `${copy.finished.length} rating lines instead of 9`);
      t.want(copy.title === FIVE.title, `title ${copy.title}`);
      t.note(inShort(copy));
    }
  }
};
