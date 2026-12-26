// The saves lab: what may never happen to a player's history, played through
// in real Chromium profiles that go from one build to another and back. For
// each release, before it goes out (docs/sudokui-rating-app.md, section 5).
//
//   node scripts/saves-lab/run.mjs --new <dist of the build under test> --old <dist of the release it follows> [--shots <folder>] [case ...]
//
// The old build, in a folder beside this one:
//   git worktree add ../sudokui-old v2.1.1 && cd ../sudokui-old && npm ci && npm run build
//
// No case named: all of them, in 5 to 15 minutes (LAB_AT_ONCE: how many browsers
// at a time, 4). "m1" to "m5" stand for the cases of a finding of the release
// review of 25 December 2026 (Astra).
// Each case says what is WANTED, so on a build with the fault it fails. The
// exit code is the number of FAILs. A FAIL that begins with LAB is no
// judgement of the build: the case could not be played through, and with
// --shots there is a picture of where it stopped.
//
// browser.mjs  a person at a browser: one profile, two builds, the page's own buttons
// grids.mjs    puzzles, and copies written by hand (with the source of this checkout; LAB_SOURCE: another's)
// copies.mjs   two copies compared by what they say
// m1.mjs ...   the cases, one file for each finding
//
// Nothing of the build is changed, but in some cases the browser is made to
// be a bad one by a script before the app: killed and killed-full (the storage
// dies after so many writes), quiet-storage, and the count of writes in refused-*.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { Profile, buildAt, stopHere, sweepProfiles } from './browser.mjs';
import m1 from './m1.mjs';
import m2 from './m2.mjs';
import m3 from './m3.mjs';
import m4 from './m4.mjs';
import m5 from './m5.mjs';

const GROUPS = { M1: m1, M2: m2, M3: m3, M4: m4, M5: m5 };
const CASES = Object.entries(GROUPS).flatMap(([group, cases]) => Object.entries(cases).map(([name, one]) => ({ group, name, ...one })));
const AT_ONCE = Number(process.env.LAB_AT_ONCE) || 4;
const LONGEST = 8 * 60_000;

const { values, positionals } = parseArgs({ allowPositionals: true, options: { new: { type: 'string' }, old: { type: 'string' }, shots: { type: 'string' } } });
if (!values.new || !values.old) {
  console.error('node scripts/saves-lab/run.mjs --new <dist> --old <dist of the release before> [--shots <folder>] [case ...]\ncases: ' + CASES.map((c) => c.name).join(' '));
  process.exit(255);
}
const unknown = positionals.filter((name) => !GROUPS[name.toUpperCase()] && !CASES.some((c) => c.name === name));
if (unknown.length) {
  console.error(`no such case: ${unknown.join(', ')}`);
  process.exit(255);
}
const builds = { new: buildAt(values.new), old: buildAt(values.old) };
if (builds.new.script === builds.old.script) console.log('NOTE: the two folders hold the same build');
if (values.shots) fs.mkdirSync(values.shots, { recursive: true });
const chosen = CASES.filter((c) => !positionals.length || positionals.includes(c.name) || positionals.some((name) => name.toUpperCase() === c.group));

/** what several cases need, made once */
const shared = new Map();
let stopped = false;
const profiles = new Set();

/** what a case has in hand: profiles, what it wants, what it saw */
class Trial {
  constructor(name) {
    Object.assign(this, { name, wrong: [], saw: [], mine: [], shots: 0 });
  }
  profile(name, options) {
    const profile = new Profile(builds, name, options);
    profiles.add(profile);
    this.mine.push(profile);
    return profile;
  }
  once(what, make) {
    if (!shared.has(what)) shared.set(what, make());
    return shared.get(what);
  }
  want(ok, otherwise) {
    if (!ok && !this.wrong.includes(otherwise)) this.wrong.push(otherwise);
  }
  note(text) {
    this.saw.push(text);
  }
  async shot(profile, label, what = profile.page) {
    if (values.shots) await what.screenshot({ path: path.join(values.shots, `${this.name}-${++this.shots}-${label}.png`) }).catch(() => {});
  }
}

async function play({ name, group, wanted, run }) {
  const trial = new Trial(name);
  const began = Date.now();
  let late;
  let lab = false;
  try {
    await Promise.race([run(trial), new Promise((_, fail) => (late = setTimeout(() => fail(new Error('LAB: it took too long')), LONGEST)))]);
  } catch (e) {
    lab = true;
    trial.wrong.unshift(`LAB: ${String(e.message).replace(/^LAB: /, '').replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 4).join(' ')}`);
    const last = trial.mine.findLast((p) => p.context);
    if (last?.page) await trial.shot(last, 'lab-stopped');
  } finally {
    clearTimeout(late);
  }
  const errors = trial.mine.flatMap((p) => p.pageErrors).filter((e) => e.startsWith('new'));
  if (errors.length) trial.note(`page errors: ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
  for (const p of trial.mine) {
    await p.remove();
    profiles.delete(p);
  }
  const verdict = trial.wrong.length ? 'FAIL' : 'PASS';
  console.log(`CASE ${name} ${verdict} ${[...trial.wrong, ...trial.saw.map((s, i) => (i || !trial.wrong.length ? s : `[seen] ${s}`))].join('; ')}`);
  return { group, name, verdict, lab, wanted, seconds: Math.round((Date.now() - began) / 1000) };
}

async function clear() {
  for (const p of profiles) await p.remove();
  await sweepProfiles();
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
  process.on(signal, () => {
    stopped = true;
    stopHere();
    clear().finally(() => process.exit(254));
  });

const began = Date.now();
console.log(`new: ${builds.new.dir} (${path.basename(builds.new.script)})\nold: ${builds.old.dir} (${path.basename(builds.old.script)})\n`);
// the long ones first, so that none is left over at the end
const queue = [...chosen].sort((a, b) => Number(!!b.slow) - Number(!!a.slow));
const results = [];
await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
  while (queue.length && !stopped) results.push(await play(queue.shift()));
}));
// (stopped by a signal: the end is there, not here)
if (stopped) await new Promise(() => {});
await clear();

results.sort((a, b) => chosen.findIndex((c) => c.name === a.name) - chosen.findIndex((c) => c.name === b.name));
const width = Math.max(...results.map((r) => r.name.length));
console.log('');
for (const { group, name, verdict, lab, seconds, wanted } of results) console.log(`${group}  ${name.padEnd(width)}  ${verdict}${lab ? ' (LAB)' : ''}  ${String(seconds).padStart(3)} s  ${wanted}`);
const fails = results.filter((r) => r.verdict === 'FAIL').length;
console.log(`\n${results.length} cases, ${results.length - fails} PASS, ${fails} FAIL${results.some((r) => r.lab) ? ` (${results.filter((r) => r.lab).length} could not be judged)` : ''}, ${Math.round((Date.now() - began) / 1000)} s`);
process.exit(fails);
