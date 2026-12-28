/**
 * A daily, or a door of the advent calendar, keeps its help (the owner's
 * decision of 24 December 2026; src/state/gameStore.ts, keepHelp, and
 * src/state/dailyStats.ts, noteHelp). Before it a hint, then Restart, then
 * a solve without one was sent to everyone's times as a solve without
 * help, and the win screen suggested it. Now help used on a counted game
 * before it is solved is noted on the device under its number, and the
 * daily starts with its help from then on, whatever starts it: Restart, a
 * challenge link, New and then the daily again, the slot, a reload, the
 * error screen's Clear. Nothing of it is sent or offered by any path. The
 * first solve always stands; one made without help is past all this, and
 * help on a replay takes nothing from it. Ordinary puzzles keep the rule
 * they had: Restart clears the help there.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

/** every result sent */
let posts: any[] = [];
(globalThis as any).fetch = async (_url: string, init?: RequestInit) => {
  const body = init?.body ? JSON.parse(String(init.body)) : undefined;
  if (init?.method === 'POST') posts.push(body);
  const stats = { no: body?.no ?? 0, count: 3, median: null };
  return new Response(JSON.stringify({ ok: true, accepted: true, stats }), { status: 200, headers: { 'content-type': 'application/json' } });
};

const { useGame, keepHelp, dailyResultOf } = await import('../src/state/gameStore');
const { useDailyStats, keepsHelp, mergeKept, migrateKept, DAILY_HELP_KEY } = await import('../src/state/dailyStats');
const { useHistory } = await import('../src/state/history');
const { useSettings } = await import('../src/state/settings');
const { useStats, timedOf } = await import('../src/state/stats');
const { useTelemetry } = await import('../src/state/telemetry');
const { play: page } = await import('../src/state/play');
const { dailyNumber, dailyDate, dayName, findDaily, loadDailies } = await import('../src/content/dailies');
const { adventNo } = await import('../src/content/advent');
const { readAppLink } = await import('../src/content/share');
const { startDaily, startDoor, openAppLink, backToKept, backTo } = await import('../src/ui/links');
const { boardCleared } = await import('../src/ui/ErrorBoundary');
const { VictoryDialog } = await import('../src/ui/Dialogs');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** the player's today, by the device's clock, and its daily's number */
const DAY = '2026-12-10';
const NO = dailyNumber(DAY)!;
const GAME = 'sudokui-game-v1';
const DAILY = 'sudokui-daily-v1';

const g = () => useGame.getState();
const d = () => useDailyStats.getState();
const clearHelp = () => {
  storage.delete(DAILY_HELP_KEY);
  useDailyStats.setState({ helped: {} });
};
/** the player's digits on the board */
const entries = () => g().cells.filter((c) => !c.given && c.value).length;
/** the right digit in the first n empty cells, a second apart */
const play = (n = 81) => {
  const open = g().cells.map((c, i) => (c.value ? -1 : i)).filter((i) => i >= 0);
  for (const cell of open.slice(0, n)) {
    vi.advanceTimersByTime(1000);
    g().select([cell], false);
    g().input(Number(g().info!.solution[cell]));
  }
};
const solveAll = () => {
  play();
  expect(g().won).toBe(true);
};
const settle = () => new Promise((resolve) => queueMicrotask(() => queueMicrotask(() => resolve(null))));
const open = (address: string, from: 'boot' | 'tab' | 'import' = 'tab') => openAppLink(readAppLink(new URL(address))!, from);
/** a level chosen in New: the game on the board goes, and nothing is kept of it */
const newGame = () => g().startGame(EASY, 196, 'Easy');
/** the page closed and opened again: both saves read, nothing left in memory; `change` is what became of the saves meanwhile */
const reload = async (change: () => void = () => {}) => {
  const saves = [GAME, DAILY].map((key) => [key, storage.get(key)] as const);
  useGame.setState({ ...useGame.getInitialState(), setAside: null });
  useDailyStats.setState({ tokens: {}, submitted: {}, pending: {}, stats: {}, played: {}, helped: {}, inFlight: {} });
  for (const [key, save] of saves) save === undefined ? storage.delete(key) : storage.set(key, save);
  change();
  await useDailyStats.persist.rehydrate();
  await useGame.persist.rehydrate();
  // as src/main.tsx asks it once the page plays
  keepHelp();
};
/** a save as an older build left it: rewritten by hand (one never written stays so) */
const rewrite = (key: string, change: (state: any) => void) => {
  if (!storage.has(key)) return;
  const save = JSON.parse(storage.get(key)!);
  change(save.state);
  storage.set(key, JSON.stringify(save));
};
/** the win screen as it is drawn now (a server render reads the stores' initial state: give it the one set here) */
const winScreen = () => {
  const stores = [useGame, useStats, useSettings, useDailyStats] as unknown as { getState: () => object; getInitialState: () => object }[];
  const before = stores.map((store) => ({ ...store.getInitialState() }));
  for (const store of stores) Object.assign(store.getInitialState(), store.getState());
  const text = renderToStaticMarkup(createElement(VictoryDialog, { onNewGame: () => {}, onClose: () => {} })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  stores.forEach((store, i) => Object.assign(store.getInitialState(), before[i]));
  return text;
};

const TOLD = 'You have used help on this daily, so its time stays out of everyone’s times';
const TOLD_DOOR = 'You have used help on this door, so its time stays out of everyone’s times';

let tracked: unknown[][] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
  posts = [];
  tracked = [];
  useSettings.setState({ autoSendDaily: false, dontCount: true, confirmAssist: true, celebrate: false, practiceFastForward: false, lang: 'en' });
  useTelemetry.setState({ track: (...a: unknown[]) => void tracked.push(a) } as never);
  useStats.setState({ bands: {}, dailyDays: [], logoRecords: {} });
  useGame.setState({ ...useGame.getInitialState(), info: null, setAside: null });
  useDailyStats.setState({ tokens: {}, submitted: {}, pending: {}, stats: {}, played: {}, helped: {}, inFlight: {} });
  // (a history that outlives its storage takes that for an erase in an older build)
  useHistory.setState(useHistory.getInitialState(), true);
  storage.clear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('a daily helped before it is solved', () => {
  it('keeps its help through Restart: the clean solve after it is sent by nothing, and offered by nothing', async () => {
    useSettings.setState({ autoSendDaily: true });
    expect(await startDaily()).toBe('started');
    expect(g().info?.dailyNo).toBe(NO);
    expect(g().assisted).toBe(false);
    g().requestHint();
    expect(g().assisted).toBe(true);
    expect(keepsHelp(d(), NO)).toBe(true);
    g().restart();
    expect(entries()).toBe(0);
    expect(g().assisted).toBe(true);
    solveAll();
    await settle();
    expect(posts).toEqual([]);
    expect(d().pending).toEqual({});
    // the first solve on this device, with help, is the day's own
    expect(g().dailyKept).toBe(true);
    expect(d().played[NO]).toMatchObject({ assisted: true });
    expect(d().played[NO].untimed).toBeUndefined();
    expect(dailyResultOf(g())?.unassisted).toBe(false);
    // nor by a tap, were there anything to tap, or from the queue
    expect(await d().submit({ ...dailyResultOf(g())!, unassisted: true })).toBe('refused');
    expect(posts).toEqual([]);
    // counted as a solve with help, and in the level's record too; the day counts
    expect(tracked.filter((a) => a[0] === 'completed').map((a) => a[5])).toEqual([true]);
    const { level } = g().info!;
    expect(useStats.getState().bands[level]).toMatchObject({ solves: 1, unassisted: 0 });
    expect(timedOf(useStats.getState().bands[level]).solves).toBe(1);
    expect(useStats.getState().dailyDays).toEqual([DAY]);
    const screen = winScreen();
    expect(screen).toContain('Solved with assistance');
    expect(screen).toContain('A daily keeps the help used on it, so this time stays out of everyone’s times. Your solve still counts for the day and your streak');
    expect(screen).not.toMatch(/Restart|Send my time|unassisted run/);
  });

  it('is noted at every kind of help from the Assist box, at the moment it is used', async () => {
    const helps: [string, () => void][] = [
      ['Hint', () => g().requestHint()],
      ['Check', () => g().check()],
      ['Auto candidates', () => g().toggleAutoCandidates()],
      ['Fill once', () => g().fillCandidates()],
      ['Scan', () => g().markAssisted()],
      ['Chain', () => g().startChain()],
      ['Steps', () => g().viewSolution()]
    ];
    for (const [name, help] of helps) {
      clearHelp();
      useGame.setState({ info: null, setAside: null });
      await startDaily();
      expect(keepsHelp(d(), NO), name).toBe(false);
      help();
      expect(g().assisted, name).toBe(true);
      expect(d().helped, name).toEqual({ [NO]: 'used' });
      g().restart();
      expect(g().assisted, name).toBe(true);
    }
    // a question answered no is no help
    clearHelp();
    useGame.setState({ info: null, setAside: null });
    await startDaily();
    g().askAssist('Hint');
    g().askAssist(null);
    expect(d().helped).toEqual({});
  });

  it('Restart keeps the help and nothing more: the clock, the hand-over of the solution and auto candidates start anew', async () => {
    await startDaily();
    g().viewSolution();
    g().toggleAutoCandidates();
    expect(g().untimed).toBe(true);
    g().restart();
    expect(g()).toMatchObject({ assisted: true, untimed: false, autoCandidates: false, elapsedBefore: 0 });
    solveAll();
    // its time counts in the player's own record, as before
    expect(timedOf(useStats.getState().bands[g().info!.level]).solves).toBe(1);
  });

  it('opened anew after New dropped it, has its help, and the player is told once', async () => {
    await startDaily();
    g().check();
    newGame();
    expect(g().assisted).toBe(false);
    expect(g().setAside).toBeNull();
    expect(await startDaily()).toBe('started');
    expect(g()).toMatchObject({ assisted: true, won: false });
    expect(entries()).toBe(0);
    expect(g().notice).toBe(`Daily puzzle for ${dayName(DAY, 'en-GB', DAY)}. Everyone gets this same board today. ${TOLD}`);
    // once is enough: opened again, and anew again, it says what it always says
    expect(await startDaily()).toBe('resumed');
    expect(g().notice).toBe('Today’s daily, where you left it');
    newGame();
    expect(await startDaily()).toBe('started');
    expect(g().assisted).toBe(true);
    expect(g().notice).toBe(`Daily puzzle for ${dayName(DAY, 'en-GB', DAY)}. Everyone gets this same board today`);
    // and the win screen says why, whenever it comes
    solveAll();
    expect(winScreen()).toContain('A daily keeps the help used on it');
  });

  it('by its own address, days later, has its help too, and says so after the challenge the link brings', async () => {
    await startDaily();
    g().requestHint();
    newGame();
    vi.setSystemTime(new Date(2026, 11, 13, 9, 0, 0));
    expect(await open(`https://sudokui.app/daily/${DAY}?vs=300`)).toEqual({ opened: true });
    expect(g().info).toMatchObject({ dailyKey: DAY, dailyNo: NO, challenge: 300 });
    expect(g().assisted).toBe(true);
    expect(g().notice).toBe(`A challenge: solve it faster than 5:00. ${TOLD}`);
    // another day's daily is its own
    await startDaily('2026-12-13');
    expect(g().info?.dailyKey).toBe('2026-12-13');
    expect(g().assisted).toBe(false);
  });

  it('a challenge link that restarts it leaves its help, and starts its clock at nothing', async () => {
    await startDaily();
    g().requestHint();
    solveAll();
    await open(`https://sudokui.app/daily/${DAY}?vs=300`);
    expect(g()).toMatchObject({ won: false, assisted: true });
    expect(entries()).toBe(0);
    expect(g().info?.challenge).toBe(300);
    // the restarted board, looked at for a while and not begun: the next challenge starts it over
    vi.advanceTimersByTime(40_000);
    expect(g().elapsedMs()).toBe(40_000);
    await open(`https://sudokui.app/daily/${DAY}?vs=200`);
    expect(g().elapsedMs()).toBe(0);
    expect(g().assisted).toBe(true);
    // begun, it keeps its moves and its clock
    play(2);
    await open(`https://sudokui.app/daily/${DAY}?vs=100`);
    expect(entries()).toBe(2);
    expect(g().elapsedMs()).toBe(2000);
  });

  it('from the slot, by Back to it, its address or Back, has its help, and says so once', async () => {
    await startDaily();
    play(3);
    g().requestHint();
    await open(`https://sudokui.app/p/${EASY}/`);
    expect(g().assisted).toBe(false);
    play(1);
    backToKept();
    expect(g()).toMatchObject({ assisted: true });
    expect(entries()).toBe(3);
    expect(g().notice).toBe(`Back to today’s daily, where you left it. ${TOLD}`);
    backToKept();
    expect(backTo(readAppLink(new URL(`https://sudokui.app/daily/${DAY}`))!)).toBe(true);
    expect(g().assisted).toBe(true);
    expect(g().notice).toBe('Back to today’s daily, where you left it');
  });

  it('brought back and started over by one challenge link, says so all the same: the restart does not take the line with it', async () => {
    // pasted into Import over the daily itself, and followed with a puzzle
    // being typed in over it: the daily comes back, helped and with nothing
    // played on it, so the challenge starts it over at once
    const ways: [string, () => Promise<unknown>][] = [
      ['Import', () => open(`https://sudokui.app/daily/${DAY}?vs=300`, 'import')],
      ['its address, over a puzzle being typed in', () => (g().startCustomEntry(), open(`https://sudokui.app/daily/${DAY}?vs=300`))],
      ['its puzzle’s address, over a puzzle being typed in', () => {
        const { puzzle } = g().info!;
        g().startCustomEntry();
        return open(`https://sudokui.app/p/${puzzle}/?vs=300`);
      }]
    ];
    for (const [name, way] of ways) {
      clearHelp();
      useGame.setState({ info: null, setAside: null, custom: false, customBackup: null });
      await startDaily();
      g().requestHint();
      await way();
      expect(g().info, name).toMatchObject({ dailyNo: NO, challenge: 300 });
      expect(g().notice, name).toBe(`A challenge: solve it faster than 5:00. ${TOLD}`);
      expect(d().helped, name).toEqual({ [NO]: 'told' });
      // said once: the next challenge has its own line alone
      await open(`https://sudokui.app/daily/${DAY}?vs=200`, 'import');
      expect(g().notice, name).toBe('A challenge: solve it faster than 3:20');
    }
  });

  it('brought back by its own grid pasted into Import, says so once, on the board and from the slot', async () => {
    for (const from of ['board', 'slot']) {
      clearHelp();
      useGame.setState({ info: null, setAside: null });
      await startDaily();
      const { puzzle } = g().info!;
      play(3);
      g().requestHint();
      if (from === 'slot') await open(`https://sudokui.app/p/${EASY}/`);
      const line = from === 'slot' ? 'Back to today’s daily, where you left it' : 'Your game on this puzzle, where you left it';
      await g().importPuzzle(puzzle);
      expect(g()).toMatchObject({ assisted: true });
      expect(entries()).toBe(3);
      expect(g().notice, from).toBe(`${line}. ${TOLD}`);
      await g().importPuzzle(puzzle);
      expect(g().notice, from).toBe('Your game on this puzzle, where you left it');
      // and so does the address of its puzzle, pasted there
      useDailyStats.setState({ helped: { [NO]: 'used' } });
      await open(`https://sudokui.app/p/${puzzle}/`, 'import');
      expect(g().notice, from).toBe(`Your game on this puzzle, where you left it. ${TOLD}`);
    }
  });

  it('after a reload, a reload that lost the game, and the error screen’s Clear, has its help', async () => {
    await startDaily();
    g().check();
    await reload();
    expect(g().info?.dailyNo).toBe(NO);
    expect(g().assisted).toBe(true);
    g().restart();
    await reload();
    expect(entries()).toBe(0);
    expect(g().assisted).toBe(true);
    // the error screen clears the board in the save, and reloads
    play(4);
    await reload(() => {
      const left = boardCleared(storage.get(GAME)!);
      expect(left).toBeNull();
      storage.delete(GAME);
    });
    expect(g().info).toBeNull();
    expect(await startDaily()).toBe('started');
    expect(entries()).toBe(0);
    expect(g().assisted).toBe(true);
  });

  it('is told by the win screen, so the day opened once more says nothing of it again; and the first solve stands', async () => {
    await startDaily();
    g().requestHint();
    solveAll();
    const first = d().played[NO];
    expect(d().helped[NO]).toBe('told');
    newGame();
    expect(await startDaily()).toBe('started');
    expect(g().notice).toBe(`Daily puzzle for ${dayName(DAY, 'en-GB', DAY)}. Everyone gets this same board today`);
    expect(g().assisted).toBe(true);
    vi.advanceTimersByTime(30_000);
    useSettings.setState({ autoSendDaily: true });
    solveAll();
    await settle();
    expect(g().dailyKept).toBe(false);
    expect(d().played[NO]).toEqual(first);
    expect(posts).toEqual([]);
    const screen = winScreen();
    expect(screen).toMatch(/You solved this daily before with help, in \d+:\d\d\. A daily keeps the help used on it, so that solve stays your result\./);
    expect(screen).not.toMatch(/Restart|Send my time/);
  });

  it('says it of a day closed for new times too, where a clean solve would only be late', async () => {
    await startDaily();
    g().check();
    vi.setSystemTime(new Date(2026, 11, 30, 12, 0, 0));
    g().restart();
    solveAll();
    const screen = winScreen();
    expect(screen).toContain('A daily keeps the help used on it');
    expect(screen).not.toContain('closed for new times');
  });

  it('an untimed one says what happened to its time, and suggests no restart', async () => {
    await startDaily();
    g().viewSolution();
    solveAll();
    const screen = winScreen();
    expect(screen).toContain('Untimed: the solution was shown during play, so this time is kept out of records and challenges');
    expect(screen).toContain('A daily keeps the help used on it');
    expect(screen).not.toMatch(/Restart|timed run/);
  });
});

describe('a daily first solved without help', () => {
  const cleanFirst = async () => {
    await startDaily();
    solveAll();
    return d().played[NO];
  };

  it('stands, whatever help a replay takes: the replay sends nothing, and the first time can still go in, once', async () => {
    const first = await cleanFirst();
    expect(first.assisted).toBe(false);
    g().restart();
    expect(g().assisted).toBe(false);
    g().requestHint();
    solveAll();
    await settle();
    expect(d().helped).toEqual({});
    expect(d().played[NO]).toEqual(first);
    expect(posts).toEqual([]);
    // the replay had help and says so, suggesting nothing; the first time is offered as before
    const screen = winScreen();
    expect(screen).toContain('Solved with assistance');
    expect(screen).toContain('That time is the one that goes in.');
    expect(screen).toContain('Send my time');
    expect(screen).not.toMatch(/Restart|keeps the help/);
  });

  it('a replay with help, not yet begun, is not started over by a challenge link, which would clear that help', async () => {
    await cleanFirst();
    g().restart();
    g().check();
    vi.advanceTimersByTime(40_000);
    await open(`https://sudokui.app/daily/${DAY}?vs=300`);
    expect(g().assisted).toBe(true);
    expect(g().elapsedMs()).toBe(40_000);
    expect(d().helped).toEqual({});
  });

  it('and the switch still sends the first time after a later clean replay, with a helped one between', async () => {
    const first = await cleanFirst();
    g().restart();
    g().check();
    vi.advanceTimersByTime(30_000);
    solveAll();
    useSettings.setState({ autoSendDaily: true });
    g().restart();
    expect(g().assisted).toBe(false);
    solveAll();
    await settle();
    expect(posts.map((p) => [p.no, p.seconds, p.unassisted])).toEqual([[NO, first.seconds, true]]);
  });

  it('is not helped by study of the solved board, nor by help after Undo: it is the same solve', async () => {
    const first = await cleanFirst();
    g().check();
    g().viewSolution();
    g().jumpToStep(3);
    expect(g().assisted).toBe(true);
    g().undo();
    expect(g().won).toBe(true);
    g().undo();
    g().requestHint();
    expect(g()).toMatchObject({ won: false, assisted: true });
    // left there and reloaded, in the save as a game under way with help in it
    await reload();
    expect(d().helped).toEqual({});
    play();
    expect(g()).toMatchObject({ won: true, assisted: false });
    expect(d().played[NO]).toEqual(first);
    expect(dailyResultOf(g())).toMatchObject({ seconds: first.seconds, unassisted: true });
    expect(await d().submit(dailyResultOf(g())!)).toBe('accepted');
    g().restart();
    expect(g().assisted).toBe(false);
  });
});

describe('a game that is not counted', () => {
  it('an ordinary puzzle keeps the rule it had: Restart clears the help, and the win screen suggests it', () => {
    newGame();
    g().requestHint();
    solveAll();
    expect(winScreen()).toContain('Solved with assistance. Restart the puzzle for an unassisted run');
    g().restart();
    expect(g().assisted).toBe(false);
    solveAll();
    expect(winScreen()).toContain('Unassisted solve');
    expect(d().helped).toEqual({});
  });

  it('a daily played as a plain puzzle notes nothing for the day, and takes nothing from it', async () => {
    const { puzzle, score, level } = findDaily((await loadDailies())!, DAY)!;
    g().startGame(puzzle, score, level);
    g().requestHint();
    g().restart();
    expect(g().assisted).toBe(false);
    expect(d().helped).toEqual({});
    // and the day's own help does not reach the plain puzzle
    await startDaily();
    g().requestHint();
    g().startGame(puzzle, score, level);
    expect(g().info?.dailyNo).toBeUndefined();
    expect(g().assisted).toBe(false);
  });

  it('a daily derived from its date, before the published ones, has no number and no times: Restart clears its help', async () => {
    expect(await startDaily('2026-09-01')).toBe('started');
    expect(g().info).toMatchObject({ dailyKey: '2026-09-01' });
    expect(g().info?.dailyNo).toBeUndefined();
    g().requestHint();
    expect(d().helped).toEqual({});
    g().restart();
    expect(g().assisted).toBe(false);
  });

  it('help pressed on the blank board of a puzzle being typed in does not reach the daily behind it', async () => {
    await startDaily();
    play(3);
    g().startCustomEntry();
    g().check();
    g().markAssisted();
    expect(d().helped).toEqual({});
    g().cancelCustomEntry();
    expect(g().info?.dailyNo).toBe(NO);
    expect(g().assisted).toBe(false);
    expect(d().helped).toEqual({});
  });
});

describe('a door of the advent calendar', () => {
  const DOOR = adventNo(2026, 10);

  it('keeps its help as a daily does, under its own number, with words of its own', async () => {
    expect(await startDoor(2026, 10)).toBe('started');
    g().requestHint();
    expect(d().helped).toEqual({ [DOOR]: 'used' });
    g().restart();
    expect(g().assisted).toBe(true);
    newGame();
    await startDoor(2026, 10);
    expect(g().assisted).toBe(true);
    expect(g().notice).toBe(`Door 10 of the advent calendar. Everyone gets this same board. ${TOLD_DOOR}`);
    solveAll();
    expect(d().played[DOOR]).toMatchObject({ assisted: true });
    let screen = winScreen();
    expect(screen).toContain('A door keeps the help used on it, so this time stays out of everyone’s times. Your calendar still marks it as solved');
    expect(screen).not.toMatch(/Restart|Send my time|streak/);
    g().restart();
    solveAll();
    screen = winScreen();
    expect(screen).toMatch(/You solved this door before with help, in \d+:\d\d\. A door keeps the help used on it/);
    expect(screen).not.toMatch(/Restart|Send my time/);
    // the day's daily, and the next door, are games of their own
    await startDaily();
    expect(g().assisted).toBe(false);
    await startDoor(2026, 9);
    expect(g().assisted).toBe(false);
  });
});

describe('the note on the device', () => {
  it('is kept in the dailies’ save, for the 31 highest dailies and the 48 highest doors, as the solves are', () => {
    for (let no = 100; no >= 40; no--) d().noteHelp(no);
    for (let year = 2024; year <= 2026; year++) for (let door = 1; door <= 24; door++) d().noteHelp(adventNo(year, door));
    const numbers = Object.keys(d().helped).map(Number).sort((a, b) => a - b);
    expect(numbers.filter((no) => no <= 100)).toEqual(Array.from({ length: 31 }, (_, i) => 70 + i));
    expect(numbers.filter((no) => no > 100)).toHaveLength(48);
    expect(numbers).not.toContain(adventNo(2024, 24));
    expect(JSON.parse(storage.get(DAILY)!)).toMatchObject({ version: 2, state: { helped: { 100: 'used' } } });
    expect(JSON.parse(storage.get(DAILY_HELP_KEY)!)).toEqual(d().helped);
    // a day too old to be kept writes nothing, however often it is asked (at every change of its game)
    let writes = 0;
    const stop = useDailyStats.subscribe(() => writes++);
    for (let i = 0; i < 5; i++) d().noteHelp(39);
    d().noteHelp(100);
    stop();
    expect(writes).toBe(0);
  });

  it('never leaves the device: what is sent for another day does not carry it', async () => {
    await startDaily();
    g().requestHint();
    await startDaily('2026-12-09');
    solveAll();
    expect(await d().submit(dailyResultOf(g())!)).toBe('accepted');
    expect(Object.keys(posts[0]).sort()).toEqual(['grid', 'hints', 'no', 'seconds', 'token', 'unassisted']);
  });

  it('is written by the page that plays alone: a view notes nothing', async () => {
    await startDaily();
    const acts = vi.spyOn(page, 'acts').mockReturnValue(false);
    useGame.setState({ assisted: true });
    expect(d().helped).toEqual({});
    // given the play, it is noted at the start (src/main.tsx)
    acts.mockRestore();
    keepHelp();
    expect(d().helped).toEqual({ [NO]: 'used' });
  });

  it('an older build in another tab drops it from the save: the page that knows of it holds to it, drops the clean time that build left waiting, and saves it again', async () => {
    await startDaily();
    g().requestHint();
    // the older build plays on: Restart cleared the help there, the clean solve was kept as the day's, and its time waits (offline)
    const waiting = { no: NO, grid: g().info!.solution, seconds: 300, hints: 0, unassisted: true, auto: true };
    rewrite(DAILY, (s) => {
      delete s.helped;
      s.played = { [NO]: { date: DAY, level: 'Easy', score: 1, seconds: 300, assisted: false } };
      s.pending = { [NO]: waiting };
    });
    await useDailyStats.persist.rehydrate();
    expect(d().played[NO].assisted).toBe(false);
    expect(keepsHelp(d(), NO)).toBe(true);
    useSettings.setState({ autoSendDaily: true });
    await d().flushPending();
    expect(posts).toEqual([]);
    expect(d().pending).toEqual({});
    expect(JSON.parse(storage.get(DAILY)!).state).toMatchObject({ helped: { [NO]: 'used' }, pending: {} });
    // nor does the win screen offer that kept time
    g().restart();
    solveAll();
    await settle();
    expect(posts).toEqual([]);
    expect(winScreen()).not.toMatch(/Send my time|the one that goes in/);
  });

  it('that older build’s clean solve, still on the board as this page knows of the help, is offered nothing and told why', async () => {
    await startDaily();
    solveAll();
    expect(winScreen()).toContain('Send my time');
    useDailyStats.setState({ helped: { [NO]: 'used' } });
    const screen = winScreen();
    expect(screen).toContain('A daily keeps the help used on it');
    expect(screen).not.toContain('Send my time');
  });

  it('keeps help through a full reload into an older tab’s restart and queued time', async () => {
    useSettings.setState({ autoSendDaily: true });
    await startDaily();
    g().requestHint();
    const waiting = { no: NO, grid: g().info!.solution, seconds: 300, hints: 0, unassisted: true, auto: true };
    // Taking the play back after a move reloads the page, losing the
    // original in-memory note. The older build rewrote the daily save.
    await reload(() => {
      storage.delete(GAME);
      rewrite(DAILY, (s) => {
        delete s.helped;
        s.played = { [NO]: { date: DAY, level: 'Easy', score: 1, seconds: 300, assisted: false } };
        s.pending = { [NO]: waiting };
      });
    });
    expect(keepsHelp(d(), NO)).toBe(true);
    await d().flushPending();
    expect(posts).toEqual([]);
    expect(d().pending).toEqual({});
    await startDaily();
    expect(g().assisted).toBe(true);
  });

  it('checks help noted by another page without Web Locks, before a send and before recording a solve', async () => {
    await startDaily();
    storage.set(DAILY, JSON.stringify({ state: { helped: { [NO]: 'used' } }, version: 2 }));
    storage.set(DAILY_HELP_KEY, JSON.stringify({ [NO]: 'used' }));
    expect(d().helped).toEqual({});
    expect(await d().submit({ no: NO, grid: g().info!.solution, seconds: 300, hints: 0, unassisted: true })).toBe('refused');
    solveAll();
    expect(g()).toMatchObject({ assisted: true, solvedAssisted: true });
    expect(d().played[NO].assisted).toBe(true);
    expect(winScreen()).not.toContain('Send my time');
    expect(posts).toEqual([]);
  });

  it('a solve this page made without help stands, whatever help another page without Web Locks uses after it', async () => {
    await startDaily();
    solveAll();
    // the other page, which still shows the daily unsolved, uses a hint
    storage.set(DAILY_HELP_KEY, JSON.stringify({ [NO]: 'used' }));
    expect(winScreen()).toContain('Send my time');
    expect(await d().submit(dailyResultOf(g())!)).toBe('accepted');
    expect(posts).toHaveLength(1);
    // and a replay without help is recorded as one
    g().restart();
    expect(g().assisted).toBe(false);
    solveAll();
    expect(g()).toMatchObject({ assisted: false, solvedAssisted: false });
  });

  it('a daily another page without Web Locks helped says so as it opens here, once', async () => {
    storage.set(DAILY, JSON.stringify({ state: { helped: { [NO]: 'used' } }, version: 2 }));
    storage.set(DAILY_HELP_KEY, JSON.stringify({ [NO]: 'used' }));
    expect(d().helped).toEqual({});
    await startDaily();
    expect(g().assisted).toBe(true);
    expect(keepsHelp(d(), NO)).toBe(true);
    expect(g().notice).toContain(TOLD);
    newGame();
    await startDaily();
    expect(g().assisted).toBe(true);
    expect(g().notice).not.toContain(TOLD);
  });

  it('does not restore help from an orphaned note after an old build erased play history', async () => {
    await startDaily();
    g().check();
    await reload(() => {
      storage.delete(GAME);
      storage.delete(DAILY);
    });
    await startDaily();
    expect(g().assisted).toBe(false);
    solveAll();
    expect(d().played[NO].assisted).toBe(false);
    expect(storage.has(DAILY_HELP_KEY)).toBe(false);
  });

  it('a save from before it, or none, reads as nothing helped', () => {
    const now = { ...d(), helped: {} };
    expect(mergeKept({ tokens: {}, submitted: {}, pending: {}, played: {} }, now).helped).toEqual({});
    expect(mergeKept(undefined, now).helped).toEqual({});
    expect(mergeKept(migrateKept({ tokens: {}, submitted: {}, pending: {}, played: {}, helped: { 5: 'told' } }, 2), now).helped).toEqual({ 5: 'told' });
  });

  it('help a save doesn’t have any more is gone from the page that reads it; a build from before it was kept says nothing of it', () => {
    const now = { ...d(), helped: { 5: 'told' as const, 6: 'used' as const } };
    const save = { tokens: {}, submitted: {}, pending: {}, played: {} };
    expect(mergeKept({ ...save, helped: { 5: 'told' } }, now).helped).toEqual({ 5: 'told' });
    expect(mergeKept({ ...save, helped: {} }, now).helped).toEqual({});
    expect(mergeKept(save, now).helped).toEqual(now.helped);
  });
});

describe('what an earlier version left', () => {
  it('a daily it kept as solved with help is helped: a restart under way when the update comes has its help back', async () => {
    await startDaily();
    g().requestHint();
    solveAll();
    const first = d().played[NO];
    g().restart();
    play(5);
    // as the earlier version saved it: the restart without help, no note of any
    await reload(() => {
      rewrite(GAME, (s) => (s.assisted = false));
      rewrite(DAILY, (s) => delete s.helped);
      storage.delete(DAILY_HELP_KEY);
    });
    expect(entries()).toBe(5);
    expect(g().assisted).toBe(true);
    expect(d().helped).toEqual({ [NO]: 'used' });
    solveAll();
    await settle();
    expect(d().played[NO]).toEqual(first);
    expect(winScreen()).not.toContain('Send my time');
    // opened anew it is told once, as its old win screen suggested a restart
    clearHelp();
    newGame();
    await startDaily();
    expect(g().notice).toContain(TOLD);
  });

  it('a helped daily or door under way is noted as the update comes: on the board, in the slot, behind a puzzle being typed in, and behind one in the slot', async () => {
    const forget = () => {
      rewrite(DAILY, (s) => delete s.helped);
      storage.delete(DAILY_HELP_KEY);
    };
    const door = adventNo(2026, 10);
    // on the board, and in the slot
    await startDaily();
    play(3);
    g().requestHint();
    await startDoor(2026, 10);
    play(3);
    g().requestHint();
    expect(g().setAside?.info?.dailyNo).toBe(NO);
    await reload(forget);
    expect(d().helped).toEqual({ [NO]: 'used', [door]: 'used' });
    // so that nothing which clears them clears that
    useGame.setState({ info: null, setAside: null });
    await startDaily();
    expect(g().assisted).toBe(true);
    // behind a puzzle being typed in, and that one put into the slot
    useGame.setState({ info: null, setAside: null });
    await startDoor(2026, 10);
    play(3);
    g().startCustomEntry();
    g().select([0], false);
    g().input(5);
    await reload(forget);
    expect(d().helped).toEqual({ [door]: 'used' });
    g().openOver(() => (newGame(), true));
    expect(g().setAside?.customBackup?.info?.adventDoor).toBe(10);
    await reload(forget);
    expect(d().helped).toEqual({ [door]: 'used' });
  });

  it('a clean game under way, and a solved one, are left as they are', async () => {
    await startDaily();
    play(3);
    await reload(() => rewrite(DAILY, (s) => delete s.helped));
    expect(g().assisted).toBe(false);
    expect(d().helped).toEqual({});
    solveAll();
    await reload(() => rewrite(DAILY, (s) => delete s.helped));
    expect(g()).toMatchObject({ won: true, assisted: false });
    expect(d().helped).toEqual({});
    expect(winScreen()).toContain('Send my time');
  });
});
