/**
 * sudokUI's app from Google Play (src/content/googlePlay.ts): the marker
 * its start address carries, read once as the page starts and taken out
 * of the address, the rest of it as it was (src/state/dailyStats.ts,
 * takePlayMarker); kept in memory only, so a page opened again without it
 * plays as before; and said on every line the page sends, play and share
 * alike (src/state/telemetry.ts). The addresses the service worker answers
 * with the app take it, whatever else they carry.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PLAY_MARKER, PLAY_PACKAGE, PLAY_START, hasPlayMarker, withoutPlayMarker } from '../src/content/googlePlay';
import { APP_NAVIGATION } from '../src/content/home';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

describe('the marker of the app from Google Play', () => {
  it('is one fixed parameter of the start address, the same for every phone', () => {
    expect(PLAY_PACKAGE).toBe('app.sudokui');
    expect(PLAY_MARKER).toBe('from=play');
    expect(PLAY_START).toBe('/?from=play');
    expect(hasPlayMarker(new URL(PLAY_START, 'https://sudokui.app').search)).toBe(true);
  });

  it('comes out of a query, every other parameter exactly as written and in its order', () => {
    const cases: [string, string | null][] = [
      ['?from=play', ''],
      ['from=play', ''],
      ['?from=play&from=play', ''],
      ['?b=hard&from=play&s=1420', '?b=hard&s=1420'],
      ['?from=play&vs=552', '?vs=552'],
      ['?utm_source=reddit&from=play', '?utm_source=reddit'],
      // written as it was, not as URLSearchParams would write it again
      ['?t=x-wing,xy-chain&q=a%20b+c&from=play', '?t=x-wing,xy-chain&q=a%20b+c'],
      // no marker: the address need not change
      ['', null],
      ['?', null],
      ['?b=hard', null],
      ['?from=Play', null],
      ['?from=playful', null],
      ['?from=play2', null],
      ['?xfrom=play', null],
      ['?q=from=play', null],
      ['?from%3Dplay', null]
    ];
    for (const [search, rest] of cases) {
      expect(withoutPlayMarker(search), search).toBe(rest);
      expect(hasPlayMarker(search), search).toBe(rest !== null);
    }
  });

  it('rides on any address the service worker answers with the app, offline too', () => {
    for (const path of [PLAY_START, '/nb/?from=play', '/es/?from=play', `/p/${EASY}?b=easy&from=play`, '/daily/2026-12-08?from=play', '/nb/advent/2026/8?from=play&vs=300'])
      expect(APP_NAVIGATION.test(path), path).toBe(true);
  });
});

// ---- a page, in a browser that stands in for the phone's ----------------------------

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const media = (matches: boolean) => ({ matches, media: '', addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });

/**
 * The page's window as the modules read it: its address, its history entry
 * (with the state a reload left in it) and whether display-mode: standalone
 * matches; what the page wrote to the address is in `replaced`
 */
function openPage(href: string, standalone = false) {
  const at = new URL(href);
  const location = { pathname: at.pathname, search: at.search, hash: at.hash };
  const replaced: { state: unknown; url?: string }[] = [];
  const history = {
    state: { sudokuiReload: { again: true } } as unknown,
    replaceState(state: unknown, _title: string, url?: string) {
      replaced.push({ state, url });
      history.state = state;
      if (url === undefined) return;
      const next = new URL(url, `${at.origin}${location.pathname}${location.search}`);
      Object.assign(location, { pathname: next.pathname, search: next.search, hash: next.hash });
    }
  };
  (globalThis as any).window = {
    location,
    history,
    matchMedia: (query: string) => media(standalone && query.includes('display-mode: standalone')),
    addEventListener() {},
    removeEventListener() {}
  };
  return { location, history, replaced };
}

/** the modules as a page that has just loaded has them: nothing kept from another page */
const fresh = async () => {
  vi.resetModules();
  return import('../src/state/dailyStats');
};

const originalFetch = globalThis.fetch;
const originalNavigator = globalThis.navigator;

beforeEach(() => {
  storage.clear();
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-GB', onLine: true }, configurable: true });
});
afterEach(() => {
  delete (globalThis as any).window;
  globalThis.fetch = originalFetch;
  Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true });
});

describe('a page the app from Google Play opens', () => {
  it('reads the marker once, keeps it in memory, and takes it out of the address, the path, the rest of the query, the hash and the history state as they were', async () => {
    const page = openPage(`https://sudokui.app/nb/?b=hard&from=play&vs=90#p=${EASY}`);
    const before = page.history.state;
    const { takePlayMarker, playedFrom } = await fresh();
    // not before it is read: the page starts as any page does
    expect(playedFrom()).toBe('tab');
    takePlayMarker();
    expect(page.replaced).toEqual([{ state: before, url: `/nb/?b=hard&vs=90#p=${EASY}` }]);
    // the very state object: a reload's mark is still there for src/ui/links.ts to read
    expect(page.history.state).toBe(before);
    expect(page.location).toEqual({ pathname: '/nb/', search: '?b=hard&vs=90', hash: `#p=${EASY}` });
    expect(playedFrom()).toBe('play');
    // read once: the address no longer has it, and nothing is written again
    takePlayMarker();
    expect(page.replaced).toHaveLength(1);
    expect(playedFrom()).toBe('play');
    // nothing on the device
    expect([...storage.entries()].filter(([, v]) => /play/.test(v))).toEqual([]);
  });

  it('leaves the start address as the bare home page, and an app window that matches standalone still says play', async () => {
    const page = openPage('https://sudokui.app/?from=play', true);
    const { takePlayMarker, playedFrom } = await fresh();
    expect(playedFrom()).toBe('pwa');
    takePlayMarker();
    expect(page.replaced.map((r) => r.url)).toEqual(['/']);
    expect(page.location).toEqual({ pathname: '/', search: '', hash: '' });
    expect(playedFrom()).toBe('play');
  });

  it('leaves an address with no marker alone, and a page opened again without it plays as before: installed, or a tab', async () => {
    for (const [href, standalone, from] of [
      ['https://sudokui.app/', true, 'pwa'],
      [`https://sudokui.app/p/${EASY}?b=easy`, false, 'tab'],
      ['https://sudokui.app/?from=playful', false, 'tab'],
      ['https://sudokui.app/daily/2026-12-08#from=play', false, 'tab']
    ] as const) {
      const page = openPage(href, standalone);
      const { takePlayMarker, playedFrom } = await fresh();
      takePlayMarker();
      expect(page.replaced, href).toEqual([]);
      expect(playedFrom(), href).toBe(from);
    }
  });

  it('says play on every line it sends, start, solve and share, and standalone false', async () => {
    openPage('https://sudokui.app/?from=play', true);
    const { takePlayMarker } = await fresh();
    takePlayMarker();
    const bodies: unknown[] = [];
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      bodies.push(...JSON.parse(String(init?.body)));
      return new Response(null, { status: 204 });
    }) as typeof fetch;
    const { useTelemetry } = await import('../src/state/telemetry');
    const t = useTelemetry.getState();
    t.track('started', 'Hard', 0, 'new');
    t.track('completed', 'Hard', 552, 'new', undefined, false);
    t.shared('puzzle', 'sheet', 'Hard');
    await useTelemetry.getState().flush();
    expect(bodies).toEqual([
      { event: 'started', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'play', kind: 'new', lang: 'en' },
      { event: 'completed', band: 'Hard', bucket: 36, standalone: false, version: expect.any(String), source: 'play', kind: 'new', lang: 'en', assisted: false },
      { event: 'shared', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'play', what: 'puzzle', via: 'sheet' }
    ]);
    // and the Worker takes each of them as it is (worker/telemetry.ts, SOURCES)
    const { checkBatch } = await import('../worker/telemetry');
    expect(checkBatch(bodies)?.map((e) => e.source)).toEqual(['play', 'play', 'play']);
  });
});
