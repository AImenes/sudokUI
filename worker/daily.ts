/**
 * The shared daily's global statistics (docs/online-goals.md, phase 2):
 * two JSON routes in the Worker, both keyed by the daily's number
 * (src/content/dailies.ts).
 *
 *   GET  /api/daily/<n>/summary  how many solved it unassisted, and from
 *                                ten of them a coarse median; cached a
 *                                minute at the edge
 *   POST /api/daily/<n>/send     one player's time, checked and counted;
 *                                answers with the same summary
 *
 * The times stay on the server, at any count: no answer carries the
 * histogram, a place or a share beaten. Below PUBLIC_FROM (ten) unassisted
 * times an answer says the count alone; from there, the count and the
 * day's published median: the average of the middle two fifths of the
 * times (dailies.ts, publishedMedian), so that no one time decides it,
 * rounded to five minutes until thirty are in (coarseMedian).
 *
 * The published median is the day's snapshot, a row of daily_snapshot
 * (migrations/0004_daily_snapshot.sql) holding only two numbers: the
 * unassisted count it was taken at and the coarse median it published.
 * It is taken afresh only when the day's unassisted count has reached the
 * published count plus PUBLIC_FROM (snapshotDue): a new day at 10, 20,
 * 30; a day that had 13 before there were snapshots takes its first, once,
 * from its histogram as it stands at the next request, and the next at
 * 23. Nothing is ordered to take it: not by token, not by the day a row
 * arrived (rounded to midnight), not by anything that would pretend to
 * know who came first; it is the histogram's published median at the
 * moment the count reaches the mark. So the median shown moves only when ten more
 * times are in: two answers either side of one new time, a GET or a
 * POST, a first send or a repeat, differ by the count alone, and no time
 * can be told from them. The count is exact: it says someone sent a time,
 * never what.
 *
 * Builds before these routes asked GET /api/daily/<n>/stats and POST
 * /api/daily/<n>/result, and placed a time by the histogram in the
 * answer. No histogram goes out any more, and an empty one would place
 * every time first, so neither route answers them with statistics. The
 * first answers 410: such a build shows the statistics it kept from
 * before, or "Global times are unavailable right now". The second still
 * checks and counts the time but answers without statistics, which such
 * a build takes as not yet answered: it says the time goes in the next
 * time the app opens online and keeps it, sending it again with the same
 * token (a repeat, counted once) on each open until it is updated, and
 * the update sends it here, where it is a repeat too.
 *
 * D1 holds results only. A result is accepted when the solve was
 * unassisted (an assisted time compares with nothing, so only unassisted
 * ones count), the grid is the day's solution (its SHA-256 is published
 * with the puzzle), the time is at least the floor for the puzzle's empty
 * cells, the day is recent, and the token (a random value the client
 * keeps for the day) has not submitted before. Two writes per accepted
 * result, as one batch: the histogram bucket, then the result row, each
 * on its primary key. Everything read is the day's histogram (bounded)
 * and its snapshot (one row), and the snapshot is written only when it
 * is due. Nothing identifies the player: no IP, no cookie, no account;
 * the rate limit per address lives in this isolate's memory only.
 *
 * The doors of the advent calendar (src/content/advent.ts) have their
 * results on the same tables and the same routes, each door under a
 * number no daily reaches (adventNo, 100000 + year x 100 + door): a door's
 * time is checked as a daily's is, against its own published solution,
 * and taken on the door's day (with the same day of grace ahead) and up
 * to LATE_DAYS behind, never after 31 December of its year (each with the
 * day of grace behind, BEHIND_DAYS, for a player west of UTC).
 *
 * The store is an interface: D1 in production (d1Store), memory for the
 * tests and for the dev and preview servers (memoryStore), so the whole
 * flow runs without a database at hand.
 */
import dailies from '../src/content/dailies.json';
import advent from '../src/content/advent.json';
import { adventOfNo, findDoor } from '../src/content/advent';
import { calendarEnd } from '../src/content/season';
import type { AdventDoor } from '../src/content/advent';
import {
  Daily,
  PublicStats,
  HistogramRow,
  PUBLIC_FROM,
  EARLY_DAYS,
  LATE_DAYS,
  BEHIND_DAYS,
  BUCKET_SECONDS,
  bucketOf,
  dailyDate,
  dailyNumber,
  findDaily,
  minSeconds,
  coarseMedian,
  publishedMedian,
  statsFromHistogram
} from '../src/content/dailies';

export { EARLY_DAYS, LATE_DAYS, BEHIND_DAYS };

// ---- the store ----------------------------------------------------------------

/** a day's snapshot: what was last published of it (daily_snapshot) */
export interface Snapshot {
  /** the unassisted count it was taken at */
  count: number;
  /** the coarse median it published, in seconds (dailies.ts, coarseMedian) */
  median: number;
}

/** what the Worker asks of the database */
export interface DailyStore {
  /**
   * what may be said of a day: its unassisted count as it stands, and its
   * snapshot, taken afresh first when snapshotDue says so (null while the
   * day has fewer than PUBLIC_FROM). The histogram it reads stays here
   */
  summary(no: number): Promise<{ count: number; snapshot: Snapshot | null }>;
  /** counts a result; false when this token had already submitted for the day */
  record(result: StoredResult): Promise<boolean>;
}

/**
 * Whether a day's snapshot is taken afresh: when its unassisted count has
 * reached the snapshot's plus PUBLIC_FROM (none yet: PUBLIC_FROM itself).
 * The counts are all it looks at: no order of arrival, which the results
 * do not keep (their rows have no rowid and a day, not a time, of arrival)
 */
export const snapshotDue = (count: number, snapshot: Snapshot | null) => count >= (snapshot?.count ?? 0) + PUBLIC_FROM;

/** a snapshot of a day's histogram as it stands: its unassisted count, and its published median (the middle two fifths' average) made coarse */
export function snapshotOf(no: number, rows: HistogramRow[]): Snapshot {
  const { count } = statsFromHistogram(no, rows);
  return { count, median: coarseMedian(publishedMedian(rows) ?? 0, count) };
}

/** what any answer says of a day: the count, and from PUBLIC_FROM the snapshot's median */
export const publicStats = (no: number, count: number, snapshot: Snapshot | null): PublicStats => ({
  no,
  count,
  median: count >= PUBLIC_FROM && snapshot ? snapshot.median : null
});

export interface StoredResult {
  no: number;
  token: string;
  /** the time's 15-second step, in seconds (capped at two hours, like the histogram): no finer than the privacy page says */
  seconds: number;
  unassisted: boolean;
  hints: number;
  /** the day it arrived: seconds since the epoch at midnight UTC, not the second */
  createdAt: number;
}

/** the slice of Cloudflare's D1 binding this module uses */
export interface D1Like {
  prepare(sql: string): D1StatementLike;
  batch(statements: D1StatementLike[]): Promise<D1ResultLike[]>;
}
export interface D1StatementLike {
  bind(...values: unknown[]): D1StatementLike;
  all<T = unknown>(): Promise<D1ResultLike<T>>;
}
export interface D1ResultLike<T = unknown> {
  results?: T[];
  meta?: { changes?: number; rows_read?: number; rows_written?: number };
}

/** a snapshot row as D1 gives it, or null when the day has none */
const snapshotRow = (out: D1ResultLike): Snapshot | null => {
  const row = (out.results ?? [])[0] as Snapshot | undefined;
  return row ? { count: Number(row.count), median: Number(row.median) } : null;
};

/** the production store: daily_result and daily_hist (migrations/0001_daily.sql), and daily_snapshot (0004) */
export function d1Store(db: D1Like): DailyStore {
  return {
    async summary(no) {
      // one batch, so the two are read as of the same moment
      const [hist, snap] = await db.batch([
        db.prepare('SELECT bucket, n, n_unassisted FROM daily_hist WHERE puzzle_no = ?1').bind(no),
        db.prepare('SELECT count, median FROM daily_snapshot WHERE puzzle_no = ?1').bind(no)
      ]);
      const rows = ((hist.results ?? []) as HistogramRow[]).map((r) => ({ bucket: Number(r.bucket), n: Number(r.n), n_unassisted: Number(r.n_unassisted) }));
      const count = statsFromHistogram(no, rows).count;
      let snapshot = snapshotRow(snap);
      if (snapshotDue(count, snapshot)) {
        // taken afresh; written only while it is still due, so of two
        // requests at once the second changes nothing, and read back
        const next = snapshotOf(no, rows);
        const [, kept] = await db.batch([
          db
            .prepare(
              'INSERT INTO daily_snapshot (puzzle_no, count, median) VALUES (?1, ?2, ?3) ' +
                'ON CONFLICT (puzzle_no) DO UPDATE SET count = excluded.count, median = excluded.median ' +
                'WHERE excluded.count >= daily_snapshot.count + ?4'
            )
            .bind(no, next.count, next.median, PUBLIC_FROM),
          db.prepare('SELECT count, median FROM daily_snapshot WHERE puzzle_no = ?1').bind(no)
        ]);
        snapshot = snapshotRow(kept);
      }
      return { count, snapshot };
    },
    async record(r) {
      const bucket = bucketOf(r.seconds);
      // the histogram first, only when this token is new to the day; then
      // the result row, ignored when it is not. One batch, so the two
      // never disagree, and both on their primary keys.
      const [, inserted] = await db.batch([
        db
          .prepare(
            'INSERT INTO daily_hist (puzzle_no, bucket, n, n_unassisted) ' +
              'SELECT ?1, ?2, 1, ?3 WHERE NOT EXISTS (SELECT 1 FROM daily_result WHERE puzzle_no = ?1 AND token = ?4) ' +
              'ON CONFLICT (puzzle_no, bucket) DO UPDATE SET n = n + 1, n_unassisted = n_unassisted + excluded.n_unassisted'
          )
          .bind(r.no, bucket, r.unassisted ? 1 : 0, r.token),
        db
          .prepare(
            'INSERT OR IGNORE INTO daily_result (puzzle_no, token, seconds, unassisted, hints, created_at) ' +
              'VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
          )
          .bind(r.no, r.token, r.seconds, r.unassisted ? 1 : 0, r.hints, r.createdAt)
      ]);
      return (inserted.meta?.changes ?? 0) > 0;
    }
  };
}

/** a store in memory: the tests, and the dev and preview servers; the same rules as d1Store */
export function memoryStore(): DailyStore & { results: StoredResult[]; snapshots: Map<number, Snapshot> } {
  const results: StoredResult[] = [];
  const snapshots = new Map<number, Snapshot>();
  const histogram = (no: number): HistogramRow[] => {
    const rows = new Map<number, HistogramRow>();
    for (const r of results) {
      if (r.no !== no) continue;
      const bucket = bucketOf(r.seconds);
      const row = rows.get(bucket) ?? { bucket, n: 0, n_unassisted: 0 };
      row.n++;
      if (r.unassisted) row.n_unassisted++;
      rows.set(bucket, row);
    }
    return [...rows.values()];
  };
  return {
    results,
    snapshots,
    async summary(no) {
      const rows = histogram(no);
      const count = statsFromHistogram(no, rows).count;
      if (snapshotDue(count, snapshots.get(no) ?? null)) snapshots.set(no, snapshotOf(no, rows));
      const snapshot = snapshots.get(no);
      return { count, snapshot: snapshot ? { ...snapshot } : null };
    },
    async record(r) {
      if (results.some((x) => x.no === r.no && x.token === r.token)) return false;
      results.push(r);
      return true;
    }
  };
}

// ---- the checks ---------------------------------------------------------------

/** a submitted result, as the client sends it */
export interface ResultBody {
  token: string;
  /** the finished grid, 81 digits */
  grid: string;
  seconds: number;
  hints: number;
  /** must be true: only an unassisted solve is counted */
  unassisted: boolean;
  /** where the app ran, sent by builds before 21 October 2026: checked, never stored */
  source?: 'pwa' | 'tab';
}

/** the most a result may weigh on the wire: a grid, a token and four numbers */
export const BODY_MAX = 4096;

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;
const GRID = /^[1-9]{81}$/;

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export type Check = { ok: true; result: StoredResult } | { ok: false; reason: string };

/** what a result is checked against: a published daily, or a door of the advent calendar */
export type Published = Pick<Daily, 'date' | 'puzzle' | 'solutionHash'>;

/**
 * Why a result is refused, or the result as it will be stored. `now` is
 * the server's clock; the day (the daily's, the door's) is judged against
 * the UTC date, with a day of grace ahead and a week behind, and a door's
 * never after the 31 December of its calendar. The player's own date is
 * at most a day off UTC's either way (UTC+14 to UTC-12), so each limit has
 * its day of grace: EARLY_DAYS ahead, BEHIND_DAYS behind, which the client
 * leaves unused by stopping Send on its own date (dailies.ts dailyClosed,
 * season.ts doorCounts). A time the client still offers on the evening of
 * its last day, west of UTC, is taken.
 */
export async function checkResult(body: unknown, no: number, daily: Published, now: Date): Promise<Check> {
  const refuse = (reason: string): Check => ({ ok: false, reason });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return refuse('a JSON object is expected');
  const b = body as Record<string, unknown>;
  if (typeof b.token !== 'string' || !TOKEN.test(b.token)) return refuse('token');
  if (typeof b.grid !== 'string' || !GRID.test(b.grid)) return refuse('grid: 81 digits expected');
  if (typeof b.seconds !== 'number' || !Number.isInteger(b.seconds) || b.seconds < 1 || b.seconds > 24 * 3600) return refuse('seconds');
  if (typeof b.hints !== 'number' || !Number.isInteger(b.hints) || b.hints < 0 || b.hints > 1000) return refuse('hints');
  if (typeof b.unassisted !== 'boolean') return refuse('unassisted');
  if (b.source !== undefined && b.source !== 'pwa' && b.source !== 'tab') return refuse('source');
  // a hint, Steps or auto candidates did part of the work, so the time
  // says nothing about the player
  if (!b.unassisted) return refuse('only unassisted solves are counted');
  if (b.hints > 0) return refuse('an unassisted solve used no hints');

  const utcToday = now.toISOString().slice(0, 10);
  const todayNo = dailyNumber(utcToday) ?? 0;
  // the day's own number: the daily's is its number, a door's the day it opens
  const dayNo = dailyNumber(daily.date) ?? no;
  if (dayNo > todayNo + EARLY_DAYS) return refuse('that day has not come');
  if (dayNo < todayNo - LATE_DAYS - BEHIND_DAYS) return refuse('that day is too long ago');
  const door = adventOfNo(no);
  // (1 January in UTC is still 31 December west of it)
  if (door && todayNo - (dailyNumber(calendarEnd(door.year)) ?? 0) > BEHIND_DAYS) return refuse('the advent calendar is closed');

  // the grid must be this puzzle's: its givens in place, and the whole
  // thing the published solution
  for (let i = 0; i < 81; i++) {
    const given = daily.puzzle[i];
    if (given !== '.' && given !== '0' && given !== b.grid[i]) return refuse('the grid is not this puzzle');
  }
  if ((await sha256Hex(b.grid)) !== daily.solutionHash) return refuse('the grid is not the solution');
  if (b.seconds < minSeconds(daily.puzzle)) return refuse('too fast to be a solve');

  return {
    ok: true,
    result: {
      no,
      token: b.token,
      // kept no finer than the privacy page says: the time in its
      // 15-second step and the day, which is all the histogram and the
      // one-result-per-token rule need
      seconds: bucketOf(b.seconds) * BUCKET_SECONDS,
      unassisted: b.unassisted,
      hints: b.hints,
      createdAt: Math.floor(now.getTime() / 86_400_000) * 86_400
    }
  };
}

// ---- the rate limit -------------------------------------------------------------

/** submissions allowed per address per window, in this isolate's memory */
export const RATE_LIMIT = { count: 20, windowMs: 10 * 60 * 1000 };

/** the most addresses one limiter keeps; past it the expired go first, then the oldest */
export const RATE_LIMIT_KEYS = 10_000;

/**
 * What an address is counted under: an IPv4 address as it is, an IPv6
 * address by its first 64 bits. One household or one server holds a whole
 * /64 and can send from any of its 2^64 addresses, so counting each alone
 * would let one sender pass any limit; lower case, '::' written out.
 */
export function rateKeyOf(address: string): string {
  const a = address.trim().toLowerCase();
  if (!a.includes(':')) return a;
  // an IPv4 address in IPv6 dress, ::ffff:203.0.113.7, is that IPv4 address
  const mapped = /^(?:0{0,4}:){0,4}:?(?:0{0,4}:)?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(a);
  if (mapped) return mapped[1];
  const [head, tail = ''] = a.split('%')[0].split('::');
  const left = head ? head.split(':') : [];
  const right = a.includes('::') && tail ? tail.split(':') : [];
  // an IPv4 address written into the last 32 bits counts as two groups
  const groups = (xs: string[]) => xs.reduce((n, x) => n + (x.includes('.') ? 2 : 1), 0);
  const fill = a.includes('::') ? Math.max(0, 8 - groups(left) - groups(right)) : 0;
  const all = [...left, ...Array.from({ length: fill }, () => '0'), ...right];
  return all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/**
 * A limiter for one route: true when an address has sent more than the
 * allowance within its window. The counts live in this isolate's memory
 * only, keyed by rateKeyOf for the length of the window; nothing is
 * written anywhere. Past RATE_LIMIT_KEYS addresses the expired are let go,
 * then the oldest, over its limit or not, one at a time: a flood of new
 * addresses pushes out only as many as it brings, never the whole table.
 * The limit that holds across isolates is Cloudflare's to give (a rate
 * limiting rule or binding); this one only slows one sender down.
 * The telemetry route (telemetry.ts) and the reports' (feedback.ts) keep
 * one each.
 */
export function makeRateLimiter(limit: { count: number; windowMs: number }): (address: string | null, now: number) => boolean {
  const seen = new Map<string, { count: number; until: number }>();
  return (address, now) => {
    if (!address) return false;
    const key = rateKeyOf(address);
    const entry = seen.get(key);
    if (!entry || entry.until <= now) {
      if (entry) seen.delete(key);
      if (seen.size >= RATE_LIMIT_KEYS) {
        for (const [k, e] of seen) if (e.until <= now) seen.delete(k);
        // a Map keeps the order its keys came in: the first is the oldest
        for (const k of seen.keys()) {
          if (seen.size < RATE_LIMIT_KEYS) break;
          seen.delete(k);
        }
      }
      seen.set(key, { count: 1, until: now + limit.windowMs });
      return false;
    }
    entry.count++;
    return entry.count > limit.count;
  };
}

export const rateLimited = makeRateLimiter(RATE_LIMIT);

// ---- the routes -----------------------------------------------------------------

/** the routes: summary and send, and the two older builds still ask (stats, result) */
export const API_PATH = /^\/api\/daily\/(\d{1,6})\/(summary|send|stats|result)$/;

/** how long a stats answer may be reused, at the edge and in the browser */
const STATS_MAX_AGE = 60;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

export interface DailyApiOptions {
  /** the clock, for tests */
  now?: () => Date;
  /** the edge cache (caches.default in a Worker); none on the dev server */
  cache?: Cache | null;
  waitUntil?: (p: Promise<unknown>) => void;
  /** the published dailies, the real list unless a test says otherwise */
  dailies?: Daily[];
  /** the published doors of the advent calendar, likewise */
  doors?: AdventDoor[];
}

/**
 * Answers a daily API request, or returns null when the address is not
 * one. Without a store (no D1 binding, or its tables not yet there) the
 * routes answer 503 and the app shows "unavailable"; play is unaffected.
 */
export async function handleDailyApi(request: Request, store: DailyStore | null, options: DailyApiOptions = {}): Promise<Response | null> {
  const url = new URL(request.url);
  const m = API_PATH.exec(url.pathname);
  if (!m) return null;
  const no = Number(m[1]);
  const route = m[2];
  const now = options.now ? options.now() : new Date();
  const list = options.dailies ?? (dailies as Daily[]);
  // a door's number names its door; any other, a day
  const door = adventOfNo(no);
  const daily: Published | undefined = door
    ? findDoor(options.doors ?? (advent as AdventDoor[]), door.year, door.door)
    : findDaily(list, dailyDate(no));
  if (!daily) return json({ error: 'no such daily' }, 404);

  // the route older builds asked, with the histogram in its answer: gone,
  // and not cached. Such a build keeps what it showed before, or says
  // "unavailable": nothing new it could misread (an empty histogram would
  // place every time first)
  if (route === 'stats') return json({ error: 'gone: the app has a newer version' }, 410);

  if (route === 'summary') {
    if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method' }, 405, { allow: 'GET, HEAD' });
    // one cache entry per day, whatever query string a caller adds
    const cacheKey = url.origin + url.pathname;
    if (options.cache) {
      const hit = await options.cache.match(cacheKey).catch(() => undefined);
      if (hit) return hit;
    }
    if (!store) return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
    let stats: PublicStats;
    try {
      const { count, snapshot } = await store.summary(no);
      stats = publicStats(no, count, snapshot);
    } catch {
      return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
    }
    const response = json(stats, 200, { 'cache-control': `public, max-age=${STATS_MAX_AGE}` });
    if (options.cache) {
      const put = options.cache.put(cacheKey, response.clone()).catch(() => {});
      if (options.waitUntil) options.waitUntil(put);
      else await put;
    }
    return request.method === 'HEAD' ? new Response(null, { status: 200, headers: response.headers }) : response;
  }

  // the result: send, or result from an older build
  if (request.method !== 'POST') return json({ error: 'method' }, 405, { allow: 'POST' });
  if (rateLimited(request.headers.get('cf-connecting-ip'), now.getTime())) return json({ error: 'too many' }, 429, { 'retry-after': '600' });
  // a time another site's page made a visitor's browser send is answered as
  // one taken, and nothing is written, as with the play counts (telemetry.ts):
  // the app's own post is same-origin. A browser that does not say is let through
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return json({ ok: true, accepted: false });
  // a result is a few hundred bytes; nothing bigger is read at all
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > BODY_MAX) return json({ error: 'too large' }, 413);
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > BODY_MAX) return json({ error: 'too large' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'a JSON object is expected' }, 400);
  }
  const check = await checkResult(body, no, daily, now);
  if (!check.ok) return json({ error: check.reason }, 400);
  if (!store) return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
  try {
    const accepted = await store.record(check.result);
    // an older build's send is counted, and answered without statistics:
    // it keeps the time to send again (a repeat), and its update sends it here
    if (route === 'result') return json({ ok: true, accepted });
    // the same summary a GET gives, never the histogram: a repeat as much as a first send
    const { count, snapshot } = await store.summary(no);
    return json({ ok: true, accepted, stats: publicStats(no, count, snapshot) });
  } catch {
    return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
  }
}
