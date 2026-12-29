/**
 * Whether a finished game's time counts (src/state/timing.ts): the bug of
 * 19 December 2026, where a Steps jump to the last step and one digit gave
 * a "World class" 0:17, a new personal best and a challenge to beat 0:17.
 *
 * Finishing and timing are two things. Every finished game is a
 * completion; only a game whose time counts goes into the timed record,
 * sets a time to beat and settles a challenge. Help that leaves the
 * solving to the player (Auto and Fill candidates, Check, hints, Scan, the
 * chain trainer) keeps the time, called assisted. Help that hands over the
 * solution (Steps opened during play, a Steps jump, a Check proof that
 * plays steps) does not. The decision holds through Undo, Redo, a reload
 * and the set-aside slot; studying a solved board changes nothing of its
 * solve; Restart starts with a time that counts (a daily keeps its help
 * through it: tests/helpedDaily.test.ts). The record from before
 * timed solves were kept apart is read as it was, any number of times.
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

/** every request made, and every result sent */
let requests: { method: string; url: string }[] = [];
let posts: any[] = [];
(globalThis as any).fetch = async (url: string, init?: RequestInit) => {
  const body = init?.body ? JSON.parse(String(init.body)) : undefined;
  requests.push({ method: init?.method ?? 'GET', url: String(url) });
  if (init?.method === 'POST') posts.push(body);
  const stats = { no: body?.no ?? 0, count: 3, median: null };
  return new Response(JSON.stringify({ ok: true, accepted: true, stats }), { status: 200, headers: { 'content-type': 'application/json' } });
};

const { useGame, solvePath, encodePosition } = await import('../src/state/gameStore');
const { useDailyStats } = await import('../src/state/dailyStats');
const { useSettings } = await import('../src/state/settings');
const { logoKey, numberedLogoPuzzle } = await import('../src/content/logoPuzzles');
const { useStats, foldBands, timedOf, TIMED_SINCE } = await import('../src/state/stats');
const { useTelemetry } = await import('../src/state/telemetry');
const { isTimed, untimedWhy, stepsWarns } = await import('../src/state/timing');
const { resultShare } = await import('../src/content/resultShare');
const { dailyLine, doorLine } = await import('../src/content/dailyLine');
const { dailyNumber, dailyDate } = await import('../src/content/dailies');
const { translator } = await import('../src/content/i18n');
const { stepsOrder } = await import('../src/engine/hintOrders');
const { VictoryDialog } = await import('../src/ui/Dialogs');
const { Controls } = await import('../src/ui/Controls');

/** the generated Easy (HoDoKu 438) of the report, periods for blanks */
const REPORT = '.39.7..4.8....3...........7.71.4.2..9.......6..8.3.97.2...........9....4.4..8.51.';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const OTHER = '8..6.2.5....89..6.67...5.......4.1.9.1.5.8.3.3.4.2.......7...92.3..89....9.2.4..6';

const g = () => useGame.getState();
const solution = () => g().info!.solution;
const play = (cell: number, digit: number) => {
  g().select([cell], false);
  g().input(digit);
};
/** every empty cell filled with its digit, a second apart */
const solveAll = () => {
  for (let i = 0; i < 81; i++) {
    if (g().cells[i].value) continue;
    vi.advanceTimersByTime(1000);
    play(i, Number(solution()[i]));
  }
  expect(g().won).toBe(true);
};
/** the path the Steps dialog lists, in the order a jump replays */
const path = (puzzle: string) => {
  const { useUniqueness, hintTechniques } = useSettings.getState();
  return solvePath(puzzle, stepsOrder(hintTechniques, useUniqueness, false));
};
/** the report's reproduction: Steps opened (the warning accepted), the last step jumped to */
const jumpToLast = (puzzle: string) => {
  g().viewSolution();
  g().jumpToStep(path(puzzle).length - 1);
};
const settle = () => new Promise((resolve) => queueMicrotask(() => queueMicrotask(() => resolve(null))));
const reload = async () => {
  const saved = storage.get('sudokui-game-v1')!;
  useGame.setState({ info: null, solved: false, won: false, untimed: false, solvedUntimed: null, paused: false, away: false, elapsedBefore: 0, history: [], future: [] });
  storage.set('sudokui-game-v1', saved);
  await useGame.persist.rehydrate();
};
/** a level's record before 2.0.0: one unassisted five-minute solve */
const LEGACY = { solves: 1, unassisted: 1, bestMs: 300_000, totalMs: 300_000 };
const t = translator();
/** a server render reads the stores' initial state: give it the one set here (as tests/newGameMenu.test.ts does) */
const drawn = (el: ReturnType<typeof createElement>) => {
  for (const store of [useGame, useStats, useSettings, useDailyStats] as { getState: () => object; getInitialState: () => object }[])
    Object.assign(store.getInitialState(), store.getState());
  return renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
};
/** the win screen as it is drawn now */
const winScreen = () => drawn(createElement(VictoryDialog, { onNewGame: () => {}, onClose: () => {}, onRecord: () => {} }));

let tracked: unknown[][] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(2026, 10, 11, 12, 0, 0));
  storage.clear();
  posts = [];
  requests = [];
  tracked = [];
  useSettings.setState({ autoSendDaily: false, dontCount: true, confirmAssist: true, celebrate: false });
  useTelemetry.setState({ track: (...a: unknown[]) => void tracked.push(a) } as never);
  useStats.setState({ bands: {}, dailyDays: [], logoRecords: {} });
  useDailyStats.setState({ tokens: {}, submitted: {}, pending: {}, stats: {}, played: {}, helped: {}, inFlight: {} });
  useGame.setState({ info: null, counted: false, solved: false, won: false, untimed: false, solvedUntimed: null, paused: false, away: false, history: [], future: [] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the one-digit shortcut of the report', () => {
  it('Easy 438: a jump to the last step and one digit is a completion, never a time, a best or a time to beat', () => {
    useStats.setState({ bands: { Easy: LEGACY } });
    g().startGame(REPORT, 438, 'Easy');
    vi.advanceTimersByTime(17_000);
    jumpToLast(REPORT);
    const left = g().cells.map((c, i) => (c.value ? -1 : i)).filter((i) => i >= 0);
    // the last step is a Full House: one digit of the player's own
    expect(left).toHaveLength(1);
    play(left[0], Number(solution()[left[0]]));
    expect(g().won).toBe(true);
    expect(Math.floor(g().elapsedMs() / 1000)).toBe(17);
    expect(g().solvedUntimed).toBe(true);
    expect(g().assisted).toBe(true);
    // one more completion; the old best and total untouched; nothing timed
    expect(useStats.getState().bands.Easy).toEqual({ ...LEGACY, solves: 2 });
    expect(timedOf(useStats.getState().bands.Easy).solves).toBe(0);
    // the anonymous count goes on as before: a completion, with help
    expect(tracked.filter((a) => a[0] === 'completed').map((a) => a[5])).toEqual([true]);
    // the win screen: no estimate, no best, the reason said, and the puzzle to share
    const screen = winScreen();
    expect(screen).not.toMatch(/World class|faster than|99\.9|new best/);
    expect(screen).toContain('Untimed: the solution was shown during play');
    expect(screen).toContain('Your 2nd Easy solve');
    expect(screen).toContain('Share puzzle');
    expect(screen).not.toContain('Challenge a friend');
    // what it shares: the plain link, no time and no time to beat
    const share = resultShare(t, { info: g().info!, secs: 17, assisted: true, untimed: true });
    expect(share.puzzleOnly).toBe(true);
    expect(share.text).toMatch(/^https:\/\/sudokui\.app\/p\//);
    expect(share.text).not.toMatch(/vs=|0:17/);
  });

  it('survives Undo, Redo and a reload, and the solve is recorded once', async () => {
    g().startGame(REPORT, 438, 'Easy');
    jumpToLast(REPORT);
    expect(g().untimed).toBe(true);
    // Undo the jump itself: the solution was seen all the same
    g().undo();
    expect(g().untimed).toBe(true);
    g().redo();
    await reload();
    expect(g().untimed).toBe(true);
    solveAll();
    g().undo();
    g().redo();
    await reload();
    expect(g().solvedUntimed).toBe(true);
    expect(useStats.getState().bands.Easy).toEqual({ solves: 1, unassisted: 0, bestMs: 0, totalMs: 0 });
  });

  it('Restart, and any new game, starts with a time that counts', () => {
    g().startGame(REPORT, 438, 'Easy');
    jumpToLast(REPORT);
    g().restart();
    expect(g().untimed).toBe(false);
    expect(g().assisted).toBe(false);
    solveAll();
    expect(g().solvedUntimed).toBe(false);
    expect(timedOf(useStats.getState().bands.Easy)).toMatchObject({ solves: 1 });
  });

  it('is kept by the set-aside slot, and comes back untimed', () => {
    g().startGame(REPORT, 438, 'Easy');
    // a game under way is kept (a board nobody played on is let go)
    const cell = g().cells.findIndex((c) => !c.value);
    play(cell, Number(solution()[cell]));
    g().viewSolution();
    g().openOver(() => (g().startGame(OTHER, 1290, 'Hard'), true));
    expect(g().untimed).toBe(false);
    expect(g().setAside?.untimed).toBe(true);
    g().backToSetAside();
    expect(g().info?.puzzle).toBe(REPORT);
    expect(g().untimed).toBe(true);
  });
});

describe('opening Steps, and the warning before it', () => {
  it('opened and closed without a jump, the time no longer counts: the whole route was on screen', () => {
    g().startGame(EASY, 196, 'Easy');
    g().viewSolution();
    solveAll();
    expect(g().solvedUntimed).toBe(true);
    expect(useStats.getState().bands.Easy).toEqual({ solves: 1, unassisted: 0, bestMs: 0, totalMs: 0 });
  });

  it('cancelled, nothing is handed over: the time counts as before', () => {
    g().startGame(EASY, 196, 'Easy');
    // the warning asked and was cancelled (Controls.tsx): Steps never opened
    g().askAssist('Steps');
    g().askAssist(null);
    solveAll();
    expect(g().solvedUntimed).toBe(false);
    expect(g().assisted).toBe(false);
    expect(timedOf(useStats.getState().bands.Easy).solves).toBe(1);
  });

  it('warns whatever help came before and with the ordinary question off, but not once the time counts for nothing', () => {
    useSettings.setState({ confirmAssist: false });
    g().startGame(EASY, 196, 'Easy');
    expect(stepsWarns(g())).toBe(true);
    // an assisted player: a hint is help, and the time still counts
    g().requestHint();
    expect(g().assisted).toBe(true);
    expect(stepsWarns(g())).toBe(true);
    g().viewSolution();
    expect(stepsWarns(g())).toBe(false);
    // a practice puzzle or a shared position counts for nothing already
    expect(stepsWarns({ info: { practiceTech: 'X_WING' }, untimed: false, solved: false })).toBe(false);
    expect(stepsWarns({ info: { practiceTech: null, fromPosition: true }, untimed: false, solved: false })).toBe(false);
  });

  it('the warning says what is at stake, with View steps and Cancel, and no way to stop it asking', () => {
    useSettings.setState({ confirmAssist: false });
    g().startGame(EASY, 196, 'Easy');
    g().requestHint();
    useGame.setState({ pendingAssist: 'Steps' });
    const question = drawn(createElement(Controls, { onShowSteps: () => {} }));
    expect(question).toContain('View the solution?');
    expect(question).toContain('Viewing the solution will exclude this time from records and challenges.');
    expect(question).toContain('View steps');
    expect(question).toContain('Cancel');
    expect(question).not.toContain('stop asking');
    // where the time counts for nothing already, Steps is asked about as any other help
    useGame.setState((s) => ({ pendingAssist: 'Steps', info: s.info && { ...s.info, fromPosition: true } }));
    const plain = drawn(createElement(Controls, { onShowSteps: () => {} }));
    expect(plain).not.toContain('View the solution?');
    expect(plain).toContain('Use, and stop asking');
  });

  it('an already assisted player keeps a time that counts until Steps opens', () => {
    g().startGame(EASY, 196, 'Easy');
    g().requestHint();
    g().check();
    solveAll();
    expect(g().solvedAssisted).toBe(true);
    expect(g().solvedUntimed).toBe(false);
    expect(useStats.getState().bands.Easy).toMatchObject({ solves: 1, unassisted: 0, timed: { solves: 1 } });
  });
});

describe('study after the solve', () => {
  it('Steps, a jump and the board solved again change nothing of the solve recorded, nor award another time', () => {
    g().startGame(EASY, 196, 'Easy');
    solveAll();
    const winMs = g().elapsedMs();
    expect(stepsWarns(g())).toBe(false);
    g().viewSolution();
    expect(g().untimed).toBe(false);
    g().jumpToStep(path(EASY).length - 1);
    expect(g().untimed).toBe(false);
    vi.advanceTimersByTime(60_000);
    solveAll();
    expect(g().solvedUntimed).toBe(false);
    expect(g().elapsedMs()).toBe(winMs);
    expect(useStats.getState().bands.Easy).toMatchObject({ solves: 1, timed: { solves: 1, bestMs: winMs } });
    // a solve undone and Steps opened on it: still study
    g().undo();
    expect(stepsWarns(g())).toBe(false);
    g().viewSolution();
    expect(g().untimed).toBe(false);
  });
});

describe('Check proofs', () => {
  it('a proof that only shows why stays with Check: assisted, and timed', () => {
    g().startGame(EASY, 196, 'Easy');
    // r1c1 is 4; a 3 already sits in the row: the proof highlights two cells
    play(0, 3);
    g().check();
    expect(g().proofs[0]).toMatchObject({ conflict: 2 });
    g().showProof(0);
    expect(g().untimed).toBe(false);
    // a one-step proof: the step shown as a hint, nothing played
    const [first] = path(EASY);
    useGame.setState({ proofs: [{ cell: 0, wrong: 3, right: 4, conflict: null, places: false, trail: false, useUniqueness: true, tech: first.tech, steps: [first] }] });
    g().showProof(0);
    expect(g().untimed).toBe(false);
    expect(g().assisted).toBe(true);
  });

  it('a proof that plays easier steps for the player ends the time’s counting', () => {
    g().startGame(EASY, 196, 'Easy');
    const [first, second] = path(EASY);
    useGame.setState({ proofs: [{ cell: 0, wrong: 3, right: 4, conflict: null, places: false, trail: false, useUniqueness: true, tech: second.tech, steps: [first, second] }] });
    g().showProof(0);
    expect(g().untimed).toBe(true);
    g().undo();
    expect(g().untimed).toBe(true);
  });
});

describe('help that keeps the time', () => {
  it('a full run with Auto candidates: assisted, timed, a best and a time to beat that say so', () => {
    useStats.setState({ bands: { Easy: LEGACY } });
    g().startGame(EASY, 196, 'Easy');
    g().toggleAutoCandidates();
    solveAll();
    const secs = Math.floor(g().elapsedMs() / 1000);
    expect(g().solvedAssisted).toBe(true);
    expect(g().solvedUntimed).toBe(false);
    expect(useStats.getState().bands.Easy).toEqual({ ...LEGACY, solves: 2, timed: { solves: 1, bestMs: g().elapsedMs(), totalMs: g().elapsedMs() } });
    const share = resultShare(t, { info: g().info!, secs, assisted: true, untimed: false });
    expect(share.puzzleOnly).toBe(false);
    expect(share.text).toContain('with assistance');
    expect(share.text).toContain(`vs=${secs}`);
    const screen = winScreen();
    expect(screen).toContain('Challenge a friend');
    expect(screen).toContain('Solved with assistance');
    expect(screen).not.toMatch(/World class|faster than|Untimed/);
  });

  it('an unassisted solve says so, with its time to beat', () => {
    g().startGame(EASY, 196, 'Easy');
    solveAll();
    const secs = Math.floor(g().elapsedMs() / 1000);
    const share = resultShare(t, { info: g().info!, secs, assisted: false, untimed: false });
    expect(share.text).toContain('no assists, every mark my own');
    const imported = resultShare(t, { info: { ...g().info!, opening: 'marked' }, secs, assisted: false, untimed: false });
    expect(imported.text).toContain('with imported pencil marks');
    expect(imported.text).not.toContain('every mark my own');
    expect(share.text).toContain(`vs=${secs}`);
  });

  it('a second timed solve that beats the first is a new best; an untimed one never is', () => {
    g().startGame(EASY, 196, 'Easy');
    solveAll();
    g().restart();
    // faster: half a second a cell
    for (let i = 0; i < 81; i++) {
      if (g().cells[i].value) continue;
      vi.advanceTimersByTime(500);
      play(i, Number(solution()[i]));
    }
    expect(winScreen()).toContain('Your 2nd Easy solve, a new best');
    g().restart();
    g().viewSolution();
    g().jumpToStep(path(EASY).length - 1);
    solveAll();
    const screen = winScreen();
    expect(screen).toContain('Your 3rd Easy solve');
    expect(screen).not.toContain('new best');
    expect(timedOf(useStats.getState().bands.Easy).solves).toBe(2);
  });
});

describe('games that start part-way, and challenges', () => {
  it('a shared position is a completion with no time; a practice puzzle stays out of the record', () => {
    expect(untimedWhy({ practiceTech: null, fromPosition: true }, false)).toBe('partWay');
    expect(untimedWhy({ practiceTech: 'X_WING' }, false)).toBe('practice');
    expect(untimedWhy({ practiceTech: null }, true)).toBe('solution');
    expect(isTimed({ practiceTech: null }, false)).toBe(true);
    g().startGame(EASY, 196, 'Easy');
    useGame.setState((s) => ({ info: s.info && { ...s.info, fromPosition: true, opening: encodePosition(s.cells, false) } }));
    solveAll();
    expect(useStats.getState().bands.Easy).toEqual({ solves: 1, unassisted: 1, bestMs: 0, totalMs: 0 });
    expect(resultShare(t, { info: g().info!, secs: 30, assisted: false, untimed: false }).puzzleOnly).toBe(true);
  });

  it('an incoming challenge is settled by a time that counts, and by no other', () => {
    g().startGame(EASY, 196, 'Easy');
    useGame.setState((s) => ({ info: s.info && { ...s.info, challenge: 3600 } }));
    solveAll();
    expect(winScreen()).toContain('Challenge beaten');
    g().restart();
    useGame.setState((s) => ({ info: s.info && { ...s.info, challenge: 3600 } }));
    g().viewSolution();
    solveAll();
    const screen = winScreen();
    expect(screen).toContain('Challenge not counted');
    expect(screen).not.toMatch(/Challenge (beaten|tied|missed)/);
  });
});

describe('a daily and a door', () => {
  const no = dailyNumber('2026-11-11')!;
  const startDaily = () => {
    g().startGame(EASY, 196, 'Easy', null, dailyDate(no));
    useGame.setState((s) => ({ info: s.info && { ...s.info, dailyNo: no } }));
  };

  it('an untimed daily sends nothing, the switch on, and its line shares the day’s puzzle alone', async () => {
    useSettings.setState({ autoSendDaily: true });
    startDaily();
    jumpToLast(EASY);
    solveAll();
    await settle();
    expect(requests.filter((r) => r.method === 'POST')).toEqual([]);
    const kept = useDailyStats.getState().played[no];
    expect(kept).toMatchObject({ assisted: true, untimed: true });
    const line = dailyLine(t, no, kept, undefined, undefined);
    expect(line).toBe(`sudokUI Daily #${no} · Easy (HoDoKu 196) · https://sudokui.app/daily/2026-11-11`);
    expect(resultShare(t, { info: g().info!, secs: 9, assisted: true, untimed: true, kept }).puzzleOnly).toBe(true);
  });

  it('an untimed daily followed by a clean replay: the first solve stands and nothing is sent, but the replay’s time counts in the player’s own record', async () => {
    startDaily();
    g().viewSolution();
    solveAll();
    await settle();
    expect(posts).toEqual([]);
    const first = useDailyStats.getState().played[no];
    expect(first).toMatchObject({ assisted: true, untimed: true });
    expect(timedOf(useStats.getState().bands.Easy).solves).toBe(0);
    useSettings.setState({ autoSendDaily: true });
    g().restart();
    // the help stays with the daily; the hand-over does not, as on any puzzle
    expect(g().assisted).toBe(true);
    expect(g().untimed).toBe(false);
    solveAll();
    await settle();
    expect(useDailyStats.getState().played[no]).toEqual(first);
    expect(posts).toEqual([]);
    expect(useStats.getState().bands.Easy).toMatchObject({ solves: 2, unassisted: 0 });
    expect(timedOf(useStats.getState().bands.Easy)).toMatchObject({ solves: 1 });
    // the day's line is the first solve's: the day alone, no time
    expect(dailyLine(t, no, useDailyStats.getState().played[no], undefined, undefined)).toBe(`sudokUI Daily #${no} · Easy (HoDoKu 196) · https://sudokui.app/daily/2026-11-11`);
  });

  it('an assisted daily with a time that counts says assisted, and still sends nothing', async () => {
    useSettings.setState({ autoSendDaily: true });
    startDaily();
    g().requestHint();
    solveAll();
    await settle();
    expect(posts).toEqual([]);
    const kept = useDailyStats.getState().played[no];
    expect(dailyLine(t, no, kept, undefined, undefined)).toContain(' · assisted · ');
  });

  it('a door’s line says assisted, and shares the door alone when untimed', () => {
    const played = { date: '2026-12-05', level: 'Hard' as const, score: 1200, seconds: 600, assisted: true };
    expect(doorLine(t, { year: 2026, door: 5, open: true }, played, undefined, undefined)).toContain(' · assisted · ');
    const untimed = doorLine(t, { year: 2026, door: 5, open: true }, { ...played, untimed: true }, undefined, undefined);
    expect(untimed).not.toMatch(/10:00|vs=/);
    expect(untimed).toContain('I opened door 5 of the sudokUI advent calendar · Hard (HoDoKu 1200)');
  });
});

describe('the record from before timed solves', () => {
  it('is read as it was, any number of times, and only timed solves set a best or an average', async () => {
    const before = {
      state: {
        techs: {},
        // an old band name folds into its level, as before
        bands: { Tricky: { solves: 2, unassisted: 1, bestMs: 17_000, totalMs: 317_000 }, Hard: { solves: 1, unassisted: 1, bestMs: 800_000, totalMs: 800_000 } },
        dailyDays: []
      },
      version: 0
    };
    storage.set('sudokui-stats-v1', JSON.stringify(before));
    await useStats.persist.rehydrate();
    const once = useStats.getState().bands;
    await useStats.persist.rehydrate();
    await useStats.persist.rehydrate();
    expect(useStats.getState().bands).toEqual(once);
    expect(once.Hard).toEqual({ solves: 3, unassisted: 2, bestMs: 17_000, totalMs: 1_117_000 });
    // the 0:17 is never a timed best: the timed record starts empty
    expect(timedOf(once.Hard)).toEqual({ solves: 0, bestMs: 0, totalMs: 0 });
    // folding a folded record changes nothing, timed figures included
    useStats.getState().recordSolve('Hard', 600_000, true, undefined, true);
    const now = useStats.getState().bands;
    expect(foldBands(now)).toEqual(now);
    expect(foldBands(foldBands(now))).toEqual(now);
    expect(now.Hard).toEqual({ solves: 4, unassisted: 3, bestMs: 17_000, totalMs: 1_117_000, timed: { solves: 1, bestMs: 600_000, totalMs: 600_000 } });
    // read again from storage: the same
    await useStats.persist.rehydrate();
    expect(useStats.getState().bands).toEqual(now);
    // an untimed finish is a completion alone
    useStats.getState().recordSolve('Hard', 17_000, false, undefined, false);
    expect(useStats.getState().bands.Hard).toEqual({ ...now.Hard, solves: 5 });
    expect(TIMED_SINCE).toBe('2.0.0');
  });

  it('two old records of one level fold with their timed figures', () => {
    const folded = foldBands({
      Tricky: { solves: 2, unassisted: 1, bestMs: 500_000, totalMs: 1_100_000, timed: { solves: 1, bestMs: 700_000, totalMs: 700_000 } },
      Hard: { solves: 1, unassisted: 1, bestMs: 0, totalMs: 0, timed: { solves: 1, bestMs: 650_000, totalMs: 650_000 } }
    });
    expect(folded.Hard).toEqual({ solves: 3, unassisted: 2, bestMs: 500_000, totalMs: 1_100_000, timed: { solves: 2, bestMs: 650_000, totalMs: 1_350_000 } });
  });
});

describe('the numbered S collection on this device', () => {
  const { level, puzzle, score } = numberedLogoPuzzle('Easy', 26);
  const key = logoKey(level, 26);

  it('keeps aided credit and only improves the best with a faster unassisted replay', async () => {
    const start = () => g().startGame(puzzle, score, level);
    start();
    g().check();
    solveAll();
    expect(useStats.getState().logoRecords).toEqual({ [key]: null });
    start();
    vi.advanceTimersByTime(5 * 60 * 60 * 1000);
    solveAll();
    const first = g().solvedMs!;
    expect(first).toBeGreaterThanOrEqual(5 * 60 * 60 * 1000);
    expect(useStats.getState().logoRecords[key]).toBe(first);
    start();
    g().check();
    solveAll();
    expect(useStats.getState().logoRecords[key]).toBe(first);
    start();
    solveAll();
    const best = g().solvedMs!;
    expect(best).toBeLessThan(first);
    start();
    vi.advanceTimersByTime(10_000);
    solveAll();
    const saved = storage.get('sudokui-stats-v1')!;
    useStats.setState({ logoRecords: {} });
    storage.set('sudokui-stats-v1', saved);
    await useStats.persist.rehydrate();
    expect(useStats.getState().logoRecords).toEqual({ [key]: best });
    expect(posts).toHaveLength(0);
  });

  it('never credits a Steps jump, a part-way position, a daily or an unrelated game', () => {
    g().startGame(puzzle, score, level);
    jumpToLast(puzzle);
    solveAll();
    g().startGame(puzzle, score, level);
    useGame.setState({ info: { ...g().info!, fromPosition: true } });
    solveAll();
    useStats.getState().recordSolve(level, 123, true, '2026-12-01', true, puzzle);
    g().startGame(EASY, 196, 'Easy');
    solveAll();
    expect(useStats.getState().logoRecords).toEqual({});
  });

  it('reads an older save without inferring solves and discards invalid records', async () => {
    for (const state of [{}, { logoRecords: { [key]: -1, 's1-Hard-51': 1000, 's1-Easy-2': '5' } }]) {
      storage.set('sudokui-stats-v1', JSON.stringify({ state, version: 0 }));
      await useStats.persist.rehydrate();
      expect(useStats.getState().logoRecords).toEqual({});
    }
  });
});

it('a saved win omits only undo records with no pencil marks to give back', () => {
  g().startGame(EASY, 196, 'Easy');
  const none = { corner: 0, center: 0, peerCorner: [], peerCenter: [] };
  const marks = [none, { ...none, corner: 4 }, { ...none, center: 8 }, { ...none, peerCorner: [2] }, { ...none, peerCenter: [4] }];
  const cells = g().cells.map((c, i) => ({ ...c, took: marks[i] }));
  const save = useGame.persist.getOptions().partialize!;
  const saved = JSON.parse(JSON.stringify(save({ ...g(), cells, won: true })));
  expect(saved.cells[0].took).toBeUndefined();
  expect(cells[0].took).toEqual(none);
  for (let i = 1; i < marks.length; i++) expect(saved.cells[i].took).toEqual(marks[i]);
});

it('a refused last move cannot advance the saved solve count twice after reload', async () => {
  g().startGame(EASY, 196, 'Easy');
  const write = localStorage.setItem;
  const count = () => JSON.parse(storage.get('sudokui-stats-v1')!).state.bands.Easy?.solves ?? 0;
  try {
    localStorage.setItem = (key, value) => {
      if (key === 'sudokui-game-v1' && JSON.parse(value).state.won) throw new Error('full');
      write(key, value);
    };
    solveAll();
    await settle();
    expect(useStats.getState().bands.Easy?.solves).toBe(1);
    expect(count()).toBe(0);
    // An unrelated later update must also wait for a durable board.
    useStats.setState({ ...useStats.getState() });
    expect(count()).toBe(0);
  } finally {
    localStorage.setItem = write;
  }
  g().undo();
  expect(count()).toBe(1);
  g().redo();
  expect(count()).toBe(1);
});
