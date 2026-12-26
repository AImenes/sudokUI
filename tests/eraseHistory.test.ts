/**
 * Erase play history (src/state/eraseHistory.ts): everything the app keeps
 * of play goes, the player's own rating and what copies brought in with
 * it, and the settings, the generator's puzzles and the name of the page
 * that plays stay. The page then starts anew and writes nothing on its
 * way. Another open page hears of it and does the same; where a tab of an
 * older build erased, which knows neither the rating's save nor the
 * history's, it takes those two away as well.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
let blocked = false;
const browserStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (blocked) throw new DOMException('full', 'QuotaExceededError');
    storage.set(k, v);
  },
  removeItem: (k: string) => void storage.delete(k)
};
// This fixture opens a single writable page without taking a Web Lock.
// Node 24 exposes navigator.locks, which would leave the page waiting.
// The multi-tab lock protocol is exercised separately in play.test.ts.
vi.stubGlobal('navigator', { language: 'en-US' });
(globalThis as any).localStorage = browserStorage;
(globalThis as any).fetch = async () => new Response('{}', { status: 200 });

let reloads = 0;
let entry: { state: unknown; url: string } | null = null;
(globalThis as any).window = {
  addEventListener: () => {},
  removeEventListener: () => {},
  location: { search: '', pathname: '/p/x', hash: '', reload: () => void reloads++ },
  history: { state: null, replaceState: (state: unknown, _: string, url: string) => void (entry = { state, url }) }
};

/** what one player's browser holds: the play's own, and the rest */
const PLAY = [
  'sudokui-game-v1',
  'sudokui-stats-v1',
  'sudokui-daily-v1',
  'sudokui-daily-help-v1',
  'sudokui-rating-v1',
  'sudokui-history-v1',
  'sudokui-telemetry-v1',
  'sudokui-logo-v1-Easy',
  'sudokui-logo-v1-Extreme'
];
const REST = ['sudokui-settings-v1', 'sudokui-play', 'sudokui-pools-v15', 'another app’s'];
const SAVE = JSON.stringify({ state: {}, version: 1 });

/** a page of the app, just started */
async function page() {
  vi.resetModules();
  storage.clear();
  const app = {
    ...(await import('../src/state/eraseHistory')),
    ...(await import('../src/state/ratingHistory')),
    ...(await import('../src/state/history')),
    ...(await import('../src/state/play')),
    ...(await import('../src/state/stats'))
  };
  for (const key of [...PLAY, ...REST]) storage.set(key, SAVE);
  return app;
}
type Page = Awaited<ReturnType<typeof page>>;

const LINE = { id: 'abcdefgh', puzzle: '0'.repeat(81), day: '2026-12-01', no: 1, alone: true };
/** whatever the page still does before it has reloaded: a late answer of the engine, a solve, a copy */
function carryOn({ useRatingHistory, useHistory, useStats, countHere }: Page) {
  useRatingHistory.setState({ lines: [LINE], title: 4 });
  useHistory.setState({ days: ['2026-12-01'] });
  useStats.setState({ dailyDays: ['2026-12-01'] });
  countHere();
}

beforeEach(() => {
  blocked = false;
  reloads = 0;
  entry = null;
});

describe('Erase play history', () => {
  it('takes everything of the play, the rating and the history among it, and leaves the rest', async () => {
    const app = await page();
    expect(app.eraseHistory()).toBe(true);
    expect([...storage.keys()].sort()).toEqual([...REST].sort());
    // every save of the play, also one added later
    for (const key of app.SAVES) expect(PLAY).toContain(key);
  });

  it('then starts the page anew, at the home address, and nothing is written on the way', async () => {
    const app = await page();
    app.eraseHistory();
    expect(reloads).toBe(1);
    expect(entry).toEqual({ state: {}, url: '/' });
    carryOn(app);
    expect([...storage.keys()].sort()).toEqual([...REST].sort());
  });

  it('is not for a page that does not hold the play', async () => {
    const app = await page();
    app.play.role = 'view';
    expect(app.eraseHistory()).toBe(false);
    expect(storage.size).toBe(PLAY.length + REST.length);
    expect(reloads).toBe(0);
  });

  it('says so when the browser gives no way to the storage, and has removed nothing', async () => {
    const app = await page();
    blocked = true;
    expect(app.eraseHistory()).toBe(false);
    expect(storage.size).toBe(PLAY.length + REST.length);
    expect(reloads).toBe(0);
  });
});

describe('erased in another tab', () => {
  /** the signal's going, as the browser tells it to every other tab */
  const told = (more: object = {}) => ({ key: 'sudokui-erase-history', newValue: null, storageArea: browserStorage, ...more }) as unknown as StorageEvent;

  it('of an older build, which left the rating, the history and the help of the dailies: those go too, and the page starts anew', async () => {
    const app = await page();
    for (const key of ['sudokui-game-v1', 'sudokui-stats-v1', 'sudokui-daily-v1']) storage.delete(key);
    app.historyErasedElsewhere(told());
    for (const key of ['sudokui-rating-v1', 'sudokui-history-v1', 'sudokui-daily-help-v1']) expect(storage.has(key), key).toBe(false);
    for (const key of REST) expect(storage.has(key), key).toBe(true);
    expect(reloads).toBe(1);
    // (it does not take the play from the tab that erased)
    expect(entry).toEqual({ state: { sudokuiReload: { again: true } }, url: '/' });
    carryOn(app);
    for (const key of ['sudokui-rating-v1', 'sudokui-history-v1', 'sudokui-stats-v1']) expect(storage.has(key), key).toBe(false);
  });

  it('that has begun a new history since: that one stays', async () => {
    const app = await page();
    app.historyErasedElsewhere(told());
    for (const key of ['sudokui-daily-v1', 'sudokui-rating-v1', 'sudokui-history-v1']) expect(storage.has(key), key).toBe(true);
    expect(reloads).toBe(1);
  });

  it('nothing else in the storage is taken for it', async () => {
    const app = await page();
    storage.delete('sudokui-daily-v1');
    for (const other of [told({ key: 'sudokui-game-v1' }), told({ newValue: '1' }), told({ storageArea: {} })]) app.historyErasedElsewhere(other);
    expect(storage.has('sudokui-rating-v1')).toBe(true);
    expect(reloads).toBe(0);
  });
});
