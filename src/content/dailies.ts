// The shared daily (docs/online-goals.md, phase 2): one pinned puzzle per
// calendar day, published ahead in dailies.json, the same board for
// everyone who opens the app on that day. This module holds what both the
// app and the Worker (worker/daily.ts) need to agree on: the day's key,
// the puzzle's number, the share address /daily/<date>, the shape of the
// global statistics and the arithmetic over them. It imports no data and
// nothing heavy: the app loads dailies.json only when a daily starts
// (loadDailies), the Worker bundles it.
//
// Decisions, as the document asked for them:
// - The day is the player's local date, Wordle-style, so a streak and a
//   midnight feel right wherever the player is; the number counts days
//   from DAILY_EPOCH (#1), and the server keys everything by that number,
//   so two players on opposite sides of the date line who both play
//   "2026-10-08" share one puzzle and one set of statistics.
// - The puzzles are generated once (scripts/build-dailies.ts), committed,
//   and never regenerated: a rating change later moves nothing that was
//   published. Each entry pins the band, the score and the techniques.
// - The file carries no solution, only its SHA-256, so the Worker can
//   check a submitted grid without the solution lying in cleartext (the
//   puzzle itself is public either way, as the document accepted).
// - Times go into 15-second buckets, capped at two hours, so a day's
//   histogram is at most BUCKET_MAX + 1 rows however many people play,
//   and the median and a percentile come from one bounded read.
// - Only unassisted solves count. A solve that used anything from the
//   Assist box (a hint, Check, Steps, Scan, the chain trainer, auto
//   candidates, Fill) has no time worth comparing: a run through Steps
//   takes as long as the clicks do. The win screen offers no send for
//   one and the server refuses it; the statistics read the unassisted
//   count only, which also leaves out any assisted time sent before the
//   rule.
import type { Level, Tech } from '../engine/ratings';
import type { Lang } from '../state/settings';
import { homePath } from './home';

/** one published daily */
export interface Daily {
  /** the local calendar day, 2026-10-08 */
  date: string;
  /** 81 cells, digits and dots */
  puzzle: string;
  level: Level;
  score: number;
  /** the techniques worth naming on its solve path (share.ts, techsWorthNaming) */
  techs: Tech[];
  /** SHA-256 of the 81-digit solution, lower-case hex */
  solutionHash: string;
}

/** the first published daily, #1 */
export const DAILY_EPOCH = '2026-10-07';

/**
 * The levels a daily is drawn from, in the order the days cycle through
 * them. The days were published as Medium, Tricky and Hard; Tricky lies
 * inside HoDoKu's Hard, so those days read Hard now, board and score
 * unchanged. The dailies still to be built follow the same turn, the
 * first Hard of each a gentle one (gentleDaily), so the mix stays.
 */
export const DAILY_BANDS: Level[] = ['Medium', 'Hard', 'Hard'];

/**
 * Whether a day's Hard puzzle is a gentle one: the day of each turn the
 * published list had as Tricky, the gentlest Hard puzzles, with a score up
 * to 1150 and at most one Hard-class step (scripts/build-dailies.ts).
 */
export const gentleDaily = (no: number): boolean => (no - 1) % DAILY_BANDS.length === 1;

/** a calendar day as a key, in the player's local time: 2026-10-08 */
export function localDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** a key as its UTC midnight, or null for anything that is not a real date */
export function dateOfKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === key ? d : null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** the daily's number: DAILY_EPOCH is #1; null for a day before it or no date at all */
export function dailyNumber(date: string): number | null {
  const d = dateOfKey(date);
  const epoch = dateOfKey(DAILY_EPOCH)!;
  if (!d) return null;
  const no = Math.round((d.getTime() - epoch.getTime()) / DAY_MS) + 1;
  return no >= 1 ? no : null;
}

/** the day a number stands for */
export function dailyDate(no: number): string {
  const epoch = dateOfKey(DAILY_EPOCH)!;
  return new Date(epoch.getTime() + (no - 1) * DAY_MS).toISOString().slice(0, 10);
}

/** how late a result may arrive, in days: an offline retry on the next open, up to a week on */
export const LATE_DAYS = 7;
/** how early, in days: a day the player's clock has reached before UTC has */
export const EARLY_DAYS = 1;
/**
 * The same day of grace behind (worker/daily.ts): a player west of UTC is
 * still on the day UTC has left (UTC-12 at the most), so the server takes
 * a time one day past LATE_DAYS by its own date, and a door's one day past
 * 31 December, while the player's own date says it is still in time. The
 * client stops offering Send by that own date (dailyClosed, season.ts
 * doorCounts), so nothing it offers is refused for the hour of the day.
 */
export const BEHIND_DAYS = 1;

/** the day after a key: 2026-11-13 for 2026-11-12 (the key itself when it is no date) */
export function dayAfter(date: string): string {
  const d = dateOfKey(date);
  return d ? new Date(d.getTime() + DAY_MS).toISOString().slice(0, 10) : date;
}

/**
 * A day still to come: after the player's local today. The one rule of
 * the lock on a day (the owner's decisions of 12 November 2026), the same
 * for a daily (dailyLocked) and for a door of the advent calendar
 * (season.ts, doorState): whatever asks for it opens nothing over the
 * board, and the player is told when it opens, in one style
 * (src/ui/links.ts, lockedLine). A key that names no day is no day to come.
 */
export function dayToCome(date: string, today = localDateKey()): boolean {
  return !!dateOfKey(date) && date > today;
}

/**
 * A daily that has not opened yet: its day is still to come (dayToCome).
 * The one check of the future-daily lock: whatever asks for such a daily,
 * its address, a #daily or share link, Import, New, the past-daily note,
 * a reload, Back or Forward, it opens nothing over the board, and the
 * player is told when it opens (src/ui/links.ts, startDaily and
 * openAppLink). Today's and every earlier day's daily open as before. The
 * server keeps its one day of grace (EARLY_DAYS, worker/daily.ts): it
 * knows only UTC, and a player in UTC+14 is a day ahead of it on their own
 * today.
 */
export function dailyLocked(date: string, today = localDateKey()): boolean {
  return dayToCome(date, today);
}

/** the level a day's puzzle is drawn from: DAILY_BANDS in turn */
export const dailyBand = (no: number): Level => DAILY_BANDS[(no - 1) % DAILY_BANDS.length];

/** the daily for a day, out of the published list */
export const findDaily = (dailies: Daily[], date: string): Daily | undefined => dailies.find((d) => d.date === date);

// ---- the address ------------------------------------------------------------

/** the share address of a daily, in any language, with or without a trailing slash */
export const DAILY_PATH = /^\/(?:(nb|es|de|fr)\/)?daily\/(\d{4}-\d{2}-\d{2})\/?$/;

/** the daily an address points at, with a challenger's time (?vs=, as share.ts reads it) if one rides along; null otherwise */
export function parseDailyUrl(url: { pathname: string; search?: string }): { lang: Lang; date: string; vs?: number } | null {
  const m = DAILY_PATH.exec(url.pathname);
  if (!m || !dateOfKey(m[2])) return null;
  const out: { lang: Lang; date: string; vs?: number } = { lang: (m[1] as Lang) ?? 'en', date: m[2] };
  const q = new URLSearchParams(url.search ?? '');
  const vs = Number(q.get('vs'));
  if (q.has('vs') && Number.isInteger(vs) && vs > 0 && vs < 24 * 3600) out.vs = vs;
  return out;
}

/** the path of a daily's address: /daily/2026-10-08, /nb/daily/2026-10-08, with a challenger's time if given */
export const dailyPath = (lang: Lang, date: string, vs?: number) => `${homePath(lang)}daily/${date}${vs ? `?vs=${vs}` : ''}`;

// ---- another day's daily on the board ---------------------------------------

/**
 * The day of the daily on the board when it is a published one from
 * another day than the player's today: the app resumes the last game when
 * it opens, at the daily's own address, so a player coming back the next
 * day, or anyone opening an old daily's link, would otherwise be in a past
 * daily without being told (src/ui/App.tsx, PastDailyNote). Null for
 * today's daily, for any other game, and once the player has put the note
 * away for this game (pastDailyHidden, src/state/gameStore.ts).
 */
export function pastDailyOn(
  info: { dailyKey?: string; dailyNo?: number; pastDailyHidden?: boolean } | null | undefined,
  today = localDateKey()
): string | null {
  if (!info?.dailyNo || !info.dailyKey || info.pastDailyHidden) return null;
  return info.dailyKey === today ? null : info.dailyKey;
}

/**
 * A daily's day as the player's language writes it: 30 October, 30.
 * oktober, 30 de octubre; with the year when it is not today's year
 */
export function dayName(date: string, locale: string, today = localDateKey()): string {
  const d = dateOfKey(date);
  if (!d) return date;
  const withYear = date.slice(0, 4) !== today.slice(0, 4);
  // the key is the day itself, held as its UTC midnight: written in UTC,
  // it is that day wherever the player is
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(d);
}

// ---- the statistics ---------------------------------------------------------

/** the width of a histogram bucket, in seconds */
export const BUCKET_SECONDS = 15;

/** the last bucket: everything from two hours up lands in it */
export const BUCKET_MAX = (2 * 60 * 60) / BUCKET_SECONDS;

/** the bucket a solve time falls in */
export const bucketOf = (seconds: number) => Math.min(Math.floor(Math.max(0, seconds) / BUCKET_SECONDS), BUCKET_MAX);

/** the slowest honest time for a puzzle: under this, nobody read the board */
export const minSeconds = (puzzle: string) => Math.ceil(0.4 * (puzzle.match(/[.0]/g) ?? []).length);

/** a day's results as the server keeps them: one row per 15-second bucket */
export interface HistogramRow {
  bucket: number;
  /** every result in the bucket, any assisted one sent before the server refused them included */
  n: number;
  /** of them, unassisted: the only ones the statistics count */
  n_unassisted: number;
}

/** what the API answers for a day: unassisted solves only */
export interface DailyStats {
  no: number;
  /** unassisted solves sent in */
  count: number;
  /** the middle solver's time in seconds, null until someone has played */
  median: number | null;
  /** [bucket, n] pairs, in bucket order, empty buckets left out */
  histogram: [number, number][];
}

/** the middle of a bucket, as a time */
const bucketMidpoint = (bucket: number) => bucket * BUCKET_SECONDS + BUCKET_SECONDS / 2;

/** the statistics of a day from its histogram rows (any order), over the unassisted solves only */
export function statsFromHistogram(no: number, rows: HistogramRow[]): DailyStats {
  const sorted = rows
    .filter((r) => r.n_unassisted > 0)
    .map((r) => ({ bucket: r.bucket, n: r.n_unassisted }))
    .sort((a, b) => a.bucket - b.bucket);
  const count = sorted.reduce((sum, r) => sum + r.n, 0);
  let median: number | null = null;
  if (count > 0) {
    // the bucket the middle solver sits in; its midpoint as the time
    let seen = 0;
    const half = (count + 1) / 2;
    for (const r of sorted) {
      seen += r.n;
      if (seen >= half) {
        median = Math.round(bucketMidpoint(r.bucket));
        break;
      }
    }
  }
  return { no, count, median, histogram: sorted.map((r) => [r.bucket, r.n]) };
}

/**
 * The share of the day's solvers who were slower than a time, 0 to 1:
 * everyone in later buckets, and half of those in the same bucket (the
 * player's own result, if it is in there, counts as neither)
 */
export function fasterThan(stats: DailyStats, seconds: number, own = false): number {
  const mine = bucketOf(seconds);
  let slower = 0;
  let same = 0;
  for (const [bucket, n] of stats.histogram) {
    if (bucket > mine) slower += n;
    else if (bucket === mine) same += n;
  }
  if (own && same > 0) same -= 1;
  const others = stats.count - (own ? 1 : 0);
  if (others <= 0) return 0;
  return Math.min(1, Math.max(0, (slower + same / 2) / others));
}

/** whether the server has stopped taking times for a day: more than LATE_DAYS behind the player's today */
export const dailyClosed = (no: number, today = localDateKey()): boolean => (dailyNumber(today) ?? 0) - no > LATE_DAYS;

/** below this many unassisted times, a time is told by its place; from it up, by the share it beat */
export const PLACE_BELOW = 20;

/** where the player's time stands among a day's */
export type Standing =
  /** the only time in */
  | { kind: 'only' }
  /** its place among `of` times; tied when another time shares its 15-second step */
  | { kind: 'place'; place: number; of: number; tied: boolean }
  /** the share of the others it beat, in percent */
  | { kind: 'percentile'; pct: number };

/**
 * Where the player's own time, already among the day's statistics, stands.
 * While fewer than PLACE_BELOW have played, a percentile says little (with
 * two solvers it can only read 0 or 100), so it is the place: one more than
 * the times in faster 15-second steps. The server keeps no finer time
 * than the step (worker/daily.ts), so a time that shares the player's step
 * is a tie, and both hold the better place. From PLACE_BELOW up, the share
 * of the others the time beat (fasterThan). Null before anything is in.
 */
export function standingOf(stats: DailyStats, seconds: number): Standing | null {
  if (stats.count <= 0) return null;
  if (stats.count === 1) return { kind: 'only' };
  if (stats.count >= PLACE_BELOW) return { kind: 'percentile', pct: Math.round(fasterThan(stats, seconds, true) * 100) };
  const mine = bucketOf(seconds);
  let faster = 0;
  let same = 0;
  for (const [bucket, n] of stats.histogram) {
    if (bucket < mine) faster += n;
    else if (bucket === mine) same += n;
  }
  return { kind: 'place', place: Math.min(faster + 1, stats.count), of: stats.count, tied: same > 1 };
}

/**
 * The published dailies, loaded only when one is needed (the app's bundle
 * stays light); null when the file cannot be fetched (offline before the
 * app could keep it, a flaky network, a deploy that moved on). The app
 * then makes up no other board for a day the list covers: it says the day's
 * daily could not be loaded (src/ui/links.ts, startDaily)
 */
export async function loadDailies(): Promise<Daily[] | null> {
  try {
    return (await import('./dailies.json')).default as Daily[];
  } catch {
    return null;
  }
}
