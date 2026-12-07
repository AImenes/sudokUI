/**
 * Every day's games, kept (7 December 2026, at the owner's asking: "store
 * the total amount of completed games in the admin dashboard"). Workers
 * Analytics Engine keeps the app's lines three months (telemetry.ts); this
 * keeps one row per closed UTC day in the database (D1, the binding DB),
 * so the dashboard can say how many games were completed since counting
 * began, long after Analytics Engine has let the lines go.
 *
 * A row is a UTC day and five counts, everyone's games together, and
 * nothing else: no player, no device, no country, no version, no level.
 *
 * - begun: games begun, practice apart: the plan's Starts;
 * - completed: games completed and sent live, practice apart: the plan's
 *   Completed, as the week's tile and the Every day table count it;
 * - completed_offline: games completed that an opted-in device kept
 *   offline and sent later, practice apart: the plan's Offline, reported
 *   (with it, the all-time completion rate is the week's rate);
 * - practice_begun and practice_completed: the practice puzzles, as the
 *   table of games by kind counts them, live and kept offline alike.
 *
 * The counts come from the same rows, counted by the same code, as the
 * page's own days (admin.ts, countRow and gameDayOf), from one small
 * query of their own (gameDaysQuery) over everything Analytics Engine
 * still holds.
 *
 * Filled two ways, and either may run any number of times: the Worker's
 * daily Cron Trigger at 01:17 UTC (wrangler.jsonc; index.ts, scheduled;
 * admin.ts, keepGameDays), and every load of /admin (admin.ts, allTimeFor),
 * so the first load after a deploy keeps everything Analytics Engine
 * still holds, and a missed run loses no day while it holds it. Which days
 * (daysToKeep):
 *
 * - never today, and never a day that closed less than an hour ago
 *   (SETTLE_MS): a line written just before midnight can take a while to
 *   show in the SQL API; the run at 01:17 is past that hour;
 * - never a day that began more than KEEP_WITHIN_DAYS days ago: Analytics
 *   Engine keeps three months and lets the oldest lines go as it goes, so
 *   a day at that edge may be cut short; twelve weeks leaves five days
 *   and more to spare;
 * - never a day before COUNTED_FROM, 22 October 2026: the first whole UTC
 *   day counted as the page counts now. Until the evening of 21 October a
 *   start was every game opened, the app's own first game included,
 *   robots were not left out, and a solve undone and redone counted twice
 *   (docs/online-goals.md, "Cleaned up on 21 October 2026"); the page's 7
 *   and 30 days have long moved past that seam, and all time starts after
 *   it, so it never carries the old count;
 * - from the first day Analytics Engine holds a game on: the days before
 *   it come before counting began, and are not kept as zeros; after it, a
 *   day without a game is kept as a zero;
 * - a day kept is never made smaller: it is written only when it is
 *   missing or Analytics Engine now holds more for it, and the write
 *   keeps the larger of each count (SQL MAX), so a run and a page load at
 *   the same moment, or an answer that came back short, never lower one.
 *
 * The table comes from migrations/0003_game_days.sql, applied by hand
 * like the others (docs/deployment.md), and from the Worker itself, which
 * runs the same CREATE TABLE IF NOT EXISTS before it reads or writes, so
 * it works from the first deploy, before the hand step.
 *
 * A day not kept within KEEP_WITHIN_DAYS of its start is never counted:
 * the first run after the deploy keeps every day from COUNTED_FROM if it
 * comes before 14 January 2027 (docs/deployment.md). All time says how
 * many days from COUNTED_FROM it does not count, which stays true after
 * Analytics Engine has let them go (allTimeOf, notCounted).
 */
import { DATASET } from './adminModel';
import type { D1Like } from './daily';
import { about, esc, keepDates, tile, tiles } from './adminHtml';

/** one UTC day's games, everyone's together: the row the database keeps */
export interface GameDay {
  /** 2026-12-06 */
  day: string;
  begun: number;
  completed: number;
  completedOffline: number;
  practiceBegun: number;
  practiceCompleted: number;
}

/** a day's five counts, in the table's order */
export const COUNTS = ['begun', 'completed', 'completedOffline', 'practiceBegun', 'practiceCompleted'] as const;
type Counts = Omit<GameDay, 'day'>;

/** the table, as migrations/0003_game_days.sql makes it; the Worker runs the same before it reads or writes */
export const CREATE_GAME_DAYS =
  'CREATE TABLE IF NOT EXISTS game_days (day TEXT NOT NULL PRIMARY KEY, begun INTEGER NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, completed_offline INTEGER NOT NULL DEFAULT 0, practice_begun INTEGER NOT NULL DEFAULT 0, practice_completed INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID';

const COLUMNS = ['day', 'begun', 'completed', 'completed_offline', 'practice_begun', 'practice_completed'] as const;

/** how far back the query reads: past Analytics Engine's three months, so it answers with all it holds */
export const WAE_DAYS = 100;
/** a day is kept only if it began within this many days: inside Analytics Engine's three months, clear of its edge */
export const KEEP_WITHIN_DAYS = 84;
/** a day is kept only once it has been closed this long */
export const SETTLE_MS = 3_600_000;
/** the first day kept and counted: the first whole UTC day after counting changed, on the evening of 21 October 2026 */
export const COUNTED_FROM = '2026-10-22';

/** the games begun and completed per UTC day, kind of game and whether kept offline, over all Analytics Engine holds */
export const gameDaysQuery = () =>
  [
    "SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, index1 AS event, blob5 AS kind,",
    'SUM(_sample_interval * double2) AS n,',
    'SUM(_sample_interval * double2 * double4) AS offline',
    `FROM ${DATASET}`,
    `WHERE timestamp > NOW() - INTERVAL '${WAE_DAYS}' DAY AND (index1 = 'started' OR index1 = 'completed')`,
    'GROUP BY day, event, kind ORDER BY day FORMAT JSON'
  ].join(' ');

const DAY_MS = 86_400_000;
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const keyOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const isDay = (day: unknown): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(dayMs(day));

const zero = (day: string): GameDay => ({ day, begun: 0, completed: 0, completedOffline: 0, practiceBegun: 0, practiceCompleted: 0 });
/** whole counts: the API's sums are weighed by the sample interval */
const whole = (d: GameDay): GameDay => ({ day: d.day, ...Object.fromEntries(COUNTS.map((c) => [c, Math.max(0, Math.round(d[c]))])) }) as GameDay;
/** the larger of each count */
const larger = (a: GameDay, b: GameDay): GameDay => ({ day: a.day, ...Object.fromEntries(COUNTS.map((c) => [c, Math.max(a[c], b[c])])) }) as GameDay;
const anyGame = (d: GameDay) => COUNTS.some((c) => d[c] > 0);

/** the days of an answer that are days, oldest first */
const gameDaysIn = (wae: GameDay[]) => wae.filter((d) => isDay(d.day)).sort((a, b) => a.day.localeCompare(b.day));

/** whether a day has been closed an hour or more at `now` */
export const settled = (day: string, now: Date) => dayMs(day) + DAY_MS + SETTLE_MS <= now.getTime();

/** the first UTC day that began within the last KEEP_WITHIN_DAYS days: the oldest Analytics Engine holds whole */
export const firstWhole = (now: Date) => keyOf(Math.ceil((now.getTime() - KEEP_WITHIN_DAYS * DAY_MS) / DAY_MS) * DAY_MS);

/** the later of two days */
const later = (a: string, b: string) => (a > b ? a : b);

/**
 * The closed days Analytics Engine holds whole, from its answer: from the
 * first day it holds a game on, or the first day clear of its edge, or
 * COUNTED_FROM, whichever is latest, to yesterday, a day without a row a
 * zero; in whole counts, oldest first. Empty when it holds no game.
 */
export function heldDays(wae: GameDay[], now: Date): Map<string, GameDay> {
  const days = gameDaysIn(wae);
  const first = days.find(anyGame)?.day;
  const held = new Map<string, GameDay>();
  if (!first) return held;
  const today = keyOf(now.getTime());
  const by = new Map(days.map((d) => [d.day, d]));
  const from = later(first, later(firstWhole(now), COUNTED_FROM));
  for (let t = dayMs(from); keyOf(t) < today; t += DAY_MS) {
    const day = keyOf(t);
    held.set(day, whole(by.get(day) ?? zero(day)));
  }
  return held;
}

/**
 * What to write: each closed day Analytics Engine holds whole, closed an
 * hour or more, that the database lacks or holds less for, with the larger
 * of each count; nothing for a day it already holds as much for
 */
export function daysToKeep(wae: GameDay[], kept: Map<string, GameDay>, now: Date): GameDay[] {
  const out: GameDay[] = [];
  for (const d of heldDays(wae, now).values()) {
    if (!settled(d.day, now)) continue;
    const k = kept.get(d.day);
    if (k && !COUNTS.some((c) => d[c] > k[c])) continue;
    out.push(k ? larger(d, k) : d);
  }
  return out;
}

// ---- the database ---------------------------------------------------------------------

/** a row as the database gives it back; null when it is not one */
function rowOf(r: unknown): GameDay | null {
  if (!r || typeof r !== 'object') return null;
  const x = r as Record<string, unknown>;
  if (!isDay(x.day)) return null;
  const counts = COLUMNS.slice(1).map((c) => Number(x[c]));
  if (counts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  const [begun, completed, completedOffline, practiceBegun, practiceCompleted] = counts;
  return { day: x.day, begun, completed, completedOffline, practiceBegun, practiceCompleted };
}

/** the days kept, by day; throws what the database threw. The table is made first if it is not there */
export async function loadGameDays(db: D1Like): Promise<Map<string, GameDay>> {
  await db.prepare(CREATE_GAME_DAYS).all();
  const out = await db.prepare(`SELECT ${COLUMNS.join(', ')} FROM game_days ORDER BY day`).all();
  const days = new Map<string, GameDay>();
  for (const r of out.results ?? []) {
    const d = rowOf(r);
    if (d) days.set(d.day, d);
  }
  return days;
}

/** the days kept, by day; null when the database could not be read */
export async function readGameDays(db: D1Like): Promise<Map<string, GameDay> | null> {
  try {
    return await loadGameDays(db);
  } catch {
    return null;
  }
}

/** D1 binds at most 100 values to one statement: 16 days of six */
const DAYS_PER_STATEMENT = 16;

/** the statement that writes some days, each count the larger of the two where the day is there already */
export const writeSql = (days: number) =>
  `INSERT INTO game_days (${COLUMNS.join(', ')}) VALUES ${Array.from({ length: days }, (_, i) => `(${COLUMNS.map((_, j) => `?${i * COLUMNS.length + j + 1}`).join(', ')})`).join(', ')} ON CONFLICT (day) DO UPDATE SET ${COLUMNS.slice(1)
    .map((c) => `${c} = MAX(${c}, excluded.${c})`)
    .join(', ')}`;

/** writes the days, in one batch after the table's CREATE; throws what the database threw, or when its answer is not the batch's */
export async function storeGameDays(db: D1Like, days: GameDay[]): Promise<void> {
  if (!days.length) return;
  const statements = [db.prepare(CREATE_GAME_DAYS)];
  for (let i = 0; i < days.length; i += DAYS_PER_STATEMENT) {
    const chunk = days.slice(i, i + DAYS_PER_STATEMENT).map(whole);
    statements.push(db.prepare(writeSql(chunk.length)).bind(...chunk.flatMap((d) => [d.day, ...COUNTS.map((c) => d[c])])));
  }
  const out = await db.batch(statements);
  if (!Array.isArray(out) || out.length !== statements.length) throw new Error(`the batch of ${statements.length} statements answered ${Array.isArray(out) ? out.length : 'no list'}`);
}

/** writes the days; whether it went through */
export async function writeGameDays(db: D1Like, days: GameDay[]): Promise<boolean> {
  try {
    await storeGameDays(db, days);
    return true;
  } catch {
    return false;
  }
}

// ---- all time --------------------------------------------------------------------------

/** the all-time numbers: the days kept, the closed days Analytics Engine holds that are not kept yet, and today so far */
export interface AllTime {
  /** the first day counted: the first kept, or held whole by Analytics Engine; today when there is none */
  first: string;
  /** the days from COUNTED_FROM to the day before `first`, counted nowhere: not kept while Analytics Engine held them whole */
  notCounted: number;
  /** days between `first` and today counted nowhere: not kept while Analytics Engine held them whole */
  missing: number;
  /** the days in the database, and its first and last */
  kept: number;
  keptFrom: string | null;
  keptTo: string | null;
  /** closed days counted from Analytics Engine that the database does not hold (yet) */
  pending: string[];
  /** the write of this load failed: its days are counted from Analytics Engine only */
  writeFailed: boolean;
  today: GameDay;
  sum: Counts;
}

/** the all-time numbers from the days kept (after this load's write), Analytics Engine's answer, and today so far */
export function allTimeOf(kept: Map<string, GameDay>, wae: GameDay[], today: GameDay, now: Date, writeFailed = false): AllTime {
  const todayKey = keyOf(now.getTime());
  const inTable = [...kept.values()].filter((d) => d.day >= COUNTED_FROM && d.day < todayKey).sort((a, b) => a.day.localeCompare(b.day));
  const counted = new Map(inTable.map((d) => [d.day, d]));
  const pending: string[] = [];
  for (const d of heldDays(wae, now).values()) {
    const k = counted.get(d.day);
    if (!k) pending.push(d.day);
    counted.set(d.day, k ? larger(d, k) : d);
  }
  const days = [...counted.keys()].sort();
  const first = days[0] ?? todayKey;
  let missing = 0;
  for (let t = dayMs(first); keyOf(t) < todayKey; t += DAY_MS) if (!counted.has(keyOf(t))) missing++;
  const sum = Object.fromEntries(COUNTS.map((c) => [c, [...counted.values()].reduce((a, d) => a + d[c], 0) + Math.max(0, Math.round(today[c]))])) as Counts;
  return {
    first,
    notCounted: first > COUNTED_FROM ? Math.round((dayMs(first) - dayMs(COUNTED_FROM)) / DAY_MS) : 0,
    missing,
    kept: inTable.length,
    keptFrom: inTable[0]?.day ?? null,
    keptTo: inTable.at(-1)?.day ?? null,
    pending,
    writeFailed,
    today: whole(today),
    sum
  };
}

/** the all-time numbers on a page load, or why there are none: no database, a read that failed (with the days kept, when the database answered) */
export type AllTimeState = { ok: true; all: AllTime } | { ok: false; reason: string; kept?: Map<string, GameDay> };

const num = (n: number) => Math.round(n).toLocaleString('en-GB');
const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—');
const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
/** a few days by name, many as a range */
const daysNamed = (days: string[]) => (days.length <= 3 ? days.join(', ') : `${days.length} days, ${days[0]} to ${days.at(-1)}`);

const ABOUT = [
  "Kept in the database (D1, the table game_days): one row per closed UTC day with that day's games, everyone's together, and nothing else. Begun and Completed are counted as Starts and Completed are everywhere on this page: practice apart, and Completed the games sent live; the row also keeps the games an opted-in device kept offline and sent later, and practice begun and completed. Analytics Engine lets its lines go after three months; these rows stay.",
  `A day is written by the Worker once a day at 01:17 UTC and by every load of this page: each closed day Analytics Engine still holds whole that the table lacks, or holds less for. Never today, nor a day closed less than an hour ago (a line can take that long to show), nor a day that began more than ${KEEP_WITHIN_DAYS} days ago, at the edge of Analytics Engine's three months, where a day may be cut short. A day written is never lowered.`,
  `All time adds the days kept, the closed days Analytics Engine holds that are not kept yet, and today so far, from ${COUNTED_FROM}: the first whole UTC day after counting changed on the evening of 21 October 2026. Before it a start was every game opened, the app's own first game included, robots were not left out, and a solve undone and redone counted twice, so those days are left out; builds a device had not yet updated still counted the old way for a few days after. A day not kept within ${KEEP_WITHIN_DAYS} days of its start is counted nowhere, and the line under the tiles says how many. The completion rate is every completed game, live and kept offline, over the games begun, as the week's rate is.`
];

/** the block under Today so far: the all-time tiles, where the days come from, and how they are counted; dashes and the reason when they cannot be read */
export function allTimeBlock(s: AllTimeState): string {
  const head = '    <h3>All time</h3>';
  const how = about(ABOUT, 'How all time is counted');
  if (!s.ok) {
    const days = s.kept ? [...s.kept.values()].sort((a, b) => a.day.localeCompare(b.day)) : [];
    const held = days.length
      ? ` The ${plural(days.length, 'day')} kept, ${days[0].day} to ${days.at(-1)!.day}, hold ${num(days.reduce((a, d) => a + d.completed, 0))} completed.`
      : '';
    return [head, tiles([tile('Completed, all time', '—', `${s.reason}${held}`)]), how].join('\n');
  }
  const a = s.all;
  const t = a.sum;
  const since = a.notCounted ? `since ${a.first}; earlier days are left out (below)` : `since ${a.first}; the days before counted every game opened and are left out`;
  const done = t.completed + t.completedOffline;
  const numbers = [
    tile('Completed, all time', num(t.completed), since, `sent live, practice apart; +${num(t.completedOffline)} kept offline; today's ${num(a.today.completed)} so far included`),
    tile('Begun, all time', num(t.begun), `practice apart; today's ${num(a.today.begun)} so far included`),
    tile('Completion rate, all time', pct(done, t.begun), `${num(done)} completed in all, live and kept offline, of ${num(t.begun)} begun`),
    tile('Practice completed, all time', num(t.practiceCompleted), `of ${num(t.practiceBegun)} practice puzzles begun; not in Completed or Begun`)
  ];
  const status = [
    a.kept ? `Kept in the database: ${plural(a.kept, 'closed UTC day')}, ${a.keptFrom} to ${a.keptTo}.` : 'Nothing is kept in the database yet.',
    a.pending.length ? `Counted from Analytics Engine until kept: ${daysNamed(a.pending)}.` : '',
    a.writeFailed ? 'The database could not be written: those days are counted from Analytics Engine only.' : '',
    a.notCounted
      ? `Not counted: the ${plural(a.notCounted, 'day')} from ${COUNTED_FROM} to ${keyOf(dayMs(a.first) - DAY_MS)}, not kept while Analytics Engine held them whole, and the days before ${COUNTED_FROM}, which counted every game opened.`
      : '',
    a.missing ? `${plural(a.missing, 'day')} after the first ${a.missing === 1 ? 'is' : 'are'} counted nowhere: not kept while Analytics Engine held them whole.` : ''
  ]
    .filter(Boolean)
    .join(' ');
  return [head, tiles(numbers), `    <p class="meta">${keepDates(esc(status))}</p>`, how].join('\n');
}
