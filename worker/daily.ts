/**
 * The shared daily's global statistics (docs/online-goals.md, phase 2):
 * two JSON routes in the Worker, both keyed by the daily's number
 * (src/content/dailies.ts).
 *
 *   GET  /api/daily/<n>/stats    how many have played, the median, the
 *                                histogram; cached a minute at the edge
 *   POST /api/daily/<n>/result   one player's time, checked and counted
 *
 * D1 holds results only. A result is accepted when the solve was
 * unassisted (an assisted time compares with nothing, so only unassisted
 * ones count), the grid is the day's solution (its SHA-256 is published
 * with the puzzle), the time is at least the floor for the puzzle's empty
 * cells, the day is recent, and the token (a random value the client
 * keeps for the day) has not submitted before. Two writes per accepted
 * result, as one batch: the histogram bucket, then the result row, each
 * on its primary key. Everything read is one bounded histogram. Nothing
 * identifies the player: no IP, no cookie, no account; the rate limit per
 * address lives in this isolate's memory only.
 *
 * The doors of the advent calendar (src/content/advent.ts) have their
 * results on the same two tables and the same routes, each door under a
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
  DailyStats,
  HistogramRow,
  EARLY_DAYS,
  LATE_DAYS,
  BEHIND_DAYS,
  BUCKET_SECONDS,
  bucketOf,
  dailyDate,
  dailyNumber,
  findDaily,
  minSeconds,
  statsFromHistogram
} from '../src/content/dailies';

export { EARLY_DAYS, LATE_DAYS, BEHIND_DAYS };

// ---- the store ----------------------------------------------------------------

/** what the Worker asks of the database */
export interface DailyStore {
  /** the day's histogram rows, any order */
  histogram(no: number): Promise<HistogramRow[]>;
  /** counts a result; false when this token had already submitted for the day */
  record(result: StoredResult): Promise<boolean>;
}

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

/** the production store: two tables in D1 (migrations/0001_daily.sql) */
export function d1Store(db: D1Like): DailyStore {
  return {
    async histogram(no) {
      const out = await db.prepare('SELECT bucket, n, n_unassisted FROM daily_hist WHERE puzzle_no = ?1').bind(no).all<HistogramRow>();
      return out.results ?? [];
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

/** a store in memory: the tests, and the dev and preview servers */
export function memoryStore(): DailyStore & { results: StoredResult[] } {
  const results: StoredResult[] = [];
  return {
    results,
    async histogram(no) {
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

export const API_PATH = /^\/api\/daily\/(\d{1,6})\/(stats|result)$/;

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

  if (route === 'stats') {
    if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method' }, 405, { allow: 'GET, HEAD' });
    // one cache entry per day, whatever query string a caller adds
    const cacheKey = url.origin + url.pathname;
    if (options.cache) {
      const hit = await options.cache.match(cacheKey).catch(() => undefined);
      if (hit) return hit;
    }
    if (!store) return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
    let stats: DailyStats;
    try {
      stats = statsFromHistogram(no, await store.histogram(no));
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

  // the result
  if (request.method !== 'POST') return json({ error: 'method' }, 405, { allow: 'POST' });
  if (rateLimited(request.headers.get('cf-connecting-ip'), now.getTime())) return json({ error: 'too many' }, 429, { 'retry-after': '600' });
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
    const stats = statsFromHistogram(no, await store.histogram(no));
    return json({ ok: true, accepted, stats });
  } catch {
    return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
  }
}
