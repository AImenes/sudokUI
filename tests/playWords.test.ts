/**
 * The two things a game's line says since 2.2.3 (src/state/telemetry.ts,
 * worker/telemetry.ts): a start, which rating the player has chosen to see
 * and whether the personal rating is on, as Settings stands at the first
 * move; a new game's start and solve, how its puzzle was chosen, a word
 * that lives with the game (gameStore.ts, GameInfo's `chosen`) from the
 * press to the solve, through Restart, and that no save has the word. Here, on the device:
 * every way a new game begins and the word it gets, the kinds of game that
 * have none, who is left out, what a save from before says (nothing), and
 * that the word goes nowhere else. And on the server: each word taken where
 * it belongs and refused elsewhere, in places of its own after every older
 * line's.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import type { PoolEntry } from '../src/engine/worker';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

// the generator answers when a test says so; the pools themselves are the real ones
const made = vi.hoisted(() => ({ waiting: [] as ((entry: unknown) => void)[] }));
vi.mock('../src/state/pools', async (actual) => ({
  ...(await actual<typeof import('../src/state/pools')>()),
  requestPuzzle: () => ({ promise: new Promise((done) => made.waiting.push(done)), handle: { cancel: () => {} } })
}));

const { useGame, encodePosition } = await import('../src/state/gameStore');
const { useSettings, showsYourRating } = await import('../src/state/settings');
const { useTelemetry, STORAGE_KEY, CHOSEN_HOW: APP_CHOSEN } = await import('../src/state/telemetry');
const { filePoolEntries } = await import('../src/state/pools');
const { loadDailies } = await import('../src/content/dailies');
const { readAppLink } = await import('../src/content/share');
const { numberedLogoPuzzle } = await import('../src/content/logoPuzzles');
const { playDaily, playDoor, openAppLink } = await import('../src/ui/links');
const { useNewGame, startFound } = await import('../src/ui/Dialogs');
const { reportBoard } = await import('../src/ui/report');
const { historyCopy } = await import('../src/state/history');
const { checkEvent, checkBatch, pointOf, fold, CHOSEN_HOW, RATINGS_SHOWN, ON, OFF, ALONE, HELPED } = await import('../worker/telemetry');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SAVE = 'sudokui-game-v1';
const S1 = numberedLogoPuzzle('Medium', 1);
const S2 = numberedLogoPuzzle('Medium', 2);
const DEFAULTS = { ...useSettings.getState(), lang: 'en' as const, practiceFastForward: false, personalAlongside: undefined };
const entry = (over: Partial<PoolEntry> = {}): PoolEntry => ({ puzzle: S1.puzzle, score: S1.score, level: S1.level, techs: [], ...over });

const g = () => useGame.getState();
const lines = () => useTelemetry.getState().pending;
const queue = () => useTelemetry.getState().queue;
/** the browser as the store sees it */
const originalNavigator = globalThis.navigator;
const setNavigator = (value: object) => Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-GB', ...value }, configurable: true });
const empties = () => [...g().info!.puzzle].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);
/** the first n empty cells hold their digits, entered as the player enters them */
const enter = (n = 1) => {
  const { solution } = g().info!;
  for (const cell of empties().slice(0, n)) {
    if (g().cells[cell].value) continue;
    g().select([cell], false);
    g().input(Number(solution[cell]));
  }
};
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
/** the app's own way in (useNewGame), held outside a page */
const starter = () => {
  let way!: ReturnType<typeof useNewGame>['start'];
  renderToStaticMarkup(createElement(() => ((way = useNewGame().start), null)));
  return way;
};
/** a reload: the page starts again from only what was saved */
const reload = async (saved = storage.get(SAVE)!) => {
  useGame.setState({ info: null, counted: false, solved: false, won: false, history: [], future: [], setAside: null });
  storage.set(SAVE, saved);
  await useGame.persist.rehydrate();
};
const open = (address: string, from: 'boot' | 'tab' | 'import' = 'tab') => openAppLink(readAppLink(new URL(address))!, from);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(2026, 11, 28, 12) });
  setNavigator({ onLine: true });
  storage.clear();
  made.waiting.length = 0;
  useSettings.setState({ ...DEFAULTS, dontCount: false, countPlays: false });
  useTelemetry.setState({ pending: [], queue: [], firstSeen: null });
  useGame.setState({
    info: null, custom: false, customBackup: null, setAside: null, won: false, solved: false, counted: false, paused: false,
    history: [], future: [], notice: null, letGo: null, keepAsk: null, elapsedBefore: 0, startedAt: Date.now()
  });
  await loadDailies();
});
afterEach(() => {
  useTelemetry.setState({ pending: [] });
  vi.useRealTimers();
  setNavigator(originalNavigator);
});

describe('which rating a start says is shown', () => {
  const started = () => lines().filter((e) => e.event === 'started');

  it('is the settings’ own choice, and whether the personal rating is on', () => {
    const cases: [Record<string, unknown>, string, boolean][] = [
      [{ ratingShown: 'hodoku' }, 'hodoku', false],
      [{ ratingShown: 'sudokui' }, 'sudokui', true],
      [{ ratingShown: 'sudokui', personalRating: false }, 'sudokui', false],
      [{ ratingShown: 'hodoku', personalAlongside: true }, 'hodoku', true],
      [{ ratingShown: 'sudokui', showProgress: false }, 'sudokui', false],
      // hidden while playing: whichever scale is chosen, and the personal rating as it is
      [{ ratingShown: 'sudokui', hideRating: true }, 'hidden', true],
      [{ ratingShown: 'hodoku', hideRating: true }, 'hidden', false]
    ];
    for (const [settings, shown, personal] of cases) {
      useSettings.setState({ ...DEFAULTS, ...settings });
      expect(showsYourRating(useSettings.getState())).toBe(personal);
      useTelemetry.setState({ pending: [] });
      useTelemetry.getState().track('started', 'Hard', 0, 'daily');
      expect(started(), JSON.stringify(settings)).toHaveLength(1);
      expect(started()[0]).toMatchObject({ shown, personal });
      expect(checkEvent(started()[0])).toMatchObject({ shown, personal });
    }
  });

  it('is read at the first move, not when the game opens, and said once', async () => {
    g().startGame(EASY, 196, 'Easy');
    useSettings.setState({ ratingShown: 'sudokui' });
    expect(lines()).toEqual([]);
    enter();
    expect(started()).toHaveLength(1);
    expect(started()[0]).toMatchObject({ shown: 'sudokui', personal: true });
    // changed later: nothing more is said, not by the solve either
    useSettings.setState({ ratingShown: 'hodoku', hideRating: true });
    enter(81);
    expect(g().won).toBe(true);
    expect(started()).toHaveLength(1);
    const solve = lines().find((e) => e.event === 'completed')!;
    for (const field of ['shown', 'personal']) expect(solve).not.toHaveProperty(field);
  });

  it('is on every kind’s start, and is the setting even in a game Surprise me hid', () => {
    for (const kind of ['daily', 'new', 'practice', 'shared'] as const) useTelemetry.getState().track('started', 'Hard', 0, kind);
    useTelemetry.getState().track('started', 'Hard', 0, 'advent', 5);
    expect(lines().map((e) => e.shown)).toEqual(Array(5).fill('hodoku'));
    useTelemetry.setState({ pending: [] });
    g().startGame(EASY, 196, 'Easy', null, undefined, undefined, 'surprise');
    g().keepSecret();
    enter();
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toMatchObject({ shown: 'hodoku', chosen: 'surprise' });
  });
});

describe('how a new game’s puzzle was chosen', () => {
  /** opens a game, plays a digit, and gives the start's line as the server reads it */
  const begun = async (go: () => unknown) => {
    useGame.setState({ info: null, custom: false, customBackup: null, setAside: null, won: false, solved: false, counted: false, history: [], future: [], keepAsk: null });
    useTelemetry.setState({ pending: [] });
    await go();
    await settle();
    expect(g().info).not.toBeNull();
    enter();
    expect(lines()).toHaveLength(1);
    const line = checkEvent(lines()[0]);
    expect(line, JSON.stringify(lines()[0])).not.toBeNull();
    return line!;
  };

  it('is one word for every way in', async () => {
    const start = starter();
    const ways: [string, () => unknown, string][] = [
      ...(['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'] as const).map((level): [string, () => unknown, string] => [level, () => (filePoolEntries([entry({ level })]), start({ kind: 'level', level })), 'level']),
      ['Beginner', () => (filePoolEntries([entry({ level: 'Easy', score: 210 })]), start({ kind: 'level', level: 'Beginner' })), 'beginner'],
      ['Nightmare', () => (filePoolEntries([entry({ level: 'Extreme', score: 9000 })]), start({ kind: 'level', level: 'Nightmare' })), 'nightmare'],
      ['Surprise me', () => (filePoolEntries([entry()]), start({ kind: 'level', level: 'Medium' }, { secret: true })), 'surprise'],
      ['a numbered S', () => startFound(S1, undefined, 'logo'), 'logo'],
      ['a random S', () => startFound(() => S2, undefined, 'logo'), 'logo'],
      ['a rating aimed at', () => startFound(entry(), undefined, 'aim'), 'aim'],
      ['Challenge me', () => startFound(entry(), undefined, 'challenge'), 'challenge'],
      ['pasted', () => g().importPuzzle(EASY), 'own'],
      ['pasted, from a site', () => g().importPuzzle(EASY, 'SudokuPad'), 'own'],
      ['pasted with its marks', () => g().importText({ values: [...EASY].map(Number).map((d) => d || 0), given: [...EASY].map((ch) => ch !== '.'), cands: [...EASY].map((ch) => (ch === '.' ? 0x1ff : 0)) }), 'own'],
      ['a bare puzzle address pasted in Import', () => open(`https://sudokui.app/#p=${EASY}`, 'import'), 'own'],
      ['a Learn page’s puzzle', () => open(`https://sudokui.app/#p=${EASY}`, 'tab'), 'other'],
      ['the same, the app just opened', () => open(`https://sudokui.app/#p=${EASY}`, 'boot'), 'other'],
      ['the app’s own first game', () => (filePoolEntries([entry({ level: 'Easy' })]), start({ kind: 'level', level: 'Easy' }, { auto: true })), 'other'],
      ['the easy one after an entry given up', () => (filePoolEntries([entry({ level: 'Easy' })]), start({ kind: 'level', level: 'Easy' }, { unasked: true })), 'other']
    ];
    for (const [name, go, chosen] of ways) expect(await begun(go), name).toMatchObject({ event: 'started', kind: 'new', chosen });
    // every word of the list has a way in
    expect(new Set(ways.map(([, , word]) => word))).toEqual(new Set(CHOSEN_HOW));
  });

  it('is the press’s own, whether the puzzle waited in a pool or is made for it', async () => {
    const start = starter();
    const line = await begun(async () => {
      const going = start({ kind: 'level', level: 'Unfair' }, { secret: true });
      await vi.waitFor(() => expect(made.waiting.length).toBeGreaterThan(0));
      made.waiting.shift()!(entry({ level: 'Unfair' }));
      await going;
    });
    expect(line).toMatchObject({ band: 'Unfair', chosen: 'surprise' });
  });

  it('is the player’s own for a grid typed in or scanned', async () => {
    const line = await begun(async () => {
      g().startCustomEntry();
      [...EASY].forEach((ch, cell) => {
        if (ch === '.') return;
        g().select([cell], false);
        g().input(Number(ch));
      });
      expect(await g().finishCustomEntry()).toBeNull();
    });
    expect(line).toMatchObject({ kind: 'new', chosen: 'own' });
  });

  it('is on no daily, door, practice or shared link, whose kind says it', async () => {
    const start = starter();
    const position = () => {
      g().startGame(EASY, 196, 'Easy');
      enter(2);
      return encodePosition(g().cells, false);
    };
    const shared = `https://sudokui.app/p/${EASY}`;
    const code = position();
    const ways: [string, () => unknown, string][] = [
      ['the daily', () => playDaily(), 'daily'],
      ['a door', () => playDoor(2026, 3), 'advent'],
      ['a practice', () => (filePoolEntries([entry({ techs: ['X_WING'] })]), start({ kind: 'tech', tech: 'X_WING' })), 'practice'],
      ['a share address', () => open(shared), 'shared'],
      ['a share address pasted in Import', () => open(shared, 'import'), 'shared'],
      ['a position', () => open(`https://sudokui.app/#s=${code}`), 'shared']
    ];
    for (const [name, go, kind] of ways) {
      const line = await begun(go);
      expect(line, name).toMatchObject({ kind });
      expect(line, name).not.toHaveProperty('chosen');
      expect(g().info, name).not.toHaveProperty('chosen');
    }
  });

  it('lives with the game while the page is open: through Restart, to the solve', async () => {
    await startFound(entry(), undefined, 'challenge');
    expect(lines()).toEqual([]);
    enter();
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toMatchObject({ event: 'started', chosen: 'challenge' });
    g().restart();
    expect(g().info?.chosen).toBe('challenge');
    enter();
    enter(81);
    expect(g().won).toBe(true);
    expect(lines().map((e) => e.event)).toEqual(['started', 'completed']);
    expect(checkEvent(lines()[1])).toMatchObject({ event: 'completed', kind: 'new', chosen: 'challenge', assisted: false });
  });

  it('is stored nowhere: a reload takes it, for the game on the board, the one kept aside and the one behind a puzzle being typed in, and their lines say nothing of it', async () => {
    await startFound(entry(), undefined, 'challenge');
    enter(2);
    await startFound(S2, undefined, 'logo');
    enter(2);
    g().startCustomEntry();
    expect([g().customBackup?.info?.chosen, g().setAside?.info?.chosen]).toEqual(['logo', 'challenge']);
    for (const [key, value] of storage) expect(value, key).not.toMatch(/"chosen"/);
    useTelemetry.setState({ pending: [] });
    await reload();
    g().cancelCustomEntry();
    expect(g().info).toMatchObject({ puzzle: S2.puzzle });
    expect(g().info).not.toHaveProperty('chosen');
    enter(81);
    expect(g().won).toBe(true);
    expect(lines().map((e) => [e.event, 'chosen' in e])).toEqual([['completed', false]]);
    g().backToSetAside();
    expect(g().info).toMatchObject({ puzzle: S1.puzzle });
    expect(g().info).not.toHaveProperty('chosen');
    // what is saved is a copy: the game on the board keeps its word
    await startFound(S2, undefined, 'aim');
    g().togglePause();
    expect(g().info?.chosen).toBe('aim');
  });

  it('goes aside with its game and comes back with it, the next game having its own', async () => {
    await startFound(entry(), undefined, 'aim');
    enter(2);
    await startFound(S2, undefined, 'logo');
    expect(g().info?.chosen).toBe('logo');
    enter(1);
    g().backToSetAside();
    expect(g().info).toMatchObject({ puzzle: S1.puzzle, chosen: 'aim' });
    // found again, the game under way keeps the word it began with
    await startFound(entry(), undefined, 'logo');
    expect(g().info?.chosen).toBe('aim');
  });

  it('is not guessed for a game from an older version’s save, which plays and counts as before', async () => {
    g().startGame(EASY, 196, 'Easy');
    useTelemetry.setState({ pending: [] });
    await reload();
    enter(81);
    expect(g().won).toBe(true);
    expect(lines().map((e) => [e.event, e.kind, 'chosen' in e])).toEqual([['started', 'new', false], ['completed', 'new', false]]);
    expect(checkBatch(JSON.parse(JSON.stringify(lines())))).toHaveLength(2);
  });

  it('is one of the list the server has, and any other word is left out, so the lines are still taken', () => {
    expect(APP_CHOSEN).toEqual(CHOSEN_HOW);
    g().startGame(EASY, 196, 'Easy', null, undefined, undefined, 'a later word' as never);
    enter(81);
    expect(lines().map((e) => [e.event, 'chosen' in e])).toEqual([['started', false], ['completed', false]]);
    expect(checkBatch(JSON.parse(JSON.stringify(lines())))).toHaveLength(2);
  });

  it('goes into nothing else: no address, no report, no copy of the progress, no record', async () => {
    await startFound(entry(), undefined, 'challenge');
    enter(3);
    expect(JSON.stringify(reportBoard(g().info, g().cells, false))).not.toContain('chosen');
    expect(Object.keys(reportBoard(g().info, g().cells, false)!)).toEqual(['puzzle', 'position']);
    enter(81);
    expect(g().won).toBe(true);
    expect(historyCopy()).not.toMatch(/"chosen"|challenge/);
    // and nothing the device keeps has it, the game's own save included
    for (const [key, value] of storage) expect(value, key).not.toMatch(/"chosen"|challenge/);
  });
});

describe('the same ways to be left out', () => {
  const play = () => {
    g().startGame(EASY, 196, 'Easy', null, undefined, undefined, 'level');
    enter(81);
    expect(g().won).toBe(true);
  };

  it('sends and keeps nothing from a device left out of the counts', () => {
    useSettings.setState({ dontCount: true });
    play();
    expect([lines(), queue()]).toEqual([[], []]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });

  it('drops both offline without the opt-in, and keeps them with it, until the connection is back', () => {
    setNavigator({ onLine: false });
    play();
    expect([lines(), queue()]).toEqual([[], []]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
    useSettings.setState({ countPlays: true });
    play();
    expect(lines()).toEqual([]);
    expect(queue()).toMatchObject([
      { event: 'started', offline: true, shown: 'hodoku', personal: false, chosen: 'level' },
      { event: 'completed', offline: true, chosen: 'level' }
    ]);
    expect(checkBatch(JSON.parse(storage.get(STORAGE_KEY)!).queue)).toHaveLength(2);
    // the switch goes off, and what was kept goes with it
    useSettings.setState({ countPlays: false });
    expect(queue()).toEqual([]);
    expect(storage.has(STORAGE_KEY)).toBe(false);
  });
});

describe('the server', () => {
  const line = (over: Record<string, unknown> = {}) => ({ event: 'started', band: 'Hard', bucket: 0, standalone: false, version: '2.2.3', source: 'tab', kind: 'new', lang: 'en', ...over });
  const solve = (over: Record<string, unknown> = {}) => line({ event: 'completed', bucket: 36, assisted: false, ...over });
  /** as it arrives: a field left undefined is not on the wire */
  const sent = (e: unknown) => checkEvent(JSON.parse(JSON.stringify(e)));
  const blobs = (e: unknown) => pointOf(sent(e)!, 'NO').blobs;

  it('takes each rating shown, with the personal rating on or off, on a start of any kind, in the ninth and tenth places', () => {
    expect(RATINGS_SHOWN).toEqual(['hodoku', 'sudokui', 'hidden']);
    for (const shown of RATINGS_SHOWN) {
      for (const personal of [true, false]) {
        expect(blobs(line({ kind: 'daily', shown, personal }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'daily', 'en', '', '', shown, personal ? ON : OFF]);
      }
    }
    expect(blobs(line({ kind: 'advent', door: 5, shown: 'hidden', personal: true }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'advent', 'en', '5', '', 'hidden', ON]);
  });

  it('takes each way of choosing on a new game’s start and solve, in the eleventh place', () => {
    expect(CHOSEN_HOW).toEqual(['level', 'beginner', 'nightmare', 'logo', 'aim', 'challenge', 'surprise', 'own', 'other']);
    for (const chosen of CHOSEN_HOW) {
      expect(blobs(line({ shown: 'sudokui', personal: true, chosen }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'new', 'en', '', '', 'sudokui', ON, chosen]);
      // a solve says nothing of the ratings, their places left empty
      expect(blobs(solve({ chosen }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'new', 'en', '', ALONE, '', '', chosen]);
      expect(blobs(solve({ chosen, assisted: true }))[7]).toBe(HELPED);
      expect(blobs(solve({ chosen, assisted: undefined }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'new', 'en', '', '', '', '', chosen]);
    }
  });

  it('refuses anything off the lists, and each word where it does not belong', () => {
    const seen = { shown: 'hodoku', personal: false };
    const refused = (e: unknown) => expect(sent(e), JSON.stringify(e)).toBeNull();
    for (const shown of ['HoDoKu', 'none', '', 1450, true, null, ['hodoku'], 'constructor']) refused(line({ ...seen, shown }));
    for (const personal of ['on', 1, null, 'Adept', 1450]) refused(line({ ...seen, personal }));
    // both or neither
    refused(line({ shown: 'hodoku' }));
    refused(line({ personal: true }));
    for (const chosen of ['Level', 'Hard', 'S12', '', 1300, true, null, ['level'], 'constructor', EASY]) refused(line({ chosen }));
    // never the rating shown on a solve, a share, a rating checked or a line with no kind
    refused(solve(seen));
    refused(line({ ...seen, kind: undefined, lang: undefined }));
    const share = { event: 'shared', band: 'Hard', bucket: 0, standalone: false, version: '2.2.3', source: 'tab', what: 'puzzle', via: 'copy' };
    const rated = { event: 'rated', band: 'Hard', bucket: 0, standalone: false, version: '2.2.3', source: 'tab' };
    for (const e of [share, rated]) {
      expect(checkEvent(e)).not.toBeNull();
      refused({ ...e, ...seen });
      refused({ ...e, chosen: 'level' });
    }
    // nor the way chosen on any game that is not a new one
    for (const kind of ['daily', 'practice', 'shared']) refused(line({ kind, chosen: 'level' }));
    refused(line({ kind: 'advent', door: 5, chosen: 'level' }));
    refused(line({ kind: undefined, lang: undefined, chosen: 'level' }));
    // and still nothing else rides along
    for (const extra of [{ rating: 1450 }, { title: 'Adept' }, { aim: 1300 }, { puzzle: EASY }, { id: 'x' }]) refused(line({ ...seen, chosen: 'aim', ...extra }));
  });

  it('takes every older line as before, its blobs where they were', () => {
    expect(blobs(line({ kind: undefined, lang: undefined }))).toEqual(['Hard', 'tab', '2.2.3', 'NO']);
    expect(blobs(line())).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'new', 'en']);
    expect(blobs(solve())).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'new', 'en', '', ALONE]);
    expect(blobs(line({ kind: 'advent', door: 5 }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'advent', 'en', '5']);
    expect(blobs(solve({ kind: 'advent', door: 5 }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'advent', 'en', '5', ALONE]);
    // a start that says the rating and not the way (a game from before the update) is taken too
    expect(blobs(line({ shown: 'hodoku', personal: true }))).toEqual(['Hard', 'tab', '2.2.3', 'NO', 'new', 'en', '', '', 'hodoku', ON]);
  });

  it('counts two lines as one point only when they say the same', () => {
    const events = [
      line({ shown: 'hodoku', personal: false, chosen: 'level' }),
      line({ shown: 'hodoku', personal: false, chosen: 'level' }),
      line({ shown: 'sudokui', personal: false, chosen: 'level' }),
      line({ shown: 'hodoku', personal: true, chosen: 'level' }),
      line({ shown: 'hodoku', personal: false, chosen: 'aim' }),
      line({ shown: 'hodoku', personal: false }),
      line()
    ].map((e) => checkEvent(e)!);
    expect(fold(events, 'NO').map((p) => p.doubles[1])).toEqual([2, 1, 1, 1, 1, 1]);
  });
});
