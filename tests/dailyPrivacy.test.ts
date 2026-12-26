/**
 * The daily's and the doors' times stay on the server (worker/daily.ts,
 * docs/online-goals.md "Daily privacy", 19 December 2026): no answer
 * carries the histogram, at any count; below ten unassisted times an
 * answer says the count alone; from ten, the count and the coarse median
 * of the day's snapshot, a row of daily_snapshot holding only the count
 * it was taken at and the median it published, taken afresh only when the
 * count has reached the published count plus ten, never from a guessed
 * order of arrival. Every route and repeat, on the store in memory and on
 * the D1 store over SQLite with the real migrations; what a build before
 * the change (1.2.1 at 85a0261, and dae611f: the same code for both
 * routes) does with the answers it now gets; a time one of them queued,
 * sent after the update; and what the privacy page says, in five
 * languages.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import dailies from '../src/content/dailies.json';
import { Daily, dailyNumber, PUBLIC_FROM, coarseMedian, publishedMedian, bucketOf, HistogramRow } from '../src/content/dailies';
import { handleDailyApi, memoryStore, d1Store, DailyStore, snapshotDue, snapshotOf, D1Like } from '../worker/daily';
import { useDailyStats, DailyResult } from '../src/state/dailyStats';
import { sqliteD1, SqliteD1 } from './sqliteD1';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { PRIVACY } from '../src/content/privacy';
import nb from '../src/content/locales/app.nb';
import es from '../src/content/locales/app.es';
import de from '../src/content/locales/app.de';
import fr from '../src/content/locales/app.fr';

const LIST = dailies as Daily[];
const DAILY = LIST[10];
const NO = dailyNumber(DAILY.date)!;
const SOLUTION = gridToString(solve(parseGrid(DAILY.puzzle)!)!);
const NOW = () => new Date(`${DAILY.date}T12:00:00Z`);
const SITE = 'https://sudokui.app';
const MIGRATIONS = ['migrations/0001_daily.sql', 'migrations/0002_daily_steps.sql', 'migrations/0004_daily_snapshot.sql'];

const token = (i: number) => `privacy-token-${String(i).padStart(6, '0')}`;
const body = (i: number, seconds: number) => ({ token: token(i), grid: SOLUTION, seconds, hints: 0, unassisted: true });
const post = (route: 'send' | 'result', b: unknown) =>
  new Request(`${SITE}/api/daily/${NO}/${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
const getReq = (route: 'summary' | 'stats') => new Request(`${SITE}/api/daily/${NO}/${route}`);

interface Under {
  store: DailyStore;
  /** the snapshot as stored: the row of daily_snapshot, or the store in memory's */
  snapshot(): { count: number; median: number } | null;
  db?: SqliteD1;
}
const KINDS: Record<string, () => Under> = {
  memory: () => {
    const store = memoryStore();
    return { store, snapshot: () => store.snapshots.get(NO) ?? null };
  },
  'D1 over SQLite': () => {
    const db = sqliteD1(MIGRATIONS);
    const store = d1Store(db as unknown as D1Like);
    return {
      store,
      db,
      snapshot: () => {
        const rows = db.rows('daily_snapshot').filter((r) => Number(r.puzzle_no) === NO);
        return rows.length ? { count: Number(rows[0].count), median: Number(rows[0].median) } : null;
      }
    };
  }
};

const send = async (u: Under, i: number, seconds: number, route: 'send' | 'result' = 'send') => {
  const res = (await handleDailyApi(post(route, body(i, seconds)), u.store, { now: NOW }))!;
  expect(res.status).toBe(200);
  return { text: await res.clone().text(), json: await res.json() };
};
const summary = async (u: Under) => {
  const res = (await handleDailyApi(getReq('summary'), u.store, { now: NOW }))!;
  expect(res.status).toBe(200);
  return { text: await res.clone().text(), json: await res.json() };
};
/** nothing in an answer's text that is a histogram, a bucket, a place or a share */
const told = (text: string) => expect(text).not.toMatch(/histogram|bucket|place|rank|percent|pct|tied|faster|\[\[/i);

/** the n-th time sent: each slower than the one before, so the day's median moves with every other new time */
const secondsOf = (i: number) => 240 + 70 * i;
/** the published median, made coarse, of the first n of those */
const medianOfFirst = (n: number) =>
  coarseMedian(publishedMedian(Array.from({ length: n }, (_, i) => ({ bucket: bucketOf(secondsOf(i + 1)), n: 1, n_unassisted: 1 })))!, n);

describe('the snapshot’s rule', () => {
  it('is due at the published count plus ten, at ten for a day without one, and looks at counts alone', () => {
    expect(PUBLIC_FROM).toBe(10);
    expect(snapshotDue(0, null)).toBe(false);
    expect(snapshotDue(9, null)).toBe(false);
    expect(snapshotDue(10, null)).toBe(true);
    expect(snapshotDue(13, null)).toBe(true);
    expect(snapshotDue(19, { count: 10, median: 300 })).toBe(false);
    expect(snapshotDue(20, { count: 10, median: 300 })).toBe(true);
    // a day first published at 13 refreshes at 23, not 20
    expect(snapshotDue(20, { count: 13, median: 300 })).toBe(false);
    expect(snapshotDue(22, { count: 13, median: 300 })).toBe(false);
    expect(snapshotDue(23, { count: 13, median: 300 })).toBe(true);
  });

  it('is a table of three columns, the day, the count and the median, and nothing about any player', async () => {
    const { results } = await sqliteD1(MIGRATIONS).prepare("SELECT name FROM pragma_table_info('daily_snapshot') ORDER BY cid").all();
    expect((results as { name: string }[]).map((r) => r.name)).toEqual(['puzzle_no', 'count', 'median']);
  });
});

for (const [kind, make] of Object.entries(KINDS)) {
  describe(`every answer, on the ${kind} store`, () => {
    it('never carries the histogram; the count alone below ten, from ten a coarse median; the GET, the send and its repeat the same', async () => {
      const u = make();
      const checkpoints = new Set([0, 1, 2, 9, 10, 11, 19, 20, 25]);
      const first = await summary(u);
      told(first.text);
      expect(first.json).toEqual({ no: NO, count: 0, median: null });
      for (let n = 1; n <= 25; n++) {
        const sent = await send(u, n, secondsOf(n));
        const repeat = await send(u, n, secondsOf(n) + 500);
        const read = await summary(u);
        for (const r of [sent, repeat, read]) told(r.text);
        expect(Object.keys(sent.json).sort()).toEqual(['accepted', 'ok', 'stats']);
        expect(sent.json.accepted).toBe(true);
        expect(repeat.json.accepted).toBe(false);
        expect(Object.keys(sent.json.stats).sort()).toEqual(['count', 'median', 'no']);
        // the repeat writes nothing, and answers what the send answered, as the GET does
        expect(repeat.json.stats).toEqual(sent.json.stats);
        expect(read.json).toEqual(sent.json.stats);
        const { count, median } = sent.json.stats;
        expect(count).toBe(n);
        if (n < PUBLIC_FROM) expect(median, `n = ${n}`).toBeNull();
        else {
          expect(median, `n = ${n}`).toBe(medianOfFirst(n < 20 ? 10 : 20));
          expect(coarseMedian(median, n)).toBe(median);
        }
        if (checkpoints.has(n)) expect(u.snapshot(), `n = ${n}`).toEqual(n < 10 ? null : { count: n < 20 ? 10 : 20, median: medianOfFirst(n < 20 ? 10 : 20) });
      }
      // the snapshot held while the median as it stands moved: the rule, not chance, kept it
      expect(medianOfFirst(10)).not.toBe(medianOfFirst(19));
    });

    it('takes a day’s first snapshot from the rows it had before snapshots, once, at 13, and the next at 23, not 20', async () => {
      const u = make();
      // thirteen times from before the change: counted, never published
      for (let i = 1; i <= 13; i++) expect(await u.store.record({ no: NO, token: token(i), seconds: bucketOf(secondsOf(i)) * 15, unassisted: true, hints: 0, createdAt: 0 })).toBe(true);
      expect(u.snapshot()).toBeNull();
      const at13 = await summary(u);
      expect(at13.json).toEqual({ no: NO, count: 13, median: medianOfFirst(13) });
      expect(u.snapshot()).toEqual({ count: 13, median: medianOfFirst(13) });
      // once: asked again, nothing is taken afresh
      const writes = u.db?.writes.length;
      await summary(u);
      if (u.db) expect(u.db.writes.length).toBe(writes);
      for (let n = 14; n <= 22; n++) {
        const sent = await send(u, n, secondsOf(n));
        expect(sent.json.stats, `n = ${n}`).toEqual({ no: NO, count: n, median: medianOfFirst(13) });
        expect(u.snapshot(), `n = ${n}`).toEqual({ count: 13, median: medianOfFirst(13) });
      }
      const at23 = await send(u, 23, secondsOf(23));
      expect(at23.json.stats).toEqual({ no: NO, count: 23, median: medianOfFirst(23) });
      expect(u.snapshot()).toEqual({ count: 23, median: medianOfFirst(23) });
      expect(medianOfFirst(20)).not.toBe(medianOfFirst(13));
    });

    it('lets no time be told from two answers either side of it: they differ by the count alone, unless ten more are in', async () => {
      for (let before = 0; before <= 29; before++) {
        const replies: unknown[] = [];
        // the same day, then one more time: as fast as can be, or two hours
        for (const last of [minSecondsOf(), 7200]) {
          const u = make();
          for (let i = 1; i <= before; i++) await send(u, i, secondsOf(i));
          const a = (await summary(u)).json;
          const sent = (await send(u, 1000, last)).json.stats;
          const b = (await summary(u)).json;
          expect(sent).toEqual(b);
          expect(b.count).toBe(a.count + 1);
          if ((before + 1) % 10 !== 0) expect(b.median, `${before} + 1`).toBe(a.median);
          replies.push(b);
        }
        // the fastest and the slowest last time read the same, but where the count reaches the next ten
        if ((before + 1) % 10 !== 0) expect(replies[0], `${before} + 1`).toEqual(replies[1]);
      }
    });
  });
}

function minSecondsOf() {
  return Math.ceil(0.4 * (DAILY.puzzle.match(/[.0]/g) ?? []).length);
}

/**
 * Someone who sends all a day's times but one, forged (the day's solution
 * is anyone's to work out, the token is the client's, and a day is taken
 * one day early), knows every time in the snapshot but the real one. The
 * published median must still not give that one away: whatever the forged
 * times, each median it can publish stands for a range of twenty minutes
 * or more of the real time (a quarter of its distance from the others,
 * rounded to five minutes), not one time to the minute.
 */
describe('a snapshot all but one of whose times were forged', () => {
  const rowsOf = (times: number[]): HistogramRow[] => {
    const n = new Map<number, number>();
    for (const t of times) n.set(bucketOf(t), (n.get(bucketOf(t)) ?? 0) + 1);
    return [...n].map(([bucket, k]) => ({ bucket, n: k, n_unassisted: k }));
  };
  /** the real times scanned: a minute to an hour, in 15-second steps */
  const REAL = Array.from({ length: 237 }, (_, i) => 60 + 15 * i);
  /** the shortest range of real times one published median stands for, the scan's two ends left out (cut short there) */
  const narrowest = (forged: number[]) => {
    const seen = new Map<number, { lo: number; hi: number }>();
    for (const v of REAL) {
      const m = snapshotOf(NO, rowsOf([...forged, v])).median;
      const r = seen.get(m);
      seen.set(m, r ? { lo: Math.min(r.lo, v), hi: Math.max(r.hi, v) } : { lo: v, hi: v });
    }
    const inner = [...seen.values()].filter((r) => r.lo > REAL[0] && r.hi < REAL[REAL.length - 1]);
    return Math.min(Infinity, ...inner.map((r) => r.hi - r.lo));
  };

  for (const forgedCount of [9, 19]) {
    it(`leaves the last real time a range of twenty minutes or more when ${forgedCount} of ${forgedCount + 1} are forged`, () => {
      // the forged times at three places: as fast as can be, two hours, and one time anywhere in between
      for (const at of [300, 420, 600, 900, 1200, 1800]) {
        for (let fast = 0; fast <= forgedCount; fast++) {
          for (let slow = 0; fast + slow <= forgedCount; slow++) {
            const forged = [
              ...Array<number>(fast).fill(minSecondsOf()),
              ...Array<number>(slow).fill(7000),
              ...Array<number>(forgedCount - fast - slow).fill(at)
            ];
            expect(narrowest(forged), `${fast} fast, ${slow} slow, the rest at ${at}`).toBeGreaterThanOrEqual(20 * 60 - 15);
          }
        }
      }
    });
  }

  it('through the routes: nine forged a day early, from one address, and the tenth real time is not read back from the first median', async () => {
    const dayBefore = () => new Date(NOW().getTime() - 24 * 3600 * 1000);
    const published: number[] = [];
    for (const real of [300, 437, 720]) {
      const store = memoryStore();
      const forged = [...Array<number>(5).fill(minSecondsOf()), ...Array<number>(4).fill(7000)];
      for (const [i, s] of forged.entries()) {
        const res = (await handleDailyApi(post('send', body(500 + i, s)), store, { now: dayBefore }))!;
        expect((await res.json()).stats.median).toBeNull();
      }
      const res = (await handleDailyApi(post('send', body(1, real)), store, { now: NOW }))!;
      const { stats } = await res.json();
      expect(stats.count).toBe(10);
      published.push(stats.median);
    }
    // five minutes, 7 min 17 s and twelve minutes: one median for all three
    expect(published[1]).toBe(published[0]);
    expect(published[2]).toBe(published[0]);
  });
});

describe('the first snapshot of a day with rows from before', () => {
  it('is the same whatever order the rows came in: nothing is ordered to take it', async () => {
    const times = Array.from({ length: 13 }, (_, i) => secondsOf(i + 1));
    const orders = [times, [...times].reverse(), [5, 12, 0, 7, 3, 9, 1, 11, 4, 8, 2, 10, 6].map((i) => times[i])];
    const taken: unknown[] = [];
    for (const order of orders) {
      const db = sqliteD1(MIGRATIONS);
      const store = d1Store(db as unknown as D1Like);
      // the tokens in another order too: the token says nothing of when a time came
      for (const [k, s] of order.entries()) await store.record({ no: NO, token: token(1000 - k * 7), seconds: s, unassisted: true, hints: 0, createdAt: 0 });
      await handleDailyApi(getReq('summary'), store, { now: NOW });
      taken.push(db.rows('daily_snapshot'));
    }
    expect(taken[1]).toEqual(taken[0]);
    expect(taken[2]).toEqual(taken[0]);
    expect(taken[0]).toEqual([{ puzzle_no: NO, count: 13, median: medianOfFirst(13) }]);
  });
});

describe('before migration 0004 is applied', () => {
  it('counts a time sent, answers unavailable, and counts it once when the app sends it again', async () => {
    const db = sqliteD1(MIGRATIONS.slice(0, 2));
    const store = d1Store(db as unknown as D1Like);
    for (let k = 0; k < 2; k++) expect((await handleDailyApi(post('send', body(1, 600)), store, { now: NOW }))!.status).toBe(503);
    expect((await handleDailyApi(getReq('summary'), store, { now: NOW }))!.status).toBe(503);
    expect(db.rows('daily_hist')).toEqual([{ puzzle_no: NO, bucket: bucketOf(600), n: 1, n_unassisted: 1 }]);
    expect(db.rows('daily_result')).toHaveLength(1);
  });
});

/**
 * What 1.2.1 (85a0261) and dae611f do with an answer, word for word from
 * their src/state/dailyStats.ts (fetchStats, and submit after the fetch):
 * the two builds have the same code there
 */
const OLD = {
  async fetchStats(res: Response): Promise<{ count: number; histogram: [number, number][] } | null> {
    if (!res.ok) return null;
    const stats = (await res.json()) as { count: number; histogram: [number, number][] };
    if (typeof stats?.count !== 'number') return null;
    return stats;
  },
  async submit(res: Response): Promise<'refused' | 'unavailable' | 'accepted' | 'repeat'> {
    if (res.status === 400) return 'refused';
    if (!res.ok) return 'unavailable';
    let b: { accepted?: boolean; stats?: { count?: number } };
    try {
      b = await res.json();
    } catch {
      b = {};
    }
    if (typeof b.accepted !== 'boolean' || typeof b.stats?.count !== 'number') return 'unavailable';
    return b.accepted ? 'accepted' : 'repeat';
  }
};

describe('a build from before the change', () => {
  it('asks GET /stats and gets 410, uncached and with nothing in it: it fetches no fresh numbers, so shows those it kept or "unavailable"', async () => {
    const store = memoryStore();
    for (let i = 1; i <= 12; i++) await send({ store, snapshot: () => null }, i, secondsOf(i));
    // an old answer left in the edge cache under the old address is never served again
    const kept = new Map<string, Response>([[`${SITE}/api/daily/${NO}/stats`, new Response(JSON.stringify({ no: NO, count: 3, median: 600, histogram: [[40, 3]] }))]]);
    const cache = { match: async (k: string) => kept.get(k)?.clone(), put: async (k: string, r: Response) => void kept.set(k, r) } as unknown as Cache;
    const res = (await handleDailyApi(getReq('stats'), store, { now: NOW, cache }))!;
    expect(res.status).toBe(410);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const text = await res.clone().text();
    expect(text).not.toMatch(/count|median|histogram/);
    expect(await OLD.fetchStats(res)).toBeNull();
    // and the old cache entry is not refreshed either
    expect(kept.size).toBe(1);
  });

  it('sends POST /result: the time is counted, and the answer has no statistics, so the build keeps it to send again, counted once', async () => {
    const u = KINDS['D1 over SQLite']();
    const first = (await handleDailyApi(post('result', body(1, 600)), u.store, { now: NOW }))!;
    const text = await first.clone().text();
    expect(JSON.parse(text)).toEqual({ ok: true, accepted: true });
    told(text);
    // never a histogram, empty or not: an empty one would place the time first
    expect(text).not.toMatch(/stats|count/);
    expect(await OLD.submit(first)).toBe('unavailable');
    // it sends it again on each open, with the same token: a repeat
    for (let k = 0; k < 3; k++) {
      const again = (await handleDailyApi(post('result', body(1, 600)), u.store, { now: NOW }))!;
      expect(await again.clone().json()).toEqual({ ok: true, accepted: false });
      expect(await OLD.submit(again)).toBe('unavailable');
    }
    expect((await summary(u)).json).toEqual({ no: NO, count: 1, median: null });
    // a time it should never have sent is refused as before, and it drops it
    expect(await OLD.submit((await handleDailyApi(post('result', { ...body(2, 600), grid: '1'.repeat(81) }), u.store, { now: NOW }))!)).toBe('refused');
  });
});

describe('a time an older build queued, sent after the update', () => {
  const result: DailyResult = { no: NO, grid: SOLUTION, seconds: 600, hints: 0, unassisted: true };
  /** what the older build kept on the device: its token, the time waiting, and the numbers it last had, with their histogram */
  const keptByOld = () => ({
    tokens: { [NO]: token(1) },
    submitted: {},
    pending: { [NO]: result },
    stats: { [NO]: { no: NO, count: 4, median: 593, histogram: [[39, 4]] } },
    played: {}
  });
  const KEY = 'sudokui-daily-v1';
  const storage = new Map<string, string>();
  let u: Under;
  let urls: string[];
  beforeEach(() => {
    storage.clear();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
      removeItem: (k: string) => void storage.delete(k)
    };
    u = KINDS['D1 over SQLite']();
    urls = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      urls.push(String(url));
      return (await handleDailyApi(new Request(SITE + String(url), init), u.store, { now: NOW }))!;
    }) as typeof fetch;
  });

  for (const [how, sentBefore] of [
    ['queued offline, never sent', false],
    ['sent to the old route, which counted it', true]
  ] as const)
    it(`goes to the new route once, is counted once, and the numbers kept from before go: ${how}`, async () => {
      if (sentBefore) await handleDailyApi(post('result', { ...result, token: token(1) }), u.store, { now: NOW });
      // the update: the new build reads what the old one saved
      // (a fresh page: nothing in memory; setting it writes, so before the old save is put back)
      useDailyStats.setState({ tokens: {}, submitted: {}, pending: {}, stats: {}, played: {}, helped: {}, inFlight: {} });
      storage.set(KEY, JSON.stringify({ state: keptByOld(), version: 1 }));
      await useDailyStats.persist.rehydrate();
      expect(useDailyStats.getState().pending[NO]).toEqual(result);
      expect(useDailyStats.getState().tokens[NO]).toBe(token(1));
      expect(useDailyStats.getState().stats).toEqual({});
      await useDailyStats.getState().flushPending();
      expect(urls).toEqual([`/api/daily/${NO}/send`]);
      const s = useDailyStats.getState();
      expect(s.pending).toEqual({});
      expect(s.submitted[NO]).toBe(600);
      expect(s.stats[NO]).toEqual({ no: NO, count: 1, median: null });
      expect(JSON.stringify(s)).not.toMatch(/histogram/);
      expect(u.db!.rows('daily_result')).toHaveLength(1);
      // and the numbers the win screen asks for are the new ones
      expect(await useDailyStats.getState().fetchStats(NO)).toEqual({ no: NO, count: 1, median: null });
      expect(urls[1]).toBe(`/api/daily/${NO}/summary`);
      // the save keeps them under summaries, with no stats at all: the old
      // build, still open in another tab, keeps its own when it reads it
      // (its merge is a shallow one; its migrate keeps a version 2 save as
      // it is), and never takes a summary for statistics with a histogram
      const saved = JSON.parse(storage.get(KEY)!);
      expect(saved.version).toBe(2);
      expect(saved.state.stats).toBeUndefined();
      expect(saved.state.summaries).toEqual({ [NO]: { no: NO, count: 1, median: null } });
      const oldInMemory = { stats: { [NO]: { no: NO, count: 4, median: 593, histogram: [[39, 4]] } } };
      const oldMigrate = (p: Record<string, unknown>, version: number) => (version < 1 ? { ...p, stats: {} } : p);
      expect({ ...oldInMemory, ...oldMigrate(saved.state, saved.version) }.stats).toEqual(oldInMemory.stats);
      // and a save the old tab writes meanwhile brings its histogram nowhere
      storage.set(KEY, JSON.stringify({ state: keptByOld(), version: 1 }));
      await useDailyStats.persist.rehydrate();
      expect(useDailyStats.getState().stats[NO]).toEqual({ no: NO, count: 1, median: null });
      expect(JSON.stringify(useDailyStats.getState())).not.toMatch(/histogram/);
    });
});

describe('the privacy page', () => {
  it('puts the submission window, fields, retry and retention together in each language', () => {
    const terms = {
      en: ['up to a week afterwards', 'only if you tap the button or enable automatic submission', 'confirmation that you solved it without help', 'a hint count of zero', 'Reusing the token', 'It discards the grid', 'drops pending automatic submissions'],
      nb: ['opptil en uke senere', 'bare hvis du trykker på knappen eller slår på automatisk innsending', 'en bekreftelse på at du løste oppgaven uten hjelp', 'antall hint (null)', 'Det samme merket', 'Brettet slettes', 'fjernes ventende automatiske innsendinger'],
      es: ['hasta una semana después', 'solo envía el resultado si pulsas el botón o activas el envío automático', 'una indicación de que no usaste ayuda', 'el número de pistas (cero)', 'el mismo identificador', 'Descarta la cuadrícula', 'se cancelan los envíos automáticos pendientes'],
      de: ['bis zu einer Woche danach', 'nur, wenn du auf die Schaltfläche tippst oder den automatischen Versand aktivierst', 'die Angabe, dass du ohne Hilfe gespielt hast', 'die Anzahl der Hinweise (null)', 'Dasselbe Token', 'verwirft er das Spielfeld', 'ausstehende automatische Übermittlungen verworfen'],
      fr: ['jusqu’à une semaine après', 'uniquement si vous touchez le bouton ou activez l’envoi automatique', 'la confirmation d’une résolution sans aide', 'le nombre d’indices (zéro)', 'Le même jeton', 'écarte la grille', 'annule les envois automatiques en attente']
    };
    for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
      const [period, consent, help, hints, retry, storage, cancel] = terms[lang];
      const [ask, fields, retries, kept, local, ...automatic] = PRIVACY[lang].sections[3].paragraphs;
      expect(ask, lang).toContain(period);
      expect(ask, lang).toContain(consent);
      expect(fields, lang).toContain(help);
      expect(fields, lang).toContain(hints);
      expect(retries, lang).toContain(retry);
      expect(kept, lang).toContain(storage);
      expect(local, lang).toContain({
        en: 'Erasing play history clears both',
        nb: 'Begge deler slettes når du sletter spillhistorikken',
        es: 'Al borrar el historial se eliminan ambos',
        de: 'Beim Löschen des Spielverlaufs wird beides entfernt',
        fr: 'Effacer l’historique des parties supprime les deux'
      }[lang]);
      expect(automatic.join(' '), lang).toContain(cancel);
    }
  });

  it('says in five languages that a first solve always stands, that a daily and a door keep their help, and that counts turned on again in a game report it as started', () => {
    const says = {
      en: ['keeps your first solve as its result, and no other time of yours goes in for it.', 'no time is sent or offered for it, even if you restart it and solve it without help', 'Advent doors work the same way', 'erasing play history clears it', 'Turn it off again in the middle of a game, and the app reports that game as started at that moment'],
      nb: ['står den første løsningen din som resultatet, og ingen annen tid fra deg sendes inn for den.', 'sendes eller tilbys ingen tid for den, selv om du starter den på nytt og løser den uten hjelp', 'Det samme gjelder kalenderlukene', 'slettes når du sletter spillhistorikken', 'Slår du den av igjen midt i et spill, melder appen fra om at spillet er påbegynt i det øyeblikket'],
      es: ['tu primera partida sigue siendo su resultado y no se envía ningún otro tiempo tuyo para él.', 'no se envía ni se ofrece enviar ningún tiempo para él, aunque lo reinicies y lo resuelvas sin ayuda', 'Con las casillas de adviento ocurre lo mismo', 'se elimina al borrar el historial', 'Si lo apagas de nuevo en mitad de una partida, la app comunica en ese momento que la partida ha empezado'],
      de: ['bleibt deine erste Lösung sein Ergebnis, und keine andere Zeit von dir geht dafür ein.', 'wird dafür keine Zeit gesendet oder zum Senden angeboten, auch wenn du neu startest und ohne Hilfe löst', 'Für Adventstürchen gilt dasselbe', 'wird mit dem Spielverlauf gelöscht', 'Schaltest du sie mitten in einem Spiel wieder aus, meldet die App dieses Spiel in dem Moment als begonnen'],
      fr: ['votre première résolution reste son résultat, et aucun autre de vos temps n’est envoyé pour elle.', 'aucun temps n’est envoyé ni proposé pour elle, même si vous la recommencez et la résolvez sans aide', 'Il en va de même pour les portes de l’Avent', 'disparaît quand vous effacez l’historique des parties', 'Si vous le désactivez en cours de partie, l’application signale à ce moment-là que cette partie est commencée']
    };
    for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
      const [stands, keeps, doors, erased, midGame] = says[lang];
      const times = PRIVACY[lang].sections[3].paragraphs.join(' ');
      for (const phrase of [stands, keeps, doors, erased]) expect(times, `${lang}: ${phrase}`).toContain(phrase);
      expect(PRIVACY[lang].sections[2].paragraphs.join(' '), lang).toContain(midGame);
      // the numbers the device keeps (src/state/dailyStats.ts)
      expect(times.split(/\s/u).filter((w) => w === '48'), lang).toHaveLength(1);
    }
  });

  it('says in five languages what is public, the count and from ten a rounded typical time, how it is updated and which medians the owner sees', () => {
    const tables = { nb: nb.ui, es: es.ui, de: de.ui, fr: fr.ui } as Record<string, Record<string, string>>;
    const says = {
      en: ['From ten submissions it also shows a typical time', 'We leave out the fastest and slowest 30% (rounding down on each side) and average the remaining times', 'We round to five minutes until we have thirty submissions', 'After that we round to the minute for times under 20 minutes and to five minutes otherwise', 'The estimate updates only after ten more submissions', 'Individual times stay on the server', 'Public summaries show no personal rank', 'The private admin page shows the count for each Advent door and, from ten submissions, the median from the 15-second buckets.'],
      nb: ['Fra ti innsendte tider vises også en typisk tid', 'Vi utelater de raskeste og de langsomste 30 % (avrundet ned på hver side) og tar gjennomsnittet av resten', 'Vi runder av til fem minutter til vi har tretti tider', 'Deretter runder vi av til hele minutter under 20 minutter og ellers til fem minutter', 'Anslaget oppdateres først når det har kommet ti nye tider', 'Enkelttider blir på tjeneren', 'Ingen plassering vises', 'Den private administrasjonssiden viser antall tider for hver kalenderluke og, fra ti tider, medianen fra intervallene på 15 sekunder.'],
      es: ['A partir de diez se muestra también un tiempo típico', 'Excluimos el 30 % más rápido y el 30 % más lento (redondeando hacia abajo en cada extremo) y calculamos la media del resto', 'Redondeamos a cinco minutos hasta recibir treinta tiempos', 'Después redondeamos al minuto para tiempos inferiores a 20 minutos y a cinco minutos para los demás', 'La estimación solo se actualiza cada diez envíos más', 'Los tiempos individuales se quedan en el servidor', 'No se muestra la posición de nadie', 'La página privada de administración muestra el total por casilla de adviento y, a partir de diez tiempos, la mediana de los intervalos de 15 segundos.'],
      de: ['Ab zehn Zeiten erscheint auch eine typische Zeit', 'Wir lassen die schnellsten und langsamsten 30 % weg (auf beiden Seiten abgerundet) und bilden den Durchschnitt der übrigen Zeiten', 'Bis dreißig Zeiten vorliegen, runden wir auf fünf Minuten', 'Danach runden wir Zeiten unter 20 Minuten auf ganze Minuten und alle anderen auf fünf Minuten', 'Der Schätzwert wird erst nach zehn weiteren Einsendungen aktualisiert', 'Einzelne Zeiten bleiben auf dem Server', 'Es gibt keine Platzierung', 'Die private Verwaltungsseite zeigt für jedes Adventstürchen die Anzahl und ab zehn Zeiten den Median aus den 15-Sekunden-Intervallen.'],
      fr: ['Dès dix envois, il affiche aussi un temps habituel', 'Nous écartons les 30 % les plus rapides et les 30 % les plus lents (arrondis à l’entier inférieur de chaque côté) et calculons la moyenne des autres temps', 'Nous arrondissons à cinq minutes jusqu’à trente envois', 'Ensuite, nous arrondissons à la minute en dessous de 20 minutes et à cinq minutes au-delà', 'Cette estimation ne change qu’après dix envois supplémentaires', 'Les temps individuels restent sur le serveur', 'Aucun classement personnel ne s’affiche', 'La page privée d’administration indique le nombre d’envois par porte de l’Avent et, dès dix envois, la médiane des intervalles de 15 secondes.']
    };
    for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
      const page = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      for (const phrase of says[lang]) expect(page, `${lang}: ${phrase}`).toContain(phrase);
      const label = lang === 'en' ? 'Send my time' : tables[lang]['Send my time'];
      const quoted = { en: `“${label}”`, nb: `«${label}»`, es: `«${label}»`, de: `„${label}“`, fr: `«\u202f${label}\u202f»` }[lang];
      // the button by its name, on the daily's paragraph and the door's
      expect(page.split(quoted).length - 1, lang).toBe(2);
      expect(page).not.toMatch(/and compare|og sammenlign|y comparar|und vergleichen|et comparer/);
      // not the wider claim the owner's private page would make untrue
      expect(page).not.toMatch(/nobody, you included, is shown|ingen, heller ikke du, får se|a nadie, tampoco a ti|Niemandem, auch dir nicht|personne, vous compris, ne voit/);
    }
  });
});
