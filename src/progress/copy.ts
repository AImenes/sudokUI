// A copy of a player's history as one file they keep themselves
// (docs/sudokui-rating-app.md, section 5): JSON with a line of text for each
// thing, so that it can be read by eye. It holds what is needed to go on
// where the player was, on this device or another: results, and the help
// that unfinished puzzles have had. No name, no time of day, no moves, no
// settings, nothing about the device, and no time or code of a daily.
import { LEVELS } from '../engine/ratings';
import { adventNo, adventOfNo, doorDate, isDoor } from '../content/advent';
import { dailyDate, dateOfKey } from '../content/dailies';
import { logoKey } from '../content/logoPuzzles';
import type { LogoRecords } from '../state/stats';
import type { Account } from '../personalRating/help';
import { lineText, readLine, type Line } from '../personalRating/history';
import { TITLE_FROM } from '../personalRating/titles';
import { VERSION } from '../sudokuiRating/parameters';
import { countsText, isName, readCounts, type Bests, type Named } from './counts';

const KIND = 'sudokUI history';
const FORMAT = 1;
/** a little more than a browser has room for (about 5 million characters for the whole site): a larger file could never come in */
export const COPY_BYTES = 6_000_000;

export interface Copy {
  /** the version of the engine the parts in the lines are from */
  engine: string;
  /** the highest title reached: a place in TITLE_FROM, or null */
  title: number | null;
  /** the puzzles finished, for the player's own rating */
  lines: Line[];
  /** the help of puzzles not finished yet, by their fixed form */
  notes: Record<string, Account>;
  /** finished games and techniques, by the name they were counted under */
  counts: Named;
  bests: Bests;
  /** the S collection: a best time without help, or null for one solved with help alone */
  s: LogoRecords;
  /** the days whose daily was solved, and the doors of the Advent calendar as "2026-5" */
  days: string[];
  doors: string[];
  /** the numbers of dailies and doors that have had help */
  helpedDays: number[];
}

export type CopyFault = 'other' | 'newer' | 'damaged';

const flags = (...all: unknown[]) => all.map((flag) => +!!flag);

/** what was shown of an unfinished puzzle, after its figures: " | 2 X_WING -123 -456". The last Check is this board's own */
const seenText = (seen: Account['seen']): string =>
  Object.entries(seen).sort().flatMap(([key, level]) => (key === 'check' ? [] : [` | ${level} ${key}`])).join('');

const noteText = ([puzzle, n]: [string, Account]): string =>
  [puzzle, n.digits, n.simple, n.hard, ...flags(n.marks), n.checks, ...flags(n.shown, n.noCredit)].join(' ') + seenText(n.seen);

/** two copies hold the same things, whatever order these stand in */
export function sameCopy(a: string, b: string): boolean {
  const things = (text: string) => text.split('\n').map((line) => line.replace(/,$/, '')).sort().join('\n');
  return things(a) === things(b);
}

export const copyText = (copy: Copy, made: string): string =>
  `${JSON.stringify(
    {
      kind: KIND,
      format: FORMAT,
      app: 'https://sudokui.app',
      made,
      engine: copy.engine,
      title: copy.title,
      finished: copy.lines.map(lineText),
      helped: Object.entries(copy.notes).map(noteText),
      counts: Object.entries(copy.counts).map(([name, counts]) => `${name} ${countsText(counts)}`),
      bests: copy.bests,
      s: copy.s,
      daily: copy.days,
      doors: copy.doors,
      helpedDaily: copy.helpedDays
    },
    null,
    1
  )}\n`;

function readNote(text: unknown): [string, Account] | null {
  if (typeof text !== 'string') return null;
  const [figures, ...shownSteps] = text.split(' | ');
  if (!/^\d{81}( \d{1,6}){7}$/.test(figures)) return null;
  const [puzzle, ...rest] = figures.split(' ');
  const [digits, simple, hard, marks, checks, shown, noCredit] = rest.map(Number);
  if (Math.max(marks, shown, noCredit) > 1) return null;
  const seen: Account['seen'] = {};
  for (const step of shownSteps) {
    const [, level, key] = /^([12]) ([A-Z0-9_]+(?: [+-]\d{1,3})*)$/.exec(step) ?? [];
    if (!key) return null;
    seen[key] = Number(level) as 1 | 2;
  }
  return [puzzle, { digits, simple, hard, marks: !!marks, checks, shown: !!shown, ...(noCredit ? { noCredit: true as const } : {}), seen }];
}

export const isTime = (ms: unknown): ms is number => Number.isSafeInteger(ms) && (ms as number) >= 0;

/** what a list of the file says, or null when one thing in it says nothing */
function all<T>(list: unknown, read: (one: unknown) => T | null): T[] | null {
  if (!Array.isArray(list)) return null;
  const out = list.map(read);
  return out.some((one) => one === null) ? null : (out as T[]);
}

const S_KEYS = new Set(LEVELS.flatMap((level) => Array.from({ length: 50 }, (_, i) => logoKey(level, i + 1))));

/**
 * The parts of the record that stand under a key: each entry as `read` takes
 * it, or null when one is wrong. One under a key this version does not know
 * but might (a level, an S puzzle of a later version) is passed over
 */
function entries<T>(value: unknown, known: ReadonlySet<string>, might: RegExp, read: (value: unknown) => T | null): [string, T][] | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const all = Object.entries(value);
  if (!all.every(([key]) => known.has(key) || might.test(key))) return null;
  const out = all.filter(([key]) => known.has(key)).map(([key, one]) => [key, read(one)] as const);
  return out.some(([, one]) => one === null) ? null : (out as [string, T][]);
}

export const doorKey = ({ year, door }: { year: number; door: number }): string => `${year}-${door}`;
/** the number a door stands under (src/content/advent.ts), or null */
export function doorNo(key: string): number | null {
  const [, year, door] = /^(2\d{3})-([1-9]\d?)$/.exec(key) ?? [];
  return year && isDoor(Number(door)) ? adventNo(Number(year), Number(door)) : null;
}

/** the day a daily or a door is of */
export function dayOfNo(no: number): string {
  const door = adventOfNo(no);
  return door ? doorDate(door.year, door.door) : dailyDate(no);
}

/**
 * What a file holds, or why it is not taken: whole or not at all. Only a day
 * that is still to come (`today` and one more are allowed, for a flight
 * across the date line) is passed over: a clock was wrong once, and the rest
 * is none the worse for it.
 */
export function readCopy(text: string, today: string): Copy | CopyFault {
  let file: Record<string, unknown> | null;
  try {
    file = JSON.parse(text);
  } catch {
    // (one cut off half-way is a copy all the same)
    return text.includes(`"${KIND}"`) ? 'damaged' : 'other';
  }
  if (!file || typeof file !== 'object' || file.kind !== KIND) return 'other';
  if (typeof file.format === 'number' && file.format > FORMAT) return 'newer';
  const last = new Date((dateOfKey(today) ?? new Date()).getTime() + 86_400_000).toISOString().slice(0, 10);

  // (parts from another version of the engine are worked out afresh, so they are not even read)
  const same = file.engine === VERSION;
  const lines = all(file.finished, (line) => readLine(same || typeof line !== 'string' ? line : line.replace(/ [^ ]*$/, ' ')));
  const notes = all(file.helped, readNote);
  const counts = all(file.counts, (one) => {
    const [name, ...figures] = typeof one === 'string' ? one.split(' ') : [];
    const read = name && isName(name) ? readCounts(figures.join(' ')) : null;
    return read && ([name, read] as const);
  });
  const bests = entries(file.bests, new Set<string>(LEVELS), /^[A-Z][a-z]+$/, (best) =>
    Array.isArray(best) && best.length === 2 && best.every(isTime) ? (best as [number, number]) : null);
  // (a best of null is a result too, so each is read inside a box)
  const s = entries(file.s, S_KEYS, /^s\d+-[A-Z][a-z]+-\d{1,3}$/, (ms) => (ms === null || isTime(ms) ? { ms: ms as number | null } : null));
  const days = all(file.daily, (day) => (typeof day === 'string' && dateOfKey(day) ? day : null));
  const doors = all(file.doors, (door) => (typeof door === 'string' && doorNo(door) ? door : null));
  const helpedDays = all(file.helpedDaily, (no) => (Number.isInteger(no) && (no as number) > 0 && (no as number) < 1e6 ? (no as number) : null));
  const title = file.title === null || (Number.isInteger(file.title) && TITLE_FROM[file.title as number] !== undefined) ? (file.title as number | null) : undefined;
  if (file.format !== FORMAT || typeof file.engine !== 'string' || !lines || !notes || !counts || !bests || !s || !days || !doors || !helpedDays || title === undefined) return 'damaged';
  return {
    engine: file.engine,
    title,
    lines,
    notes: Object.fromEntries(notes),
    counts: Object.fromEntries(counts),
    bests: Object.fromEntries(bests),
    s: Object.fromEntries(s.map(([key, { ms }]) => [key, ms])),
    days: [...new Set(days)].filter((day) => day <= last).sort(),
    doors: [...new Set(doors)].filter((door) => dayOfNo(doorNo(door)!) <= last).sort(),
    helpedDays: [...new Set(helpedDays)].filter((no) => dayOfNo(no) <= last)
  };
}
