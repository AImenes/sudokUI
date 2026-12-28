/**
 * sudokUI's app from Google Play (src/content/googlePlay.ts): the marker
 * its start address carries, read once as the page starts and taken out
 * of the address, the rest of it as it was (src/state/dailyStats.ts,
 * takePlayMarker); kept in memory only, so a page opened again without it
 * plays as before; and said on every line the page sends, play and share
 * alike (src/state/telemetry.ts). A reload the app makes itself puts it
 * back first (putPlayMarkerBack), so the page that comes up says play too;
 * the only place it is ever kept on the device is a line that "Help count
 * plays" keeps while offline, which says play as the line sent live would.
 * The addresses the service worker answers with the app take it, whatever
 * else they carry.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PLAY_MARKER, PLAY_PACKAGE, PLAY_START, hasPlayMarker, withoutPlayMarker, withPlayMarker } from '../src/content/googlePlay';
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

  it('goes back on at the end of a query, every other parameter exactly as written, as the shell puts it on every address it opens', () => {
    // the same cases as LauncherActivity.queryWithPlayMarker, in android/ (a query there is without its ?)
    const cases: [string, string][] = [
      ['', '?from=play'],
      ['?', '?from=play'],
      ['?b=easy', '?b=easy&from=play'],
      ['?b=easy&vs=300', '?b=easy&vs=300&from=play'],
      ['?b=easy&', '?b=easy&from=play'],
      ['?q=a%20b+c&utm_source=chat', '?q=a%20b+c&utm_source=chat&from=play'],
      ['?from=Play', '?from=Play&from=play'],
      // one that has it is given back as it is
      ['?from=play', '?from=play'],
      ['from=play', '?from=play'],
      ['?b=easy&from=play&vs=300', '?b=easy&from=play&vs=300']
    ];
    for (const [search, back] of cases) {
      expect(withPlayMarker(search), search).toBe(back);
      expect(hasPlayMarker(back), search).toBe(true);
    }
    // and comes out again as it went in
    expect(withoutPlayMarker(withPlayMarker('?b=easy&s=1420'))).toBe('?b=easy&s=1420');
    expect(withoutPlayMarker(withPlayMarker(''))).toBe('');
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
      { event: 'started', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'play', kind: 'new', lang: 'en', shown: 'hodoku', personal: false },
      { event: 'completed', band: 'Hard', bucket: 36, standalone: false, version: expect.any(String), source: 'play', kind: 'new', lang: 'en', assisted: false },
      { event: 'shared', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'play', what: 'puzzle', via: 'sheet' }
    ]);
    // and the Worker takes each of them as it is (worker/telemetry.ts, SOURCES)
    const { checkBatch } = await import('../worker/telemetry');
    expect(checkBatch(bodies)?.map((e) => e.source)).toEqual(['play', 'play', 'play']);
  });
});

describe('a reload the app from Google Play makes itself', () => {
  it('puts the marker back at the end of the address first, the path, the rest of the query, the hash and the state as they are, and the page that comes up says play', async () => {
    const page = openPage('https://sudokui.app/?from=play');
    const { takePlayMarker, putPlayMarkerBack, playedFrom } = await fresh();
    takePlayMarker();
    // the app has moved on to a game's own address since it started
    page.history.replaceState({ sudokuiReload: { again: true } }, '', `/p/${EASY}?b=easy&s=1420#x`);
    const state = page.history.state;
    putPlayMarkerBack();
    expect(page.location).toEqual({ pathname: `/p/${EASY}`, search: '?b=easy&s=1420&from=play', hash: '#x' });
    expect(page.history.state).toBe(state);
    // twice is once: the marker is there already
    const writes = page.replaced.length;
    putPlayMarkerBack();
    expect(page.replaced).toHaveLength(writes);
    expect(playedFrom()).toBe('play');

    // the reload: a new page, the same address, nothing kept from the old one
    const again = openPage(`https://sudokui.app/p/${EASY}?b=easy&s=1420&from=play#x`);
    const next = await fresh();
    expect(next.playedFrom()).toBe('tab');
    next.takePlayMarker();
    expect(next.playedFrom()).toBe('play');
    expect(again.location).toEqual({ pathname: `/p/${EASY}`, search: '?b=easy&s=1420', hash: '#x' });
    expect([...storage.values()].join('\n')).not.toMatch(/play/);
  });

  it('leaves the address of a page opened another way alone', async () => {
    for (const [href, standalone] of [
      ['https://sudokui.app/', true],
      [`https://sudokui.app/p/${EASY}?b=easy`, false]
    ] as const) {
      const page = openPage(href, standalone);
      const { takePlayMarker, putPlayMarkerBack } = await fresh();
      takePlayMarker();
      putPlayMarkerBack();
      expect(page.replaced, href).toEqual([]);
    }
  });
});

describe('a page the app from Google Play opens, offline', () => {
  /** the switches as Settings sets them, in the modules this page has */
  const switches = async (countPlays: boolean) => {
    const { useSettings } = await import('../src/state/settings');
    useSettings.setState({ countPlays, dontCount: false });
  };

  it('keeps nothing for it with "Help count plays" off: the line is dropped', async () => {
    openPage('https://sudokui.app/?from=play');
    Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-GB', onLine: false }, configurable: true });
    const { takePlayMarker } = await fresh();
    takePlayMarker();
    await switches(false);
    const { useTelemetry } = await import('../src/state/telemetry');
    useTelemetry.getState().track('started', 'Hard', 0, 'new');
    expect([...storage.values()].filter((v) => /"source":"play"|from=play/.test(v))).toEqual([]);
  });

  it('with "Help count plays" on, the line it keeps to send later says play, as the line sent live would, and nothing else on the device does', async () => {
    openPage('https://sudokui.app/?from=play');
    Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-GB', onLine: false }, configurable: true });
    const { takePlayMarker } = await fresh();
    takePlayMarker();
    await switches(true);
    const { useTelemetry, STORAGE_KEY } = await import('../src/state/telemetry');
    useTelemetry.getState().track('started', 'Hard', 0, 'new');
    const kept = JSON.parse(storage.get(STORAGE_KEY) ?? 'null');
    expect(kept.queue).toEqual([
      { event: 'started', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'play', kind: 'new', lang: 'en', shown: 'hodoku', personal: false, optin: true, returning: false, offline: true }
    ]);
    // the kept line is the one place: no other key holds play, and no key holds the marker
    expect([...storage.entries()].filter(([, v]) => /"source":"play"/.test(v)).map(([k]) => k)).toEqual([STORAGE_KEY]);
    expect([...storage.values()].filter((v) => v.includes('from=play'))).toEqual([]);
    // and the switch turned off takes it with it
    const { useSettings } = await import('../src/state/settings');
    useSettings.getState().set({ countPlays: false });
    expect([...storage.values()].filter((v) => /"source":"play"/.test(v))).toEqual([]);
  });
});
