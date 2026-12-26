// M2: a copy that does not fit, or a device that dies on the way, leaves all
// as it was or has all of it done, and never something between.
import { FILLER } from './browser.mjs';
import { GRADED, NOTE, WORKED, copyFile, gradedLines } from './grids.mjs';
import { differences, inShort, same } from './copies.mjs';

/** 12 solved games, and five puzzles under way that had help */
const BEFORE = {
  // (in the words and the order the app itself writes, as the saves are compared byte for byte)
  'sudokui-stats-v1': {
    state: {
      bands: { Hard: { solves: 12, unassisted: 8, bestMs: 0, totalMs: 0, timed: { solves: 12, bestMs: 137800, totalMs: 3600000 } } },
      techs: { X_WING: { unaided: 12, hinted: 1, lastUsed: '2026-12-02' } },
      game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 }, dailyDays: [], logoRecords: {}
    },
    version: 0
  },
  'sudokui-rating-v1': { state: { engine: '1.0', lines: [], notes: Object.fromEntries(GRADED.map(({ fixedForm }) => [fixedForm, NOTE])), title: null }, version: 1 }
};
/** the copy finishes the five, and tells of help on 31 dailies */
const COPY = copyFile({
  title: 4,
  finished: gradedLines('b', '2026-12-21', true),
  counts: ['2icqgy18doh4m Hard.ms=1500000 Hard.solved=5 Hard.timed=5 X_WING.hint=1 X_WING.own=5'],
  bests: { Hard: [137800, 0] },
  helpedDaily: Array.from({ length: 31 }, (_, i) => i + 30)
});

/**
 * In the page, before the app: every write to the storage is noted. Once
 * `armed` with a number, that many more writes are done and the rest are
 * dropped without a word, as if the device had died there.
 */
const SPY = () => {
  const spy = (window.labSpy = { writes: [], left: Infinity });
  for (const name of ['setItem', 'removeItem']) {
    const real = Storage.prototype[name];
    Storage.prototype[name] = function (key, value) {
      const was = this.getItem(key);
      const size = (text) => (text === null || text === undefined ? 0 : key.length + String(text).length);
      if (spy.left <= 0) return;
      real.call(this, key, value);
      spy.left--;
      spy.writes.push({ key, grows: size(name === 'setItem' ? value : null) - size(was) });
    };
  }
};
/** the note with the texts as they are without the copy (src/state/savesTogether.ts) */
const UNDO = 'sudokui-undo-v1';
const spyFrom = (p, left = Infinity) => p.page.evaluate((left) => Object.assign(window.labSpy, { writes: [], left: left ?? Infinity }), left === Infinity ? null : left);
const spied = (p) => p.page.evaluate(() => window.labSpy.writes);

/**
 * Fills the storage until just this many characters are left, and proves it by trying: with the filler as long as it
 * can be, one character more does not fit. (Chromium takes 5,242,880 characters, keys and values together)
 */
const leaveRoom = (p, room) =>
  p.page.evaluate(([key, room]) => {
    localStorage.removeItem(key);
    const fits = (n) => {
      try {
        localStorage.setItem(key, 'x'.repeat(n));
        return true;
      } catch {
        return false;
      }
    };
    let used = key.length;
    for (const [k, v] of Object.entries({ ...localStorage })) used += k.length + v.length;
    let most = 5_242_880 - used;
    if (!fits(most) || fits(most + 1)) {
      let not = 12_000_000;
      for (most = 0; not - most > 1; ) {
        const n = (most + not) >> 1;
        if (fits(n)) most = n;
        else not = n;
      }
    }
    if (room > most) throw new Error('LAB: more room asked for than there is');
    fits(most - room);
  }, [FILLER, room]);

/** a device as it stands before the copy, its saves, and the copies it gives before and after a proper import */
async function start(t, name) {
  const p = t.profile(name, { seed: BEFORE });
  await p.open('new', `/#p=${WORKED}`, { script: SPY });
  const before = await p.exported();
  const saves = await p.storage();
  await p.choose(COPY);
  await spyFrom(p);
  const { claimsIn, said } = await p.press();
  if (!claimsIn) throw new Error(`LAB: the copy does not come in where there is room: ${said}`);
  const inWrites = await spied(p);
  await spyFrom(p);
  const { claimsOut } = await p.pressTakeOut();
  const outWrites = await spied(p);
  if (!claimsOut) throw new Error('LAB: the copy cannot be taken out where there is room');
  await p.restore(saves);
  await p.bringIn(COPY);
  await p.reload();
  const full = await p.exported();
  if (full.finished.length !== 5 || full.helpedDaily.length !== 31 || full.helped.length) throw new Error(`LAB: a proper import comes to ${inShort(full)}`);
  return { p, before, full, saves, inWrites, outWrites };
}

const sizes = (writes) => writes.map(({ key, grows }) => `${key.replace(/^sudokui-|-v1$/g, '')} ${grows > 0 ? '+' : ''}${grows}`).join(', ');
/** the rooms to try: evenly from none to a little more than the writes ever take one after another, and at the edge of each write */
function rooms(writes) {
  let at = 0;
  const edges = writes.map(({ grows }) => (at += grows));
  const top = Math.max(0, ...edges);
  const step = Math.max(10, Math.ceil(top / 36));
  const all = new Set(edges.flatMap((edge) => [edge - 1, edge]));
  for (let room = 0; room < top + 2 * step; room += step) all.add(room);
  return [...all].filter((room) => room >= 0).sort((a, b) => a - b);
}

/** one try with little room: what the page said, and what is there at once (on the disk, and in the page by a copy it gives) and after a reload */
async function tryRoom({ p, saves, before, full }, room, { undo = false, look = () => {} } = {}) {
  await p.restore(saves);
  await p.choose(COPY);
  if (undo) await p.press();
  await leaveRoom(p, room);
  const bytes = await p.storage();
  const told = undo ? await p.pressTakeOut() : await p.press();
  await look();
  const now = await p.storage();
  const changed = Object.keys(bytes).filter((key) => now[key] !== bytes[key]);
  const atOnce = await p.exported();
  await p.reload();
  const later = await p.exported();
  const [from, to] = undo ? [full, before] : [before, full];
  const claims = undo ? told.claimsOut : told.claimsIn;
  const done = same(atOnce, to) && same(later, to);
  const untouched = !changed.length && same(atOnce, from) && same(later, from);
  const wrong = claims && !done ? 'the page says it is done, and it is not' : !claims && !untouched ? 'the page does not say it is done, and something has changed' : null;
  const state = (copy) => (same(copy, to) ? 'it is all done' : same(copy, from) ? 'all is as before' : `it is a mixture (${inShort(copy)}; not as before: ${differences(copy, from).join(', ')})`);
  return { room, told, later, done: claims && done, wrong, what: `${wrong}: ${changed.length ? `changed on the disk at once: ${changed.join(', ')}` : 'nothing changed on the disk at once'}; in the page ${state(atOnce)}; after a reload ${state(later)}` };
}

async function sweep(t, name, { undo }) {
  const s = await start(t, name);
  const writes = undo ? s.outWrites : s.inWrites;
  const tries = [];
  for (const room of rooms(writes)) tries.push(await tryRoom(s, room, { undo }));
  // (told once for each way it went wrong)
  for (const [what, bad] of Map.groupBy(tries.filter(({ wrong }) => wrong), (one) => one.what))
    t.want(false, `with ${bad[0].room}${bad.length > 1 ? ` to ${bad.at(-1).room}` : ''} characters left (${bad.length} of ${tries.length} rooms): ${what}`);
  const done = tries.filter((one) => one.done).map(({ room }) => room);
  const refused = tries.filter((one) => !one.done).map(({ room }) => room);
  t.want(done.length, 'it never went in, not even with more room than it takes');
  t.note(`${tries.length} rooms from 0 to ${tries.at(-1).room}; done from ${done[0]} characters on${refused.at(-1) > done[0] ? ` but not with ${refused.filter((r) => r > done[0]).join(', ')}` : ''}; with ${refused.at(-1) ?? 'none'} and less it is not, and the page says ${tries.find((one) => !one.done)?.told.said || 'nothing'}; writes: ${sizes(writes)}`);
}

/** the device dies after each write in turn */
async function deaths(t, s, { undo }) {
  const { p, saves, before, full } = s;
  const what = undo ? 'taking out' : 'bringing in';
  const [from, to] = undo ? [full, before] : [before, full];
  const writes = undo ? s.outWrites : s.inWrites;
  const ends = [];
  for (let n = 1; n <= writes.length; n++) {
    await p.open('new', null, { script: SPY });
    await p.restore(saves);
    await p.choose(COPY);
    if (undo) await p.press();
    await spyFrom(p, n);
    if (undo) await p.pressTakeOut();
    else await p.press();
    // (the app goes on in a page whose storage is dead; what it does as it closes is lost too)
    await p.open('new', '/');
    const later = await p.exported();
    ends.push(same(later, to) ? 'done' : same(later, from) ? 'not done' : 'mixed');
    t.want(ends.at(-1) !== 'mixed', `${what}, dead after write ${n} of ${writes.length} (${writes[n - 1].key}): a mixture on reopening (${inShort(later)}; not as before: ${differences(later, from).join(', ')})`);
    await p.bringIn(COPY);
    const again = await p.exported();
    t.want(same(again, full), `${what}, dead after write ${n}: the copy brought in once more comes to ${inShort(again)} (${differences(again, full).join(', ')})`);
  }
  t.note(`${what}: after each of ${writes.length} writes: ${ends.join(', ')}`);
}

export default {
  'refused-290': {
    wanted: 'with 290 characters left the page says that nothing came in, and nothing did',
    async run(t) {
      const s = await start(t, 'refused-290');
      const { told, wrong, what, done, later } = await tryRoom(s, 290, { look: () => t.shot(s.p, 'refused', s.p.you) });
      await t.shot(s.p, 'after-reload');
      t.want(!wrong, what);
      t.want(done || /nothing|not brought|no room/i.test(told.said), `the page does not say that nothing came in: "${told.said}"`);
      t.note(`the page: "${told.said}"; before: ${inShort(s.before)}; after a reload: ${inShort(later)}`);
    }
  },
  'refused-sweep': {
    wanted: 'whatever room is left, all of the copy comes in or nothing changes',
    slow: true,
    run: (t) => sweep(t, 'refused-sweep', { undo: false })
  },
  'refused-undo': {
    wanted: 'whatever room is left, all of the copy goes out again or nothing changes',
    slow: true,
    run: (t) => sweep(t, 'refused-undo', { undo: true })
  },
  killed: {
    wanted: 'the device dies after any write, coming in or going out: all of the copy or nothing of it on reopening',
    slow: true,
    async run(t) {
      const s = await start(t, 'killed');
      await deaths(t, s, { undo: false });
      await deaths(t, s, { undo: true });
    }
  },
  'killed-full': {
    wanted: 'the storage nearly full and the device dead after any write, both at once: all of the copy or nothing of it on reopening, with the storage just as full',
    slow: true,
    async run(t) {
      const s = await start(t, 'killed-full');
      const { p, saves, before, full, inWrites } = s;
      const note = inWrites.find(({ key }) => key === UNDO)?.grows ?? 0;
      let at = 0;
      const top = Math.max(...inWrites.map(({ grows }) => (at += grows)));
      // room for the saves and not for the note, by a hair and by plenty, and for both by a hair
      const tried = [top - note, Math.round(top - note / 2), top - 1, top];
      const ends = [];
      for (const room of tried)
        for (let n = 1; n <= inWrites.length; n++) {
          await p.open('new', null, { script: SPY });
          await p.restore(saves);
          await p.choose(COPY);
          await leaveRoom(p, room);
          await spyFrom(p, n);
          await p.press();
          await p.open('new', '/');
          const later = await p.exported();
          ends.push(same(later, full) ? 'in' : same(later, before) ? 'not in' : 'mixed');
          t.want(ends.at(-1) !== 'mixed', `with ${room} characters left, dead after write ${n}: a mixture on reopening (${inShort(later)}; not as before: ${differences(later, before).join(', ')})`);
        }
      t.note(`with ${tried.join(', ')} characters left, dead after each of ${inWrites.length} writes: ${ends.filter((end) => end === 'not in').length} times nothing came in, ${ends.filter((end) => end === 'in').length} times all of it`);
    }
  }
};
