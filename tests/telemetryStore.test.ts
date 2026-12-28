/**
 * Counting plays on the device (src/state/telemetry.ts): the live lines
 * sent while online with nothing kept, an offline line dropped unless the
 * switch is on, the opted-in queue kept on the device, marked, sent in
 * batches on the next flush and forgotten the moment the switch goes off,
 * and the two ways a batch travels.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

const { useTelemetry, STORAGE_KEY, BATCH_MAX, BATCH_DELAY, TELEMETRY_API, deliver } = await import('../src/state/telemetry');
const { useSettings } = await import('../src/state/settings');
const { localDateKey } = await import('../src/content/dailies');
const { countRatingCheck } = await import('../src/ui/importRating');
const { checkEvent } = await import('../worker/telemetry');
const { playedFrom } = await import('../src/state/dailyStats');

/** the next answers fetch gives, in order; a function throws as a network error */
let answers: (Response | (() => never))[] = [];
let calls: { url: string; init?: RequestInit }[] = [];
const originalFetch = globalThis.fetch;
const originalNavigator = globalThis.navigator;
const ok = () => new Response(null, { status: 204 });
const sent = (i: number) => JSON.parse(String(calls[i].init?.body));

/** the browser as the store sees it; the language is what settings.ts reads at start */
const setNavigator = (value: object) =>
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-GB', ...value }, configurable: true });

beforeEach(() => {
  answers = [];
  calls = [];
  storage.clear();
  useSettings.setState({ countPlays: false, countPlaysAsked: false, dontCount: false });
  useTelemetry.setState({ queue: [], firstSeen: null, pending: [] });
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    const next = answers.shift();
    if (!next) throw new Error('no answer prepared');
    if (typeof next === 'function') next();
    return next;
  }) as typeof fetch;
  // a browser without a beacon and with a connection: the fetch path
  setNavigator({ onLine: true });
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  setNavigator(originalNavigator);
  vi.useRealTimers();
});

describe('the plays counted, by default', () => {
  it('sends a start and a solve while online, in one batch, with nothing kept on the device', async () => {
    const s = useTelemetry.getState();
    s.track('started', 'Hard', 0, 'new');
    s.track('completed', 'Hard', 552, 'new');
    expect(useTelemetry.getState().pending).toHaveLength(2);
    expect(calls).toHaveLength(0);
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(TELEMETRY_API);
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.keepalive).toBe(true);
    expect(sent(0)).toEqual([
      { event: 'started', shown: 'hodoku', personal: false, band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'tab', kind: 'new', lang: 'en' },
      { event: 'completed', band: 'Hard', bucket: 36, standalone: false, version: expect.any(String), source: 'tab', kind: 'new', lang: 'en' }
    ]);
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    // a live line is sent once, whatever comes of it
    answers = [new Response('', { status: 503 })];
    useTelemetry.getState().track('completed', 'Easy', 10, 'new');
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(2);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });

  it('waits a moment for company, then sends on its own', async () => {
    vi.useFakeTimers();
    answers = [ok()];
    useTelemetry.getState().track('started', 'Medium', 0, 'new');
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(BATCH_DELAY);
    expect(calls).toHaveLength(1);
    expect(sent(0)).toHaveLength(1);
  });

  it('drops a line while offline with the switch off, and keeps nothing', async () => {
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Hard', 552, 'new');
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(useTelemetry.getState().queue).toEqual([]);
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(0);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });
});

describe('the plays counted, with the switch on', () => {
  const today = localDateKey();

  it('keeps offline lines on the device, marked, and sends them on the next flush online', async () => {
    useSettings.setState({ countPlays: true });
    setNavigator({ onLine: false });
    const s = useTelemetry.getState();
    s.track('started', 'Hard', 0, 'new');
    s.track('completed', 'Hard', 700, 'new');
    const queue = useTelemetry.getState().queue;
    expect(queue).toHaveLength(2);
    expect(queue[1]).toEqual({ event: 'completed', band: 'Hard', bucket: 46, standalone: false, version: expect.any(String), source: 'tab', kind: 'new', lang: 'en', offline: true, optin: true, returning: false });
    expect(useTelemetry.getState().firstSeen).toBe(today);
    expect(JSON.parse(storage.get(STORAGE_KEY)!)).toEqual({ queue, firstSeen: today });
    // still offline: nothing goes
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(0);
    // the connection is back
    setNavigator({ onLine: true });
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(1);
    expect(sent(0)).toEqual(queue);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(JSON.parse(storage.get(STORAGE_KEY)!)).toEqual({ queue: [], firstSeen: today });
  });

  it('marks a live line as opted in, and as a return once a day has passed since the switch went on', async () => {
    useSettings.setState({ countPlays: true });
    useTelemetry.getState().track('started', 'Hard', 0, 'new');
    expect(useTelemetry.getState().pending[0]).toMatchObject({ optin: true, returning: false });
    expect(useTelemetry.getState().pending[0].offline).toBeUndefined();
    expect(useTelemetry.getState().firstSeen).toBe(today);
    useTelemetry.setState({ pending: [], firstSeen: '2026-01-01' });
    useTelemetry.getState().track('started', 'Hard', 0, 'new');
    expect(useTelemetry.getState().pending[0]).toMatchObject({ optin: true, returning: true });
  });

  it('keeps the queue when the server cannot take it, and sends it in batches', async () => {
    useSettings.setState({ countPlays: true });
    setNavigator({ onLine: false });
    for (let i = 0; i < BATCH_MAX + 5; i++) useTelemetry.getState().track('started', 'Easy', 0, 'new');
    expect(useTelemetry.getState().queue).toHaveLength(BATCH_MAX + 5);
    setNavigator({ onLine: true });
    answers = [new Response('', { status: 503 })];
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(1);
    expect(useTelemetry.getState().queue).toHaveLength(BATCH_MAX + 5);
    answers = [
      () => {
        throw new Error('offline again');
      }
    ];
    await useTelemetry.getState().flush();
    expect(useTelemetry.getState().queue).toHaveLength(BATCH_MAX + 5);
    answers = [ok(), ok()];
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(4);
    expect(sent(2)).toHaveLength(BATCH_MAX);
    expect(sent(3)).toHaveLength(5);
    expect(useTelemetry.getState().queue).toEqual([]);
  });

  it('forgets the queue and the date the moment the switch goes off', () => {
    useSettings.setState({ countPlays: true });
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Hard', 100, 'new');
    expect(storage.has(STORAGE_KEY)).toBe(true);
    useSettings.getState().set({ countPlays: false });
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(useTelemetry.getState().firstSeen).toBeNull();
    expect(storage.has(STORAGE_KEY)).toBe(false);
    // and off, an offline line is dropped again
    useTelemetry.getState().track('completed', 'Hard', 100, 'new');
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });

  it('reads what the device kept when the app opens with the switch on', async () => {
    const line = { event: 'completed', band: 'Hard', bucket: 4, standalone: true, version: '1.0.0', source: 'pwa', offline: true, optin: true, returning: true };
    storage.set(STORAGE_KEY, JSON.stringify({ queue: [line], firstSeen: '2026-10-01' }));
    storage.set('sudokui-settings-v1', JSON.stringify({ state: { countPlays: true }, version: 0 }));
    vi.resetModules();
    const fresh = await import('../src/state/telemetry');
    expect(fresh.useTelemetry.getState().queue).toEqual([line]);
    expect(fresh.useTelemetry.getState().firstSeen).toBe('2026-10-01');
    // with the switch off, what is there is not even read
    storage.set('sudokui-settings-v1', JSON.stringify({ state: { countPlays: false }, version: 0 }));
    vi.resetModules();
    const off = await import('../src/state/telemetry');
    expect(off.useTelemetry.getState().queue).toEqual([]);
    expect(off.useTelemetry.getState().firstSeen).toBeNull();
    vi.resetModules();
  });
});

describe('the transport', () => {
  const line = { event: 'started' as const, band: 'Hard' as const, bucket: 0, standalone: false, version: '1.0.0', source: 'tab' as const };

  it('is a beacon when the browser takes one, else a fetch with keepalive', async () => {
    const beacons: { url: string; body: Blob }[] = [];
    setNavigator({ onLine: true, sendBeacon: (url: string, body: Blob) => (beacons.push({ url, body }), true) });
    expect(await deliver([line])).toBe(true);
    expect(calls).toHaveLength(0);
    expect(beacons).toHaveLength(1);
    expect(beacons[0].url).toBe(TELEMETRY_API);
    expect(beacons[0].body.type).toBe('application/json');
    expect(JSON.parse(await beacons[0].body.text())).toEqual([line]);
    // the browser refuses the beacon (its queue is full): fetch instead
    setNavigator({ onLine: true, sendBeacon: () => false });
    answers = [ok()];
    expect(await deliver([line])).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].init?.keepalive).toBe(true);
    // the server refuses, or there is no server
    answers = [new Response('', { status: 400 })];
    expect(await deliver([line])).toBe(false);
    answers = [
      () => {
        throw new Error('offline');
      }
    ];
    expect(await deliver([line])).toBe(false);
  });
});

describe('the switch going off while a batch travels', () => {
  it('does not write the kept queue back when the send comes home', async () => {
    useSettings.getState().set({ countPlays: true });
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Hard', 100, 'new');
    expect(storage.has(STORAGE_KEY)).toBe(true);
    setNavigator({ onLine: true });
    // the send is held open until the test lets it go
    let release: (r: Response) => void = () => {};
    globalThis.fetch = ((url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Promise<Response>((resolve) => (release = resolve));
    }) as typeof fetch;
    const flushing = useTelemetry.getState().flush();
    await Promise.resolve();
    // the switch goes off here or in another window while the batch is out
    useSettings.getState().set({ countPlays: false });
    expect(storage.has(STORAGE_KEY)).toBe(false);
    release(ok());
    await flushing;
    expect(calls).toHaveLength(1);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    expect(useTelemetry.getState().queue).toEqual([]);
  });
});

describe('the switch turned on in another window', () => {
  it('picks up what that window kept, and adds to it rather than writing over it', () => {
    // the other window turned the opt-in on on an earlier day and kept an offline solve
    const line = { event: 'completed', band: 'Hard', bucket: 6, standalone: true, version: '1.0.0', source: 'pwa', optin: true, returning: false, offline: true };
    storage.set(STORAGE_KEY, JSON.stringify({ queue: [line], firstSeen: '2026-10-01' }));
    // this window learns of the switch (settings.ts follows the other window)
    useSettings.getState().set({ countPlays: true });
    expect(useTelemetry.getState().queue).toEqual([line]);
    expect(useTelemetry.getState().firstSeen).toBe('2026-10-01');
    // an offline line here goes after it, and says the device played before
    setNavigator({ onLine: false });
    useTelemetry.getState().track('started', 'Easy', 0, 'new');
    const kept = JSON.parse(storage.get(STORAGE_KEY)!);
    expect(kept.firstSeen).toBe('2026-10-01');
    expect(kept.queue).toHaveLength(2);
    expect(kept.queue[0]).toEqual(line);
    expect(kept.queue[1]).toMatchObject({ event: 'started', returning: localDateKey() > '2026-10-01' });
  });

  it('a page given the play adds to what the page that played before it kept since it read the queue, and sends that', async () => {
    useSettings.getState().set({ countPlays: true });
    // this page read the queue empty; the page that played kept a line since
    useTelemetry.setState({ queue: [], firstSeen: null });
    const line = { event: 'started', band: 'Easy', bucket: 0, standalone: false, version: '1.0.0', source: 'tab', optin: true, returning: false, offline: true };
    storage.set(STORAGE_KEY, JSON.stringify({ queue: [line], firstSeen: localDateKey() }));
    setNavigator({ onLine: false });
    useTelemetry.getState().track('started', 'Hard', 0, 'new');
    expect(JSON.parse(storage.get(STORAGE_KEY)!).queue).toHaveLength(2);
    // and a flush sends both, from what the device keeps
    useTelemetry.setState({ queue: [] });
    setNavigator({ onLine: true });
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(sent(0)).toHaveLength(2);
    expect(JSON.parse(storage.get(STORAGE_KEY)!).queue).toEqual([]);
  });
});

describe('leaving the device out', () => {
  it('sends nothing and keeps nothing, and takes the waiting line and the opt-in queue with it', async () => {
    vi.useFakeTimers();
    // an opted-in device with a line kept from an offline solve
    useSettings.getState().set({ countPlays: true });
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Hard', 100, 'new');
    expect(useTelemetry.getState().queue).toHaveLength(1);
    expect(storage.has(STORAGE_KEY)).toBe(true);
    // and a live line waiting for company
    setNavigator({ onLine: true });
    useTelemetry.getState().track('started', 'Hard', 0, 'new');
    expect(useTelemetry.getState().pending).toHaveLength(1);
    // the switch, as Settings turns it on
    useSettings.getState().set({ dontCount: true, countPlays: false });
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    // from now on nothing goes, live or kept
    useTelemetry.getState().track('started', 'Easy', 0, 'new');
    useTelemetry.getState().track('completed', 'Easy', 60, 'new');
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Easy', 60, 'new');
    setNavigator({ onLine: true });
    vi.advanceTimersByTime(BATCH_DELAY * 3);
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(0);
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    // the opt-in cannot be on at the same time
    useSettings.getState().set({ countPlays: true });
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Easy', 60, 'new');
    expect(useTelemetry.getState().queue).toEqual([]);
    // switched back, counting resumes
    useSettings.getState().set({ dontCount: false, countPlays: false });
    setNavigator({ onLine: true });
    answers = [ok()];
    useTelemetry.getState().track('started', 'Easy', 0, 'new');
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(1);
    expect(sent(0)).toEqual([expect.objectContaining({ event: 'started', band: 'Easy' })]);
  });
});

describe('a link shared', () => {
  it('sends one live line with what and how, in the batch with the plays, and keeps nothing', async () => {
    const s = useTelemetry.getState();
    s.track('completed', 'Hard', 552, 'new');
    s.shared('challenge', 'sheet', 'Hard');
    s.shared('position', 'copy', 'Medium');
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(1);
    expect(sent(0)).toEqual([
      expect.objectContaining({ event: 'completed' }),
      { event: 'shared', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'tab', what: 'challenge', via: 'sheet' },
      { event: 'shared', band: 'Medium', bucket: 0, standalone: false, version: expect.any(String), source: 'tab', what: 'position', via: 'copy' }
    ]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });

  it('is never kept: offline it is dropped even with the switch on, and it carries none of the switch’s flags', async () => {
    useSettings.getState().set({ countPlays: true });
    setNavigator({ onLine: false });
    useTelemetry.getState().shared('daily', 'copy', 'Easy');
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    // online with the switch on: live, and plain
    setNavigator({ onLine: true });
    answers = [ok()];
    useTelemetry.getState().shared('puzzle', 'sheet', 'Medium');
    await useTelemetry.getState().flush();
    expect(sent(0)).toEqual([{ event: 'shared', band: 'Medium', bucket: 0, standalone: false, version: expect.any(String), source: 'tab', what: 'puzzle', via: 'sheet' }]);
    expect(useTelemetry.getState().queue).toEqual([]);
  });

  it('sends nothing from a device left out, and the switch takes a waiting share with it', async () => {
    useTelemetry.getState().shared('challenge', 'copy', 'Hard');
    expect(useTelemetry.getState().pending).toHaveLength(1);
    useSettings.getState().set({ dontCount: true, countPlays: false });
    expect(useTelemetry.getState().pending).toEqual([]);
    useTelemetry.getState().shared('challenge', 'copy', 'Hard');
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(0);
  });

  it('says only what the Worker takes', async () => {
    const { checkEvent, SHARE_KINDS, SHARE_VIAS } = await import('../worker/telemetry');
    answers = SHARE_KINDS.map(() => ok());
    // a door's line with its door, every other kind without one
    for (const what of SHARE_KINDS) for (const via of SHARE_VIAS) useTelemetry.getState().shared(what, via, 'Extreme', what === 'door' ? 5 : undefined);
    await useTelemetry.getState().flush();
    const lines = calls.flatMap((_, i) => sent(i));
    expect(lines).toHaveLength(SHARE_KINDS.length * SHARE_VIAS.length);
    for (const line of lines) expect(checkEvent(line), JSON.stringify(line)).not.toBeNull();
  });

  it('says which door a share of a door game came from, a door’s line always, and never on a challenge or a daily’s line', async () => {
    const { checkEvent } = await import('../worker/telemetry');
    answers = [ok()];
    const shared = useTelemetry.getState().shared;
    shared('door', 'sheet', 'Easy', 5);
    shared('puzzle', 'copy', 'Easy', 5);
    shared('position', 'copy', 'Easy', 12);
    shared('image', 'save', 'Easy', 24);
    // a challenge or a daily's line is no door's: the door is not said
    shared('challenge', 'copy', 'Easy', 5);
    shared('daily', 'copy', 'Easy', 5);
    // a door's line without its door is not sent at all
    shared('door', 'copy', 'Easy');
    await useTelemetry.getState().flush();
    const lines = calls.flatMap((_, i) => sent(i));
    expect(lines.map((l) => [l.what, l.door])).toEqual([
      ['door', 5],
      ['puzzle', 5],
      ['position', 12],
      ['image', 24],
      ['challenge', undefined],
      ['daily', undefined]
    ]);
    for (const line of lines) expect(checkEvent(line), JSON.stringify(line)).not.toBeNull();
  });
});

describe('a rating checked in Import', () => {
  /** a puzzle of its own for each test: the page's memory of the puzzles counted lasts as long as the module */
  const puzzle = (n: number) => `${n}`.padStart(81, '.');

  it('sends one live line with the level shown, where the app ran and the version, and nothing else, kept nowhere', async () => {
    expect(useTelemetry.getState().rated('Hard')).toBe(true);
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(sent(0)).toEqual([{ event: 'rated', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'tab' }]);
    expect(checkEvent(sent(0)[0])).not.toBeNull();
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });

  it('counts a puzzle once while the page is open, whatever the level shown, and each other puzzle once', async () => {
    expect(countRatingCheck(puzzle(1), 'Hard')).toBe(true);
    // the box edited, the same puzzle pasted again, the dialog opened again, the uniqueness setting changed
    expect(countRatingCheck(puzzle(1), 'Hard')).toBe(false);
    expect(countRatingCheck(puzzle(1), 'Extreme')).toBe(false);
    expect(countRatingCheck(puzzle(2), 'Easy')).toBe(true);
    // no puzzle, no count
    expect(countRatingCheck('', 'Easy')).toBe(false);
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(1);
    expect(sent(0).map((l: { event: string; band: string }) => [l.event, l.band])).toEqual([
      ['rated', 'Hard'],
      ['rated', 'Easy']
    ]);
  });

  it('sends nothing offline, even with the switch on, and keeps nothing: the puzzle counts once it is checked online', async () => {
    useSettings.getState().set({ countPlays: true });
    setNavigator({ onLine: false });
    expect(countRatingCheck(puzzle(3), 'Medium')).toBe(false);
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(useTelemetry.getState().queue).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(0);
    // online again: plain, live, none of the switch's flags
    setNavigator({ onLine: true });
    expect(countRatingCheck(puzzle(3), 'Medium')).toBe(true);
    expect(countRatingCheck(puzzle(3), 'Medium')).toBe(false);
    answers = [ok()];
    await useTelemetry.getState().flush();
    expect(sent(0)).toEqual([{ event: 'rated', band: 'Medium', bucket: 0, standalone: false, version: expect.any(String), source: 'tab' }]);
  });

  it('sends nothing from a device left out, and the switch takes a waiting line with it', async () => {
    expect(countRatingCheck(puzzle(4), 'Unfair')).toBe(true);
    expect(useTelemetry.getState().pending).toHaveLength(1);
    useSettings.getState().set({ dontCount: true, countPlays: false });
    expect(useTelemetry.getState().pending).toEqual([]);
    expect(countRatingCheck(puzzle(5), 'Unfair')).toBe(false);
    expect(useTelemetry.getState().rated('Unfair')).toBe(false);
    await useTelemetry.getState().flush();
    expect(calls).toHaveLength(0);
  });

  it('carries the run mode as the other lines do: the installed app, the app from Google Play, or a tab', async () => {
    setNavigator({ onLine: true });
    expect(playedFrom()).toBe('tab');
    useTelemetry.getState().rated('Extreme');
    answers = [ok()];
    await useTelemetry.getState().flush();
    const [line] = sent(0);
    expect(line.source).toBe('tab');
    expect(line.standalone).toBe(false);
    expect(Object.keys(line).sort()).toEqual(['band', 'bucket', 'event', 'source', 'standalone', 'version']);
  });
});

describe('the kind of game and the language', () => {
  it('rides on every start and solve, from the lists the Worker takes, and on no share', async () => {
    const { checkEvent, PLAY_KINDS, PLAY_LANGS } = await import('../worker/telemetry');
    const before = useSettings.getState().lang;
    answers = [ok(), ok(), ok()];
    for (const lang of PLAY_LANGS) {
      useSettings.setState({ lang });
      for (const kind of PLAY_KINDS) {
        // a door of the advent calendar's line carries its door
        const door = kind === 'advent' ? 12 : undefined;
        useTelemetry.getState().track('started', 'Easy', 0, kind, door);
        // and a solve's says whether help was used: here the practice ones did
        useTelemetry.getState().track('completed', 'Easy', 300, kind, door, kind === 'practice');
      }
      await useTelemetry.getState().flush();
    }
    useSettings.setState({ lang: before });
    const lines = calls.flatMap((_, i) => sent(i));
    expect(lines).toHaveLength(PLAY_LANGS.length * PLAY_KINDS.length * 2);
    expect(lines.map((l) => `${l.kind}/${l.lang}`)).toEqual(PLAY_LANGS.flatMap((lang) => PLAY_KINDS.flatMap((kind) => [`${kind}/${lang}`, `${kind}/${lang}`])));
    for (const line of lines) expect(checkEvent(line), JSON.stringify(line)).toMatchObject({ kind: line.kind, lang: line.lang });
    // the door rides on a door's lines alone
    expect(lines.filter((l) => l.door !== undefined).map((l) => [l.kind, l.door])).toEqual(PLAY_LANGS.flatMap(() => [['advent', 12], ['advent', 12]]));
    // whether help was used rides on a solve's lines alone, as yes or no
    expect(lines.filter((l) => l.event === 'started').every((l) => l.assisted === undefined)).toBe(true);
    expect(lines.filter((l) => l.event === 'completed').map((l) => l.assisted)).toEqual(PLAY_LANGS.flatMap(() => PLAY_KINDS.map((kind) => kind === 'practice')));
    // a share says neither
    answers = [ok()];
    useTelemetry.getState().shared('puzzle', 'copy', 'Easy');
    await useTelemetry.getState().flush();
    const share = sent(calls.length - 1)[0];
    expect(share.kind).toBeUndefined();
    expect(share.lang).toBeUndefined();
  });

  it('is kept with an offline line, so the line says it when it goes', () => {
    useSettings.setState({ countPlays: true, lang: 'nb' });
    setNavigator({ onLine: false });
    useTelemetry.getState().track('completed', 'Medium', 400, 'daily');
    expect(useTelemetry.getState().queue[0]).toMatchObject({ kind: 'daily', lang: 'nb', offline: true });
    expect(JSON.parse(storage.get(STORAGE_KEY)!).queue[0]).toMatchObject({ kind: 'daily', lang: 'nb' });
    useSettings.setState({ lang: 'en' });
  });
});
