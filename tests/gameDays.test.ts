/**
 * Every day's games, kept in the database (worker/gameDays.ts): counted
 * exactly as the dashboard counts Starts and Completed, kept by the daily
 * Cron Trigger and by every load of /admin, never today, never a day
 * closed under an hour ago, never a day at the edge of Analytics Engine's
 * three months, never lowered; the table made by the migration and by the
 * Worker alike, in a real SQLite (tests/sqliteD1.ts); and the all-time
 * numbers at the top of the page, with dashes and a reason when the
 * database or the API cannot be read.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gameDayOf, gameDaysOf, keepGameDays, metricsOf, renderAdmin, rowsOf, sqlApi, type AdminEnv, type Row } from '../worker/admin';
import {
  CREATE_GAME_DAYS,
  KEEP_WITHIN_DAYS,
  SETTLE_MS,
  WAE_DAYS,
  allTimeBlock,
  allTimeOf,
  daysToKeep,
  firstWhole,
  gameDaysQuery,
  heldDays,
  readGameDays,
  writeGameDays,
  writeSql,
  type GameDay
} from '../worker/gameDays';
import { handleScheduled } from '../worker/index';
import worker from '../worker/index';
import { sqliteD1 } from './sqliteD1';
import { partsOf, sampleData, sampleRun, SAMPLE_FIRST_DAY } from './adminSample';

const line = (day: string, event: string, kind: string, n: number, over: Partial<Row> = {}): Row => ({
  day: `${day} 00:00:00`,
  event,
  source: 'tab',
  kind,
  via: 'en',
  n,
  standalone: 0,
  offline: 0,
  optin: 0,
  optin_offline: 0,
  optin_returning: 0,
  ...over
});

const game = (day: string, begun: number, completed: number, completedOffline = 0, practiceBegun = 0, practiceCompleted = 0): GameDay => ({
  day,
  begun,
  completed,
  completedOffline,
  practiceBegun,
  practiceCompleted
});

const DAY_MS = 86_400_000;
const dayAfter = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** the SQL API as a stand-in that answers the days' query with these rows, and what it was asked */
function api(rows: Record<string, unknown>[] | (() => Response)) {
  const asked: string[] = [];
  const fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    asked.push(String(init?.body));
    return typeof rows === 'function' ? rows() : new Response(JSON.stringify({ data: rows }));
  }) as typeof globalThis.fetch;
  return { asked, fetch };
}
/** a row of the days' query as the API writes it */
const waeRow = (day: string, event: string, kind: string, n: number, offline = 0) => ({ day: `${day} 00:00:00`, event, kind, n, offline });

describe("every day's games, counted as the page counts them", () => {
  it('asks for everything Analytics Engine holds: games begun and completed per UTC day and kind, kept offline apart, weighed by the sampling', () => {
    const sql = gameDaysQuery();
    expect(sql).toContain("toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, index1 AS event, blob5 AS kind");
    expect(sql).toContain('SUM(_sample_interval * double2) AS n');
    expect(sql).toContain('SUM(_sample_interval * double2 * double4) AS offline');
    expect(sql).toContain(`INTERVAL '${WAE_DAYS}' DAY AND (index1 = 'started' OR index1 = 'completed')`);
    expect(sql).toContain('GROUP BY day, event, kind ORDER BY day FORMAT JSON');
    // past three months, so the answer is all Analytics Engine holds; the days kept are well inside it
    expect(WAE_DAYS).toBeGreaterThan(92);
    expect(KEEP_WITHIN_DAYS).toBeLessThan(89);
  });

  it("keeps Completed as the plan's tile counts it: sent live, practice apart, the kind table's practice on its own", () => {
    // the owner's week: Completed 312 while the kind table shows 315, 3 of them practice; and 4 kept offline
    const rows = [
      line('2026-12-05', 'started', 'new', 400),
      line('2026-12-05', 'started', 'daily', 50),
      line('2026-12-05', 'started', 'practice', 20),
      line('2026-12-05', 'completed', 'new', 280),
      line('2026-12-05', 'completed', 'daily', 32),
      line('2026-12-05', 'completed', 'new', 4, { offline: 4, source: 'pwa' }),
      line('2026-12-05', 'completed', 'practice', 3),
      // an older app's line says no kind: a game like any other, as on the page
      line('2026-12-05', 'started', '', 6, { via: '' })
    ];
    const m = metricsOf(rows, new Date('2026-12-06T12:00:00Z'));
    expect(m.yesterday.online).toBe(312);
    expect(m.yesterday.completedBy).toEqual({ new: 284, daily: 32, practice: 3 });
    expect(gameDaysOf(rows)).toEqual([game('2026-12-05', 456, 312, 4, 20, 3)]);
    // one code counts both: the page's day and the kept day are one
    expect(gameDayOf(m.days.find((d) => d.day === '2026-12-05')!)).toEqual(gameDaysOf(rows)[0]);
    // read from the API's answer as the main query's rows are
    expect(gameDaysOf(rowsOf({ data: [waeRow('2026-12-05', 'completed', 'new', 7.0, 1), waeRow('2026-12-05', 'started', 'practice', 2)] }))).toEqual([game('2026-12-05', 0, 6, 1, 2, 0)]);
  });

  it("keeps on the first load every closed day Analytics Engine holds, each the Every day table's own numbers", async () => {
    const kept = sqliteD1();
    const now = new Date('2026-12-01T10:00:00Z');
    const { html, asked } = await sampleRun(now, { kept });
    expect(asked.filter((q) => q === gameDaysQuery())).toHaveLength(1);
    const rows = kept.rows('game_days') as Record<string, number | string>[];
    // from the first day counting found a game on to yesterday: never today
    expect(rows[0].day).toBe(SAMPLE_FIRST_DAY);
    expect(rows.at(-1)!.day).toBe('2026-11-30');
    expect(rows).toHaveLength(48);
    expect(rows.map((r) => r.day)).toEqual(Array.from({ length: 48 }, (_, i) => dayAfter(SAMPLE_FIRST_DAY, i)));
    // nothing but the day and its five counts
    expect(Object.keys(rows[0])).toEqual(['day', 'begun', 'completed', 'completed_offline', 'practice_begun', 'practice_completed']);
    // each kept day the Every day table's Starts, Completed (sent live) and Offline
    // the Every day table's rows: the first table with a row per day, ten columns
    const table = new Map<string, string[]>();
    for (const r of partsOf(html).rows.filter((r) => /^20\d\d-\d\d-\d\d \| /.test(r))) if (!table.has(r.split(' | ')[0])) table.set(r.split(' | ')[0], r.split(' | '));
    let compared = 0;
    for (const r of rows) {
      const cells = table.get(String(r.day));
      if (!cells || cells.length !== 10) continue;
      expect([r.begun, r.completed, r.completed_offline].map(String), String(r.day)).toEqual([cells[1], cells[2], cells[3]].map((c) => c.replace(/,/g, '')));
      compared++;
    }
    expect(compared).toBe(30);
    // and the page says so, at the top
    expect(html).toContain('<h3>All time</h3>');
    expect(html).toContain('<p class="meta">Kept in the database: 48 closed UTC days, <span class="nw">2026-10-14</span> to <span class="nw">2026-11-30</span>.</p>');
    expect(html).toMatch(/<dt>Completed, all time<\/dt><dd>[\d,]+<\/dd><small>since <span class="nw">2026-10-14<\/span>; Analytics Engine holds nothing earlier<\/small><small>sent live, practice apart; today's \d+ so far included<\/small>/);
  });

  it('adds the days kept, the closed days not kept yet and today so far, and a load or a run again writes nothing', async () => {
    const kept = sqliteD1();
    const now = new Date('2026-12-01T00:30:00Z');
    const first = await sampleRun(now, { kept });
    // 30 November closed half an hour ago: counted from Analytics Engine, not kept
    expect((kept.rows('game_days').at(-1) as { day: string }).day).toBe('2026-11-29');
    expect(first.html).toContain('Counted from Analytics Engine until kept: <span class="nw">2026-11-30</span>.');
    const writes = kept.writes.length;
    expect(writes).toBeGreaterThan(0);
    const again = await sampleRun(now, { kept });
    expect(kept.writes).toHaveLength(writes);
    const allTime = (html: string) => partsOf(html).tiles.filter(([label]) => label.endsWith('all time'));
    expect(allTime(again.html)).toEqual(allTime(first.html));
    // the sum: every kept day, 30 November from the API, and today so far, as the page's own today
    const sum = (kept.rows('game_days') as { completed: number }[]).reduce((a, r) => a + r.completed, 0);
    const today = Number(first.html.match(/<dt>Completed<\/dt><dd>([\d,]+)<\/dd>/)![1].replace(/,/g, ''));
    const yesterday = Number(first.html.match(/<dt>Completed yesterday<\/dt><dd>([\d,]+)<\/dd>/)![1].replace(/,/g, ''));
    expect(allTime(first.html)[0]).toEqual(['Completed, all time', (sum + yesterday + today).toLocaleString('en-GB')]);
    // an hour on, 30 November is kept, by the page or by the run
    const later = new Date('2026-12-01T01:17:00Z');
    expect(await keepGameDays(cronEnv(kept), later, api(waeAnswer(later)).fetch)).toEqual(['2026-11-30']);
    expect(await keepGameDays(cronEnv(kept), later, api(waeAnswer(later)).fetch)).toEqual([]);
  });
});

/** the sample month's answer to the days' query at `now` (tests/adminSample.ts) */
const waeAnswer = (now: Date) => sampleData(now).gameDays;
const cronEnv = (db: unknown): AdminEnv => ({ ADMIN_ACCOUNT_ID: 'acc0unt', ADMIN_TOKEN: 't0ken', DB: db as never });

describe('which days are kept', () => {
  const NOW = new Date('2026-12-07T10:00:00Z');

  it('never today, nor a day closed less than an hour ago', () => {
    const wae = [game('2026-12-05', 5, 3), game('2026-12-06', 7, 4), game('2026-12-07', 2, 1)];
    expect(daysToKeep(wae, new Map(), NOW).map((d) => d.day)).toEqual(['2026-12-05', '2026-12-06']);
    expect(daysToKeep(wae, new Map(), new Date('2026-12-07T00:59:59Z')).map((d) => d.day)).toEqual(['2026-12-05']);
    expect(daysToKeep(wae, new Map(), new Date('2026-12-07T01:00:00Z')).map((d) => d.day)).toEqual(['2026-12-05', '2026-12-06']);
    expect(SETTLE_MS).toBe(3_600_000);
  });

  it('never a day at the edge of the three months: only the days that began within the last 84', () => {
    // 84 days before 10:00 on 7 December is 10:00 on 14 September: that day may be cut short, the 15th is whole
    expect(firstWhole(NOW)).toBe('2026-09-15');
    expect(firstWhole(new Date('2026-12-07T00:00:00Z'))).toBe('2026-09-14');
    const wae = ['2026-09-12', '2026-09-13', '2026-09-14', '2026-09-15', '2026-09-16'].map((d) => game(d, 9, 9));
    const kept = daysToKeep(wae, new Map(), NOW);
    expect(kept[0].day).toBe('2026-09-15');
    expect(kept.some((d) => d.day < '2026-09-15')).toBe(false);
    // and from there to yesterday, the days with no line as zeros
    expect(kept.at(-1)!.day).toBe('2026-12-06');
    expect(kept).toHaveLength(83);
    expect(kept.find((d) => d.day === '2026-10-01')).toEqual(game('2026-10-01', 0, 0));
  });

  it('from the first day with a game: no zeros for the days before counting began, zeros for a quiet day after', () => {
    const wae = [game('2026-12-01', 0, 0), game('2026-12-02', 4, 2), game('2026-12-04', 1, 0, 0, 3, 1)];
    expect(daysToKeep(wae, new Map(), NOW)).toEqual([
      game('2026-12-02', 4, 2),
      game('2026-12-03', 0, 0),
      game('2026-12-04', 1, 0, 0, 3, 1),
      game('2026-12-05', 0, 0),
      game('2026-12-06', 0, 0)
    ]);
    // an answer with no game keeps nothing, and a row that is no day is let be
    expect(daysToKeep([], new Map(), NOW)).toEqual([]);
    expect(daysToKeep([game('', 4, 4), game('garbage', 1, 1), game('2026-12-06', 1, 1)], new Map(), NOW)).toEqual([game('2026-12-06', 1, 1)]);
    expect(daysToKeep([game('2026-12-02', 0, 0)], new Map(), NOW)).toEqual([]);
  });

  it('a day kept is written again only when the API holds more, and never lowered', () => {
    const wae = [game('2026-12-04', 10, 6, 1, 2, 2), game('2026-12-05', 8, 5), game('2026-12-06', 3, 3)];
    const kept = new Map([
      ['2026-12-04', game('2026-12-04', 10, 6, 1, 2, 2)],
      // kept short: one more completion since
      ['2026-12-05', game('2026-12-05', 8, 4)],
      // kept larger than the API now says: left as it is
      ['2026-12-06', game('2026-12-06', 9, 7)]
    ]);
    expect(daysToKeep(wae, kept, NOW)).toEqual([game('2026-12-05', 8, 5)]);
    // a mixed day takes the larger of each count
    expect(daysToKeep([game('2026-12-06', 12, 2)], new Map([['2026-12-06', game('2026-12-06', 9, 7)]]), NOW)).toEqual([game('2026-12-06', 12, 7)]);
    // sums weighed by the sampling are kept whole
    expect(daysToKeep([game('2026-12-06', 2.6, 1.2)], new Map(), NOW)).toEqual([game('2026-12-06', 3, 1)]);
  });
});

describe('the table', () => {
  /** a statement's SQL with its comments out and its white space as single spaces */
  const flat = (sql: string) =>
    sql
      .replace(/--.*$/gm, '')
      .replace(/\s+/g, ' ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .replace(/\s*;\s*$/, '')
      .trim();

  it('is the same CREATE TABLE IF NOT EXISTS in the migration and in the Worker, with the day and five counts only', async () => {
    const migration = new TextDecoder().decode(readFileSync('migrations/0003_game_days.sql'));
    expect(flat(migration)).toBe(CREATE_GAME_DAYS);
    expect(CREATE_GAME_DAYS).toMatch(/^CREATE TABLE IF NOT EXISTS game_days \(/);
    // the three migrations in order, as the owner applies them
    const db = sqliteD1(['migrations/0001_daily.sql', 'migrations/0002_daily_steps.sql', 'migrations/0003_game_days.sql']);
    const columns = (await db.prepare("SELECT name FROM pragma_table_info('game_days')").all()).results as { name: string }[];
    expect(columns.map((c) => c.name)).toEqual(['day', 'begun', 'completed', 'completed_offline', 'practice_begun', 'practice_completed']);
  });

  it('is made by the Worker before it reads or writes, before the migration is applied, and the migration after it changes nothing', async () => {
    const db = sqliteD1();
    expect(await readGameDays(db as never)).toEqual(new Map());
    expect(await writeGameDays(db as never, [game('2026-12-05', 4, 2, 1, 3, 3)])).toBe(true);
    // the hand step afterwards, as the owner runs it
    const sql = new TextDecoder().decode(readFileSync('migrations/0003_game_days.sql'));
    await db.prepare(sql.replace(/--.*$/gm, '')).all();
    expect(await readGameDays(db as never)).toEqual(new Map([['2026-12-05', game('2026-12-05', 4, 2, 1, 3, 3)]]));
    // a fresh database: the write alone makes the table too
    const fresh = sqliteD1();
    expect(await writeGameDays(fresh as never, [game('2026-12-05', 1, 1)])).toBe(true);
    expect(fresh.rows('game_days')).toHaveLength(1);
  });

  it('writes many days in statements of at most 100 values, and the database itself never lowers a day', async () => {
    const db = sqliteD1();
    const days = Array.from({ length: 40 }, (_, i) => game(dayAfter('2026-10-14', i), i, i));
    expect(await writeGameDays(db as never, days)).toBe(true);
    // the CREATE, then 16, 16 and 8 days
    expect(db.writes).toHaveLength(4);
    expect(db.writes[0]).toBe(CREATE_GAME_DAYS);
    expect(db.writes.slice(1).map((sql) => (sql.match(/\?\d+/g) ?? []).length)).toEqual([96, 96, 48]);
    expect(writeSql(1)).toBe(
      'INSERT INTO game_days (day, begun, completed, completed_offline, practice_begun, practice_completed) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (day) DO UPDATE SET begun = MAX(begun, excluded.begun), completed = MAX(completed, excluded.completed), completed_offline = MAX(completed_offline, excluded.completed_offline), practice_begun = MAX(practice_begun, excluded.practice_begun), practice_completed = MAX(practice_completed, excluded.practice_completed)'
    );
    // a run and a page load writing the same day at once with different answers: the larger of each count stays
    await writeGameDays(db as never, [game('2026-10-20', 2, 50, 0, 1, 0)]);
    expect((await readGameDays(db as never))!.get('2026-10-20')).toEqual(game('2026-10-20', 6, 50, 0, 1, 0));
    expect(await writeGameDays(db as never, [])).toBe(true);
  });

  it('says when it cannot be read or written, and a failed write leaves nothing half done', async () => {
    const db = sqliteD1();
    db.failing = /SELECT/;
    expect(await readGameDays(db as never)).toBeNull();
    // the second of the two statements, the last 4 days, fails: the first 16 are undone with it
    db.failing = /\?24\) ON CONFLICT/;
    const days = Array.from({ length: 20 }, (_, i) => game(dayAfter('2026-11-01', i), 1, 1));
    expect(await writeGameDays(db as never, days)).toBe(false);
    db.failing = null;
    expect(db.rows('game_days')).toEqual([]);
    // a binding that answers nothing sensible is not taken for a write
    expect(await writeGameDays({ prepare: () => ({ bind: () => ({}) }), batch: async () => [] } as never, days)).toBe(false);
    // rows that are not days are left out
    const odd = { prepare: () => ({ bind() { return this; }, all: async () => ({ results: [{ day: 1, n: 3 }, { day: '2026-12-01', begun: 'x' }, { day: '2026-12-02', begun: 1, completed: 1, completed_offline: 0, practice_begun: 0, practice_completed: 0 }] }) }), batch: async () => [] };
    expect([...(await readGameDays(odd as never))!.keys()]).toEqual(['2026-12-02']);
  });
});

describe('the daily run', () => {
  const at = (iso: string) => new Date(iso);
  const WAE = [waeRow('2026-12-04', 'started', 'new', 5), waeRow('2026-12-04', 'completed', 'new', 3), waeRow('2026-12-06', 'started', 'daily', 2), waeRow('2026-12-07', 'started', 'new', 9)];

  it('runs at 17 past one, UTC, once a day, from wrangler.jsonc, and keeps what a page load would', async () => {
    const config = JSON.parse(
      new TextDecoder()
        .decode(readFileSync('wrangler.jsonc'))
        .split('\n')
        .filter((l) => !l.trim().startsWith('//'))
        .join('\n')
    ) as { triggers?: { crons?: string[] } };
    expect(config.triggers?.crons).toEqual(['17 1 * * *']);
    const db = sqliteD1();
    const { asked, fetch } = api(WAE);
    expect(await keepGameDays(cronEnv(db), at('2026-12-07T01:17:00Z'), fetch)).toEqual(['2026-12-04', '2026-12-05', '2026-12-06']);
    expect(asked).toEqual([gameDaysQuery()]);
    expect(db.rows('game_days')).toEqual([
      { day: '2026-12-04', begun: 5, completed: 3, completed_offline: 0, practice_begun: 0, practice_completed: 0 },
      { day: '2026-12-05', begun: 0, completed: 0, completed_offline: 0, practice_begun: 0, practice_completed: 0 },
      { day: '2026-12-06', begun: 2, completed: 0, completed_offline: 0, practice_begun: 0, practice_completed: 0 }
    ]);
    // again, the same night or the next: nothing new until a day closes
    expect(await keepGameDays(cronEnv(db), at('2026-12-07T01:17:00Z'), fetch)).toEqual([]);
    expect(await keepGameDays(cronEnv(db), at('2026-12-08T01:17:00Z'), api(WAE).fetch)).toEqual(['2026-12-07']);
  });

  it('is the Worker’s scheduled handler, which asks nothing without the database or the secrets', async () => {
    expect(typeof worker.scheduled).toBe('function');
    const db = sqliteD1();
    const { asked, fetch } = api(WAE);
    const env = { ASSETS: { fetch: async () => new Response('') }, ...cronEnv(db) };
    await handleScheduled({ scheduledTime: Date.parse('2026-12-07T01:17:00Z'), cron: '17 1 * * *' }, env, fetch);
    expect(db.rows('game_days')).toHaveLength(3);
    await handleScheduled({ scheduledTime: Date.parse('2026-12-07T01:17:00Z') }, { ASSETS: env.ASSETS, ADMIN_ACCOUNT_ID: 'a', ADMIN_TOKEN: 't' }, fetch);
    await handleScheduled({ scheduledTime: Date.parse('2026-12-07T01:17:00Z') }, { ASSETS: env.ASSETS, DB: db as never }, fetch);
    expect(asked).toHaveLength(1);
    expect(await keepGameDays({ DB: db as never }, at('2026-12-07T01:17:00Z'), fetch)).toBeNull();
  });

  it('fails the run when the API or the database fails, so the cron events show it, and writes nothing then', async () => {
    const db = sqliteD1();
    const refused = api(() => new Response('no', { status: 500 }));
    await expect(keepGameDays(cronEnv(db), at('2026-12-07T01:17:00Z'), refused.fetch)).rejects.toThrow('the analytics API could not be read');
    expect(refused.asked).toHaveLength(1);
    db.failing = /SELECT/;
    await expect(keepGameDays(cronEnv(db), at('2026-12-07T01:17:00Z'), api(WAE).fetch)).rejects.toThrow('the database could not be read');
    db.failing = /INSERT/;
    await expect(keepGameDays(cronEnv(db), at('2026-12-07T01:17:00Z'), api(WAE).fetch)).rejects.toThrow('the database could not be written');
    db.failing = null;
    expect(db.rows('game_days')).toEqual([]);
    // the API is asked with the token, at the account's address
    const seen: RequestInit[] = [];
    const watch = (async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toBe(sqlApi('acc0unt'));
      seen.push(init!);
      return new Response(JSON.stringify({ data: WAE }));
    }) as typeof fetch;
    await keepGameDays(cronEnv(db), at('2026-12-07T01:17:00Z'), watch);
    expect((seen[0].headers as Record<string, string>).authorization).toBe('Bearer t0ken');
  });
});

describe('all time, at the top of the page', () => {
  const NOW = new Date('2026-12-07T00:30:00Z');
  const today = game('2026-12-07', 4, 2, 0, 1, 1);

  it('adds the days kept, the closed days not kept yet, and today so far, since the first day counted', () => {
    const kept = new Map([
      ['2026-12-03', game('2026-12-03', 10, 6, 1, 2, 2)],
      ['2026-12-04', game('2026-12-04', 10, 6)],
      ['2026-12-05', game('2026-12-05', 10, 6)]
    ]);
    const wae = [game('2026-12-03', 10, 6, 1, 2, 2), game('2026-12-04', 10, 6), game('2026-12-05', 10, 5), game('2026-12-06', 7, 4)];
    const a = allTimeOf(kept, wae, today, NOW);
    // 5 December: the larger of the two, the 6 kept; 6 December from the API; today's 4 and 2
    expect(a.sum).toEqual({ begun: 41, completed: 24, completedOffline: 1, practiceBegun: 3, practiceCompleted: 3 });
    expect(a).toMatchObject({ first: '2026-12-03', earlier: 0, missing: 0, kept: 3, keptFrom: '2026-12-03', keptTo: '2026-12-05', pending: ['2026-12-06'], writeFailed: false });
    const html = allTimeBlock({ ok: true, all: a });
    expect(html).toContain('<div><dt>Completed, all time</dt><dd>24</dd><small>since <span class="nw">2026-12-03</span>; Analytics Engine holds nothing earlier</small><small>sent live, practice apart; today&#39;s 2 so far included</small></div>'.replace('&#39;', "'"));
    expect(html).toContain('<div><dt>Begun, all time</dt><dd>41</dd>');
    // every completed game, live and kept offline, over the games begun, as the week's rate is
    expect(html).toContain('<div><dt>Completion rate, all time</dt><dd>61%</dd><small>25 completed, 1 of them kept offline, of 41 begun</small></div>');
    expect(html).toContain('<div><dt>Practice completed, all time</dt><dd>3</dd><small>of 3 practice puzzles begun; apart from the numbers before</small></div>');
    expect(html).toContain('Counted from Analytics Engine until kept: <span class="nw">2026-12-06</span>.');
    expect(html).toContain('<details class="about"><summary>How all time is counted</summary>');
  });

  it("says when Analytics Engine still holds days at its edge that are not kept, and when a day was missed", () => {
    // the first load in March: the API holds 1 to 10 December, the edge is 8 December
    const march = new Date('2027-03-01T12:00:00Z');
    expect(firstWhole(march)).toBe('2026-12-08');
    const wae = Array.from({ length: 10 }, (_, i) => game(dayAfter('2026-12-01', i), 2, 1));
    const a = allTimeOf(new Map(), wae, game('2027-03-01', 0, 0), march);
    expect(a.first).toBe('2026-12-08');
    expect(a.earlier).toBe(7);
    expect(allTimeBlock({ ok: true, all: a })).toContain('since <span class="nw">2026-12-08</span>; Analytics Engine still holds 7 earlier days, at the edge of its three months, left out');
    // kept from October, a gap in January never kept, and the API holding February
    const kept = new Map([game('2026-10-14', 1, 1), game('2026-12-31', 1, 1)].map((d) => [d.day, d]));
    const b = allTimeOf(kept, [game('2027-02-27', 1, 1)], game('2027-03-01', 0, 0), march);
    expect(b.first).toBe('2026-10-14');
    expect(b.earlier).toBe(0);
    expect(b.missing).toBeGreaterThan(100);
    expect(allTimeBlock({ ok: true, all: b })).toContain('days after the first are counted nowhere: not kept while Analytics Engine held them whole.');
  });

  it('shows a dash and the reason when there is no database, it cannot be read, or the API cannot', () => {
    expect(allTimeBlock({ ok: false, reason: 'No database is bound: no day is kept.' })).toContain('<div><dt>Completed, all time</dt><dd>—</dd><small>No database is bound: no day is kept.</small></div>');
    const kept = new Map([game('2026-12-03', 10, 6), game('2026-12-04', 10, 5)].map((d) => [d.day, d]));
    expect(allTimeBlock({ ok: false, reason: 'The analytics API could not be read for it.', kept })).toContain(
      '<dd>—</dd><small>The analytics API could not be read for it. The 2 days kept, <span class="nw">2026-12-03</span> to <span class="nw">2026-12-04</span>, hold 11 completed.</small>'
    );
  });

  it('renders the page whatever fails: no database, a database that cannot be read or written, the days’ query refused', async () => {
    const now = new Date('2026-12-01T10:00:00Z');
    const tile = (html: string) => html.match(/<div><dt>Completed, all time<\/dt><dd>([^<]*)<\/dd><small>([^<]*)/)?.slice(1);
    const none = await sampleRun(now, { noDatabase: true });
    expect(none.status).toBe(200);
    expect(tile(none.html)).toEqual(['—', 'No database is bound: no day is kept.']);
    // without a database the days' query is not asked
    expect(none.asked).not.toContain(gameDaysQuery());
    const unread = sqliteD1();
    unread.failing = /game_days/;
    const r = await sampleRun(now, { kept: unread });
    expect(r.status).toBe(200);
    expect(tile(r.html)).toEqual(['—', 'The database could not be read.']);
    // the rest of the page as before
    expect(r.html).toContain('<h2>The week: the plan&#39;s numbers, last 7 days</h2>'.replace('&#39;', "'"));
    const refused = await sampleRun(now, { refuse: (sql) => sql === gameDaysQuery() });
    expect(refused.status).toBe(200);
    expect(tile(refused.html)).toEqual(['—', 'The analytics API could not be read for it.']);
    const unwritten = sqliteD1();
    unwritten.failing = /INSERT/;
    const w = await sampleRun(now, { kept: unwritten });
    expect(w.status).toBe(200);
    expect(tile(w.html)![0]).toMatch(/^[\d,]+$/);
    expect(w.html).toContain('Nothing is kept in the database yet. Counted from Analytics Engine until kept: 48 days, <span class="nw">2026-10-14</span> to <span class="nw">2026-11-30</span>. The database could not be written: those days are counted from Analytics Engine only.');
    // and once it can be written, the same number, kept
    unwritten.failing = null;
    const ok = await sampleRun(now, { kept: unwritten });
    expect(tile(ok.html)![0]).toBe(tile(w.html)![0]);
    expect(unwritten.rows('game_days')).toHaveLength(48);
  });

  it('leaves the tiles out of a page rendered without them', () => {
    const html = renderAdmin(metricsOf([], new Date('2026-12-01T10:00:00Z')));
    expect(html).not.toContain('<h3>All time</h3>');
    expect(heldDays([], new Date()).size).toBe(0);
  });
});
