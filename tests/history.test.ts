/**
 * A player's whole history on several devices (src/state/history.ts;
 * docs/sudokui-rating-app.md, section 5). A device here is a browser's
 * storage and a page opened on it; what is done on it goes through the
 * stores as a real solve does, and a copy goes from one to another as the
 * file does. Beside it stands the plainest account there is, the set of the
 * solves themselves, so that every figure shown can be held against what was
 * really done: never more than that, and all of it unless a phone was copied
 * whole. Then what breaks things: a storage that fails at any single write,
 * a page that has lost the play, a build from before all this, a wrong
 * clock. And the dailies: a copy can stop a time, and never start one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';

/** the storage of the device in hand, what is written to it, and how it fails */
let disk = new Map<string, string>();
let writes: string[] = [];
let fails: ((key: string, value: string) => boolean) | null = null;
/** the characters it holds at the most, for the page that opens after one that died too */
let quota = Infinity;
const sizeOf = (all: Map<string, string>) => [...all].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
/** what the storage held after each change of it, for a page that dies there */
let film: Map<string, string>[] | null = null;
/** a browser set to keep nothing for the site: no storage to be had, or one that takes everything and holds nothing */
let blocked: 'closed' | 'deaf' | null = null;
const browserStorage = {
  getItem: (k: string) => disk.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (fails?.(k, v) || sizeOf(disk) - (disk.get(k)?.length ?? -k.length) + v.length > quota) throw new DOMException('full', 'QuotaExceededError');
    if (blocked) return;
    writes.push(k);
    disk.set(k, v);
    film?.push(new Map(disk));
  },
  removeItem: (k: string) => {
    disk.delete(k);
    film?.push(new Map(disk));
  }
};
Object.defineProperty(globalThis, 'localStorage', {
  get: () => {
    if (blocked === 'closed') throw new DOMException('closed', 'SecurityError');
    return browserStorage;
  }
});

/** every time sent, and whether the network is there */
let posts: any[] = [];
let offline = false;
(globalThis as any).fetch = async (_: string, init?: RequestInit) => {
  if (offline) throw new TypeError('offline');
  const body = init?.body ? JSON.parse(String(init.body)) : undefined;
  if (init?.method === 'POST') posts.push(body);
  return new Response(JSON.stringify({ ok: true, accepted: true, stats: { no: body?.no ?? 0, count: 3, median: null } }), { status: 200, headers: { 'content-type': 'application/json' } });
};

const { report } = await import('../src/sudokuiRating');
/** the engine's worker, answering at once */
(globalThis as any).Worker = class {
  onmessage: ((e: MessageEvent) => void) | null = null;
  postMessage(puzzle: string) {
    queueMicrotask(() => this.onmessage?.({ data: report(puzzle) } as MessageEvent));
  }
  terminate() {}
};

const { bringIn, countHere, historyCopy, isStopped, keepCopy, mend, openCopy, progressOf, solvesOf, takeOut, useHistory, HISTORY_KEY } = await import('../src/state/history');
const { useStats } = await import('../src/state/stats');
const { useDailyStats, keepsHelp, DAILY_HELP_KEY } = await import('../src/state/dailyStats');
const { useRatingHistory, noteHelp, noteSolved, ratingFrom, startOver, RATING_KEY } = await import('../src/state/ratingHistory');
const { useGame, keepHelp } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { play: page, HOLDER_KEY } = await import('../src/state/play');
const { UNDO_KEY } = await import('../src/state/savesTogether');
const { copyText, readCopy } = await import('../src/progress/copy');
const { isBase } = await import('../src/progress/counts');
const { startDaily, startDoor } = await import('../src/ui/links');
const { VictoryDialog } = await import('../src/ui/Dialogs');
const { adventNo } = await import('../src/content/advent');
const { dailyDate, dailyNumber } = await import('../src/content/dailies');
const { numberedLogoPuzzle, logoKey } = await import('../src/content/logoPuzzles');
const { LEVELS } = await import('../src/engine/ratings');
const { gridToString, parseGrid } = await import('../src/engine/board');
const { solve: solutionOf } = await import('../src/engine/bruteForce');
const { VERSION } = await import('../src/sudokuiRating/parameters');
const { default: dailies } = await import('../src/content/dailies.json');

import type { FoundCopy, Progress } from '../src/state/history';
import type { Copy } from '../src/progress/copy';
import type { Line } from '../src/personalRating/history';
import type { Level, Tech } from '../src/engine/ratings';
import type { GameInfo } from '../src/state/gameStore';

const STATS_KEY = 'sudokui-stats-v1';
const DAILY_KEY = 'sudokui-daily-v1';
const STORES = [useGame, useStats, useDailyStats, useRatingHistory, useHistory] as unknown as {
  getInitialState: () => object;
  setState: (state: object, replace: true) => void;
  persist: { rehydrate: () => void; getOptions: () => { name?: string } };
}[];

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
  return { next, upTo, of: <T,>(list: readonly T[]): T => list[upTo(list.length)] };
}
type Dice = ReturnType<typeof dice>;

const on = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00`));
const later = (days: number) => vi.setSystemTime(new Date(Date.now() + days * 86_400_000));

// ---- what was done, plainly

/** a solve, as the plain account has it: each is itself, and no other */
interface Did {
  level: Level;
  ms: number;
  alone: boolean;
  /** false: the solution was handed over, so its time counts for nothing */
  timed: boolean;
  /** done before 2.0.0: its time stands apart */
  before?: true;
  finds?: Partial<Record<Tech, number>>;
  hints?: Partial<Record<Tech, number>>;
  /** the daily's day, the door ("2025-3"), the number of the S puzzle */
  day?: string;
  door?: string;
  s?: number;
  /** a puzzle for the rating, by its place among the dailies */
  puzzle?: number;
}

const none = () => ({ solves: 0, unassisted: 0, bestMs: 0, totalMs: 0, timed: { solves: 0, bestMs: 0, totalMs: 0 } });
/** the past in figures that can be compared, whatever order they stand in */
function figures({ bands, techs, logoRecords, dailyDays, doors }: Progress) {
  return {
    bands: Object.fromEntries(Object.entries(bands).map(([level, band]) => [level, { ...none(), ...band }])) as Partial<Record<Level, ReturnType<typeof none>>>,
    techs: Object.fromEntries(Object.entries(techs).map(([tech, { unaided, hinted }]) => [tech, { unaided, hinted }])),
    s: logoRecords,
    days: [...dailyDays].sort(),
    doors: [...doors].sort()
  };
}
type Figures = ReturnType<typeof figures>;
const faster = (a: number, b: number) => (a && b ? Math.min(a, b) : a || b);

/** the figures a set of solves comes to */
function sumOf(all: Iterable<Did>): Figures {
  const out: Figures = { bands: {}, techs: {}, s: {}, days: [], doors: [] };
  for (const { level, ms, alone, timed, before, finds, hints, day, door, s } of all) {
    const band = (out.bands[level] ??= none());
    band.solves++;
    if (alone) band.unassisted++;
    const times = before ? band : band.timed;
    if (before || timed) {
      times.totalMs += ms;
      times.bestMs = faster(times.bestMs, ms);
      if (!before) band.timed.solves++;
    }
    for (const [how, many] of [['unaided', finds], ['hinted', hints]] as const)
      for (const [tech, n] of Object.entries(many ?? {})) (out.techs[tech] ??= { unaided: 0, hinted: 0 })[how] += n!;
    if (day && !out.days.includes(day)) out.days.push(day);
    if (door && !out.doors.includes(door)) out.doors.push(door);
    if (s) {
      const key = logoKey(level, s);
      const best = out.s[key];
      out.s[key] = alone ? Math.min(best ?? ms, ms) : best ?? null;
    }
  }
  out.days.sort();
  out.doors.sort();
  return out;
}

// ---- the devices

const shown = () => progressOf(useStats.getState(), useDailyStats.getState().played, useHistory.getState());
const solved = () => solvesOf(shown().bands).solved;
/** all that is kept of the past, whatever name it is counted under: for "nothing has changed" */
function everything() {
  const { lines, notes, title } = useRatingHistory.getState();
  return { shown: figures(shown()), lines, notes, title, stops: [...useHistory.getState().stops].sort((a, b) => a - b), helped: useDailyStats.getState().helped };
}
/** the same, as text that is the same for the same things */
const word = (value: unknown): string => JSON.stringify(value, (_, one) => (one && typeof one === 'object' && !Array.isArray(one) ? Object.fromEntries(Object.entries(one).sort(([a], [b]) => (a < b ? -1 : 1))) : one));

/** a puzzle of the dailies' list as a game of it has it */
const infos = new Map<number, GameInfo>();
function infoOf(place: number): GameInfo {
  let info = infos.get(place);
  if (!info) {
    const { puzzle, level, score } = dailies[place];
    info = { puzzle, level, score, solution: gridToString(solutionOf(parseGrid(puzzle)!)!) } as unknown as GameInfo;
    infos.set(place, info);
  }
  return info;
}

interface File {
  text: string;
  did: ReadonlySet<Did>;
}

let inHand: Device | null = null;
/** in a browser with Web Locks the page that plays has its name there */
const held = (disk: Map<string, string>) => (page.role === 'player' ? disk.set(HOLDER_KEY, page.id) : disk);

class Device {
  disk = new Map<string, string>();
  /** all that this device should know of: what was done on it, and what copies brought */
  did = new Set<Did>();

  /** a phone that has played since before counts had names: its record as an older build left it */
  static older(did: Did[]): Device {
    const device = new Device();
    const { bands, techs, s, days } = sumOf(did);
    const state = {
      bands: Object.fromEntries(Object.entries(bands).map(([level, { timed, ...band }]) => [level, timed.solves ? { ...band, timed } : band])),
      techs: Object.fromEntries(Object.entries(techs).map(([tech, stat]) => [tech, { ...stat, lastUsed: '2026-10-01' }])),
      logoRecords: s,
      dailyDays: days,
      game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 }
    };
    device.disk.set(STATS_KEY, JSON.stringify({ state, version: 0 }));
    did.forEach((one) => device.did.add(one));
    return device;
  }

  /** a page opened on it, as src/main.tsx opens one: the saves read, then the counts under a name for today */
  open(): this {
    keepCopy();
    fails = null;
    // (what the page before had in its memory is of another device)
    const room = quota;
    quota = Infinity;
    disk = held(new Map());
    for (const store of STORES) store.setState(store.getInitialState(), true);
    disk = held(this.disk);
    quota = room;
    // (each store reads its save as its module loads, and the page mends once it has the play)
    const read = () => STORES.forEach((store) => disk.has(store.persist.getOptions().name!) && store.persist.rehydrate());
    read();
    mend();
    read();
    inHand = this;
    countHere();
    return this;
  }
  use(): this {
    return inHand === this ? this : this.open();
  }

  /** a solve, told to the stores as the game tells it (gameStore.ts, recordWin) */
  solve(some: Partial<Did> = {}): Did {
    this.use();
    const did: Did = { level: 'Hard', ms: 600_000, alone: true, timed: true, ...some };
    const { level, ms, alone, timed, finds, hints, day, door, s, puzzle } = did;
    const stats = useStats.getState();
    for (const [tech, n] of Object.entries(finds ?? {})) for (let i = 0; i < n!; i++) stats.recordUnaided(tech as Tech);
    for (const [tech, n] of Object.entries(hints ?? {})) for (let i = 0; i < n!; i++) stats.recordHinted(tech as Tech);
    const info = puzzle === undefined ? null : infoOf(puzzle);
    if (info && !alone) noteHelp({ info, assisted: false }, { act: 'check', board: 'a board' });
    countHere();
    stats.recordSolve(level, ms, alone, day, timed, s ? numberedLogoPuzzle(level, s).puzzle : undefined);
    const no = day ? dailyNumber(day) : door ? adventNo(Number(door.slice(0, 4)), Number(door.slice(5))) : null;
    if (no) useDailyStats.getState().recordPlayed(no, { date: day ?? '', level, score: 1, seconds: Math.floor(ms / 1000), assisted: !alone, ...(isStopped(no) ? { untimed: true } : {}) });
    if (info) noteSolved({ info, assisted: !alone, autoCandidates: false, ms });
    countHere();
    this.did.add(did);
    return did;
  }
  /** many alike, a little quicker each time */
  solves(many: number, some: Partial<Did> = {}): this {
    for (let i = 0; i < many; i++) this.solve({ ...some, ms: (some.ms ?? 600_000) - i });
    return this;
  }

  file(): File {
    this.use();
    const text = historyCopy();
    if (text === null) throw new Error('no copy');
    return { text, did: new Set(this.did) };
  }

  /** a copy opened and brought in; what it said before is held against what there is after */
  bring({ text, did }: File): FoundCopy {
    this.use();
    const found = openCopy(text);
    if (typeof found === 'string') throw new Error(found);
    const was = everything();
    expect(bringIn(found.copy)).toBe('in');
    const now = everything();
    tellsWhatComes(found, was, now);
    for (const one of did) this.did.add(one);
    return found;
  }

  /** every figure shown is the figure of what was done, and so are the puzzles for the rating */
  right(): this {
    this.use();
    expect(figures(shown())).toEqual(sumOf(this.did));
    this.rightLines();
    return this;
  }
  rightLines() {
    const puzzles = new Set([...this.did].flatMap(({ puzzle }) => (puzzle === undefined ? [] : [puzzle])));
    expect(useRatingHistory.getState().lines).toHaveLength(puzzles.size);
  }

  /** the phone copied whole: its storage, name and all */
  clone(): Device {
    this.use();
    const twin = new Device();
    twin.disk = new Map(this.disk);
    this.did.forEach((one) => twin.did.add(one));
    return twin;
  }
}

/** the question before a copy comes in tells what there is after it */
function tellsWhatComes(found: FoundCopy, was: ReturnType<typeof everything>, now: ReturnType<typeof everything>) {
  const count = (of: (all: ReturnType<typeof everything>) => number) => ({ here: of(was), added: of(now) - of(was) });
  const solves = (all: Figures) => Object.values(all.bands).reduce((sum, band) => sum + band!.solves, 0);
  expect(found.solved).toMatchObject(count((all) => solves(all.shown)));
  expect(found.daily).toEqual(count((all) => all.shown.days.length));
  expect(found.doors).toEqual(count((all) => all.shown.doors.length));
  expect(found.s).toEqual(count((all) => Object.keys(all.shown.s).length));
  expect(found.rated).toEqual(count((all) => all.lines.length));
  if (found.number) expect(found.number).toMatchObject({ here: ratingFrom(was.lines, was.title).number, then: ratingFrom(now.lines, now.title).number });
  // whatever is new is told; that nothing is said to be new without cause is held below, where it is
  if (word(was) !== word(now)) expect(found.news).toBe(true);
  for (const gain of [found.solved, found.daily, found.doors, found.s, found.rated]) expect(gain.added).toBeGreaterThanOrEqual(0);
}

/** what a copy here says before it comes in, and whether anything changes when it does */
function newsOf(text: string): { news: boolean; changed: boolean } {
  const found = openCopy(text);
  if (typeof found === 'string') throw new Error(found);
  const was = word(everything());
  expect(bringIn(found.copy)).toBe('in');
  return { news: found.news, changed: word(everything()) !== was };
}
const NOTHING_NEW = { news: false, changed: false };

/** a copy as a file, from a few of its parts */
const fileOf = (some: Partial<Copy>): string =>
  copyText({ engine: VERSION, title: null, lines: [], notes: {}, counts: {}, bests: {}, s: {}, days: [], doors: [], helpedDays: [], ...some }, '2026-12-10');
const opened = (text: string): FoundCopy => {
  const found = openCopy(text);
  if (typeof found === 'string') throw new Error(found);
  return found;
};

beforeEach(() => {
  quota = Infinity;
  vi.useFakeTimers({ toFake: ['Date'] });
  on('2026-12-10');
  // names made at random, but the same in every run
  const d = dice(26);
  vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((list) => {
    for (let i = 0; i < (list as Uint8Array).length; i++) (list as Uint8Array)[i] = d.upTo(256);
    return list;
  });
  page.role = 'solo';
  fails = null;
  film = null;
  blocked = null;
  posts = [];
  offline = false;
  inHand = null;
  disk = new Map();
  useSettings.setState({ autoSendDaily: false, dontCount: true, confirmAssist: false, celebrate: false, practiceFastForward: false, lang: 'en', ratingShown: 'hodoku', personalRating: true, showProgress: true });
});
afterEach(() => {
  page.role = 'solo';
  fails = null;
  film = null;
  blocked = null;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('from device to device', () => {
  it('phone to tablet to phone, with solves on each in between: everything comes along, once', () => {
    const [phone, tablet] = [new Device(), new Device()];
    phone.solve({ level: 'Easy', ms: 200_000, finds: { NAKED_SINGLE: 4, X_WING: 1 }, puzzle: 0 });
    phone.solve({ level: 'Hard', ms: 900_000, alone: false, hints: { X_WING: 2 }, puzzle: 1 });
    phone.solve({ level: 'Medium', ms: 400_000, day: '2026-12-08' });
    phone.solve({ level: 'Hard', s: 7, ms: 500_000 });
    phone.solve({ level: 'Easy', door: '2026-3', ms: 100_000 });
    tablet.solve({ level: 'Easy', ms: 150_000, puzzle: 2 });
    tablet.solve({ level: 'Extreme', ms: 3_000_000, timed: false });
    tablet.solve({ level: 'Hard', s: 7, ms: 450_000 });

    const found = tablet.bring(phone.file());
    expect(found).toMatchObject({ solved: { here: 3, added: 5, inCopy: 5 }, daily: { here: 0, added: 1 }, doors: { here: 0, added: 1 }, s: { here: 1, added: 0 }, rated: { here: 1, added: 2 }, news: true });
    tablet.right();
    tablet.solve({ level: 'Easy', ms: 90_000, finds: { X_WING: 1 }, puzzle: 3 });
    tablet.solve({ level: 'Medium', ms: 300_000, day: '2026-12-09' });
    phone.solve({ level: 'Hard', ms: 800_000 });
    phone.solve({ level: 'Hard', s: 8, alone: false });

    expect(phone.bring(tablet.file()).solved).toEqual({ here: 7, added: 5, inCopy: 10 });
    phone.right();
    expect(solved()).toBe(12);
    const { Easy, Hard } = shown().bands;
    expect(Easy?.timed).toEqual({ solves: 4, bestMs: 90_000, totalMs: 540_000 });
    expect(Hard).toMatchObject({ solves: 5, unassisted: 3, timed: { bestMs: 450_000 } });
    expect(shown().techs.X_WING).toMatchObject({ unaided: 2, hinted: 2 });
    expect(shown().logoRecords).toEqual({ 's1-Hard-7': 450_000, 's1-Hard-8': null });
    // and a page opened anew tells the same
    phone.open().right();
    // the record of this device alone is left as it was, for the builds that know nothing else
    expect(solvesOf(useStats.getState().bands).solved).toBe(7);
    // and the tablet comes to the same
    tablet.bring(phone.file());
    tablet.right();
    expect(everything().lines).toEqual(phone.use() && everything().lines);
  });

  it('the same file twice changes nothing, and it says that everything is here', () => {
    const [phone, tablet] = [new Device(), new Device()];
    phone.solves(3, { puzzle: 0, day: '2026-12-01' }).solves(2, { level: 'Easy', s: 1 });
    tablet.solves(2, { door: '2026-2' });
    const file = phone.file();
    expect(tablet.bring(file).news).toBe(true);
    const was = [...tablet.disk];
    expect(tablet.bring(file)).toMatchObject({ news: false, strange: false, unsure: false, solved: { here: 7, added: 0, inCopy: 5 } });
    tablet.right();
    expect([...tablet.disk]).toEqual(was);
    later(30);
    tablet.open();
    expect(newsOf(file.text)).toEqual(NOTHING_NEW);
  });

  it('your own file brings nothing: the same day, a week later, and after a year of names', () => {
    const phone = new Device();
    phone.solves(4, { finds: { X_WING: 2 }, day: '2026-12-10' }).solve({ s: 3, level: 'Easy', puzzle: 4 });
    const first = phone.file();
    expect(newsOf(first.text)).toEqual(NOTHING_NEW);
    phone.right();
    later(7);
    phone.solves(2);
    expect(phone.bring(first)).toMatchObject({ news: false, strange: false, unsure: false });
    for (let week = 0; week < 52; week++) {
      later(7);
      phone.solve({ ms: 700_000 + week });
    }
    expect(Object.keys(useHistory.getState().own).length).toBeGreaterThan(50);
    expect(newsOf(first.text)).toEqual(NOTHING_NEW);
    expect(newsOf(phone.file().text)).toEqual(NOTHING_NEW);
    phone.right();
  });

  it('two branches played on after the same backup join the same in either order, and the figures are the owner’s own: 40, 146 and 65 make 171', () => {
    const [phone, laptop, tablet, other] = [new Device(), new Device(), new Device(), new Device()];
    phone.solves(40);
    const backup = phone.file();
    laptop.bring(backup);
    phone.solves(106);
    laptop.solves(25, { level: 'Medium' });
    const [a, b] = [phone.file(), laptop.file()];
    expect(phone.bring(b).solved).toEqual({ here: 146, added: 25, inCopy: 65 });
    phone.right();
    expect(solved()).toBe(171);
    expect(laptop.bring(a).solved).toEqual({ here: 65, added: 106, inCopy: 146 });
    laptop.right();
    // on two devices that had nothing
    tablet.bring(a);
    tablet.bring(b);
    other.bring(b);
    other.bring(backup);
    other.bring(a);
    expect(figures(shown())).toEqual(tablet.right() && figures(shown()));
    expect(solved()).toBe(171);
  });

  it('three devices in a ring, round and round: each solve once', () => {
    const ring = [new Device(), new Device(), new Device()];
    for (let round = 0; round < 4; round++) {
      ring.forEach((device, i) => {
        device.solves(2 + i, { level: LEVELS[i], day: `2026-11-0${1 + round * 2}`, finds: { SWORDFISH: 1 } });
        ring[(i + 1) % 3].bring(device.file());
        ring[(i + 1) % 3].right();
      });
      later(5);
    }
    // twice round, and all three say the same
    for (let i = 0; i < 6; i++) ring[(i + 1) % 3].bring(ring[i % 3].file());
    const all = ring.map((device) => (device.right(), word(everything().shown)));
    expect(new Set(all).size).toBe(1);
    expect(solved()).toBe(4 * (2 + 3 + 4));
  });

  it('every door of every calendar stays, though the save of the dailies has room for two calendars', () => {
    const phone = new Device();
    for (const year of [2023, 2024, 2025]) for (let door = 1; door <= 24; door++) phone.solve({ level: 'Easy', door: `${year}-${door}` });
    expect(Object.keys(useDailyStats.getState().played)).toHaveLength(48);
    phone.open().right();
    expect(shown().doors).toHaveLength(72);
    const tablet = new Device();
    expect(tablet.bring(phone.file()).doors).toEqual({ here: 0, added: 72 });
  });

  it('a new phone starts from the old one’s file, and both play on', () => {
    const old = Device.older([{ level: 'Hard', ms: 700_000, alone: true, timed: true, before: true }, { level: 'Easy', ms: 90_000, alone: false, timed: true }]);
    old.solves(3);
    const fresh = new Device();
    expect(fresh.bring(old.file())).toMatchObject({ solved: { here: 0, added: 5 }, strange: false, unsure: false });
    fresh.right();
    fresh.solves(2);
    old.solves(1);
    old.bring(fresh.file());
    old.right();
    expect(shown().bands.Hard).toMatchObject({ bestMs: 700_000, totalMs: 700_000, solves: 7 });
  });

  it('a game played on the board is counted as these are', () => {
    const phone = new Device().open();
    const { puzzle, solution } = infoOf(5);
    useGame.getState().startGame(puzzle, 1000, 'Hard');
    useGame.setState({ startedAt: Date.now() - 600_000, elapsedBefore: 0 });
    for (let i = 0; i < 81; i++) if (!useGame.getState().cells[i].value) {
      useGame.getState().select([i], false);
      useGame.getState().input(Number(solution[i]));
    }
    expect(useGame.getState().won).toBe(true);
    phone.did.add({ level: 'Hard', ms: 600_000, alone: true, timed: true, puzzle: 5 });
    phone.right();
    const tablet = new Device();
    expect(tablet.bring(phone.file()).solved).toEqual({ here: 0, added: 1, inCopy: 1 });
    tablet.right();
  });
});

// ---- any devices, any order

const TECH: Tech[] = ['X_WING', 'NAKED_PAIR', 'XY_WING'];
const someDid = (d: Dice, puzzles = 0.12): Did => {
  const did: Did = { level: d.of(LEVELS), ms: 100_000 + d.upTo(900_000), alone: d.next() < 0.7, timed: d.next() < 0.85 };
  if (d.next() < 0.3) did.finds = { [d.of(TECH)]: 1 + d.upTo(3) };
  if (d.next() < 0.2) did.hints = { [d.of(TECH)]: 1 };
  const what = d.next();
  if (what < 0.2) did.day = dailyDate(1 + d.upTo(25));
  else if (what < 0.3) did.door = `2025-${1 + d.upTo(24)}`;
  else if (what < 0.45) Object.assign(did, { s: 1 + d.upTo(4), timed: true });
  if (d.next() < puzzles) did.puzzle = d.upTo(9);
  return did;
};
const beforeNames = (d: Dice, old: boolean): Did[] =>
  Array.from({ length: 1 + d.upTo(20) }, () => ({ ...someDid(d, 0), door: undefined, ...(old && d.next() < 0.5 ? { before: true as const, s: undefined, timed: true } : {}) }));

describe('any devices, days and copies, against the solves themselves', () => {
  it('no phone copied whole: the figures are the union’s, all of them, always', () => {
    let [transfers, taken] = [0, 0];
    for (let seed = 1; seed <= 30; seed++) {
      const d = dice(seed);
      on('2026-12-10');
      const devices = Array.from({ length: 2 + d.upTo(3) }, () => (d.next() < 0.4 ? Device.older(beforeNames(d, d.next() < 0.5)) : new Device()));
      const files: File[] = [];
      for (let step = 0; step < 40; step++) {
        const device = d.of(devices);
        const what = d.next();
        if (what < 0.5) device.solve(someDid(d));
        else if (what < 0.62) files.push(device.file());
        else if (what < 0.86 && files.length) {
          device.bring(d.of(files));
          transfers++;
        } else if (what < 0.9 && files.length) {
          // in, and out again
          const was = word(device.use() && everything());
          expect(bringIn(opened(d.of(files).text).copy)).toBe('in');
          expect(takeOut()).toBe(true);
          expect(word(everything())).toBe(was);
          taken++;
        } else if (what < 0.92) {
          // Erase play history, and on from nothing
          device.disk.clear();
          device.did.clear();
          device.open();
        } else if (what < 0.95) {
          // a clock set back, but not to before a day in a file: that would be a day still to come (tests/progressCopy.test.ts)
          if (Date.now() > Date.parse('2026-12-08')) later(-d.upTo(30));
        } else later(d.upTo(9));
        if (what > 0.9) device.open();
        device.right();
      }
      // in the end everybody has everybody's
      for (let i = 0; i < 2 * devices.length; i++) devices[(i + 1) % devices.length].bring(devices[i % devices.length].file());
      expect(new Set(devices.map((device) => (device.right(), word([everything().shown, everything().lines])))).size).toBe(1);
    }
    expect(transfers).toBeGreaterThan(150);
    expect(taken).toBeGreaterThan(15);
  });

  it('news is said exactly when something would change', () => {
    let [some, no] = [0, 0];
    for (let seed = 100; seed < 130; seed++) {
      const d = dice(seed);
      const devices = [new Device(), new Device(), new Device()];
      const files: File[] = [];
      for (let step = 0; step < 25; step++) {
        const device = d.of(devices);
        if (step < 6 || d.next() < 0.3) device.solve(someDid(d));
        else if (d.next() < 0.4) files.push(device.file());
        else if (files.length) {
          device.use();
          const file = d.of(files);
          const { news, changed } = newsOf(file.text);
          file.did.forEach((one) => device.did.add(one));
          expect(news).toBe(changed);
          if (news) some++;
          else no++;
        }
        if (d.next() < 0.1) later(d.upTo(9));
      }
    }
    expect(Math.min(some, no)).toBeGreaterThan(50);
  });

  it('phones copied whole: never more than the union, and nothing lost but what was counted under the name both had', () => {
    let lost = 0;
    for (let seed = 200; seed < 225; seed++) {
      const d = dice(seed);
      on('2026-12-10');
      const devices = [d.next() < 0.5 ? Device.older(beforeNames(d, d.next() < 0.5)) : new Device(), new Device()];
      /** names in use on a phone as it was copied, and the solves counted under them since */
      const both = new Set<string>();
      const risky = new Set<Did>();
      const files: File[] = [];
      const inBounds = (device: Device) => {
        device.use();
        const is = figures(shown());
        const [most, least] = [sumOf(device.did), sumOf([...device.did].filter((one) => !risky.has(one)))];
        for (const level of LEVELS) {
          const [has, max, min] = [is, most, least].map(({ bands }) => bands[level] ?? none());
          for (const of of [(b: typeof has) => b.solves, (b: typeof has) => b.unassisted, (b: typeof has) => b.totalMs, (b: typeof has) => b.timed.solves, (b: typeof has) => b.timed.totalMs]) {
            expect(of(has)).toBeLessThanOrEqual(of(max));
            expect(of(has)).toBeGreaterThanOrEqual(of(min));
          }
          // a best time is never lost
          expect([has.bestMs, has.timed.bestMs]).toEqual([max.bestMs, max.timed.bestMs]);
          lost += max.solves - has.solves;
        }
        for (const [tech, { unaided, hinted }] of Object.entries(is.techs)) {
          expect(unaided).toBeLessThanOrEqual(most.techs[tech].unaided);
          expect(hinted).toBeLessThanOrEqual(most.techs[tech].hinted);
          expect(unaided).toBeGreaterThanOrEqual(least.techs[tech]?.unaided ?? 0);
        }
        // nor a day, a door or an S puzzle
        expect({ s: is.s, days: is.days, doors: is.doors }).toEqual({ s: most.s, days: most.days, doors: most.doors });
        device.rightLines();
      };
      for (let step = 0; step < 40; step++) {
        const device = d.of(devices);
        const what = d.next();
        if (what < 0.5) {
          const did = device.solve(someDid(d));
          if (both.has(useHistory.getState().name)) {
            risky.add(did);
            // a week at the most
            expect(Date.now() - Date.parse(useHistory.getState().since)).toBeLessThan(7.6 * 86_400_000);
          }
        } else if (what < 0.6 && devices.length < 5) {
          devices.push(device.clone());
          both.add(useHistory.getState().name);
        } else if (what < 0.72) files.push(device.file());
        else if (what < 0.92 && files.length) device.bring(d.of(files));
        else if (what > 0.92) later(d.upTo(6));
        if (what > 0.95) device.open();
        inBounds(device);
      }
    }
    // (the run does meet the case)
    expect(lost).toBeGreaterThan(0);
  });
});

describe('two devices restored from one backup, both played on in the same week', () => {
  it('count every solve of all three once, in whatever order their copies go round', () => {
    const phone = new Device();
    phone.solves(38);
    for (const puzzle of [1, 2]) phone.solve({ puzzle, finds: { X_WING: 1 } });
    const backup = phone.file();
    const [tablet, laptop] = [new Device(), new Device()];
    tablet.bring(backup);
    laptop.bring(backup);
    // all three on the same day, and on the next: 11, 8 and 4 more
    tablet.solves(6).solve({ puzzle: 3, finds: { X_WING: 2 } });
    laptop.solves(5).solve({ puzzle: 3, alone: false, hints: { X_WING: 1 } });
    phone.solves(3);
    later(1);
    tablet.open().solves(4);
    laptop.open().solve({ puzzle: 4 });
    laptop.solve({ day: '2026-12-11' });
    phone.open().solve({ day: '2026-12-11' });
    // no two count under one name, so none can hide another's
    expect(new Set([phone, tablet, laptop].map((device) => (device.use(), useHistory.getState().name))).size).toBe(3);

    const files = [phone, tablet, laptop].map((device) => device.file());
    const all = new Set<string>();
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      // on a new device, with the backup itself brought in once more at the end
      const fresh = new Device();
      for (const i of order) fresh.bring(files[i]);
      expect(newsOf(backup.text)).toEqual(NOTHING_NEW);
      fresh.right();
      expect(solved()).toBe(40 + 4 + 11 + 8);
      all.add(word(everything()));
    }
    for (const device of [phone, tablet, laptop]) {
      for (const file of files) device.bring(file);
      device.right();
      expect(solved()).toBe(63);
      all.add(word([everything().shown, everything().lines]));
    }
    expect(all.size).toBe(2);
  });
});

describe('a phone copied whole', () => {
  it('both played on the same day: of the two, the larger lot alone; from the next name on, everything', () => {
    const phone = new Device();
    phone.solves(5);
    const twin = phone.clone();
    phone.solves(3);
    twin.solves(4);
    expect(phone.bring(twin.file()).solved).toEqual({ here: 8, added: 1, inCopy: 9 });
    // 12 were played: the three of this phone are the ones not seen
    expect(solved()).toBe(9);
    twin.bring(phone.file());
    expect(solved()).toBe(9);
    later(7);
    phone.solves(2);
    twin.solves(2);
    phone.bring(twin.file());
    expect(solved()).toBe(13);
    twin.bring(phone.file());
    expect(solved()).toBe(13);
  });

  it('with nothing played under the name yet, one night is enough to lose nothing', () => {
    const phone = new Device();
    phone.solves(5);
    later(7);
    phone.open();
    const twin = phone.clone();
    later(1);
    phone.open().solves(3);
    twin.open().solves(4);
    phone.bring(twin.file());
    phone.right();
    expect(solved()).toBe(12);
  });

  it('put back to an older state of itself: what was done twice under one name counts as the larger lot', () => {
    const phone = new Device();
    phone.solves(3);
    const backup = new Map(phone.disk);
    phone.solves(3);
    const file = phone.file();
    phone.disk = backup;
    phone.open().solves(2);
    // eight were played: five here, and the three that only the file has are more than the two after them
    expect(phone.bring(file).solved).toEqual({ here: 5, added: 1, inCopy: 6 });
    phone.solves(4);
    expect(solved()).toBe(10);
  });

  it('before this version, with times from before 2.0.0: known as one phone still, and never counted twice', () => {
    const start = Array.from({ length: 12 }, (_, i): Did => ({ level: 'Hard', ms: 500_000 + i, alone: true, timed: true, ...(i < 6 ? { before: true as const } : {}) }));
    const more = (n: number) => Array.from({ length: n }, (_, i): Did => ({ level: 'Hard', ms: 400_000 + i, alone: true, timed: true }));
    const [phone, twin] = [Device.older([...start, ...more(3)]), Device.older([...start, ...more(5)])];
    expect(phone.bring(twin.file())).toMatchObject({ solved: { here: 15, added: 2 }, strange: false, unsure: false });
    // 20 were played. What the two did apart before they had names is one lot here, however long that was
    expect(solved()).toBe(17);
    expect(shown().bands.Hard).toMatchObject({ totalMs: 3_000_015 });
    phone.solves(2);
    twin.solves(2);
    phone.bring(twin.file());
    expect(solved()).toBe(21);
  });

  it('before this version, without such times: known as one phone if neither had played since, and otherwise the question says so', () => {
    const start = Array.from({ length: 12 }, (_, i): Did => ({ level: 'Hard', ms: 500_000 + i, alone: true, timed: true }));
    const [phone, twin] = [Device.older(start), Device.older(start)];
    phone.solves(1);
    twin.solves(2);
    expect(phone.bring(twin.file())).toMatchObject({ solved: { here: 13, added: 2 }, strange: false, unsure: false });
    phone.right();
    // one more on one of them, and nothing can tell that the twelve are the same: they count twice, and it is said first
    const apart = Device.older([...start, { level: 'Hard', ms: 1, alone: true, timed: true }]);
    expect(phone.bring(apart.file())).toMatchObject({ solved: { added: 13 }, unsure: true });
    expect(solved()).toBe(15 + 13);
  });

  it('the average time is one of the two phones’, on both of them', () => {
    const phone = new Device();
    const twin = phone.clone();
    phone.solves(3, { level: 'Easy', ms: 900_000 });
    twin.solves(4, { level: 'Easy', ms: 100_000 });
    const [a, b] = [phone.file(), twin.file()];
    phone.bring(b);
    const here = shown().bands.Easy!.timed!;
    twin.bring(a);
    const there = shown().bands.Easy!.timed!;
    expect(there.totalMs / there.solves).toBeCloseTo(100_000, -2);
    expect(here).toEqual(there);
  });
});

describe('the names counts stand under', () => {
  const name = () => useHistory.getState().name;
  const own = () => Object.entries(useHistory.getState().own).map(([, counts]) => counts['Hard.solved']);

  it('a name lasts a week, from the day it was begun', () => {
    const phone = new Device();
    phone.solve();
    const first = name();
    expect(first).toMatch(/^[a-z0-9]{12}$/);
    later(6);
    phone.open().solves(2);
    expect(name()).toBe(first);
    later(1);
    phone.open();
    const second = name();
    expect(second).not.toBe(first);
    expect(useHistory.getState()).toMatchObject({ since: '2026-12-17', own: { [first]: { 'Hard.solved': 3 } }, start: { 'Hard.solved': 3 } });
    // a page left open over the week counts under a new one too
    phone.solve();
    later(8);
    phone.solve();
    expect(name()).not.toBe(second);
    expect(own()).toEqual([3, 1]);
    phone.right();
  });

  it('a name nothing was counted under goes on the next day, and leaves nothing behind', () => {
    const phone = new Device().open();
    const first = name();
    expect(phone.open() && name()).toBe(first);
    later(1);
    phone.open();
    expect(name()).not.toBe(first);
    expect(useHistory.getState().own).toEqual({});
  });

  it('what was there before names is a base, named once', () => {
    const phone = Device.older([{ level: 'Hard', ms: 5, alone: true, timed: true }]);
    phone.open();
    const [base] = Object.keys(useHistory.getState().own);
    expect(isBase(base)).toBe(true);
    phone.open().solve();
    later(9);
    phone.open();
    expect(Object.keys(useHistory.getState().own).filter(isBase)).toEqual([base]);
    phone.right();
  });

  it('a clock set back, or far ahead for a day, begins a new name at the most and counts everything', () => {
    const phone = new Device();
    phone.solves(3);
    const first = name();
    later(-2);
    phone.open().solve();
    expect(name()).toBe(first);
    later(-400);
    phone.open().solve();
    expect(name()).not.toBe(first);
    later(4000);
    phone.open().solve();
    on('2026-12-11');
    phone.open().solve();
    expect(own()).toEqual([4, 1, 1]);
    phone.right();
    const tablet = new Device();
    tablet.bring(phone.file());
    tablet.right();
  });

  it('counts smaller than the name’s start (an older tab wrote its record over this one) give a new name, and what the names say stands', () => {
    const phone = new Device();
    phone.solves(20, { puzzle: 0 });
    later(7);
    phone.open();
    const tab = phone.disk.get(STATS_KEY)!;
    phone.solves(3);
    later(7);
    phone.open();
    const was = name();
    phone.disk.set(STATS_KEY, tab);
    phone.open();
    expect(name()).not.toBe(was);
    // here and in a copy
    expect(solved()).toBe(23);
    expect(useRatingHistory.getState().lines).toHaveLength(1);
    const tablet = new Device();
    tablet.bring(phone.file());
    expect(solved()).toBe(23);
  });

  it('and the player’s own backup brings back what the older tab took', () => {
    const phone = new Device();
    phone.solves(20);
    later(7);
    phone.open();
    const tab = phone.disk.get(STATS_KEY)!;
    phone.solves(3);
    later(7);
    const backup = phone.file();
    phone.disk.set(STATS_KEY, tab);
    phone.open();
    phone.bring(backup);
    expect(solved()).toBe(23);
  });

  it('a record the browser lost is told from the names, up to the last one closed', () => {
    const phone = new Device();
    phone.solves(12, { level: 'Easy' }).solve({ level: 'Hard', day: '2026-12-10' });
    later(7);
    phone.open();
    phone.disk.set(STATS_KEY, '{"state":');
    phone.open();
    expect(shown().bands).toMatchObject({ Easy: { solves: 12, timed: { solves: 12 } }, Hard: { solves: 1 } });
    phone.solve({ level: 'Easy' });
    expect(solved()).toBe(14);
  });

  it('and what this name had counted beyond its start is not lost from the copy', () => {
    const phone = new Device();
    phone.solves(20, { level: 'Easy' });
    later(7);
    phone.open();
    // a tab from before the twentieth, in which five Hard ones are solved
    const [tab] = [new Device()];
    tab.solves(19, { level: 'Easy' }).solves(5, { level: 'Hard' });
    phone.disk.set(STATS_KEY, tab.disk.get(STATS_KEY)!);
    phone.open();
    expect(shown().bands).toMatchObject({ Easy: { solves: 20 }, Hard: { solves: 5 } });
    const fresh = new Device();
    fresh.bring({ ...phone.file(), did: new Set() });
    expect(shown().bands).toMatchObject({ Easy: { solves: 20 }, Hard: { solves: 5 } });
  });

  it('nor from what is shown beside a copy brought in', () => {
    const [phone, tablet, tab] = [new Device(), new Device(), new Device()];
    phone.solves(20, { level: 'Easy' });
    tablet.solves(3, { level: 'Hard' });
    phone.bring(tablet.file());
    later(7);
    phone.open();
    tab.solves(19, { level: 'Easy' }).solves(5, { level: 'Hard' });
    phone.disk.set(STATS_KEY, tab.disk.get(STATS_KEY)!);
    phone.open();
    // five here and three on the tablet
    expect(shown().bands.Hard?.solves).toBe(8);
  });

  describe('erased by a build from before this store, which leaves the rating and the history behind', () => {
    const LISTS = LEVELS.map((level) => `sudokui-logo-v1-${level}`);
    /** what such a build removes: every one of them, from the first that could erase */
    const erase = (phone: Device) => [STATS_KEY, DAILY_KEY, 'sudokui-game-v1', ...LISTS].forEach((key) => phone.disk.delete(key));
    // one page plays at a time, as in every browser with Web Locks
    beforeEach(() => void (page.role = 'player'));
    afterEach(() => void (page.role = 'solo'));
    const played = () => {
      const [phone, tablet] = [new Device(), new Device()];
      tablet.solves(4, { day: '2026-12-02', puzzle: 1 });
      phone.solves(25, { day: '2026-12-01', puzzle: 0 });
      phone.bring(tablet.file());
      later(8);
      phone.open();
      return phone;
    };

    it('both go, with what copies had brought', () => {
      const phone = played();
      erase(phone);
      phone.open();
      phone.did.clear();
      phone.right();
      expect(useHistory.getState()).toMatchObject({ own: {}, others: {}, days: [], doors: [], stops: [], bests: {}, s: {} });
      expect(everything()).toMatchObject({ lines: [], title: null });
      // and on the disk
      expect(phone.disk.get(RATING_KEY)).not.toContain('2026-12');
      phone.solves(2);
      phone.open().right();
    });

    it('also when a few games were played in it since', () => {
      const phone = played();
      erase(phone);
      const since = Device.older([{ level: 'Easy', ms: 5, alone: true, timed: true }]);
      phone.disk.set(STATS_KEY, since.disk.get(STATS_KEY)!);
      phone.did = since.did;
      phone.open().right();
      expect(solved()).toBe(1);
    });

    it('also for a player who never played a daily, in the first week, and with a move made in it since', () => {
      const phone = new Device();
      phone.solves(9, { puzzle: 0 });
      phone.open();
      expect(phone.disk.has(DAILY_KEY)).toBe(true);
      useDailyStats.getState().noteHelp(80);
      erase(phone);
      phone.disk.set(STATS_KEY, Device.older([]).disk.get(STATS_KEY)!);
      phone.did.clear();
      phone.open().right();
      expect(everything()).toMatchObject({ lines: [], title: null, helped: {} });
      // nor does the help on a daily come back
      phone.open().solves(1);
      expect(phone.open() && useDailyStats.getState().helped).toEqual({});
    });

    it('also where all there is came with a copy', () => {
      const [phone, tablet] = [new Device(), new Device()];
      phone.solves(3, { puzzle: 0 });
      tablet.bring(phone.file());
      tablet.open().right();
      expect(solved()).toBe(3);
      erase(tablet);
      tablet.did.clear();
      tablet.open().right();
      expect(solved()).toBe(0);
    });

    /** and then plays there: what it writes knows of no mark */
    const eraseAndPlay = (phone: Device, { daily = '2026-12-18', deal = true } = {}) => {
      erase(phone);
      const since = Device.older([{ level: 'Easy', ms: 5, alone: true, timed: true, day: daily }]);
      phone.disk.set(STATS_KEY, since.disk.get(STATS_KEY)!);
      phone.did = since.did;
      const no = dailyNumber(daily)!;
      phone.disk.set(DAILY_KEY, JSON.stringify({ version: 2, state: { tokens: { [no]: 'a' }, submitted: { [no]: 5 }, pending: {}, summaries: {}, played: { [no]: { date: daily, level: 'Easy', score: 1, seconds: 5, assisted: false } } } }));
      if (deal) phone.disk.set('sudokui-logo-v1-Extreme', '[7]');
      return no;
    };

    it('also when a daily was played in it since: its save is there again, and only that day is', () => {
      for (const deal of [true, false]) {
        on('2026-12-10');
        const phone = played();
        useDailyStats.getState().noteHelp(60);
        const no = eraseAndPlay(phone, { deal });
        for (let i = 0; i < 2; i++) {
          phone.open().right();
          expect(useHistory.getState()).toMatchObject({ own: {}, others: {}, days: [], doors: [], stops: [], bests: {}, s: {}, counted: true, marked: true });
          expect(everything()).toMatchObject({ lines: [], title: null, helped: {} });
          expect(useRatingHistory.getState().notes).toEqual({});
          // what was played there stays, and its time was sent
          expect(useDailyStats.getState()).toMatchObject({ submitted: { [no]: 5 }, tokens: { [no]: 'a' } });
          expect(Object.keys(useDailyStats.getState().played)).toEqual([`${no}`]);
        }
        expect(phone.disk.has(DAILY_HELP_KEY)).toBe(false);
        expect(historyCopy()).not.toContain('2026-12-0');
        // the next erase is seen as well
        phone.solves(2, { puzzle: 3 });
        eraseAndPlay(phone, { daily: '2026-12-17', deal });
        phone.open().right();
        expect(everything()).toMatchObject({ lines: [], title: null });
      }
    });

    it('also right after a copy came in, with nothing in between, and where the history is all help with puzzles not finished', () => {
      const [phone, tablet] = [new Device(), new Device()];
      phone.solves(3, { puzzle: 0, day: '2026-12-01' });
      tablet.bring(phone.file());
      eraseAndPlay(tablet);
      tablet.open().right();
      expect(everything()).toMatchObject({ lines: [], title: null, stops: [] });

      const helped = new Device().open();
      noteHelp({ info: infoOf(6), assisted: false }, { act: 'check', board: 'a' });
      useDailyStats.getState().noteHelp(60);
      eraseAndPlay(helped);
      helped.open().right();
      expect(useRatingHistory.getState().notes).toEqual({});
      expect(useDailyStats.getState().helped).toEqual({});
    });

    const noMark = (phone: Device) => {
      const save = JSON.parse(phone.disk.get(DAILY_KEY)!);
      delete save.state.tokens.history;
      phone.disk.set(DAILY_KEY, JSON.stringify(save));
    };

    it('in a browser without Web Locks an older page left open can take every mark away, and nothing goes', () => {
      page.role = 'solo';
      const phone = played();
      const was = word([useHistory.getState().others, useRatingHistory.getState(), solved()]);
      noMark(phone);
      LISTS.forEach((key) => phone.disk.set(key, '[1]'));
      phone.open();
      expect(word([useHistory.getState().others, useRatingHistory.getState(), solved()])).toBe(was);
      // the erase itself is still seen there
      erase(phone);
      phone.did.clear();
      phone.open().right();
      expect(everything()).toMatchObject({ lines: [], title: null });
    });

    it('a page that dies while it removes what was left: the next one removes the rest', () => {
      const phone = played();
      useDailyStats.getState().noteHelp(60);
      eraseAndPlay(phone);
      const before = new Map(phone.disk);
      film = [];
      phone.open().right();
      // (a page is opened by way of an empty storage: its states are none of this phone's)
      const states = [before, ...film.filter((state) => state.get(STATS_KEY) === before.get(STATS_KEY))];
      film = null;
      expect(states.length).toBeGreaterThan(8);
      states.forEach((state, i) => {
        const next = new Device();
        next.disk = new Map(state);
        next.did = phone.did;
        next.open().right();
        expect(everything(), `after change ${i}`).toMatchObject({ lines: [], title: null, stops: [], helped: {} });
        expect(useHistory.getState(), `after change ${i}`).toMatchObject({ own: {}, others: {}, days: [], doors: [], bests: {}, s: {} });
      });
    });

    it('and not where one of the marks is gone alone: an older page wrote its save over this one, or dealt puzzles', () => {
      const lists = LISTS;
      const faults: [string, (phone: Device) => void][] = [
        ['the save of the dailies', noMark],
        ['that save, whole', (phone) => phone.disk.delete(DAILY_KEY)],
        ['that save, and all lists but one', (phone) => [noMark(phone), ...lists.slice(1).map((key) => phone.disk.set(key, '[1]'))]],
        ['every list', (phone) => lists.forEach((key) => phone.disk.set(key, '[1]'))],
        ['every list taken away', (phone) => lists.forEach((key) => phone.disk.delete(key))],
        ['every list, and a save of the dailies that is damaged', (phone) => [...lists, DAILY_KEY].forEach((key) => phone.disk.set(key, '{"st'))]
      ];
      for (const [what, fault] of faults) {
        const phone = played();
        const was = word([useHistory.getState().others, useRatingHistory.getState()]);
        fault(phone);
        phone.open();
        expect(word([useHistory.getState().others, useRatingHistory.getState()]), what).toBe(was);
        // and it is made again, so that an erase is still seen
        eraseAndPlay(phone);
        phone.open().right();
        expect(everything(), what).toMatchObject({ lines: [], title: null });
      }
    });

    it('not when the record is damaged or an older one is written over it: with dailies played, or none ever', () => {
      for (const day of ['2026-12-01', undefined]) {
        for (const fault of ['gone', 'cut', 'older'] as const) {
          on('2026-12-10');
          const phone = new Device();
          phone.solves(5, { day, puzzle: 0 });
          const early = phone.disk.get(STATS_KEY)!;
          phone.solves(20, { puzzle: 1 });
          later(8);
          phone.open().right();
          if (fault === 'gone') phone.disk.delete(STATS_KEY);
          else phone.disk.set(STATS_KEY, fault === 'cut' ? early.slice(0, -20) : early);
          phone.open();
          expect(useRatingHistory.getState().lines).toHaveLength(2);
          expect(solved()).toBe(25);
        }
      }
    });
  });
});

describe('a storage that fails, and a page that has lost the play', () => {
  /** a phone with something of everything, and a file with something new of everything */
  function scene() {
    const [phone, tablet] = [new Device(), new Device()];
    phone.solves(3, { puzzle: 0, day: '2026-12-01', finds: { X_WING: 1 } });
    phone.solve({ level: 'Easy', s: 2, alone: false, puzzle: 1 });
    noteHelp({ info: infoOf(2), assisted: false }, { act: 'check', board: 'this' });
    useDailyStats.getState().noteHelp(60);
    tablet.solves(4, { level: 'Medium', puzzle: 3, day: '2026-12-02' });
    tablet.solve({ level: 'Easy', door: '2026-1' });
    tablet.solve({ level: 'Easy', s: 2, puzzle: 4 });
    noteHelp({ info: infoOf(2), assisted: false }, { act: 'marks' });
    noteHelp({ info: infoOf(5), assisted: false }, { act: 'gaveAway' });
    useDailyStats.getState().noteHelp(61);
    useDailyStats.getState().noteHelp(adventNo(2026, 5));
    return { phone, file: tablet.file() };
  }
  /** fails at the nth write from now on (0: the next), once or from then on */
  const failAt = (n: number, on = false) => {
    let at = 0;
    fails = () => (on ? at++ >= n : at++ === n);
  };

  it('bringIn: at each single write, all or nothing, here and in the browser', () => {
    const { phone, file } = scene();
    const whole = phone.clone();
    writes = [];
    whole.use();
    const at = writes.length;
    whole.bring(file);
    const many = writes.length - at;
    const all = word(everything());
    expect(writes.slice(at)).toEqual(expect.arrayContaining([HISTORY_KEY, RATING_KEY, DAILY_KEY, DAILY_HELP_KEY]));
    phone.use();
    const was = word(everything());
    const got = [];
    for (let n = 0; n < many; n++) {
      const copy = phone.clone().use();
      failAt(n);
      const ok = bringIn(opened(file.text).copy) === 'in';
      expect(word(everything()), `in the page, write ${n}`).toBe(ok ? all : was);
      copy.open();
      expect(word(everything()), `in the browser, write ${n}`).toBe(ok ? all : was);
      // and it can be tried again
      copy.bring(file);
      expect(word(everything())).toBe(all);
      got.push(ok);
    }
    // a write that fails is a no, whether it is the note's or one of the four saves'. (Before them the storage is tried, and after them the stores write what is there)
    expect(got).toEqual(got.map((_, n) => n < 1 || n > 5));
  });

  /** what the next page finds, had this one died after each of the writes it makes there (or before the first) */
  const afterDying = (what: () => unknown): string[] => {
    film = [new Map(disk)];
    what();
    const all = film;
    film = null;
    return all.map((left) => {
      const next = new Device();
      next.disk = left;
      const now = word(next.open() && everything());
      expect(left.has(UNDO_KEY)).toBe(false);
      // and so does the page after it
      expect(word(next.open() && everything())).toBe(now);
      return now;
    });
  };

  it('a page that dies between any two writes leaves all or nothing: the next one puts it right as it starts', () => {
    const { phone, file } = scene();
    phone.use();
    const was = word(everything());
    const { copy } = opened(file.text);
    const whole = phone.clone();
    whole.bring(file);
    const all = word(everything());
    phone.use();
    const found = afterDying(() => bringIn(copy));
    const turn = found.indexOf(all);
    expect(turn).toBeGreaterThan(3);
    expect(found).toEqual(found.map((_, i) => (i < turn ? was : all)));
  });

  it('and so does one that dies as it takes the copy out again', () => {
    const { phone, file } = scene();
    phone.use();
    const was = word(everything());
    bringIn(opened(file.text).copy);
    const all = word(everything());
    const found = afterDying(() => takeOut());
    // (the note, and the first of the saves: from there on the next page finishes it)
    expect(found.length).toBeGreaterThan(5);
    expect(found).toEqual(found.map((_, i) => (i < 2 ? all : was)));
  });

  it('while the old texts of a page that died cannot be put back, nothing new is written over their note', () => {
    const { phone, file } = scene();
    phone.use();
    const was = word(everything());
    film = [];
    bringIn(opened(file.text).copy);
    const half = film.filter((one) => one.has(UNDO_KEY)).at(-2)!;
    film = null;
    const next = new Device().open();
    half.forEach((text, key) => next.disk.set(key, text));
    // (the storage takes the note's own key alone: the rest is full)
    fails = (key) => key !== UNDO_KEY;
    expect(bringIn(opened(file.text).copy)).toBe('full');
    expect(next.disk.get(UNDO_KEY)).toBe(half.get(UNDO_KEY));
    // where they can, that is done first, and the copy comes in
    fails = null;
    const later = next.clone().open();
    half.forEach((text, key) => later.disk.set(key, text));
    expect(bringIn(opened(file.text).copy)).toBe('in');
    expect(later.disk.has(UNDO_KEY)).toBe(false);
    next.disk = half;
    next.open();
    expect(word(everything())).toBe(was);
  });

  it('what an older build wrote after a page died stays as it wrote it', () => {
    const { phone, file } = scene();
    phone.use();
    const found = opened(file.text);
    film = [];
    bringIn(found.copy);
    // the page died with all but the last save in
    const half = film.filter((one) => one.has(UNDO_KEY)).at(-2)!;
    film = null;
    const next = new Device();
    next.disk = new Map(half);
    const save = JSON.parse(half.get(DAILY_KEY)!);
    save.state.played[90] = { date: '2027-01-03', level: 'Easy', score: 1, seconds: 9, assisted: false };
    next.disk.set(DAILY_KEY, JSON.stringify(save));
    next.open();
    expect(useDailyStats.getState().played[90]).toMatchObject({ seconds: 9 });
    expect(next.disk.has(UNDO_KEY)).toBe(false);
    // and the file makes it whole
    next.bring(file);
    expect(everything().lines).toHaveLength(4);
  });

  it('and where every save was in, and only the note left, the copy stays in, whatever that build wrote', () => {
    const { phone, file } = scene();
    phone.use();
    film = [];
    bringIn(opened(file.text).copy);
    const all = word(everything());
    const last = film.filter((one) => one.has(UNDO_KEY)).at(-1)!;
    film = null;
    const save = JSON.parse(last.get(DAILY_KEY)!);
    save.state.played[90] = { date: '2027-01-03', level: 'Easy', score: 1, seconds: 9, assisted: false };
    const next = new Device();
    next.disk = new Map(last).set(DAILY_KEY, JSON.stringify(save));
    next.open();
    expect(useDailyStats.getState().played[90]).toMatchObject({ seconds: 9 });
    expect(everything().lines).toHaveLength(4);
    useDailyStats.setState(({ played: { 90: _, ...played } }) => ({ played }));
    expect(word(everything())).toBe(all);
  });

  it('a second window that had read the copy, or half of it, lets go of it once another has taken it out', () => {
    const { phone, file } = scene();
    phone.use();
    const was = everything();
    film = [];
    bringIn(opened(file.text).copy);
    const states = film;
    film = null;
    expect(everything().helped).not.toEqual(was.helped);
    takeOut();
    const out = new Map(phone.disk);
    for (const read of states) {
      const other = new Device();
      other.disk = new Map(read);
      // (it is a view: it reads, and writes nothing)
      disk = other.disk;
      for (const store of STORES) store.persist.rehydrate();
      other.disk.clear();
      out.forEach((text, key) => other.disk.set(key, text));
      mend();
      for (const store of STORES) if (page.changedSaves().includes(store.persist.getOptions().name!)) store.persist.rehydrate();
      expect(everything().helped).toEqual(was.helped);
      expect(word(everything())).toBe(word(was));
      useDailyStats.setState({});
      expect(JSON.parse(other.disk.get(DAILY_KEY)!).state.helped).toEqual(was.helped);
    }
  });

  it('help a full browser could not keep stays in the page’s memory, also when it takes the play again', () => {
    const { phone } = scene();
    phone.use();
    fails = () => true;
    try {
      useDailyStats.getState().noteHelp(62);
    } catch {
      /* (no room) */
    }
    expect(useDailyStats.getState().helped[62]).toBe('used');
    mend();
    expect(useDailyStats.getState().helped[62]).toBe('used');
  });

  it.each(['closed', 'deaf'] as const)('a browser that keeps nothing for the site (%s): it says so before and after, and nothing has changed', (how) => {
    const { file } = scene();
    const phone = new Device();
    phone.open();
    for (const store of STORES) store.setState(store.getInitialState(), true);
    phone.disk.clear();
    blocked = how;
    const was = word(everything());
    const found = opened(file.text);
    expect(found).toMatchObject({ closed: true, news: true });
    expect(bringIn(found.copy)).toBe('closed');
    expect(word(everything())).toBe(was);
    expect(takeOut()).toBe(false);
    expect(phone.disk.size).toBe(0);
    // a game there is played as before, and once the browser keeps things the copy comes in
    phone.solve();
    expect(solved()).toBe(1);
    blocked = null;
    expect(opened(file.text).closed).toBe(false);
    expect(bringIn(opened(file.text).copy)).toBe('in');
  });

  it('a full browser is not one that keeps nothing', () => {
    const { phone, file } = scene();
    phone.use();
    fails = () => true;
    expect(opened(file.text).closed).toBe(false);
    expect(bringIn(opened(file.text).copy)).toBe('full');
  });

  /** the most a device holds on the way through it, the note with it. Without the note that is never more than at one of the two ends: what shrinks goes first */
  const mostOf = (what: () => unknown): number => {
    const from = sizeOf(disk);
    film = [];
    what();
    const seen = film;
    film = null;
    const saves = (all: Map<string, string>) => sizeOf(all) - UNDO_KEY.length - all.get(UNDO_KEY)!.length;
    const onTheWay = seen.filter((all) => all.has(UNDO_KEY)).map(saves);
    expect(onTheWay.length).toBeGreaterThan(3);
    expect(Math.max(...onTheWay)).toBeLessThanOrEqual(Math.max(from, sizeOf(disk)));
    return Math.max(...seen.map(sizeOf));
  };

  it('bringIn: with any amount of room, from none to enough, all or nothing', () => {
    const { phone, file } = scene();
    const whole = phone.clone();
    whole.bring(file);
    const was = word(phone.use() && everything());
    const all = word(whole.open() && everything());
    phone.clone().use();
    const [from, to] = [sizeOf(phone.disk), mostOf(() => bringIn(opened(file.text).copy))];
    expect(to).toBeGreaterThan(sizeOf(whole.disk));
    const got = new Set<boolean>();
    for (let room = from; room < to + 60; room += 60) {
      const copy = phone.clone().use();
      quota = room;
      const ok = bringIn(opened(file.text).copy) === 'in';
      // (room for the copy alone is not enough: the note stands beside it on the way)
      expect(ok).toBe(room >= to);
      expect(word(everything())).toBe(ok ? all : was);
      expect(disk.has(UNDO_KEY), `${room}, the note left behind`).toBe(false);
      quota = Infinity;
      copy.open();
      expect(word(everything())).toBe(ok ? all : was);
      got.add(ok);
    }
    expect(got.size).toBe(2);
  });

  it('a copy that found just room enough to come in finds it to go out again', () => {
    // (much on the tablet, and hardly anything here: a note with the copy in it would take twice that room)
    const [phone, tablet] = [new Device(), new Device()];
    for (let puzzle = 3; puzzle < 103; puzzle++) tablet.solve({ puzzle });
    const file = tablet.file();
    phone.solve({ puzzle: 0 });
    const before = phone.clone();
    const was = word(phone.use() && everything());
    const { copy } = opened(file.text);
    const there = mostOf(() => bringIn(copy));
    before.use();
    quota = there + 200;
    expect(bringIn(copy)).toBe('in');
    expect(sizeOf(disk)).toBeGreaterThan(8_000);
    expect(takeOut()).toBe(true);
    expect(word(everything())).toBe(was);
    quota = Infinity;
    before.open();
    expect(word(everything())).toBe(was);
  });

  it('nor does one come in that would find no room to go out again: on a new phone, and where the puzzles are still to be worked out', async () => {
    const tablet = new Device();
    for (let puzzle = 3; puzzle < 28; puzzle++) tablet.solve({ puzzle });
    const known = tablet.file();
    // (made where HoDoKu’s rating is chosen, it has the puzzles without their parts, and they are written here once the engine has them)
    const bare = { ...known, text: JSON.stringify({ ...JSON.parse(known.text), finished: JSON.parse(known.text).finished.map((line: string) => line.replace(/ [^ ]*$/, ' ')) }) };
    const used = new Device();
    used.solve({ puzzle: 0, alone: false });
    for (const [what, from] of [['a new phone', new Device()], ['one that has been played on', used]] as const)
      for (const file of [known, bare]) {
        from.use();
        useSettings.getState().set({ ratingShown: 'sudokui' });
        const whole = from.clone().use();
        const [least, most] = [sizeOf(whole.disk), mostOf(() => bringIn(opened(file.text).copy))];
        const got = new Set<boolean>();
        // (each character of room there is around the edge, and some far from it)
        for (const room of [least, (least + most) >> 1, ...Array.from({ length: 240 }, (_, i) => most - 230 + i)]) {
          const phone = from.clone().use();
          quota = room;
          const was = word(everything());
          const isIn = bringIn(opened(file.text).copy) === 'in';
          got.add(isIn);
          if (isIn) {
            // (the engine's answers, which come before anybody can press a button)
            await vi.advanceTimersByTimeAsync(50);
            expect(useRatingHistory.getState().lines.every((line) => line.parts !== undefined)).toBe(true);
            expect(takeOut(), `${what}, ${room} characters`).toBe(true);
          }
          expect(word(everything())).toBe(was);
          expect(disk.has(UNDO_KEY)).toBe(false);
          quota = Infinity;
          phone.open();
          expect(word(everything())).toBe(was);
        }
        expect(got.size).toBe(2);
      }
  });

  it('bringIn and takeOut: with any amount of room, a device that dies after any of the writes comes back whole', () => {
    // (Astra found it: with room for the saves and none for the note, they were once written without it)
    const { phone, file } = scene();
    const whole = phone.clone();
    whole.bring(file);
    const was = word(phone.use() && everything());
    const all = word(whole.open() && everything());
    for (const out of [false, true]) {
      const got = new Set<string>();
      for (let spare = 0; spare < 6000; spare += 150) {
        const copy = phone.clone().use();
        if (out) expect(bringIn(opened(file.text).copy)).toBe('in');
        quota = sizeOf(disk) + spare;
        let done = false;
        const found = afterDying(() => (done = out ? takeOut() : bringIn(opened(file.text).copy) === 'in'));
        for (const [n, now] of found.entries()) expect([was, ...(done || out ? [all] : [])].includes(now) && (done || now === (out ? all : was)), `${out ? 'out' : 'in'}, ${spare} to spare, dead after write ${n} of ${found.length - 1}`).toBe(true);
        expect(disk.has(UNDO_KEY)).toBe(false);
        copy.open();
        expect(word(everything())).toBe(done === out ? was : all);
        got.add(`${done}`);
        quota = Infinity;
      }
      expect([...got].sort()).toEqual(['false', 'true']);
    }
  });

  it('bringIn and takeOut: with one save that shrinks and others that grow, so that the way back needs the room the way there took', () => {
    // help on a puzzle that was finished on the tablet goes for its line, and the dailies' help is new here
    const [phone, tablet] = [new Device(), new Device()];
    phone.open();
    for (const board of 'abcd') noteHelp({ info: infoOf(3), assisted: false }, { act: 'shown', step: { tech: 'X_WING', placements: [], eliminations: [...'123456789'].map((digit, i) => ({ cell: board.charCodeAt(0) - 97 + 9 * i, digit: Number(digit) })) } as never });
    phone.solve({ puzzle: 0 });
    tablet.solve({ puzzle: 3 });
    for (let no = 50; no < 80; no++) useDailyStats.getState().noteHelp(no);
    const file = tablet.file();
    const was = word(phone.use() && everything());
    const whole = phone.clone().use();
    const { copy: found } = opened(file.text);
    const there = mostOf(() => bringIn(found));
    const all = word(everything());
    const back = mostOf(takeOut);
    whole.bring(file);
    const least = Math.min(sizeOf(phone.disk), sizeOf(whole.disk));
    const grown = Object.fromEntries([HISTORY_KEY, RATING_KEY, DAILY_KEY, DAILY_HELP_KEY].map((key) => [key, (whole.disk.get(key)?.length ?? 0) - (phone.disk.get(key)?.length ?? 0)]));
    expect(grown[RATING_KEY]).toBeLessThan(-grown[HISTORY_KEY]);
    expect(grown[DAILY_KEY]).toBeGreaterThan(grown[HISTORY_KEY]);
    const got = new Set<string>();
    for (let room = least; room < Math.max(there, back) + 50; room += 25) {
      const copy = phone.clone().use();
      quota = Math.max(room, sizeOf(copy.disk));
      const isIn = bringIn(found) === 'in';
      expect(word(everything()), `${room}`).toBe(isIn ? all : was);
      expect(disk.has(UNDO_KEY), `${room}, the note left behind`).toBe(false);
      // with room for the note and the larger of the two it is in: what shrinks went first
      expect(isIn, `${room}`).toBe(quota >= there);
      const isOut = isIn && takeOut();
      if (isIn) expect(isOut, `${room}`).toBe(quota >= back);
      if (isIn) expect(word(everything()), `${room}, and back`).toBe(isOut ? was : all);
      expect(disk.has(UNDO_KEY), `${room}, the note left behind on the way back`).toBe(false);
      quota = Infinity;
      copy.open();
      expect(word(everything()), `${room}, in the browser`).toBe(isIn && !isOut ? all : was);
      got.add(`${isIn} ${isOut}`);
    }
    expect(got).toContain('false false');
    expect(got).toContain('true true');
  });

  it('countHere: a name that cannot be written is not used, and a solve counts all the same', () => {
    const phone = new Device();
    phone.solves(2);
    later(7);
    phone.solve();
    later(7);
    const [was, text] = [word(useHistory.getState()), disk.get(HISTORY_KEY)];
    fails = (key) => key === HISTORY_KEY;
    countHere();
    expect(word(useHistory.getState())).toBe(was);
    expect(disk.get(HISTORY_KEY)).toBe(text);
    phone.solve();
    expect(disk.get(HISTORY_KEY)).toBe(text);
    phone.open().right();
    expect(solved()).toBe(4);
    phone.solve();
    const tablet = new Device();
    tablet.bring(phone.file());
    expect(solved()).toBe(5);
  });

  it('countHere, after an older build erased: what could not be erased now is erased the next time', () => {
    const phone = new Device();
    phone.solves(3, { puzzle: 0 });
    [STATS_KEY, DAILY_KEY, ...LEVELS.map((level) => `sudokui-logo-v1-${level}`)].forEach((key) => phone.disk.delete(key));
    disk = phone.disk;
    useStats.setState(useStats.getInitialState(), true);
    phone.disk.delete(STATS_KEY);
    failAt(0);
    countHere();
    phone.open();
    expect(everything().lines).toEqual([]);
  });

  it('the site’s data cleared under the page that plays is no erase of an older build’s: the next solve has the puzzles for the rating saved again, and what a copy brought', () => {
    const [phone, tablet] = [new Device(), new Device()];
    tablet.solves(2, { puzzle: 1, day: '2026-12-02' });
    page.role = 'player';
    phone.solves(3, { puzzle: 0 });
    phone.bring(tablet.file());
    const names = word(useHistory.getState().others);
    phone.disk.clear();
    // (the page writes its name again before anything else: play.ts, nameAgain)
    held(phone.disk);
    phone.solve({ puzzle: 2 });
    phone.right();
    phone.open().right();
    expect(word(useHistory.getState().others)).toBe(names);
    // an older build's erase leaves this store's own save, and is seen as before
    [STATS_KEY, DAILY_KEY, ...LEVELS.map((level) => `sudokui-logo-v1-${level}`)].forEach((key) => phone.disk.delete(key));
    phone.open();
    expect(everything().lines).toEqual([]);
  });

  it('a device with no room even for a name gives no copy, rather than one that counts twice later', () => {
    const phone = Device.older([{ level: 'Hard', ms: 5, alone: true, timed: true }]);
    disk = phone.disk;
    phone.open();
    phone.disk.delete(HISTORY_KEY);
    useHistory.setState(useHistory.getInitialState(), true);
    fails = () => true;
    expect(historyCopy()).toBeNull();
    fails = null;
    expect(historyCopy()).toContain('sudokUI history');
  });

  it('a page that has lost the play brings in nothing, writes nothing and says so', () => {
    const { phone, file } = scene();
    phone.use();
    const [was, on] = [word(everything()), [...phone.disk]];
    const found = opened(file.text);
    page.role = 'view';
    expect(bringIn(found.copy)).toBe('full');
    countHere();
    expect(word(everything())).toBe(was);
    expect([...phone.disk]).toEqual(on);
  });

  it('one that loses it between two writes says so too, and the same file later makes it whole', () => {
    const { phone, file } = scene();
    phone.use();
    const was = word(everything());
    const found = opened(file.text);
    page.role = 'player';
    disk.set(HOLDER_KEY, page.id);
    fails = (key) => {
      // another window takes the play right after the first save
      if (key === HISTORY_KEY) disk.set(HOLDER_KEY, 'another');
      return false;
    };
    expect(bringIn(found.copy)).toBe('full');
    expect(word(everything())).toBe(was);
    page.role = 'solo';
    phone.open().bring(file);
    phone.right();
  });

  it('and as it takes the copy out: wherever the other window takes the play, both end with the copy, or both without it', () => {
    const { phone, file } = scene();
    const got = new Set<boolean>();
    for (let after = 0; after < 5; after++) {
      const here = phone.clone().open();
      const was = word(everything());
      page.role = 'player';
      disk.set(HOLDER_KEY, page.id);
      expect(bringIn(opened(file.text).copy)).toBe('in');
      const all = word(everything());
      let n = 0;
      fails = () => {
        if (n++ === after) disk.set(HOLDER_KEY, 'another');
        return false;
      };
      const out = takeOut();
      expect(n, `${after}`).toBeGreaterThan(after);
      // (what the player was told is what this page shows, and what the window that has the play now finds)
      expect(word(everything()), `${after}`).toBe(out ? was : all);
      fails = null;
      page.role = 'solo';
      here.open();
      expect(word(everything()), `${after}, in the other window`).toBe(out ? was : all);
      expect(here.disk.has(UNDO_KEY)).toBe(false);
      got.add(out);
    }
    expect(got.size).toBe(2);
  });

  it.each([
    ['a copy of all kinds', () => scene()],
    // (the rating is then the save that shrinks most on the way out, and goes first)
    ['a copy of rated puzzles', () => {
      const [phone, tablet] = [new Device(), new Device()];
      for (const puzzle of [0, 1]) phone.solve({ puzzle });
      for (let puzzle = 3; puzzle < 33; puzzle++) tablet.solve({ puzzle });
      return { phone, file: tablet.file() };
    }]
  ])('%s that can neither come in or go out whole, nor go back: the page and the next one both do without it, and what is played since stays', (_, made) => {
    const { phone, file } = made();
    // the storage takes the note and so many of the saves, then nothing for a while (but it lets go of a save that was not there before)
    const stood = { in: 0, out: 0 };
    for (const out of [false, true])
      for (const left of [1, 2])
        for (const alone of [false, true]) {
          const name = `${out ? 'out' : 'in'}, ${left} written${alone ? ', closed before anything else' : ''}`;
          const here = phone.clone().open();
          const { copy } = opened(file.text);
          const was = word(everything());
          if (out) bringIn(copy);
          const all = word(everything());
          let n = 0;
          fails = (key) => key !== UNDO_KEY && n++ >= left;
          const told = out ? takeOut() : bringIn(copy);
          fails = null;
          const stands = disk.has(UNDO_KEY);
          if (stands) stood[out ? 'out' : 'in']++;
          if (!out) expect(told, name).toBe('full');
          else if (stands) expect(told, name).toBe(true);
          expect(word(everything()), name).toBe(told === false ? all : was);
          if (!alone) {
            here.solve({ puzzle: 40, level: 'Easy' });
            expect(disk.has(UNDO_KEY), name).toBe(false);
          }
          const now = word(everything());
          here.open();
          expect(word(everything()), `${name}: on the next page`).toBe(now);
        }
    expect(Math.min(stood.in, stood.out)).toBeGreaterThan(1);
  });

  it('takeOut: all as it was, here and in the browser, and once', () => {
    const { phone, file } = scene();
    phone.use();
    const was = word(everything());
    expect(takeOut()).toBe(false);
    bringIn(opened(file.text).copy);
    expect(word(everything())).not.toBe(was);
    expect(takeOut()).toBe(true);
    expect(word(everything())).toBe(was);
    expect(takeOut()).toBe(false);
    phone.open();
    expect(word(everything())).toBe(was);
  });

  it('takeOut takes out the last copy alone, and does nothing after a solve or once You has closed', () => {
    const { phone, file } = scene();
    const more = new Device();
    more.solves(2, { level: 'Extreme' });
    const second = more.file();
    phone.bring(file);
    const was = word(everything());
    phone.bring(second);
    expect(takeOut()).toBe(true);
    expect(word(everything())).toBe(was);

    phone.bring(second);
    phone.solve();
    expect(takeOut()).toBe(false);
    second.did.forEach((one) => phone.did.add(one));
    phone.right();

    more.solves(1);
    phone.bring(more.file());
    keepCopy();
    expect(takeOut()).toBe(false);
    phone.right();
  });

  it('takeOut does nothing once something else has changed: the rating started over, or another window brought in a copy', () => {
    const { phone, file } = scene();
    phone.use();
    bringIn(opened(file.text).copy);
    expect(startOver()).toBe(true);
    const over = word(everything());
    expect(takeOut()).toBe(false);
    expect(word(everything())).toBe(over);

    // another window of the same phone, which had the first copy too
    const more = new Device();
    more.solves(2, { level: 'Extreme' });
    const window = phone.clone();
    window.bring(more.file());
    phone.use();
    bringIn(opened(file.text).copy);
    // what it saved is read here
    disk = phone.disk = window.disk;
    for (const store of STORES) store.persist.rehydrate();
    const both = word(everything());
    expect(takeOut()).toBe(false);
    expect(word(everything())).toBe(both);
  });

  it('bringIn: a storage that closes for good half-way: nothing in this page, and the same file later makes it whole', () => {
    const { phone, file } = scene();
    phone.use();
    const was = word(everything());
    for (let n = 0; n < 3; n++) {
      const copy = phone.clone().use();
      // (asked before: the question itself tries a write)
      const { copy: found } = opened(file.text);
      failAt(n, true);
      expect(bringIn(found)).toBe('full');
      expect(word(everything())).toBe(was);
      copy.open();
      expect(word(everything())).toBe(was);
      copy.bring(file);
      copy.right();
    }
  });

  it('takeOut: with little room, all or nothing, whether the copy had made things larger or smaller', () => {
    const { phone, file } = scene();
    phone.use();
    const without = word(everything());
    const got = new Set<boolean>();
    for (const spare of [0, 20, 100, 300, 1000, 3000, 9000]) {
      const copy = phone.clone();
      copy.bring(file);
      const within = word(everything());
      quota = sizeOf(disk) + spare;
      const out = takeOut();
      expect(word(everything()), `${spare} to spare`).toBe(out ? without : within);
      quota = Infinity;
      copy.open();
      expect(word(everything()), `${spare} to spare, in the browser`).toBe(out ? without : within);
      got.add(out);
    }
    // (what was there before the copy takes less room than what there is with it, but the note takes some on the way)
    expect([...got]).toEqual([false, true]);
  });

  it.each([0, 1, 2, 3])('takeOut: a write that fails (number %i) leaves nothing half done, or it says so', (n) => {
    const { phone, file } = scene();
    phone.use();
    const without = word(everything());
    bringIn(opened(file.text).copy);
    const within = word(everything());
    failAt(n);
    const out = takeOut();
    // as the next page finds it
    phone.open();
    expect(word(everything())).toBe(out ? without : within);
  });

  it('takeOut: a page that has lost the play takes nothing out and says so', () => {
    const { phone, file } = scene();
    phone.use();
    bringIn(opened(file.text).copy);
    page.role = 'view';
    expect(takeOut()).toBe(false);
  });
});

describe('dailies and doors', () => {
  const DAY = '2026-12-10';
  const NO = dailyNumber(DAY)!;
  const DOOR = adventNo(2026, 10);
  const g = () => useGame.getState();
  const d = () => useDailyStats.getState();
  const settle = async () => {
    for (let i = 0; i < 5; i++) await new Promise((done) => setTimeout(done));
  };
  /** the board on screen filled in, five minutes after it was opened */
  const fill = async () => {
    useGame.setState({ startedAt: Date.now() - 300_000, elapsedBefore: 0 });
    const { solution } = g().info!;
    for (let i = 0; i < 81; i++) if (!g().cells[i].value) {
      g().select([i], false);
      g().input(Number(solution[i]));
    }
    expect(g().won).toBe(true);
    await settle();
  };
  /** a new game of it, whatever stood there */
  const again = async (what: 'daily' | 'door' = 'daily') => {
    useGame.setState({ info: null, setAside: null, won: false, solved: false });
    expect(await (what === 'daily' ? startDaily(DAY) : startDoor(2026, 10))).toBe('started');
  };
  /** the win screen as it is drawn now (a server render reads the stores' first state) */
  const winScreen = () => {
    const stores = [useGame, useStats, useSettings, useDailyStats, useHistory, useRatingHistory] as unknown as { getState: () => object; getInitialState: () => object }[];
    const before = stores.map((store) => ({ ...store.getInitialState() }));
    stores.forEach((store) => Object.assign(store.getInitialState(), store.getState()));
    const text = renderToStaticMarkup(createElement(VictoryDialog, { onNewGame: () => {}, onClose: () => {} })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    stores.forEach((store, i) => Object.assign(store.getInitialState(), before[i]));
    return text;
  };
  /** a file that says today's daily and door were solved on the tablet */
  const tabletFile = () => {
    const tablet = new Device();
    tablet.solve({ level: 'Medium', day: DAY });
    tablet.solve({ level: 'Easy', door: '2026-10' });
    return tablet.file();
  };
  /** every button, switch and queue there is: nothing may come of it */
  const pressAll = async () => {
    await d().flushPending();
    offline = true;
    await d().flushPending();
    offline = false;
    await d().flushPending();
    await settle();
  };

  it('a day or a door brought in and not solved here is stopped; one solved here is not', () => {
    const phone = new Device();
    phone.solve({ day: '2026-12-09' });
    phone.solve({ door: '2026-9' });
    const tablet = new Device();
    tablet.solve({ day: '2026-12-09' });
    tablet.solve({ day: DAY });
    tablet.solve({ day: '2026-10-01' });
    tablet.solve({ door: '2026-9' });
    tablet.solve({ door: '2026-10' });
    phone.bring(tablet.file());
    phone.right();
    expect([...useHistory.getState().stops].sort((a, b) => a - b)).toEqual([NO, DOOR]);
    expect([isStopped(NO), isStopped(NO - 1), isStopped(DOOR), isStopped(DOOR - 1)]).toEqual([true, false, true, false]);
    // solved here after all, it stays stopped: it was not the first time
    phone.solve({ day: DAY });
    phone.open();
    expect(isStopped(NO)).toBe(true);
    // and a later file does not stop what was solved here meanwhile
    phone.solve({ day: '2026-12-08' });
    tablet.solve({ day: '2026-12-08' });
    phone.bring(tablet.file());
    expect(isStopped(NO - 2)).toBe(false);
  });

  it.each(['daily', 'door'] as const)('a stopped %s: solved, played again, offline and on, reloaded: nothing sent, queued or offered', async (what) => {
    useSettings.setState({ autoSendDaily: true });
    const file = tabletFile();
    const phone = new Device().open();
    phone.bring(file);
    for (let round = 0; round < 3; round++) {
      await again(what);
      expect(g().assisted).toBe(false);
      await fill();
      const screen = winScreen();
      expect(screen).toContain('Solved');
      expect(screen).not.toMatch(/Send my time|Compare your time/);
      await pressAll();
      if (round === 1) phone.open();
    }
    expect(posts).toEqual([]);
    expect(d()).toMatchObject({ pending: {}, submitted: {}, tokens: {}, inFlight: {} });
    // it is kept as solved here too, with no time for anybody
    expect(d().played[what === 'daily' ? NO : DOOR]).toMatchObject({ assisted: false, untimed: true });
  });

  it('a time that a build from before this store let wait for a stopped day goes unsent: what the queue sends, and what anybody asks for', async () => {
    useSettings.setState({ autoSendDaily: true });
    const file = tabletFile();
    const phone = new Device().open();
    phone.bring(file);
    // the release was taken back for a day: that build knows nothing of the copy, played both, and had no network
    await again();
    const result = { no: NO, grid: g().info!.solution, seconds: 120, hints: 0, unassisted: true };
    const waits = (no: number) => {
      const save = JSON.parse(phone.disk.get(DAILY_KEY)!);
      save.state.played = { ...save.state.played, [no]: { date: DAY, level: 'Hard', score: 1, seconds: 120, assisted: false } };
      save.state.pending = { ...save.state.pending, [no]: { ...result, no } };
      phone.disk.set(DAILY_KEY, JSON.stringify(save));
    };
    waits(NO);
    waits(DOOR);
    phone.open();
    expect(Object.keys(d().pending)).toHaveLength(2);
    await pressAll();
    expect(posts).toEqual([]);
    expect(d()).toMatchObject({ pending: {}, submitted: {}, inFlight: {} });
    phone.open();
    await pressAll();
    expect(await d().submit(result)).not.toBe('accepted');
    expect(posts).toEqual([]);
    // and a page that plays beside the one that brought the copy in, and has not heard of it
    useHistory.setState({ stops: [] });
    const save = JSON.parse(phone.disk.get(HISTORY_KEY)!);
    save.state.stops = [NO];
    phone.disk.set(HISTORY_KEY, JSON.stringify(save));
    expect(isStopped(NO)).toBe(false);
    await d().submit(result);
    expect(posts).toEqual([]);
    // a day nobody stopped goes as ever, once
    d().recordPlayed(NO - 1, { date: '2026-12-09', level: 'Hard', score: 1, seconds: 90, assisted: false });
    await d().submit({ ...result, no: NO - 1, seconds: 90 });
    await pressAll();
    expect(posts.map(({ no }) => no)).toEqual([NO - 1]);
  });

  it('without a copy the same solve is sent once; taken out again, a copy stops nothing', async () => {
    useSettings.setState({ autoSendDaily: true });
    const file = tabletFile();
    new Device().open();
    expect(bringIn(opened(file.text).copy)).toBe('in');
    expect(isStopped(NO)).toBe(true);
    expect(takeOut()).toBe(true);
    expect(isStopped(NO)).toBe(false);
    await again();
    await fill();
    await pressAll();
    expect(posts.map(({ no }) => no)).toEqual([NO]);
    await again('door');
    await fill();
    expect(winScreen()).toContain('Send my time');
  });

  it('a time already waiting here goes exactly once, whatever comes in meanwhile', async () => {
    useSettings.setState({ autoSendDaily: true });
    const file = tabletFile();
    const phone = new Device().open();
    offline = true;
    await again();
    await fill();
    expect(Object.keys(d().pending)).toEqual([String(NO)]);
    const { seconds } = d().played[NO];
    expect(bringIn(opened(file.text).copy)).toBe('in');
    expect(isStopped(NO)).toBe(false);
    phone.open();
    expect(posts).toEqual([]);
    offline = false;
    await d().flushPending();
    await pressAll();
    bringIn(opened(file.text).copy);
    phone.open();
    await pressAll();
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ no: NO, seconds, unassisted: true });
    expect(d()).toMatchObject({ pending: {}, submitted: { [NO]: seconds } });
  });

  it('a first solve here whose time never went is still the player’s to send, copy or not', async () => {
    const file = tabletFile();
    new Device().open();
    await again();
    await fill();
    expect(posts).toEqual([]);
    bringIn(opened(file.text).copy);
    expect(winScreen()).toContain('Send my time');
    const { seconds } = d().played[NO];
    useSettings.setState({ autoSendDaily: true });
    await again();
    await fill();
    expect(posts).toMatchObject([{ no: NO, seconds }]);
  });

  it('help on an unfinished daily comes along: it is a helped one here too, and takeOut takes back that help alone', async () => {
    const tablet = new Device().open();
    await again();
    g().check();
    await again('door');
    g().check();
    expect(d().helped).toEqual({ [NO]: 'used', [DOOR]: 'used' });
    const file = tablet.file();
    // (a daily solved with help keeps it as well)
    tablet.solve({ day: '2026-12-07', alone: false });
    const more = tablet.file();

    const phone = new Device().open();
    d().noteHelp(NO - 5);
    expect(opened(file.text).news).toBe(true);
    bringIn(opened(file.text).copy);
    expect([keepsHelp(d(), NO), keepsHelp(d(), DOOR), keepsHelp(d(), NO - 5)]).toEqual([true, true, true]);
    expect(isStopped(NO)).toBe(false);
    expect(opened(file.text).news).toBe(false);
    takeOut();
    expect(d().helped).toEqual({ [NO - 5]: 'used' });
    phone.open();
    expect(d().helped).toEqual({ [NO - 5]: 'used' });

    phone.bring(more);
    phone.open();
    expect([NO, DOOR, NO - 3, NO - 5].map((no) => keepsHelp(d(), no))).toEqual([true, true, true, true]);
    useSettings.setState({ autoSendDaily: true });
    await again();
    expect(g().assisted).toBe(true);
    await fill();
    await pressAll();
    expect(posts).toEqual([]);
    expect(winScreen()).not.toContain('Send my time');
  });

  it('help that comes in for the daily on the board counts for it, and help on one solved here without any does not', async () => {
    const tablet = new Device().open();
    await again();
    g().check();
    const file = tablet.file();

    new Device().open();
    await again();
    expect(g().assisted).toBe(false);
    bringIn(opened(file.text).copy);
    // as You does it when it closes
    keepHelp();
    expect(g().assisted).toBe(true);

    new Device().open();
    await again();
    await fill();
    expect(opened(file.text).news).toBe(false);
    bringIn(opened(file.text).copy);
    expect(d().helped).toEqual({});
    expect(d().played[NO]).toMatchObject({ assisted: false });
  });

  it('nor help on one solved here without any more than a month of dailies ago', () => {
    const phone = new Device();
    for (let no = 1; no <= 40; no++) phone.solve({ day: dailyDate(no) });
    const found = opened(fileOf({ helpedDays: [3] }));
    bringIn(found.copy);
    expect(keepsHelp(d(), 3)).toBe(false);
  });
});

describe('what the question before a copy says', () => {
  it('strange: both have results, and nothing of the copy’s has been here', () => {
    const [phone, tablet, fresh] = [new Device(), new Device(), new Device()];
    phone.solves(2, { puzzle: 0 });
    tablet.solves(2, { puzzle: 1 });
    const [a, b] = [phone.file(), tablet.file()];
    expect(phone.use() && opened(b.text).strange).toBe(true);
    phone.bring(b);
    // once it has been in, it is no stranger, in any later version either
    tablet.solves(1);
    const c = tablet.file();
    expect(phone.use() && opened(c.text).strange).toBe(false);
    // a device with nothing, or a copy with nothing, is not strange
    fresh.open();
    expect(opened(a.text).strange).toBe(false);
    phone.use();
    expect(opened(fileOf({})).strange).toBe(false);
    expect(opened(fileOf({ days: ['2026-12-01'] })).strange).toBe(false);
    // one line of the rating in both is enough to know it, whatever the counts are named
    const { lines } = readCopy(a.text, '2026-12-10') as Copy;
    expect(opened(fileOf({ lines, counts: { abcdefghijkl: { 'Easy.solved': 1 } } })).strange).toBe(false);
  });

  it('unsure: both have results from before counts had names, under names that are not the same', () => {
    const did = (ms: number): Did[] => [{ level: 'Hard', ms, alone: true, timed: true }];
    const [phone, tablet, fresh] = [Device.older(did(5)), Device.older(did(6)), new Device()];
    const [a, b] = [phone.file(), tablet.file()];
    phone.use();
    expect(opened(b.text).unsure).toBe(true);
    expect(opened(a.text).unsure).toBe(false);
    phone.bring(b);
    expect(opened(b.text).unsure).toBe(false);
    fresh.solves(1);
    expect(opened(b.text).unsure).toBe(false);
  });

  it('a better time, a technique, a title or help with an unfinished puzzle alone is news', () => {
    const phone = new Device();
    phone.solve({ level: 'Easy', ms: 200_000, s: 1, finds: { X_WING: 1 } });
    const [name] = Object.keys((readCopy(phone.file().text, '2026-12-10') as Copy).counts);
    const note = { digits: 1, simple: 0, hard: 0, marks: false, checks: 0, shown: false, seen: {} };
    const news = (some: Partial<Copy>) => opened(fileOf(some)).news;
    expect(news({})).toBe(false);
    expect(news({ bests: { Easy: [200_000, 0] }, s: { 's1-Easy-1': 200_000 } })).toBe(false);
    expect(news({ bests: { Easy: [199_999, 0] } })).toBe(true);
    expect(news({ s: { 's1-Easy-1': 199_999 } })).toBe(true);
    expect(news({ s: { 's1-Easy-1': null } })).toBe(false);
    expect(news({ counts: { [name]: { 'Easy.solved': 1, 'X_WING.own': 1 } } })).toBe(false);
    expect(news({ counts: { [name]: { 'X_WING.own': 2 } } })).toBe(true);
    expect(news({ counts: { abcdefghijkl: { 'X_WING.hint': 1 } } })).toBe(true);
    expect(news({ title: 0 })).toBe(true);
    expect(news({ notes: { [infoOf(0).puzzle.replaceAll('.', '0')]: note } })).toBe(true);
    expect(news({ days: ['2026-12-01'] })).toBe(true);
    expect(news({ helpedDays: [3] })).toBe(true);
    // a day still to come is passed over, so it is no news either
    expect(news({ days: ['2027-12-01'], helpedDays: [5000] })).toBe(false);
  });

  it('the number and the title: the ones there are once it is in, and a title once reached stays', async () => {
    useSettings.setState({ ratingShown: 'sudokui' });
    const settle = async () => {
      for (let i = 0; i < 60; i++) await new Promise((done) => setTimeout(done));
    };
    const [phone, tablet] = [new Device(), new Device()];
    for (const puzzle of [0, 3, 6, 9, 12, 15, 18, 21, 24, 27]) phone.solve({ puzzle });
    await settle();
    const file = phone.file();
    const { number, title } = ratingFrom(useRatingHistory.getState().lines);
    expect(number).toBeGreaterThan(500);
    for (const puzzle of [1, 4, 7, 10, 13, 16, 19, 22, 25, 28]) tablet.solve({ puzzle, alone: false });
    await settle();
    const found = tablet.bring(file);
    expect(found.number).toMatchObject({ waiting: false });
    expect(found.number!.then).not.toBeNull();
    expect(found.rated).toEqual({ here: 10, added: 10 });
    // the other way round it comes to the same number and title
    const there = [found.number!.then, ratingFrom(useRatingHistory.getState().lines, useRatingHistory.getState().title).title];
    const back = tablet.file();
    expect(phone.bring(back).number!.then).toBe(there[0]);
    const { lines, title: kept } = useRatingHistory.getState();
    expect(ratingFrom(lines, kept).title).toBe(there[1]);
    expect(ratingFrom(lines, kept).title!).toBeGreaterThanOrEqual(title!);

    // a title of a file whose lines do not come to it is kept too, and goes again with the file
    bringIn(opened(fileOf({ title: 8 })).copy);
    expect(useRatingHistory.getState().title).toBe(8);
    takeOut();
    expect(useRatingHistory.getState().title).toBe(kept);
  });

  it('lines without parts (HoDoKu chosen there) are worked out here once the rating is shown, and nothing is told of a number until then', async () => {
    const phone = new Device();
    for (const puzzle of [0, 1, 2, 3, 4, 5, 6]) phone.solve({ puzzle });
    const file = phone.file();
    useSettings.setState({ ratingShown: 'sudokui' });
    new Device().open();
    const found = opened(file.text);
    expect(found.number).toEqual({ here: null, then: null, waiting: true });
    bringIn(found.copy);
    for (let i = 0; i < 100; i++) await new Promise((done) => setTimeout(done));
    expect(ratingFrom(useRatingHistory.getState().lines)).toMatchObject({ waiting: 0, finished: 7 });
  });

  describe('says that everything is here when it is', () => {
    it('your own file, with an unfinished puzzle that had a Check and a hint', () => {
      const phone = new Device().open();
      const step = { tech: 'X_WING' as Tech, placements: [], eliminations: [{ cell: 3, digit: 4 }] } as never;
      noteHelp({ info: infoOf(0), assisted: false }, { act: 'check', board: 'one' });
      noteHelp({ info: infoOf(0), assisted: false }, { act: 'shown', step });
      expect(newsOf(phone.file().text)).toEqual(NOTHING_NEW);
    });

    it('your own file, with an unfinished puzzle whose solution was shown', () => {
      const phone = new Device().open();
      noteHelp({ info: infoOf(0), assisted: false }, { act: 'gaveAway' });
      expect(newsOf(phone.file().text)).toEqual(NOTHING_NEW);
    });

    it('your own file, with a level finished only before 2.0.0', () => {
      const phone = Device.older([{ level: 'Hard', ms: 5, alone: true, timed: true, before: true }]);
      expect(newsOf(phone.file().text)).toEqual(NOTHING_NEW);
    });

    it('a file with help on dailies older than the device keeps, brought in a second time', () => {
      new Device().open();
      for (let no = 20; no <= 60; no++) useDailyStats.getState().noteHelp(no);
      const text = fileOf({ helpedDays: [1, 2, 3] });
      newsOf(text);
      expect(newsOf(text)).toEqual(NOTHING_NEW);
    });

    it('and not when a puzzle was finished there first, with help: its line takes the place of the one here', () => {
      const phone = new Device();
      phone.solve({ puzzle: 0 });
      const { lines } = useRatingHistory.getState();
      const first: Line = { ...lines[0], id: 'aaaaaaaaaaaa', day: '2026-11-01', alone: false, help: { digits: 9, simple: 0, hard: 0, marks: true, checks: 0, shown: false } };
      const { news, changed } = newsOf(fileOf({ lines: [first] }));
      expect(changed).toBe(true);
      expect(news).toBe(true);
    });
  });

  it('taken out again, a copy leaves the help of the dailies as it was', () => {
    new Device().open();
    for (let no = 1; no <= 31; no++) useDailyStats.getState().noteHelp(no);
    const was = word(everything());
    bringIn(opened(fileOf({ helpedDays: [60, 61] })).copy);
    takeOut();
    expect(word(everything())).toBe(was);
  });
});

describe('the file this device writes', () => {
  it('is one it takes back, also after a solve over which the device’s clock was put right', () => {
    const phone = new Device();
    phone.solve({ level: 'Extreme', ms: 45 * 365 * 86_400_000 });
    expect(typeof openCopy(phone.file().text)).toBe('object');
  });

  it('has nothing in it but what it says it has', () => {
    const phone = new Device();
    phone.solve({ day: '2026-12-10', ms: 123_456, puzzle: 0 });
    useDailyStats.setState({
      tokens: { 65: 'a-secret-token' },
      submitted: { 65: 98_765 },
      pending: { 65: { no: 65, grid: '1'.repeat(81), seconds: 87_654, hints: 0, unassisted: true } }
    });
    const { text } = phone.file();
    expect(Object.keys(JSON.parse(text))).toEqual(['kind', 'format', 'app', 'made', 'engine', 'title', 'finished', 'helped', 'counts', 'bests', 's', 'daily', 'doors', 'helpedDaily']);
    for (const secret of ['a-secret-token', '98765', '87654', '1'.repeat(81), page.id, 'autoSendDaily', 'Date', ':00']) expect(text, secret).not.toContain(secret);
    // the time of a daily is in its level's record, and nowhere beside its day
    expect(text).not.toMatch(/2026-12-10[^\n]*123/);
  });
});

describe('a win where the browser has room for some of its records, or for none', () => {
  it.each([0, 1, 2, 3, 4, 5, 6])('the page has it in every one of them, though only %i more saves go in', async (n) => {
    new Device().open();
    expect(await startDaily('2026-12-10')).toBe('started');
    const { info, cells } = useGame.getState();
    const open = cells.findIndex(({ value }) => !value);
    useGame.setState({ cells: cells.map((cell, i) => (cell.value || i === open ? cell : { ...cell, value: Number(info!.solution[i]) })), startedAt: Date.now() - 600_000, paused: false });
    useGame.getState().select([open], false);
    let left = n;
    // (the game's own save goes in, and what the last digit is credited with before the win)
    fails = (key) => key !== 'sudokui-game-v1' && useGame.getState().solved && left-- <= 0;
    useGame.getState().input(Number(info!.solution[open]));
    fails = null;
    expect(useGame.getState()).toMatchObject({ won: true, solved: true });
    expect(solved()).toBe(1);
    expect(useDailyStats.getState().played[info!.dailyNo!]).toMatchObject({ assisted: false });
    expect(useRatingHistory.getState().lines).toHaveLength(1);
  });
});

describe('Erase play history', () => {
  it('takes all of it, what copies brought too, and a file from before brings it back', async () => {
    const { eraseHistory } = await import('../src/state/eraseHistory');
    const [phone, tablet] = [new Device(), new Device()];
    tablet.solves(2, { puzzle: 1, day: '2026-12-02' });
    phone.solves(3, { puzzle: 0 });
    phone.bring(tablet.file());
    const file = phone.file();
    expect(phone.disk.has(HISTORY_KEY)).toBe(true);
    (globalThis as any).window = { location: { search: '', pathname: '/', hash: '', reload: () => {} }, history: { state: null, replaceState: () => {} } };
    try {
      expect(eraseHistory()).toBe(true);
    } finally {
      delete (globalThis as any).window;
    }
    // nothing of it is written again on the way out
    countHere();
    expect([...phone.disk.keys()].filter((key) => [HISTORY_KEY, RATING_KEY, STATS_KEY, DAILY_KEY, DAILY_HELP_KEY].includes(key))).toEqual([]);
    page.role = 'solo';
    phone.did.clear();
    phone.open().right();
    phone.solves(1);
    expect(phone.bring(file)).toMatchObject({ solved: { here: 1, added: 5 }, rated: { added: 2 } });
    phone.right();
  });
});

describe('hidden or not', () => {
  it('no rating shown, no progress shown, HoDoKu chosen: the same is kept, and the same file made', () => {
    const ways = [
      { ratingShown: 'hodoku', personalRating: true, showProgress: true },
      { ratingShown: 'sudokui', personalRating: false, showProgress: true },
      { ratingShown: 'sudokui', personalRating: true, showProgress: false },
      { ratingShown: 'hodoku', personalRating: false, showProgress: false }
    ] as const;
    const texts = ways.map((hidden) => {
      // (and not kept beside HoDoKu's score, as it is from the first puzzle finished with sudokUI's shown)
      useSettings.setState({ ...hidden, personalAlongside: false });
      const [phone, tablet] = [new Device(), new Device()];
      phone.solves(2, { puzzle: 0, day: '2026-12-01', finds: { X_WING: 1 } });
      phone.solve({ level: 'Easy', s: 4, alone: false, puzzle: 1 });
      noteHelp({ info: infoOf(2), assisted: false }, { act: 'check', board: 'x' });
      useDailyStats.getState().noteHelp(64);
      const file = phone.file();
      const found = tablet.bring(file);
      expect(found.number).toBeUndefined();
      expect(found).toMatchObject({ solved: { added: 3 }, rated: { added: 2 } });
      tablet.right();
      // (the names are made at random)
      return word({ ...JSON.parse(file.text), counts: JSON.parse(file.text).counts.map((one: string) => one.slice(13)), finished: JSON.parse(file.text).finished.map((one: string) => one.slice(13)) });
    });
    expect(new Set(texts).size).toBe(1);
  });
});

describe('a file no app of ours wrote', () => {
  it('whatever it says and still can be read, the question, the figures and the way out hold', () => {
    const phone = new Device();
    phone.solves(3, { puzzle: 0, day: '2026-12-01' });
    const was = word(everything());
    // (without its parts: they would not fit the other puzzle)
    const { parts: _, ...one } = useRatingHistory.getState().lines[0];
    const strange: Partial<Copy>[] = [
      { counts: { abcdefghijkl: {} } },
      { counts: { abcdefghijkl: { 'Hard.solved': 9_999_999_999_999, 'Hard.ms': 9_999_999_999_999 } } },
      { counts: { abcdefghijkl: { 'Hard.alone': 5 }, abcdefghijkm: { 'Hard.ms': 5 }, abcdefghijkn: { 'Hard.timed': 1 } } },
      { bests: { Easy: [0, 0], Hard: [0, 1], Extreme: [1, 0] } },
      { s: { 's1-Easy-1': 0, 's1-Easy-2': null } },
      { lines: [{ ...one, id: 'zzzzzzzzzzzz' }] },
      { lines: [{ ...one, day: '9999-12-31', no: 999_999_999, puzzle: infoOf(4).puzzle.replaceAll('.', '0') }] },
      { notes: { ['0'.repeat(81)]: { digits: 999_999, simple: 0, hard: 0, marks: true, checks: 999_999, shown: true, seen: {} } } },
      { engine: 'of tomorrow', title: 8 }
    ];
    for (const some of strange) {
      const found = opened(fileOf(some));
      const before = everything();
      expect(bringIn(found.copy)).toBe('in');
      tellsWhatComes(found, before, everything());
      expect(word(everything())).not.toContain('NaN');
      expect(takeOut()).toBe(true);
      expect(word(everything())).toBe(was);
    }
  });

  it('a line from a clock that was wrong comes in, and what is solved after it still comes last', () => {
    const phone = new Device().open();
    bringIn(opened(fileOf({ lines: [{ id: 'aaaaaaaaaaaa', puzzle: infoOf(4).puzzle.replaceAll('.', '0'), day: '2031-01-01', no: 7, alone: true }] })).copy);
    phone.solve({ puzzle: 0 });
    expect(useRatingHistory.getState().lines.map(({ day, no }) => [day, no])).toEqual([['2031-01-01', 7], ['2031-01-01', 8]]);
  });

  it('a level of a later version and lines of another engine: what is known here comes in', () => {
    const phone = new Device();
    phone.solves(2, { puzzle: 0 });
    const file = JSON.parse(phone.file().text);
    file.engine = 'of tomorrow';
    file.counts = file.counts.map((one: string) => `${one} Fiendish.solved=4`);
    file.bests.Fiendish = [5, 0];
    file.finished = file.finished.map((one: string) => `${one}9.9.9.9.9.9.9`);
    const tablet = new Device().open();
    expect(newsOf(JSON.stringify(file))).toEqual({ news: true, changed: true });
    phone.did.forEach((one) => tablet.did.add(one));
    tablet.right();
    expect(useRatingHistory.getState().lines[0].parts).toBeUndefined();
  });

  it('a save with something wrong in it does not stop the page', () => {
    const phone = new Device();
    phone.solves(2);
    const save = JSON.parse(phone.disk.get(HISTORY_KEY)!);
    Object.assign(save.state, { days: null, doors: 'x', stops: {}, bests: 3, s: null });
    phone.disk.set(HISTORY_KEY, JSON.stringify(save));
    phone.open().right();
  });
});

describe('a long history', () => {
  it('five thousand puzzles and three hundred names on both sides: opened and brought in while one waits', () => {
    useSettings.setState({ ratingShown: 'sudokui' });
    const digits = '123456789';
    /** one puzzle after another, all different: the dailies with their digits renamed, read across or backwards */
    const lines = (from: number, many: number): Line[] =>
      Array.from({ length: many }, (_, i) => {
        const n = from + i;
        const turn = Math.floor(n / dailies.length) % 9;
        const [across, back] = [Math.floor(n / dailies.length / 9) % 2, Math.floor(n / dailies.length / 18) % 2];
        const cells = [...dailies[n % dailies.length].puzzle].map((c) => (c === '.' ? '0' : digits[(Number(c) - 1 + turn) % 9]));
        const read = cells.map((_, cell) => (across ? cells[(cell % 9) * 9 + Math.floor(cell / 9)] : cells[cell]));
        const puzzle = (back ? read.reverse() : read).join('');
        const parts = { open: puzzle.split('0').length - 1, digits: 200_000 + (n % 97) * 1000, simple: 90_000, simpleRounds: 3, hard: (n % 13) * 50_000, hardRounds: n % 13 ? 2 : 0 };
        return { id: `line${String(n).padStart(8, '0')}`, puzzle, day: '2026-11-01', no: i + 1, alone: true, parts };
      });
    const counts = (from: number) => Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`name${String(from + i).padStart(8, '0')}`, { 'Hard.solved': 3, 'Hard.timed': 3, 'Hard.ms': 900, 'X_WING.own': 2 }]));
    const phone = new Device();
    phone.solve();
    useRatingHistory.setState({ lines: lines(0, 5000) });
    useHistory.setState({ others: counts(0) });
    // nothing of the one is in the other, so everything is asked for
    const text = fileOf({ lines: lines(5000, 5000), counts: counts(1000) });
    const start = performance.now();
    const found = opened(text);
    expect(bringIn(found.copy)).toBe('in');
    const took = performance.now() - start;
    expect(found).toMatchObject({ solved: { added: 900 }, rated: { here: 5000, added: 5000 }, strange: true, number: { waiting: false } });
    // (for work that grows out of hand, not for a slow machine)
    expect(took).toBeLessThan(10_000);
  });
});
