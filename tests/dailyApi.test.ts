/**
 * The daily's API in the Worker (worker/daily.ts), over the store in
 * memory: the statistics of a day, a result checked and counted once, and
 * every way a result is refused. The D1 store's SQL is read for its
 * shape here, and run on SQLite in tests/dailyPrivacy.test.ts, with what
 * the answers may say at every count.
 */
import { describe, it, expect } from 'vitest';
import dailies from '../src/content/dailies.json';
import { Daily, dailyNumber, dailyDate, dayName, minSeconds, bucketOf, dailyClosed } from '../src/content/dailies';
import { handleDailyApi, memoryStore, checkResult, sha256Hex, d1Store, RATE_LIMIT, RATE_LIMIT_KEYS, rateKeyOf, makeRateLimiter, LATE_DAYS, EARLY_DAYS, BEHIND_DAYS, BODY_MAX, D1Like, D1StatementLike } from '../worker/daily';
import { handleRequest, Env } from '../worker/index';
import template from '../index.html?raw';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';

const LIST = dailies as Daily[];
const DAILY = LIST[10];
const NO = dailyNumber(DAILY.date)!;
const SOLUTION = gridToString(solve(parseGrid(DAILY.puzzle)!)!);
/** the server's clock: noon UTC on the daily's own day */
const NOW = () => new Date(`${DAILY.date}T12:00:00Z`);
const TOKEN = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const SITE = 'https://sudokui.app';

const good = (over: Record<string, unknown> = {}) => ({
  token: TOKEN,
  grid: SOLUTION,
  seconds: 552,
  hints: 0,
  unassisted: true,
  source: 'tab',
  ...over
});

const post = (no: number, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/daily/${no}/send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
const get = (no: number) => new Request(`${SITE}/api/daily/${no}/summary`);

describe('the daily API', () => {
  it('answers nothing for other addresses', async () => {
    const store = memoryStore();
    for (const path of ['/api/daily/', '/api/daily/5', '/api/daily/5/other', '/p/x', '/api/daily/5/stats/', '/api/daily/5/summary/', '/api/daily/5/histogram'])
      expect(await handleDailyApi(new Request(SITE + path), store, { now: NOW }), path).toBeNull();
  });

  it('knows no day the list does not publish', async () => {
    const store = memoryStore();
    const res = await handleDailyApi(get(999999), store, { now: NOW });
    expect(res?.status).toBe(404);
  });

  it('gives a day’s statistics, empty at first, cacheable a minute', async () => {
    const store = memoryStore();
    const res = (await handleDailyApi(get(NO), store, { now: NOW }))!;
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('public, max-age=60');
    expect(await res.json()).toEqual({ no: NO, count: 0, median: null });
    const head = (await handleDailyApi(new Request(get(NO).url, { method: 'HEAD' }), store, { now: NOW }))!;
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    const wrong = (await handleDailyApi(new Request(get(NO).url, { method: 'POST' }), store, { now: NOW }))!;
    expect(wrong.status).toBe(405);
  });

  it('answers a post another site’s page made a browser send as one taken, and counts nothing', async () => {
    const store = memoryStore();
    for (const site of ['cross-site', 'same-site', 'none']) {
      const res = (await handleDailyApi(post(NO, good({ token: `from-elsewhere-${site}-0000` }), { 'sec-fetch-site': site, 'content-type': 'text/plain' }), store, { now: NOW }))!;
      expect(res.status, site).toBe(200);
      expect(await res.json(), site).toEqual({ ok: true, accepted: false });
    }
    expect(store.results).toHaveLength(0);
    // the app's own post, and one from a browser that does not send the header
    for (const [i, headers] of [{ 'sec-fetch-site': 'same-origin' }, {}].entries()) {
      const res = (await handleDailyApi(post(NO, good({ token: `the-apps-own-token-${i}` }), headers as Record<string, string>), store, { now: NOW }))!;
      expect((await res.json()).accepted).toBe(true);
    }
    expect(store.results).toHaveLength(2);
  });

  it('counts a result once, however often the same token sends it', async () => {
    const store = memoryStore();
    const first = (await handleDailyApi(post(NO, good()), store, { now: NOW }))!;
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toBe('no-store');
    const body = await first.json();
    expect(body.ok).toBe(true);
    expect(body.accepted).toBe(true);
    // the count alone below ten: no histogram, no median
    expect(body.stats).toEqual({ no: NO, count: 1, median: null });

    const again = (await handleDailyApi(post(NO, good({ seconds: 600 })), store, { now: NOW }))!;
    const repeat = await again.json();
    expect(repeat.accepted).toBe(false);
    expect(repeat.stats).toEqual({ no: NO, count: 1, median: null });

    // a build from 21 October 2026 on sends no source at all
    const other = (await handleDailyApi(post(NO, good({ token: 'another-token-of-sixteen-plus', seconds: 1200, source: undefined })), store, { now: NOW }))!;
    const two = await other.json();
    expect(two.accepted).toBe(true);
    expect(two).toEqual({ ok: true, accepted: true, stats: { no: NO, count: 2, median: null } });
    expect(store.results).toHaveLength(2);
    // kept no finer than the privacy page says: the 15-second step, the
    // day, and not where the app ran (an older build still sends that)
    expect(store.results[0]).toEqual({ no: NO, token: TOKEN, seconds: bucketOf(552) * 15, unassisted: true, hints: 0, createdAt: Date.parse(`${DAILY.date}T00:00:00Z`) / 1000 });
    expect(store.results[1].seconds).toBe(1200);
    // what the statistics read says the same
    expect(await (await handleDailyApi(get(NO), store, { now: NOW }))!.json()).toEqual(two.stats);
  });

  it('refuses what is not a solve of this day’s puzzle', async () => {
    const store = memoryStore();
    const refused = async (body: unknown, reason: RegExp, no = NO, now = NOW) => {
      const res = (await handleDailyApi(post(no, body), store, { now }))!;
      expect(res.status, JSON.stringify(body).slice(0, 80)).toBe(400);
      expect((await res.json()).error).toMatch(reason);
    };
    await refused('not json', /JSON/);
    await refused([], /JSON/);
    await refused(good({ token: 'short' }), /token/);
    await refused(good({ token: 'has spaces in it and is long enough' }), /token/);
    await refused(good({ grid: SOLUTION.slice(1) }), /grid/);
    await refused(good({ grid: SOLUTION.replace(/[1-9]/g, '0') }), /grid/);
    // a valid-looking grid that is not the solution
    const wrong = SOLUTION.slice(0, 80) + (SOLUTION[80] === '1' ? '2' : '1');
    await refused(good({ grid: wrong }), /not/);
    // the givens all in place, one other cell wrong: only the hash can tell
    const free = DAILY.puzzle.indexOf('.');
    const almost = SOLUTION.slice(0, free) + (SOLUTION[free] === '1' ? '2' : '1') + SOLUTION.slice(free + 1);
    await refused(good({ grid: almost }), /not the solution/);
    // a body too big to be a result is not even read
    const big = (await handleDailyApi(post(NO, { ...good(), padding: 'x'.repeat(BODY_MAX) }), store, { now: NOW }))!;
    expect(big.status).toBe(413);
    // another puzzle's solution
    const otherSolution = gridToString(solve(parseGrid(LIST[11].puzzle)!)!);
    await refused(good({ grid: otherSolution }), /not this puzzle|not the solution/);
    await refused(good({ seconds: 0 }), /seconds/);
    await refused(good({ seconds: 12.5 }), /seconds/);
    await refused(good({ seconds: 24 * 3600 + 1 }), /seconds/);
    await refused(good({ seconds: minSeconds(DAILY.puzzle) - 1 }), /too fast/);
    await refused(good({ hints: -1 }), /hints/);
    await refused(good({ hints: 2, unassisted: true }), /unassisted/);
    await refused(good({ unassisted: 'yes' }), /unassisted/);
    // an assisted solve has no time worth comparing, with hints or without
    await refused(good({ unassisted: false }), /only unassisted/);
    await refused(good({ unassisted: false, hints: 2 }), /only unassisted/);
    await refused(good({ source: 'bot' }), /source/);
    // the day must be recent: a week back at most (and the day of grace
    // for a clock behind UTC), a day ahead at most
    await refused(good(), /too long ago/, NO, () => new Date(`${dailyDate(NO + LATE_DAYS + BEHIND_DAYS + 1)}T12:00:00Z`));
    await refused(good(), /not come/, NO, () => new Date(`${dailyDate(NO - EARLY_DAYS - 1)}T12:00:00Z`));
    expect(store.results).toHaveLength(0);
    // and at the edges of the window it is taken
    for (const day of [dailyDate(NO + LATE_DAYS), dailyDate(NO + LATE_DAYS + BEHIND_DAYS), dailyDate(NO - EARLY_DAYS)]) {
      const res = (await handleDailyApi(post(NO, good({ token: `token-for-${day}-${'x'.repeat(8)}` })), store, { now: () => new Date(`${day}T12:00:00Z`) }))!;
      expect(res.status, day).toBe(200);
    }
    // the slowest honest time is taken
    const floor = (await handleDailyApi(post(NO, good({ token: 'token-at-the-floor-xxxxxx', seconds: minSeconds(DAILY.puzzle) })), store, { now: NOW }))!;
    expect(floor.status).toBe(200);
  });

  it('takes a time whenever the app offers to send it: in the evening of its seventh late day, west of UTC', async () => {
    // the daily of 5 December, solved on 12 December at 18:00 in UTC-8 (02:00 on 13 December in UTC)
    const daily = LIST.find((d) => d.date === '2026-12-05')!;
    const no = dailyNumber(daily.date)!;
    expect(dailyClosed(no, '2026-12-12')).toBe(false);
    const grid = gridToString(solve(parseGrid(daily.puzzle)!)!);
    const res = (await handleDailyApi(post(no, good({ grid })), memoryStore(), { now: () => new Date('2026-12-12T18:00:00-08:00') }))!;
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, accepted: true });
    // on 13 December there the app offers it no more; a day later in UTC the server takes it no more
    expect(dailyClosed(no, '2026-12-13')).toBe(true);
    expect(await checkResult(good({ grid }), no, daily, new Date('2026-12-14T12:00:00Z'))).toEqual({ ok: false, reason: 'that day is too long ago' });
  });

  it('leaves an assisted time already kept out of the statistics', async () => {
    const store = memoryStore();
    // a run through Steps, sent before the server refused assisted solves
    store.results.push({ no: NO, token: 'assisted-token-from-before', seconds: 590, unassisted: false, hints: 0, createdAt: 1 });
    expect(await (await handleDailyApi(get(NO), store, { now: NOW }))!.json()).toEqual({ no: NO, count: 0, median: null });
    const body = await (await handleDailyApi(post(NO, good()), store, { now: NOW }))!.json();
    expect(body.stats).toEqual({ no: NO, count: 1, median: null });
  });

  it('checks the solution by its published hash', async () => {
    expect(await sha256Hex(SOLUTION)).toBe(DAILY.solutionHash);
    const ok = await checkResult(good(), NO, DAILY, NOW());
    expect(ok.ok).toBe(true);
    const bad = await checkResult(good({ grid: SOLUTION.split('').reverse().join('') }), NO, DAILY, NOW());
    expect(bad.ok).toBe(false);
  });

  it('answers 503 without a store, and the app treats that as unavailable', async () => {
    const stats = (await handleDailyApi(get(NO), null, { now: NOW }))!;
    expect(stats.status).toBe(503);
    expect(stats.headers.get('retry-after')).toBe('600');
    const result = (await handleDailyApi(post(NO, good()), null, { now: NOW }))!;
    expect(result.status).toBe(503);
    // a store that fails (D1 over its cap, a table missing) is the same to the player
    const broken = { summary: async () => { throw new Error('no such table'); }, record: async () => { throw new Error('D1_ERROR'); } };
    // and so is one whose snapshot table is not there yet, after the time was counted
    const unmigrated = { summary: async () => { throw new Error('no such table: daily_snapshot'); }, record: async () => true };
    expect((await handleDailyApi(post(NO, good()), unmigrated, { now: NOW }))!.status).toBe(503);
    expect((await handleDailyApi(get(NO), broken, { now: NOW }))!.status).toBe(503);
    expect((await handleDailyApi(post(NO, good()), broken, { now: NOW }))!.status).toBe(503);
  });

  it('limits one address to so many results a window, in memory', async () => {
    const store = memoryStore();
    const ip = { 'cf-connecting-ip': '203.0.113.7' };
    let last = 0;
    for (let i = 0; i < RATE_LIMIT.count + 1; i++) {
      const res = (await handleDailyApi(post(NO, good({ token: `rate-limit-token-${String(i).padStart(4, '0')}` }), ip), store, { now: NOW }))!;
      last = res.status;
    }
    expect(last).toBe(429);
    expect(store.results).toHaveLength(RATE_LIMIT.count);
    // another address is unaffected
    const other = (await handleDailyApi(post(NO, good({ token: 'another-address-token-xxxxx' }), { 'cf-connecting-ip': '203.0.113.8' }), store, { now: NOW }))!;
    expect(other.status).toBe(200);
  });

  it('counts an IPv6 address by its /64, so one sender cannot step past the limit address by address', async () => {
    for (const [a, k] of [
      ['203.0.113.7', '203.0.113.7'],
      ['2001:db8:abcd:12::1', '2001:db8:abcd:12::/64'],
      ['2001:DB8:ABCD:0012:ffff:1:2:3', '2001:db8:abcd:12::/64'],
      ['2001:db8::1', '2001:db8:0:0::/64'],
      ['::1', '0:0:0:0::/64'],
      ['::ffff:203.0.113.7', '203.0.113.7'],
      ['0:0:0:0:0:ffff:198.51.100.2', '198.51.100.2'],
      ['fe80::1%eth0', 'fe80:0:0:0::/64'],
      ['2001:db8:1:2:3:4:5::', '2001:db8:1:2::/64']
    ]) expect(rateKeyOf(a), a).toBe(k);
    const limited = makeRateLimiter({ count: 2, windowMs: 1000 });
    expect(limited('2001:db8:abcd:12::1', 0)).toBe(false);
    expect(limited('2001:db8:abcd:12::2', 0)).toBe(false);
    expect(limited('2001:db8:abcd:12:ffff::3', 0)).toBe(true);
    // the next /64 is someone else
    expect(limited('2001:db8:abcd:13::1', 0)).toBe(false);
  });

  it('lets the oldest addresses go when full, one for each new one, never the whole table', () => {
    const limited = makeRateLimiter({ count: 1, windowMs: 60_000 });
    const flood = (i: number) => `10.${i >> 16}.${(i >> 8) & 255}.${i & 255}`;
    expect(limited('198.51.100.1', 0)).toBe(false);
    expect(limited('198.51.100.1', 1)).toBe(true);
    // new addresses until the table is full, a little later
    for (let i = 0; i < RATE_LIMIT_KEYS - 1; i++) expect(limited(flood(i), 2)).toBe(false);
    // full of live entries, the first still counted
    expect(limited('198.51.100.1', 3)).toBe(true);
    // one more pushes out the oldest, which is the first, and only it
    expect(limited('192.0.2.1', 4)).toBe(false);
    expect(limited(flood(1), 5)).toBe(true);
    expect(limited(flood(RATE_LIMIT_KEYS - 2), 5)).toBe(true);
    expect(limited('198.51.100.1', 6)).toBe(false);
    // once its window is over, an address still in the table starts afresh
    expect(limited('192.0.2.1', 4 + 60_000)).toBe(false);
  });

  it('uses the edge cache for the statistics when the runtime has one', async () => {
    const store = memoryStore();
    const kept = new Map<string, Response>();
    const cache = {
      match: async (key: string) => kept.get(key)?.clone(),
      put: async (key: string, res: Response) => void kept.set(key, res)
    } as unknown as Cache;
    const first = (await handleDailyApi(get(NO), store, { now: NOW, cache }))!;
    expect(first.status).toBe(200);
    await handleDailyApi(post(NO, good()), store, { now: NOW, cache });
    // a minute's answer is the one before the result arrived, whatever query string a caller adds
    const second = (await handleDailyApi(get(NO), store, { now: NOW, cache }))!;
    expect((await second.json()).count).toBe(0);
    const busted = (await handleDailyApi(new Request(get(NO).url + '?x=' + Math.random()), store, { now: NOW, cache }))!;
    expect((await busted.json()).count).toBe(0);
    expect(kept.size).toBe(1);
  });
});

describe('the D1 store', () => {
  it('reads the histogram and the snapshot by their key in one batch, and runs two statements per result in another', async () => {
    const calls: { sql: string; values: unknown[] }[] = [];
    const statement = (sql: string): D1StatementLike => {
      const s: D1StatementLike & { values: unknown[]; sql: string } = {
        sql,
        values: [],
        bind(...values) {
          s.values = values;
          calls.push({ sql, values });
          return s;
        },
        all: async () => ({ results: [] })
      };
      return s;
    };
    const batches: string[][] = [];
    const db: D1Like = {
      prepare: statement,
      batch: async (stmts) => {
        batches.push(stmts.map((x) => (x as unknown as { sql: string }).sql));
        return stmts.map((x, i) => {
          const sql = (x as unknown as { sql: string }).sql;
          if (sql.startsWith('SELECT bucket')) return { results: [{ bucket: 36, n: 2, n_unassisted: 1 }] };
          if (sql.startsWith('SELECT count')) return { results: [] };
          return { meta: { changes: i === 1 ? 1 : 0 } };
        });
      }
    };
    const store = d1Store(db);
    // one unassisted time: no snapshot is due, nothing is written
    expect(await store.summary(NO)).toEqual({ count: 1, snapshot: null });
    expect(batches).toHaveLength(1);
    expect(calls[0].sql).toMatch(/^SELECT bucket, n, n_unassisted FROM daily_hist WHERE puzzle_no = \?1$/);
    expect(calls[1].sql).toMatch(/^SELECT count, median FROM daily_snapshot WHERE puzzle_no = \?1$/);
    expect(calls[0].values).toEqual([NO]);
    expect(calls[1].values).toEqual([NO]);
    // nothing anywhere orders the results, or reads them at all
    expect(calls.map((c) => c.sql).join(' ')).not.toMatch(/ORDER BY|daily_result|token|created_at|rowid/i);
    const accepted = await store.record({ no: NO, token: TOKEN, seconds: 540, unassisted: true, hints: 0, createdAt: 1 });
    expect(accepted).toBe(true);
    expect(batches[1]).toHaveLength(2);
    expect(calls[2].sql).toMatch(/INSERT INTO daily_hist .* WHERE NOT EXISTS \(SELECT 1 FROM daily_result WHERE puzzle_no = \?1 AND token = \?4\) ON CONFLICT \(puzzle_no, bucket\) DO UPDATE SET n = n \+ 1/);
    expect(calls[2].values).toEqual([NO, bucketOf(540), 1, TOKEN]);
    expect(calls[3].sql).toMatch(/^INSERT OR IGNORE INTO daily_result/);
    expect(calls[3].sql).not.toMatch(/source/);
    expect(calls[3].values).toEqual([NO, TOKEN, 540, 1, 0, 1]);
  });
});

describe('the Worker as a whole', () => {
  const env = (db?: D1Like): Env => ({
    ASSETS: {
      fetch: async (request: Request) => {
        const u = new URL(request.url);
        if (u.pathname === '/share.tpl') return new Response(template, { status: 200 });
        return new Response('not found', { status: 404, headers: { 'x-answered-by': 'assets' } });
      }
    },
    DB: db
  });

  it('answers the API before the assets, and 503 while the database is not there', async () => {
    const res = await handleRequest(get(NO), env());
    expect(res.status).toBe(503);
    expect(res.headers.get('x-answered-by')).toBeNull();
    const api404 = await handleRequest(new Request(`${SITE}/api/daily/999999/stats`), env());
    expect(api404.status).toBe(404);
    expect(api404.headers.get('content-type')).toContain('json');
  });

  it('renders the daily’s share page, and hands an unpublished day to the assets', async () => {
    const res = await handleRequest(new Request(`${SITE}/nb/daily/${DAILY.date}?vs=552`), env());
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<html lang="nb">');
    expect(html).toContain(`Dagens sudoku #${NO}, ${dayName(DAILY.date, 'nb-NO', '')}`);
    expect(html).toContain(`<meta property="og:url" content="${SITE}/nb/daily/${DAILY.date}?vs=552" />`);
    // a challenge on a daily keeps the daily's number in its headline
    expect(html).toContain(`<meta property="og:title" content="Dagens sudoku #${NO}: løst på 9:12. Klarer du å slå det?" />`);
    const missing = await handleRequest(new Request(`${SITE}/daily/2020-01-01`), env());
    expect(missing.status).toBe(404);
    expect(missing.headers.get('x-answered-by')).toBe('assets');
  });
});
