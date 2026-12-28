/**
 * Nothing waits forever and nothing goes blank: a worker that dies settles
 * every request waiting on it and is replaced; a lazily loaded file that
 * cannot be fetched leaves the generator without seeds rather than the
 * player without a game, and the guide closed rather than the app crashed;
 * Reload reloads, with a new service worker waiting or without one; the
 * pages kept for offline use exist; the app's health signals drive the
 * update bar.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';

const store = new Map<string, string>();
/** the browser has no room for anything more */
let full = false;
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (full) throw new DOMException('full', 'QuotaExceededError');
    store.set(k, v);
  },
  removeItem: (k: string) => void store.delete(k)
};

/** a Worker that never answers, and can be made to die */
class FakeWorker extends EventTarget {
  static made: FakeWorker[] = [];
  posted: unknown[] = [];
  terminated = false;
  constructor() {
    super();
    FakeWorker.made.push(this);
  }
  postMessage(m: unknown) {
    this.posted.push(m);
  }
  terminate() {
    this.terminated = true;
  }
  die() {
    this.dispatchEvent(new Event('error'));
  }
}
(globalThis as any).Worker = FakeWorker;

const { requestPuzzle, justifyMove } = await import('../src/state/pools');
const { parseGrid } = await import('../src/engine/board');

describe('a worker that dies', () => {
  it('settles the requests waiting on it, and the next request gets a fresh worker', async () => {
    const a = requestPuzzle({ kind: 'level', level: 'Easy' }, { urgent: true });
    const b = requestPuzzle({ kind: 'tech', tech: 'X_WING' }, { urgent: true });
    const j = justifyMove(parseGrid('.'.repeat(81))!, { cell: 0, digit: 1, placed: true });
    expect(FakeWorker.made).toHaveLength(2); // the urgent one and the background one
    const [urgent, background] = FakeWorker.made;
    expect(urgent.posted).toHaveLength(2);
    urgent.die();
    expect(await a.promise).toBeNull();
    expect(await b.promise).toBeNull();
    expect(urgent.terminated).toBe(true);
    // the background worker is untouched; the justify request still waits on it
    expect(background.terminated).toBe(false);
    background.die();
    expect(await j).toBeNull();
    // the next request spawns anew
    requestPuzzle({ kind: 'level', level: 'Easy' }, { urgent: true });
    expect(FakeWorker.made).toHaveLength(3);
    expect(FakeWorker.made[2]).not.toBe(urgent);
  });

  it('a cancel after the death is harmless', async () => {
    const a = requestPuzzle({ kind: 'level', level: 'Easy' }, { urgent: true });
    // the urgent worker spawned at the end of the test above serves this one
    FakeWorker.made.at(-1)!.die();
    expect(await a.promise).toBeNull();
    expect(() => a.handle.cancel()).not.toThrow();
  });
});

describe('a rating', () => {
  it('has a worker of its own, so New game never queues behind a preview', async () => {
    const { previewOff } = await import('../src/state/pools');
    const kinds = (w: FakeWorker) => w.posted.map((m) => (m as { kind: string }).kind);
    const preview = previewOff('.'.repeat(81));
    const game = requestPuzzle({ kind: 'level', level: 'Easy' }, { urgent: true });
    const j = justifyMove(parseGrid('.'.repeat(81))!, { cell: 0, digit: 1, placed: true });
    const rater = FakeWorker.made.filter((w) => kinds(w).includes('preview'));
    expect(rater).toHaveLength(1);
    // the rating worker rates, and nothing else is posted to it
    expect(kinds(rater[0])).toEqual(['preview']);
    const urgent = FakeWorker.made.find((w) => kinds(w).includes('level') && !w.terminated)!;
    const background = FakeWorker.made.find((w) => kinds(w).includes('justify') && !w.terminated)!;
    expect(new Set([rater[0], urgent, background]).size).toBe(3);
    expect(kinds(urgent)).not.toContain('preview');
    expect(kinds(background)).not.toContain('preview');
    // a second rating goes to the same worker, not a fresh one
    void previewOff('1'.repeat(81));
    expect(kinds(rater[0])).toEqual(['preview', 'preview']);
    // and it dies alone: the waiting rating is settled with no answer, the others wait on
    rater[0].die();
    expect(await preview).toBeUndefined();
    expect(urgent.terminated).toBe(false);
    expect(background.terminated).toBe(false);
    game.handle.cancel();
    void j;
  });
});

describe('practice feedback', () => {
  it('answers successive finds while a pool top-up is still busy, and recovers independently', async () => {
    const grid = parseGrid('.'.repeat(81))!;
    const topUp = requestPuzzle({ kind: 'tech', tech: 'HIDDEN_SINGLE' });
    const proof = { budget: { steps: 60, ms: 4000 }, fromStart: 'HIDDEN_SINGLE' as const };
    const ask = (cell: number) => justifyMove(grid, { cell, digit: 1, placed: true }, proof);
    const count = FakeWorker.made.length;
    const first = ask(0);
    const second = ask(1);
    expect(FakeWorker.made).toHaveLength(count + 1);
    const worker = FakeWorker.made[count];
    expect(worker.posted).toHaveLength(2);
    expect(worker.posted[0]).toMatchObject({ kind: 'justify', ...proof });
    const { id } = worker.posted[0] as { id: number };
    worker.dispatchEvent(new MessageEvent('message', {
      data: { id, type: 'justified', tech: proof.fromStart, direct: true, steps: 1 }
    }));
    expect((await first)?.tech).toBe(proof.fromStart);
    worker.die();
    expect(await second).toBeNull();
    const next = ask(2);
    expect(FakeWorker.made).toHaveLength(count + 2);
    FakeWorker.made[count + 1].die();
    expect(await next).toBeNull();
    topUp.handle.cancel();
    expect(await topUp.promise).toBeNull();
  });
});

describe('files that cannot be fetched', () => {
  it('seeds: none, so the generator searches instead', async () => {
    vi.doMock('../src/content/seeds.json', () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    const { seedPuzzles } = await import('../src/content/seeds');
    expect(await seedPuzzles('Nightmare')).toEqual([]);
    vi.doUnmock('../src/content/seeds.json');
  });

  it('practice puzzles: none, so the generator searches instead', async () => {
    vi.doMock('../src/content/practicePuzzles.json', () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    const { practiceSeeds } = await import('../src/content/practicePuzzles');
    expect(await practiceSeeds('AIC')).toEqual([]);
    vi.doUnmock('../src/content/practicePuzzles.json');
  });
});

const { partOrStandIn } = await import('../src/ui/lazyPart');
const { reloadIntoLatest } = await import('../src/state/appStatus');

describe('a part of the app whose file cannot be fetched', () => {
  const Part = () => null;
  const StandIn = () => null;

  it('is the part when its file comes', async () => {
    expect(await partOrStandIn(() => Promise.resolve(Part), StandIn)()).toEqual({ default: Part });
  });

  it("is the stand-in when Vite's preload error resolved the import to nothing", async () => {
    expect(await partOrStandIn(() => Promise.resolve(undefined), StandIn)()).toEqual({ default: StandIn });
  });

  it('is the stand-in when the import fails outright, so React.lazy never throws to the crash panel', async () => {
    const load = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
    expect(await partOrStandIn(load, StandIn)()).toEqual({ default: StandIn });
  });
});

describe('Reload', () => {
  /** a service worker that can be moved through its states */
  class FakeSW extends EventTarget {
    state = 'installed';
    become(state: string) {
      this.state = state;
      this.dispatchEvent(new Event('statechange'));
    }
  }

  /** a page with this service worker API (none: undefined), which records what happens */
  function page(serviceWorker?: object) {
    const done: string[] = [];
    vi.stubGlobal('window', { location: { reload: () => done.push('reload') } });
    vi.stubGlobal('navigator', serviceWorker ? { serviceWorker } : {});
    const skipWaiting = async () => void done.push('skip waiting');
    const save = () => void done.push('save');
    return { done, skipWaiting, save };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('with no service worker (an in-app browser), saves the game and reloads at once', async () => {
    const p = page();
    await reloadIntoLatest(p.skipWaiting, p.save);
    expect(p.done).toEqual(['save', 'reload']);
  });

  it('with no worker waiting (a file failed in a first visit, or another tab took the update), reloads at once', async () => {
    const p = page({ controller: null, getRegistration: async () => ({ waiting: null, active: new FakeSW() }) });
    await reloadIntoLatest(p.skipWaiting, p.save);
    expect(p.done).toEqual(['save', 'reload']);
    const q = page({ controller: {}, getRegistration: async () => undefined });
    await reloadIntoLatest(q.skipWaiting, q.save);
    expect(q.done).toEqual(['save', 'reload']);
    const r = page({ controller: {}, getRegistration: () => Promise.reject(new Error('blocked')) });
    await reloadIntoLatest(r.skipWaiting, r.save);
    expect(r.done).toEqual(['save', 'reload']);
  });

  it('with a worker waiting on a page the old one controls, asks it to take over (the plugin reloads), and reloads anyway if it never does', async () => {
    vi.useFakeTimers();
    const waiting = new FakeSW();
    const p = page({ controller: {}, getRegistration: async () => ({ waiting }) });
    await reloadIntoLatest(p.skipWaiting, p.save, 3000);
    expect(p.done).toEqual(['save', 'skip waiting']);
    waiting.become('activated');
    expect(p.done).toEqual(['save', 'skip waiting']);
    vi.advanceTimersByTime(3000);
    expect(p.done).toEqual(['save', 'skip waiting', 'reload']);
  });

  it('with a worker waiting on a page no worker controls, reloads once it has taken over', async () => {
    const waiting = new FakeSW();
    const p = page({ controller: null, getRegistration: async () => ({ waiting }) });
    await reloadIntoLatest(p.skipWaiting, p.save, 60_000);
    expect(p.done).toEqual(['save', 'skip waiting']);
    waiting.become('activating');
    expect(p.done).toEqual(['save', 'skip waiting']);
    waiting.become('activated');
    expect(p.done).toEqual(['save', 'skip waiting', 'reload']);
  });

  it('reloads even when the game cannot be written', async () => {
    const p = page();
    await reloadIntoLatest(p.skipWaiting, () => {
      throw new Error('quota');
    });
    expect(p.done).toEqual(['reload']);
  });
});

describe('the pages kept for offline use', () => {
  it('are pages the build writes, so the service worker can install them', async () => {
    const { OFFLINE_PAGES } = await import('../src/content/staticRoutes');
    const { buildLearnPages } = await import('../src/content/learnPages');
    const urls = new Set(buildLearnPages().map((p) => p.url));
    expect(OFFLINE_PAGES).toEqual(['/privacy/', '/nb/privacy/', '/es/privacy/', '/de/privacy/', '/fr/privacy/']);
    for (const url of OFFLINE_PAGES) expect(urls.has(url), url).toBe(true);
  });
});

describe('a browser with no room left', () => {
  it('the game goes on, on this page: every digit, Undo, Hint and Check, and the win is a win', async () => {
    const { useGame } = await import('../src/state/gameStore');
    const { useStats } = await import('../src/state/stats');
    const g = useGame.getState;
    g().startGame('..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..', 200, 'Easy');
    const stored = store.get('sudokui-game-v1');
    full = true;
    try {
      const { solution } = g().info!;
      g().requestHint();
      expect(g().hint).not.toBeNull();
      expect(g().assisted).toBe(true);
      g().dismissHint();
      g().check();
      for (let i = 0; i < 81; i++) if (!g().cells[i].value) {
        g().select([i], false);
        g().input(Number(solution[i]));
        if (g().won) break;
        g().undo();
        expect(g().cells[i].value).toBe(0);
        g().redo();
      }
      expect(g()).toMatchObject({ won: true, solved: true, solvedAssisted: true });
      expect(useStats.getState().bands.Easy?.solves).toBe(1);
      // what was last written is still there
      expect(store.get('sudokui-game-v1')).toBe(stored);
      g().restart();
      expect(g()).toMatchObject({ won: false, solved: false, assisted: false });
    } finally {
      full = false;
    }
    // room again: the next move writes the whole game
    g().select([0], false);
    g().input(1);
    expect(store.get('sudokui-game-v1')).not.toBe(stored);
  });
});

describe('a browser with no room left, on a daily', () => {
  it('help is given at once, and noted for the day and for the player’s own rating', async () => {
    const { useGame } = await import('../src/state/gameStore');
    const { useSettings } = await import('../src/state/settings');
    const { useDailyStats } = await import('../src/state/dailyStats');
    const { useRatingHistory } = await import('../src/state/ratingHistory');
    const g = useGame.getState;
    const helps: [string, () => void][] = [
      ['a hint', () => g().requestHint()],
      ['Check', () => g().check()],
      ['Fill', () => g().fillCandidates()],
      ['Auto', () => g().toggleAutoCandidates()],
      ['Steps', () => g().viewSolution()]
    ];
    for (const [no, [name, help]] of helps.entries()) {
      useRatingHistory.setState({ notes: {} });
      useSettings.getState().set({ hideMarks: true });
      g().startGame('..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..', 200, 'Easy', null, '2026-12-24');
      useGame.setState((s) => ({ info: { ...s.info!, dailyNo: 900 + no } }));
      full = true;
      try {
        help();
        expect(g().assisted, name).toBe(true);
        expect(useDailyStats.getState().helped[900 + no], name).toBeTruthy();
        expect(Object.keys(useRatingHistory.getState().notes), name).toHaveLength(1);
        if (name === 'a hint') expect(g().hint).not.toBeNull();
        if (name === 'Fill') expect(g().cells.some((c) => c.corner || c.center)).toBe(true);
        if (name === 'Auto') expect(g().autoCandidates).toBe(true);
      } finally {
        full = false;
      }
    }
  });

  it('the win stands on this page, and its time is not said to go in later, nor sent: nothing could note that it went', async () => {
    const { useGame } = await import('../src/state/gameStore');
    const { useSettings } = await import('../src/state/settings');
    const { useDailyStats } = await import('../src/state/dailyStats');
    const g = useGame.getState;
    const send = vi.fn(async () => new Response('{}', { status: 503 }));
    vi.stubGlobal('fetch', send);
    useSettings.getState().set({ autoSendDaily: false });
    g().startGame('..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..', 200, 'Easy', null, '2026-12-24');
    const dailyNo = 920;
    useGame.setState((s) => ({ info: { ...s.info!, dailyNo } }));
    const { solution } = g().info!;
    full = true;
    try {
      // (a setting that is written as the win screen is drawn)
      expect(() => useSettings.getState().set({ countPlaysAsked: true })).not.toThrow();
      for (let i = 0; i < 81 && !g().won; i++) if (!g().cells[i].value) {
        g().select([i], false);
        g().input(Number(solution[i]));
      }
      expect(g().won).toBe(true);
      const { submit, ...daily } = useDailyStats.getState();
      expect(daily.played[dailyNo]).toMatchObject({ assisted: false });
      const result = { no: dailyNo, grid: solution, seconds: 600, hints: 0, unassisted: true };
      expect(await submit(result)).toBe('refused');
      expect(useDailyStats.getState()).toMatchObject({ pending: {}, inFlight: {} });
      expect(send).not.toHaveBeenCalled();
      full = false;
      // room again: it goes, and this one waits for the server
      expect(await submit(result)).toBe('unavailable');
      expect(send).toHaveBeenCalledTimes(1);
      // one that waits already is not dropped for want of room
      full = true;
      expect(await submit(result)).toBe('unavailable');
      expect(send).toHaveBeenCalledTimes(1);
      expect(Object.keys(useDailyStats.getState().pending)).toEqual([String(dailyNo)]);
    } finally {
      full = false;
      vi.unstubAllGlobals();
      useDailyStats.setState({ pending: {} });
    }
  });
});

describe('app status', () => {
  it('a chunk failure outranks a routine update, and dismiss clears both', async () => {
    const { useAppStatus } = await import('../src/state/appStatus');
    const s = useAppStatus.getState();
    s.setUpdateReady('update');
    expect(useAppStatus.getState()).toMatchObject({ updateReady: true, reason: 'update' });
    s.setUpdateReady('chunk');
    s.setUpdateReady('update');
    expect(useAppStatus.getState().reason).toBe('chunk');
    s.setOfflineReady();
    s.dismiss();
    expect(useAppStatus.getState()).toMatchObject({ updateReady: false, offlineReady: false });
    let reloaded = false;
    s.setReload(() => {
      reloaded = true;
    });
    useAppStatus.getState().reload();
    expect(reloaded).toBe(true);
  });

  it('the error screen says that the game is saved only where it is', async () => {
    const { useAppStatus } = await import('../src/state/appStatus');
    const { ErrorBoundary } = await import('../src/ui/ErrorBoundary');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const screen = new ErrorBoundary({ children: null });
    screen.state = { error: new Error('broken') };
    const words = () => renderToStaticMarkup(screen.render() as React.ReactElement);
    // (a test before filled the browser)
    useAppStatus.setState({ boardSave: null });
    expect(words()).toContain('Your game is saved on this device');
    // (the notice has been read, and nothing has been saved since)
    useAppStatus.setState({ boardSave: 'warned' });
    expect(words()).toContain('Could not save this game. Closing or reloading may lose your moves.');
    expect(words()).not.toContain('Your game is saved');
    useAppStatus.setState({ boardSave: null });
  });
});
