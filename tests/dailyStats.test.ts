/**
 * The daily's statistics on the device (src/state/dailyStats.ts): what the
 * store does with every answer the server can give, with a stand-in for
 * fetch, and the result that waits for the next open.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useDailyStats, DailyResult, migrateKept } from '../src/state/dailyStats';
import type { PublicStats } from '../src/content/dailies';

const result: DailyResult = { no: 7, grid: '1'.repeat(81), seconds: 552, hints: 0, unassisted: true };
/** what the server answers (worker/daily.ts): the count, and from ten a coarse median */
const stats = (count: number): PublicStats => ({ no: 7, count, median: count >= 10 ? 540 : null });

/** the next answers fetch gives, in order; a function throws as a network error */
let answers: (Response | (() => never))[] = [];
let calls: { url: string; init?: RequestInit }[] = [];
const originalFetch = globalThis.fetch;
const reset = () => useDailyStats.setState({ tokens: {}, submitted: {}, pending: {}, stats: {} });

beforeEach(() => {
  answers = [];
  calls = [];
  reset();
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    const next = answers.shift();
    if (!next) throw new Error('no answer prepared');
    if (typeof next === 'function') next();
    return next;
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const offline = () => {
  throw new Error('offline');
};

describe('the daily statistics store', () => {
  it('fetches a day’s statistics, and never lets a cached answer shrink them', async () => {
    answers = [json(stats(3))];
    expect(await useDailyStats.getState().fetchStats(7)).toEqual(stats(3));
    expect(calls[0].url).toBe('/api/daily/7/summary');
    // a minute-old answer from a cache, after the player's own result went in
    answers = [json(stats(2))];
    expect(await useDailyStats.getState().fetchStats(7)).toEqual(stats(3));
    answers = [json({ error: 'unavailable' }, 503)];
    expect(await useDailyStats.getState().fetchStats(7)).toBeNull();
    answers = [offline];
    expect(await useDailyStats.getState().fetchStats(7)).toBeNull();
    expect(useDailyStats.getState().stats[7]).toEqual(stats(3));
  });

  it('takes a count-only answer, and of any answer only the count and, from ten, the median made coarse', async () => {
    answers = [json({ no: 7, count: 3 })];
    expect(await useDailyStats.getState().fetchStats(7)).toEqual({ no: 7, count: 3, median: null });
    // a median below ten (a server before these rules) is not kept, nor a histogram
    answers = [json({ no: 7, count: 4, median: 552, histogram: [[36, 4]] })];
    expect(await useDailyStats.getState().fetchStats(7)).toEqual({ no: 7, count: 4, median: null });
    // below thirty to five minutes, from thirty to the minute
    answers = [json({ no: 8, count: 30, median: 552, histogram: [[36, 30]] })];
    expect(await useDailyStats.getState().fetchStats(8)).toEqual({ no: 8, count: 30, median: 540 });
    answers = [json({ no: 7, count: 12, median: 552, histogram: [[36, 12]] })];
    expect(await useDailyStats.getState().fetchStats(7)).toEqual({ no: 7, count: 12, median: 600 });
    expect(Object.keys(useDailyStats.getState().stats[7]).sort()).toEqual(['count', 'median', 'no']);
    // no answer at all, or one without a count: unavailable, the kept one stays
    for (const body of [{ error: 'gone' }, { count: 'many' }, { count: -1 }, null]) {
      answers = [json(body)];
      expect(await useDailyStats.getState().fetchStats(7)).toBeNull();
    }
    answers = [json({ error: 'gone' }, 410)];
    expect(await useDailyStats.getState().fetchStats(7)).toBeNull();
    expect(useDailyStats.getState().stats[7]).toEqual({ no: 7, count: 12, median: 600 });
    // a count-only answer to a send is a definite answer
    answers = [json({ ok: true, accepted: true, stats: { no: 7, count: 13 } })];
    expect(await useDailyStats.getState().submit(result)).toBe('accepted');
    expect(useDailyStats.getState().stats[7]).toEqual({ no: 7, count: 13, median: null });
    expect(useDailyStats.getState().pending).toEqual({});
  });

  it('sends a result with a token it keeps, and records what the server took', async () => {
    answers = [json({ ok: true, accepted: true, stats: stats(1) })];
    expect(await useDailyStats.getState().submit(result)).toBe('accepted');
    const sent = JSON.parse(String(calls[0].init?.body));
    expect(calls[0].url).toBe('/api/daily/7/send');
    expect(calls[0].init?.method).toBe('POST');
    expect(sent.token).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(sent).toMatchObject({ no: 7, seconds: 552, hints: 0, unassisted: true });
    // exactly what worker/daily.ts takes; where the app ran is not sent,
    // the server would not keep it
    expect(Object.keys(sent).sort()).toEqual(['grid', 'hints', 'no', 'seconds', 'token', 'unassisted']);
    expect(sent.grid).toBe('1'.repeat(81));
    const s = useDailyStats.getState();
    expect(s.submitted[7]).toBe(552);
    expect(s.stats[7]).toEqual(stats(1));
    expect(s.tokens[7]).toBe(sent.token);
    // the same day again, a different time: the same token, and the first time stays the one on record
    answers = [json({ ok: true, accepted: false, stats: stats(1) })];
    expect(await useDailyStats.getState().submit({ ...result, seconds: 600 })).toBe('repeat');
    expect(JSON.parse(String(calls[1].init?.body)).token).toBe(sent.token);
    expect(useDailyStats.getState().submitted[7]).toBe(552);
  });

  it('keeps a result the server could not take for the next open, and drops one it refused', async () => {
    answers = [offline];
    expect(await useDailyStats.getState().submit(result)).toBe('unavailable');
    expect(useDailyStats.getState().pending[7]).toEqual(result);
    answers = [json({ error: 'unavailable' }, 503)];
    expect(await useDailyStats.getState().submit(result)).toBe('unavailable');
    answers = [new Response('<html>', { status: 200 })];
    expect(await useDailyStats.getState().submit(result)).toBe('unavailable');
    expect(useDailyStats.getState().pending[7]).toEqual(result);
    // another day waits beside it
    answers = [json({ error: 'unavailable' }, 503)];
    await useDailyStats.getState().submit({ ...result, no: 8 });
    expect(Object.keys(useDailyStats.getState().pending).sort()).toEqual(['7', '8']);
    // the next open sends them both
    answers = [json({ ok: true, accepted: true, stats: stats(1) }), json({ ok: true, accepted: true, stats: { ...stats(1), no: 8 } })];
    await useDailyStats.getState().flushPending();
    expect(useDailyStats.getState().pending).toEqual({});
    expect(useDailyStats.getState().submitted).toEqual({ 7: 552, 8: 552 });
    // a refusal is final
    answers = [json({ error: 'too fast' }, 400)];
    expect(await useDailyStats.getState().submit({ ...result, no: 9 })).toBe('refused');
    expect(useDailyStats.getState().pending[9]).toBeUndefined();
    expect(useDailyStats.getState().submitted[9]).toBeUndefined();
  });

  it('gives up a server that never answers after ten seconds: the time waits to be sent later, and the win screen is not held', async () => {
    vi.useFakeTimers();
    try {
      // a request that ends only when it is given up, as a browser's does
      globalThis.fetch = ((url: string | URL | Request, init?: RequestInit) => {
        calls.push({ url: String(url), init });
        return new Promise<Response>((_, fail) => init!.signal!.addEventListener('abort', () => fail(new DOMException('given up', 'AbortError'))));
      }) as typeof fetch;
      const sending = useDailyStats.getState().submit(result);
      const asking = useDailyStats.getState().fetchStats(7);
      await vi.advanceTimersByTimeAsync(9_900);
      expect(useDailyStats.getState().inFlight[7]).toBe(true);
      await vi.advanceTimersByTimeAsync(200);
      expect(await sending).toBe('unavailable');
      expect(await asking).toBeNull();
      expect(useDailyStats.getState().inFlight[7]).toBeUndefined();
      expect(useDailyStats.getState().pending[7]).toEqual(result);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps a result as sent later until its answer comes, so a page that cannot write what came of it leaves it for the page that plays next, which sends it once more with the same token', async () => {
    let answer: (r: Response) => void = () => {};
    globalThis.fetch = ((url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Promise<Response>((done) => (answer = done));
    }) as typeof fetch;
    const sending = useDailyStats.getState().submit(result);
    // on its way: kept, and not sent a second time by this page meanwhile
    expect(useDailyStats.getState().pending[7]).toEqual(result);
    expect(useDailyStats.getState().inFlight[7]).toBe(true);
    await useDailyStats.getState().flushPending();
    expect(calls).toHaveLength(1);
    // what was kept as it went (the save another tab reads once it takes the play)
    const kept = JSON.parse(JSON.stringify({ tokens: useDailyStats.getState().tokens, pending: useDailyStats.getState().pending }));
    answer(json({ ok: true, accepted: true, stats: stats(1) }));
    expect(await sending).toBe('accepted');
    expect(useDailyStats.getState().pending).toEqual({});
    // the next page plays from what was kept: it sends the same result with the same token, and the server's answer is the repeat
    reset();
    useDailyStats.setState({ ...kept, inFlight: {} });
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return json({ ok: true, accepted: false, stats: stats(1) });
    }) as typeof fetch;
    await useDailyStats.getState().flushPending();
    expect(calls).toHaveLength(2);
    expect(JSON.parse(String(calls[1].init?.body)).token).toBe(JSON.parse(String(calls[0].init?.body)).token);
    expect(useDailyStats.getState().submitted[7]).toBe(552);
    expect(useDailyStats.getState().pending).toEqual({});
  });

  it('sends a result an older build kept without where the app ran', async () => {
    // kept by a build from before 21 October 2026, which sent source too
    useDailyStats.setState({ pending: { 7: { ...result, source: 'tab' } as DailyResult } });
    answers = [json({ ok: true, accepted: true, stats: stats(1) })];
    await useDailyStats.getState().flushPending();
    const sent = JSON.parse(String(calls[0].init?.body));
    expect(sent).toMatchObject({ no: 7, seconds: 552, hints: 0, unassisted: true, grid: '1'.repeat(81) });
    expect(Object.keys(sent).sort()).toEqual(['grid', 'hints', 'no', 'seconds', 'token', 'unassisted']);
  });

  it('drops the statistics kept from before only unassisted solves counted, and keeps the rest', () => {
    const kept = {
      tokens: { 3: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
      submitted: { 3: 590 },
      pending: { 4: { ...result, no: 4 } },
      // the old answer's count included an assisted time
      stats: { 3: { no: 3, count: 1, unassisted: 0, median: 593, histogram: [[39, 1]] } }
    };
    const { stats: _s, ...rest } = kept;
    expect(migrateKept(kept, 0)).toEqual(rest);
    // version 1 kept the day's histogram and an exact median: they go too, the rest stays
    const one = { ...kept, stats: { 3: { no: 3, count: 4, median: 593, histogram: [[39, 4]] } } };
    expect(migrateKept(one, 1)).toEqual(rest);
    // version 2 keeps its numbers under summaries, never under stats, which a build before reads
    const current = { ...rest, summaries: { 3: { ...stats(1), no: 3 } } };
    expect(migrateKept(current, 2)).toEqual(current);
  });

  it('does not send while offline, and waits for the next open instead', async () => {
    const nav = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
    try {
      expect(await useDailyStats.getState().submit(result)).toBe('offline');
      expect(calls).toHaveLength(0);
      expect(useDailyStats.getState().pending[7]).toEqual(result);
    } finally {
      Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
    }
  });
});
