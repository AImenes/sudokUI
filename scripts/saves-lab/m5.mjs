// M5: the help a copy tells of is there afterwards, and the same help is not charged twice.
import { FORCED, NOTE, TURNS, copyFile, easy, fixedFormOf, manyForms, noteText, singles, turned } from './grids.mjs';
import { inShort, lineFor, noteFor, total } from './copies.mjs';

/** help on this many other puzzles left unfinished: as many as the app kept when the fault was found */
const own = manyForms(500);
const HELPED = { 'sudokui-rating-v1': { state: { engine: '1.0', lines: [], notes: Object.fromEntries(own.map((form) => [form, NOTE])), title: null }, version: 1 } };
/** a copy with a solve and this many notes. The puzzle's own stands first: a list cut at its beginning loses it */
const copyWith = (form, many) => copyFile({ helped: [form, ...manyForms(many - 1, 500)].map((one) => noteText(one)), counts: ['anothersolve Hard.alone=1 Hard.ms=300000 Hard.solved=1 Hard.timed=1'] });

/** what You says when such a copy with a little help comes in, on a device that has little: all of it is kept */
const ordinary = (t) =>
  t.once('ordinary help', async () => {
    const p = t.profile('ordinary-help');
    await p.open('new', `/#p=${easy(9)}`);
    const { sentences } = await p.bringIn(copyWith(fixedFormOf(easy(8)), 3));
    await p.close();
    return new Set(sentences);
  });

/** the copy comes in, and the help it told of is looked for. Then the puzzle is solved without more help: it had some */
async function judgeNotes(t, p, copy, form, name, back = async () => {}) {
  const known = await ordinary(t);
  const asked = await p.choose(copy);
  if (!asked.asked) throw new Error(`LAB: the copy was not asked about: ${asked.sentences.join(' ')}`);
  const told = await p.press();
  if (!told.claimsIn) throw new Error(`LAB: the copy did not come in: ${told.said}`);
  await t.shot(p, name.replaceAll(' ', '-'), p.you);
  await p.dismiss();
  const now = await p.exported();
  const there = new Set(now.helped.map((note) => note.slice(0, 81)));
  const left = copy.helped.filter((note) => !there.has(note.slice(0, 81))).length;
  const lost = own.filter((one) => !there.has(one)).length;
  const word = [...new Set([...asked.sentences, ...told.sentences])].filter((s) => !known.has(s) && /help|note|left|kept|puzzles?\b/i.test(s) && !/^Puzzles [a-z ]+$/.test(s)).join(' ');
  t.want(there.has(form), `${name}: the note for the puzzle is not there`);
  t.want(!left || word, `${name}: ${left} of the ${copy.helped.length} notes in the copy were left out, and the page says nothing of it`);
  await back();
  await p.play();
  const after = await p.exported();
  const line = lineFor(after, form);
  t.want(!line || line.split(' ')[4] !== 'alone', `${name}: the puzzle counts as solved without help`);
  t.note(`${name}: ${now.helped.length} notes after, ${left} of the copy's and ${lost} of the device's own left out${word ? `; it says "${word}"` : ''}; the solve ${line ? `stands as "${line.split(' ')[4]}" in the rating` : 'has no line in the rating'}, and in the counts by level as one ${total(after, 'alone') > total(now, 'alone') ? 'without' : 'with'} help`);
}

export default {
  'note-limit': {
    wanted: 'a device with 500 notes: the one for the puzzle on the board comes in with the copy, its rating line says so, and any note left out is told of',
    async run(t) {
      const puzzle = easy(6);
      const form = fixedFormOf(puzzle);
      for (const many of [1, 1000, 3000]) {
        const p = t.profile('note-limit', { seed: HELPED });
        await p.open('new', `/#p=${puzzle}`);
        const before = await p.exported();
        if (before.helped.length !== 500) throw new Error(`LAB: ${before.helped.length} notes before the copy`);
        await judgeNotes(t, p, copyWith(form, many), form, `${many} in the copy`);
        await p.close();
      }
    }
  },
  'note-parked': {
    wanted: 'the same for the puzzle that is set aside',
    async run(t) {
      const puzzle = easy(7);
      const form = fixedFormOf(puzzle);
      for (const many of [1, 1000]) {
        const p = t.profile('note-parked', { seed: HELPED });
        await p.open('new', `/#p=${puzzle}`);
        await p.play({ cells: 1 });
        await p.go(`/#p=${easy(8)}`);
        if ((await p.save('game')).setAside?.info?.puzzle !== puzzle) throw new Error('LAB: the first game is not set aside');
        await judgeNotes(t, p, copyWith(form, many), form, `${many} in the copy`, async () => {
          await p.page.getByRole('button', { name: 'Back to it' }).first().click();
          await p.page.waitForFunction((puzzle) => JSON.parse(localStorage.getItem('sudokui-game-v1')).state.info.puzzle === puzzle, puzzle);
          await p.page.waitForTimeout(200);
        });
        await p.close();
      }
    }
  },
  'same-step': {
    wanted: 'a digit shown on one form of a puzzle and again on another form of it is charged once, whichever comes first',
    async run(t) {
      const form = fixedFormOf(FORCED);
      if (singles(FORCED).length !== 1) throw new Error('LAB: the first step is not forced');
      const p = t.profile('same-step');
      await p.open('new');
      const fresh = await p.storage();
      const charged = (copy) => Number(noteFor(copy, form)?.split(' ')[1] ?? NaN);
      /** on a device with nothing (but perhaps a copy): the first digit shown, and put on the board */
      const reveal = async (turn, copy) => {
        await p.restore(fresh, `/#p=${turned(FORCED, turn)}`);
        if (copy) await p.bringIn(copy);
        const step = await p.hint({ apply: true });
        const [cell, digit] = singles(FORCED)[0].split(' ').map(Number);
        if (step?.cell !== turn.cell(cell) || step.digit !== turn.digit(digit)) throw new Error(`LAB: the hint is another one: ${JSON.stringify(step)}`);
        return p.exported();
      };
      const results = [];
      const plain = await reveal(TURNS.unchanged);
      if (charged(plain) !== 1) throw new Error(`LAB: one digit shown is charged as ${charged(plain)}: ${inShort(plain)}`);
      for (const [name, turn] of Object.entries(TURNS)) {
        const other = await reveal(turn);
        const [there, back] = [charged(await reveal(turn, plain)), charged(await reveal(TURNS.unchanged, other))];
        t.want(there === 1, `${name}: ${there} digits charged`);
        t.want(back === 1, `${name} first, then the plain board: ${back} digits charged`);
        results.push(`${name} ${there}/${back}`);
      }
      t.note(`digits charged, the plain board first / last: ${results.join(', ')}`);
    }
  }
};
