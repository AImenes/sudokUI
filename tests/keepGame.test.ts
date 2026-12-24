/**
 * A game chosen inside the app keeps the one it opens over (docs/new-game.md,
 * "The game you were in"; docs/architecture.md, "A game is never lost"): a
 * level, Surprise me, a sudokUI puzzle, a rating aimed for, a practice, a
 * Learn example, the daily and a calendar door all put a game under way
 * aside, and one practice takes another's place without touching the slot.
 * There is one slot, so when it already holds a game and the board another,
 * one goes. Where both hold real work (a minute's play, or five digits of
 * the player's own) the player is asked first, and until the answer, or
 * after Cancel, nothing at all has changed: neither game, nor the clock,
 * nor the puzzles waiting to be dealt. The question itself is saved
 * nowhere, tells no hidden difficulty, and comes from no link. How it
 * looks and is pressed is tests/e2e/keepGame.spec.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { decodeReactText, withoutTags } from './htmlText';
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

const { useGame, whichToKeep, workIn, realWork, staying, underWay, encodePosition, REAL_WORK } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { useStats } = await import('../src/state/stats');
const { useTelemetry } = await import('../src/state/telemetry');
const { play: turn } = await import('../src/state/play');
const { filePoolEntries, poolSize, levelKey, techKey } = await import('../src/state/pools');
const { localDateKey, loadDailies } = await import('../src/content/dailies');
const { readAppLink } = await import('../src/content/share');
const { numberedLogoPuzzle, LOGO_COUNT } = await import('../src/content/logoPuzzles');
const { takeLogoPuzzle } = await import('../src/state/logoPuzzles');
const { playDaily, playDoor, openAppLink, backTo } = await import('../src/ui/links');
const { useNewGame, startFound, startExample, KeepGameDialog } = await import('../src/ui/Dialogs');
const { useLocales, loadLocale } = await import('../src/content/i18n');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
const S1 = numberedLogoPuzzle('Medium', 1);
const S2 = numberedLogoPuzzle('Medium', 2);
const TODAY = localDateKey();
const DEFAULTS = { ...useSettings.getState(), lang: 'en' as const, practiceFastForward: false };

const g = () => useGame.getState();
const empties = () => [...g().info!.puzzle].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);
/** the first n empty cells hold their digits, entered as the player enters them (a digit there already stays: pressed again it would go) */
const enter = (n: number) => {
  const { solution } = g().info!;
  for (const cell of empties().slice(0, n)) {
    if (g().cells[cell].value) continue;
    g().select([cell], false);
    g().input(Number(solution[cell]));
  }
};
const typeIn = (n: number, puzzle = EASY) => {
  const cells = [...puzzle].map((ch, i) => (ch === '.' ? -1 : i)).filter((i) => i >= 0);
  for (const cell of cells.slice(0, n)) {
    if (g().cells[cell].value) continue;
    g().select([cell], false);
    g().input(Number(puzzle[cell]));
  }
};
const digits = (cells = g().cells) => cells.filter((c) => !c.given && c.value).length;
/** so many seconds on the clock */
const played = (seconds: number) => useGame.setState({ elapsedBefore: seconds * 1000, startedAt: Date.now() });
const pass = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);
const open = (address: string, from: 'boot' | 'tab' | 'import' = 'tab') => openAppLink(readAppLink(new URL(address))!, from);

/** a game of `puzzle` with so many digits and seconds, over whatever was on the board */
const game = (puzzle: string, score: number, level: 'Easy' | 'Hard', n: number, seconds = 0) => {
  g().openOver(() => (g().startGame(puzzle, score, level), true));
  enter(n);
  played(seconds);
};
/** the common case: the Hard game waits in the slot, the Easy one is on the board, and both hold real work */
const two = () => {
  game(HARD, 1348, 'Hard', 6, 600);
  game(EASY, 196, 'Easy', 5, 90);
  expect(g()).toMatchObject({ info: { puzzle: EASY }, setAside: { info: { puzzle: HARD } }, letGo: null });
};
/** Two puzzles being typed in, each over a different game in progress. Both have null info. */
const twoEntries = () => {
  game(HARD, 1348, 'Hard', 6, 600);
  g().startCustomEntry();
  typeIn(7, S1.puzzle);
  game(EASY, 196, 'Easy', 5, 90);
  g().startCustomEntry();
  typeIn(8, S2.puzzle);
};
/** everything there is to lose, as it is: the board, the slot, the clock, what is said */
const all = () => {
  const { info, cells, custom, customBackup, setAside, won, paused, notice, letGo, history } = g();
  return { info, cells, custom, customBackup, setAside, won, paused, notice, letGo, history, ms: g().elapsedMs() };
};
const entry = (over: Partial<PoolEntry> = {}): PoolEntry => ({ puzzle: S1.puzzle, score: S1.score, level: S1.level, techs: [], ...over });

/** the app's own way in (useNewGame), held outside a page */
const starter = () => {
  let way!: ReturnType<typeof useNewGame>['start'];
  renderToStaticMarkup(createElement(() => ((way = useNewGame().start), null)));
  return way;
};
/** what waits on promises already settled has run */
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  storage.clear();
  made.waiting.length = 0;
  useSettings.setState({ ...DEFAULTS, dontCount: false, countPlays: false });
  useTelemetry.setState({ track: () => {} } as never);
  useStats.setState({ recordSolve: () => {} } as never);
  g().answerKeep(null);
  useGame.setState({
    info: null, custom: false, customBackup: null, setAside: null, won: false, solved: false, paused: false,
    history: [], future: [], notice: null, letGo: null, away: false, chain: null, elapsedBefore: 0, startedAt: Date.now()
  });
  await loadDailies();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('real work', () => {
  const cell = (over = {}) => ({ value: 0, given: false, corner: 0, center: 0, excluded: 0, colors: [] as number[], ...over });

  it('is a minute of playing time, or five digits of the player’s own', () => {
    g().startGame(HARD, 1348, 'Hard');
    expect(REAL_WORK).toEqual({ seconds: 60, digits: 5 });
    enter(4);
    played(59);
    expect(realWork({ ...g(), elapsedBefore: 59_999 })).toBe(false);
    expect(realWork({ ...g(), elapsedBefore: 60_000 })).toBe(true);
    enter(5);
    expect(realWork({ ...g(), elapsedBefore: 0 })).toBe(true);
  });

  it('is not the givens, a candidate fill, nor any mark', () => {
    g().startGame(HARD, 1348, 'Hard');
    g().fillCandidates();
    expect(underWay(g())).toBe(true);
    expect(workIn(g())).toMatchObject({ digits: 0, seconds: 0 });
    expect(workIn(g()).cells).toBeGreaterThan(40);
    expect(realWork(g())).toBe(false);
  });

  it('is not what the board opened with: a friend’s position with twelve digits holds none until the player adds five', () => {
    g().startGame(HARD, 1348, 'Hard');
    enter(12);
    expect(workIn(g()).digits).toBe(12);
    // as a position opens: the board it came with is its opening (GameInfo.opening)
    useGame.setState({ info: { ...g().info!, opening: encodePosition(g().cells, false) } });
    expect(workIn(g()).digits).toBe(0);
    enter(17);
    expect(workIn(g()).digits).toBe(5);
  });

  it('counts a typed puzzle’s digits, and the game behind it, whose clock is the only one that counts', () => {
    game(HARD, 1348, 'Hard', 3, 45);
    g().startCustomEntry();
    typeIn(1);
    // typing takes time, which is no play
    played(900);
    expect(workIn(g())).toMatchObject({ digits: 4, seconds: 45 });
    expect(realWork(g())).toBe(false);
    typeIn(2);
    expect(realWork(g())).toBe(true);
    // a game behind it that was won, or never begun, adds nothing
    useGame.setState({ customBackup: { ...g().customBackup!, won: true, elapsedBefore: 600_000 } });
    expect(workIn(g())).toMatchObject({ digits: 2, seconds: 0 });
    expect(realWork(g())).toBe(false);
  });

  it('counts no cells of a solved game behind a typed puzzle: one digit typed over it does not beat four that wait', async () => {
    g().startCustomEntry();
    typeIn(4);
    await startFound(S1);
    expect(g().setAside).toMatchObject({ custom: true });
    enter(81);
    expect(g().won).toBe(true);
    g().startCustomEntry();
    typeIn(1);
    expect(workIn(g()).cells).toBe(1);
    await startFound(S2);
    expect(g().setAside!.cells.filter((c) => c.value)).toHaveLength(4);
  });

  it('reads a clock that a save garbled as no time at all', () => {
    const bad = { info: null, cells: [cell()], elapsedBefore: Number.NaN };
    expect(realWork(bad)).toBe(false);
    expect(realWork({ ...bad, elapsedBefore: -5 })).toBe(false);
  });
});

describe('which stays when nobody is asked', () => {
  const of = (digits: number, seconds: number, marks = 0) => ({
    info: { puzzle: '.'.repeat(81) } as never,
    cells: Array.from({ length: 81 }, (_, i) => ({ value: i < digits ? 1 : 0, given: false, corner: i >= digits && i < digits + marks ? 2 : 0, center: 0, excluded: 0, colors: [] as number[] })),
    elapsedBefore: seconds * 1000
  });

  it('is the one that holds real work', () => {
    expect(staying(of(1, 70), of(4, 59, 60))).toBe('board');
    expect(staying(of(4, 59, 60), of(5, 1))).toBe('slot');
  });

  it('of two alike the one played longer, then the one with more cells, then the one on the board', () => {
    expect(staying(of(9, 100), of(5, 101))).toBe('slot');
    expect(staying(of(1, 20), of(4, 10, 30))).toBe('board');
    expect(staying(of(2, 20), of(2, 20, 1))).toBe('slot');
    // the clock is read as it shows, in whole seconds
    expect(staying(of(2, 20.2), of(2, 20.9))).toBe('board');
  });
});

describe('a game chosen in the app', () => {
  it('puts the one under way aside, whatever the way in', async () => {
    const start = starter();
    const ways: [string, () => Promise<unknown>][] = [
      ['a level', () => (filePoolEntries([entry()]), start({ kind: 'level', level: 'Medium' }))],
      ['Surprise me', () => (filePoolEntries([entry()]), start({ kind: 'level', level: 'Medium' }, { secret: true }))],
      ['a practice', () => (filePoolEntries([entry({ techs: ['X_WING'] })]), start({ kind: 'tech', tech: 'X_WING' }))],
      ['a numbered S, or a rating aimed for', () => startFound(S1)],
      ['a random S', () => startFound(() => S2)],
      ['a Learn example', () => startExample(S1.puzzle, S1, 'X_WING')],
      ['the daily', () => playDaily()]
    ];
    for (const [name, go] of ways) {
      useGame.setState({ info: null, setAside: null });
      g().startGame(HARD, 1348, 'Hard');
      enter(2);
      await go();
      expect(g().info?.puzzle, name).not.toBe(HARD);
      expect(g().setAside?.info?.puzzle, name).toBe(HARD);
      expect(digits(g().setAside!.cells), name).toBe(2);
      expect(g().keepAsk, name).toBeNull();
      expect(!!g().info?.secret, name).toBe(name === 'Surprise me');
    }
  });

  it('keeps nothing of a game never begun, or won', async () => {
    g().startGame(HARD, 1348, 'Hard');
    await startFound(S1);
    expect(g().setAside).toBeNull();
    enter(81);
    expect(g().won).toBe(true);
    played(600);
    await startFound(S2);
    expect(g()).toMatchObject({ info: { puzzle: S2.puzzle }, setAside: null });
    // with a game in the slot, a won one on the board is no rival: nothing is asked, and the slot keeps its own
    game(HARD, 1348, 'Hard', 6, 600);
    game(EASY, 196, 'Easy', 81, 300);
    expect(g().won).toBe(true);
    await startFound(S1);
    expect(g()).toMatchObject({ info: { puzzle: S1.puzzle }, setAside: { info: { puzzle: HARD } }, keepAsk: null, letGo: null });
  });

  it('keeps nothing of a board only the chain trainer was opened on, and lets no game go for it', async () => {
    game(HARD, 1348, 'Hard', 4, 50);
    game(EASY, 196, 'Easy', 0, 70);
    // the auto candidates it switched on go off again as it closes: the player wrote nothing here
    g().startChain();
    expect(g()).toMatchObject({ autoCandidates: true, setAside: { info: { puzzle: HARD } } });
    expect(g().chainHandover).not.toBeNull();
    await startFound(S1);
    expect(g()).toMatchObject({ info: { puzzle: S1.puzzle }, setAside: { info: { puzzle: HARD } }, letGo: null });
    // nor does Back to it leave it in the slot
    played(70);
    g().startChain();
    g().backToSetAside();
    expect(g()).toMatchObject({ info: { puzzle: HARD }, setAside: null });
  });

  it('lets the lesser of two go without a question, and says which', async () => {
    game(HARD, 1348, 'Hard', 6, 600);
    game(EASY, 196, 'Easy', 2, 20);
    await startFound(S1);
    expect(g().keepAsk).toBeNull();
    expect(g().setAside?.info?.puzzle).toBe(HARD);
    expect(g().letGo).toBe('Only one game in progress is kept at a time: your Easy game is gone, your Hard game is kept');
    enter(1);
    played(70);
    useGame.setState({ setAside: { ...g().setAside!, elapsedBefore: 30_000, cells: g().setAside!.cells.map((c) => (c.given ? c : { ...c, value: 0 })) } });
    await startFound(S2);
    expect(g().setAside?.info?.puzzle).toBe(S1.puzzle);
    expect(g().letGo).toContain(`your Hard game is gone, your Medium game (HoDoKu rating ${S1.score}) is kept`);
  });
});

describe('a sudokUI puzzle', () => {
  it('that waits in the slot comes back where it was left, never as a second copy', async () => {
    await startFound(S1);
    enter(7);
    played(120);
    await startFound(S2);
    enter(6);
    played(80);
    const chosen = vi.fn();
    // both hold real work, and they change places: nothing goes, so nothing is asked
    expect(await startFound(S1, chosen)).toBe(true);
    expect(chosen).toHaveBeenCalledOnce();
    expect(g()).toMatchObject({ info: { puzzle: S1.puzzle }, setAside: { info: { puzzle: S2.puzzle } }, letGo: null });
    expect(digits()).toBe(7);
    expect(g().elapsedMs()).toBe(120_000);
    expect(g().notice).toMatch(/^Back to your Medium game .*, where you left it$/);
  });

  it('on the board already goes on as it is; solved, it starts again', async () => {
    await startFound(S1);
    enter(3);
    const before = g().cells;
    expect(await startFound(S1)).toBe(true);
    expect(g().cells).toBe(before);
    enter(81);
    expect(g().solved).toBe(true);
    await startFound(S1);
    expect(g()).toMatchObject({ info: { puzzle: S1.puzzle }, won: false, setAside: null });
    expect(digits()).toBe(0);
  });

  it('behind a puzzle being typed in comes back too, and the typed puzzle is asked about when it is one of two', async () => {
    game(HARD, 1348, 'Hard', 6, 600);
    await startFound(S1);
    enter(6);
    g().startCustomEntry();
    typeIn(8);
    const before = all();
    const going = startFound(S1);
    // the typed digits and the Hard game both want the slot; S1 comes back whatever the answer
    expect(g().keepAsk).toMatchObject({ board: { custom: true, customBackup: null }, slot: { info: { puzzle: HARD } } });
    g().answerKeep(null);
    expect(await going).toBe(false);
    expect(all()).toEqual(before);
    const again = startFound(S1);
    g().answerKeep('slot');
    expect(await again).toBe(true);
    expect(g()).toMatchObject({ custom: false, info: { puzzle: S1.puzzle }, setAside: { info: { puzzle: HARD } } });
    expect(digits()).toBe(6);
    expect(g().letGo).toBe('Only one game in progress is kept at a time: the puzzle you were typing in is gone, your Hard game is kept');
  });

  it('is not taken for the daily, a practice or a friend’s position on the same puzzle', async () => {
    g().startGame(S1.puzzle, S1.score, S1.level, 'X_WING');
    enter(3);
    await startFound(S1);
    expect(g().info).toMatchObject({ puzzle: S1.puzzle, practiceTech: null });
    expect(digits()).toBe(0);
    expect(g().setAside?.info?.practiceTech).toBe('X_WING');
  });

  it('drawn at random is not the one on the board nor the one that waits, while there is another', () => {
    const level = S1.level;
    for (let i = 0; i < LOGO_COUNT - 2; i++) {
      const { puzzle } = takeLogoPuzzle(level, S1.puzzle, undefined, S2.puzzle);
      expect([S1.puzzle, S2.puzzle]).not.toContain(puzzle);
    }
  });
});

describe('practice', () => {
  it('takes the place of the practice on the board, and the slot is left alone', async () => {
    const start = starter();
    game(HARD, 1348, 'Hard', 6, 600);
    filePoolEntries([entry({ techs: ['X_WING'] })]);
    await start({ kind: 'tech', tech: 'X_WING' });
    expect(g()).toMatchObject({ info: { practiceTech: 'X_WING' }, setAside: { info: { puzzle: HARD } } });
    enter(9);
    played(900);
    const kept = g().setAside;
    // Next puzzle, another technique, and an example from Learn
    filePoolEntries([entry({ puzzle: S2.puzzle, score: S2.score, techs: ['X_WING'] })]);
    await start({ kind: 'tech', tech: 'X_WING' });
    expect(g().info).toMatchObject({ puzzle: S2.puzzle, practiceTech: 'X_WING' });
    enter(9);
    await startExample(EASY, { score: 196, level: 'Easy' }, 'NAKED_PAIR');
    expect(g().info).toMatchObject({ puzzle: EASY, practiceTech: 'NAKED_PAIR' });
    expect(g().setAside).toBe(kept);
    expect(g()).toMatchObject({ keepAsk: null, letGo: null });
  });

  it('over a game, or a game over practice, is as any other: the practice waits in the slot, and is asked about', async () => {
    const start = starter();
    filePoolEntries([entry({ techs: ['X_WING'] })]);
    await start({ kind: 'tech', tech: 'X_WING' });
    enter(6);
    game(HARD, 1348, 'Hard', 6);
    expect(g().setAside?.info?.practiceTech).toBe('X_WING');
    const going = start({ kind: 'tech', tech: 'NAKED_PAIR' });
    expect(g().keepAsk).not.toBeNull();
    g().answerKeep(null);
    expect(await going).toBe(false);
  });
});

describe('the question', () => {
  it('is asked only where both hold real work', () => {
    game(HARD, 1348, 'Hard', 6, 600);
    expect(whichToKeep()).toBeUndefined();
    game(EASY, 196, 'Easy', 4, 59);
    expect(whichToKeep()).toBeUndefined();
    played(60);
    expect(whichToKeep()).toBeInstanceOf(Promise);
    expect(g().keepAsk).toMatchObject({ board: { info: { puzzle: EASY } }, slot: { info: { puzzle: HARD } } });
  });

  it('comes before anything opens, and Cancel changes nothing at all: not the games, the clock, the pools nor the S draw', async () => {
    two();
    const start = starter();
    filePoolEntries([entry({ techs: ['X_WING'] })]);
    const before = all();
    const drew = vi.fn(() => S1);
    const chosen = vi.fn();
    const ways: [string, () => Promise<unknown>, unknown][] = [
      ['a level', () => start({ kind: 'level', level: 'Medium' }, { chosen }), false],
      ['Surprise me', () => start({ kind: 'level', level: 'Medium' }, { secret: true, chosen }), false],
      ['a practice', () => start({ kind: 'tech', tech: 'X_WING' }, { chosen }), false],
      ['an S', () => startFound(S1, chosen), false],
      ['a random S', () => startFound(drew, chosen), false],
      ['an example', () => startExample(S1.puzzle, S1, 'X_WING', chosen), false],
      ['the daily', () => playDaily(chosen), 'dropped'],
      ['a door', () => playDoor(2026, 3, chosen), 'dropped']
    ];
    for (const [name, go, none] of ways) {
      // (a door opens in December only)
      if (name === 'a door') vi.setSystemTime(new Date(2026, 11, 5, 12));
      played(90);
      const going = go();
      expect(g().keepAsk, name).toMatchObject({ board: { info: { puzzle: EASY } }, slot: { info: { puzzle: HARD } } });
      expect(g().info, name).toBe(before.info);
      g().answerKeep(null);
      expect(await going, name).toBe(none);
      expect(all(), name).toEqual(before);
      expect(g().keepAsk, name).toBeNull();
    }
    expect(chosen).not.toHaveBeenCalled();
    expect(drew).not.toHaveBeenCalled();
    expect(made.waiting).toHaveLength(0);
    expect(poolSize(levelKey('Medium'))).toBe(1);
    expect(poolSize(techKey('X_WING'))).toBe(1);
  });

  it.each([
    ['board', EASY, 'your Hard game is gone, your Easy game is kept'],
    ['slot', HARD, 'your Easy game is gone, your Hard game is kept']
  ] as const)('answered %s keeps that game whole, opens the one chosen, and the toast says which went', async (keep, puzzle, said) => {
    two();
    const start = starter();
    filePoolEntries([entry()]);
    const chosen = vi.fn();
    const going = start({ kind: 'level', level: 'Medium' }, { chosen });
    const kept = keep === 'board' ? g().cells.map((c) => c.value) : g().setAside!.cells.map((c) => c.value);
    g().answerKeep(keep);
    expect(await going).toBe(true);
    expect(chosen).toHaveBeenCalledOnce();
    expect(g()).toMatchObject({ info: { puzzle: S1.puzzle }, setAside: { info: { puzzle } }, keepAsk: null });
    expect(g().setAside!.cells.map((c) => c.value)).toEqual(kept);
    expect(g().setAside!.elapsedBefore).toBe(keep === 'board' ? 90_000 : 600_000);
    expect(g().letGo).toBe(`Only one game in progress is kept at a time: ${said}`);
  });

  it('holds for the daily and a calendar door, each asked once, and once only for the daily that waits itself', async () => {
    two();
    let going: Promise<unknown> = playDaily();
    g().answerKeep('slot');
    expect(await going).toBe('started');
    expect(g()).toMatchObject({ info: { dailyKey: TODAY }, setAside: { info: { puzzle: HARD } } });
    enter(6);
    vi.setSystemTime(new Date(2026, 11, 5, 12));
    // a door whose day has not come asks nothing: it opens nothing
    expect(await playDoor(2026, 24)).toBe('locked');
    played(90);
    going = playDoor(2026, 3);
    expect(g().keepAsk).not.toBeNull();
    g().answerKeep('board');
    expect(await going).toBe('started');
    expect(g()).toMatchObject({ info: { adventDoor: 3 }, setAside: { info: { dailyKey: TODAY } } });
    // the door on the board, asked for again: there it is
    enter(6);
    expect(await playDoor(2026, 3)).toBe('resumed');
    expect(g().keepAsk).toBeNull();
  });

  it('stops the clock while it stands, and starts it again from there', async () => {
    two();
    const going = startFound(S1);
    pass(300);
    expect(g().elapsedMs()).toBe(90_000);
    g().answerKeep(null);
    await going;
    pass(5);
    expect(g().elapsedMs()).toBe(95_000);
    expect(g().paused).toBe(false);
  });

  it('stands through a page hidden and shown again, which pauses the game as ever', async () => {
    two();
    const going = startFound(S1);
    pass(20);
    g().setAway(true);
    pass(60);
    g().setAway(false);
    pass(60);
    expect(g().keepAsk).not.toBeNull();
    expect(g()).toMatchObject({ paused: true });
    expect(g().elapsedMs()).toBe(90_000);
    g().answerKeep('board');
    expect(await going).toBe(true);
    expect(g()).toMatchObject({ paused: false, setAside: { info: { puzzle: EASY }, elapsedBefore: 90_000 } });
  });

  it('is about the two games it named: swapped by Back to it while the day’s list was on its way, they are asked about afresh', async () => {
    two();
    // (the answer in, the list is fetched; meanwhile the note's Back to it)
    const going = playDaily(() => queueMicrotask(() => g().backToSetAside()));
    g().answerKeep('board');
    await vi.waitFor(() => expect(g().keepAsk).toMatchObject({ board: { info: { puzzle: HARD } }, slot: { info: { puzzle: EASY } } }));
    // the Easy game was the one to keep, and it waits in the slot now
    g().answerKeep('slot');
    expect(await going).toBe('started');
    expect(g()).toMatchObject({ info: { dailyKey: TODAY }, setAside: { info: { puzzle: EASY } } });
    expect(g().letGo).toContain('your Hard game is gone, your Easy game is kept');
  });

  it('asks again when Back to it swaps two typed puzzles while the daily loads', async () => {
    twoEntries();
    const chosen = g().cells;
    const going = playDaily(() => queueMicrotask(() => g().backToSetAside()));
    g().answerKeep('board');
    await vi.waitFor(() => expect(g().keepAsk?.slot.cells).toEqual(chosen));
    g().answerKeep('slot');
    expect(await going).toBe('started');
    expect(g().setAside?.cells).toEqual(chosen);
    expect(g().setAside?.customBackup?.info?.puzzle).toBe(EASY);
  });

  it('asks again when another puzzle is typed in from the start while the daily loads', async () => {
    twoEntries();
    const slot = g().setAside!.cells;
    const going = playDaily(() => queueMicrotask(() => {
      g().cancelCustomEntry();
      g().startCustomEntry();
      typeIn(9, S1.puzzle);
    }));
    g().answerKeep('slot');
    await vi.waitFor(() => expect(g().keepAsk).not.toBeNull());
    expect(digits()).toBe(9);
    g().answerKeep(null);
    await going;
    expect(g()).toMatchObject({ custom: true, letGo: null });
    expect(digits()).toBe(9);
    expect(g().setAside!.cells).toBe(slot);
  });

  it('leaves a paused game paused', async () => {
    two();
    g().togglePause();
    const going = startFound(S1);
    pass(60);
    g().answerKeep(null);
    await going;
    pass(60);
    expect(g().paused).toBe(true);
    expect(g().elapsedMs()).toBe(90_000);
  });

  it('is saved nowhere: a reload while it stands finds both games where they were, and nothing asked', async () => {
    two();
    void startFound(S1);
    expect(g().keepAsk).not.toBeNull();
    const saved = storage.get('sudokui-game-v1')!;
    expect(saved).not.toContain('keepAsk');
    useGame.setState({ info: null, setAside: null, cells: [] });
    storage.set('sudokui-game-v1', saved);
    await useGame.persist.rehydrate();
    expect(g()).toMatchObject({ info: { puzzle: EASY }, setAside: { info: { puzzle: HARD } }, keepAsk: null });
    expect(digits()).toBe(5);
    expect(digits(g().setAside!.cells)).toBe(6);
    expect(g().elapsedMs()).toBe(90_000);
  });

  it('goes, and opens nothing, when another game comes onto the board under it: a link, or Back to it', async () => {
    two();
    const going = startFound(S1);
    await open(`https://sudokui.app/p/${S2.puzzle}/`);
    expect(g().keepAsk).toBeNull();
    expect(await going).toBe(false);
    expect(g().info?.puzzle).toBe(S2.puzzle);
    // the clock of the game that came in runs
    pass(3);
    expect(g().elapsedMs()).toBe(3000);
  });

  it('is the newest way in’s: a second one asked meanwhile takes its place', async () => {
    two();
    const first = startFound(S1);
    const second = playDaily();
    expect(await first).toBe(false);
    g().answerKeep('board');
    expect(await second).toBe('started');
    expect(g()).toMatchObject({ info: { dailyKey: TODAY }, setAside: { info: { puzzle: EASY } } });
  });

  it('is asked by no page that does not hold the play, and an answer there opens nothing', async () => {
    two();
    const going = startFound(S1);
    vi.spyOn(turn, 'acts').mockReturnValue(false);
    const before = all();
    g().answerKeep('board');
    expect(await going).toBe(false);
    expect(await startFound(S2)).toBe(false);
    expect(await starter()({ kind: 'level', level: 'Medium' })).toBe(false);
    // no way in raises the question there either, the daily, a door and an example among them
    vi.setSystemTime(new Date(2026, 11, 5, 12));
    const ways: (() => Promise<unknown>)[] = [() => playDaily(), () => playDoor(2026, 3), () => startExample(S1.puzzle, S1, 'X_WING')];
    for (const go of ways) {
      const going = go();
      expect(g().keepAsk).toBeNull();
      expect([false, 'dropped']).toContain(await going);
    }
    vi.useRealTimers();
    expect({ ...all(), ms: before.ms }).toEqual(before);
  });
});

describe('a puzzle still being made', () => {
  it('drops the result when two typed puzzles swapped after the answer', async () => {
    twoEntries();
    const making = starter()({ kind: 'level', level: 'Medium' });
    g().answerKeep('board');
    await vi.waitFor(() => expect(made.waiting).toHaveLength(1));
    g().backToSetAside();
    const swapped = all();
    made.waiting[0](entry());
    expect(await making).toBe(false);
    expect(all()).toEqual(swapped);
  });

  it('drops the result when another puzzle was typed in from the start after the answer', async () => {
    twoEntries();
    const making = starter()({ kind: 'level', level: 'Medium' });
    g().answerKeep('slot');
    await vi.waitFor(() => expect(made.waiting).toHaveLength(1));
    g().cancelCustomEntry();
    g().startCustomEntry();
    typeIn(9, S1.puzzle);
    const typed = all();
    made.waiting[0](entry());
    expect(await making).toBe(false);
    expect(all()).toEqual(typed);
  });

  it('is dropped when it arrives while the player is asked about another game', async () => {
    two();
    useGame.setState({ setAside: null });
    const start = starter();
    const making = start({ kind: 'level', level: 'Medium' });
    await vi.waitFor(() => expect(made.waiting).toHaveLength(1));
    // the board as it is, a second game in the slot, and an S chosen: asked
    useGame.setState({ setAside: { ...g().customBackup, info: { ...g().info!, puzzle: HARD }, cells: g().cells, elapsedBefore: 90_000, autoCandidates: false, won: false, assisted: false } as never });
    const going = startFound(S2);
    expect(g().keepAsk).not.toBeNull();
    made.waiting[0](entry());
    expect(await making).toBe(false);
    expect(g()).toMatchObject({ info: { puzzle: EASY } });
    expect(g().keepAsk).not.toBeNull();
    g().answerKeep('board');
    expect(await going).toBe(true);
    expect(g().info?.puzzle).toBe(S2.puzzle);
  });

  it('asks as it lands when the player has played on meanwhile, and Cancel files it for the next time', async () => {
    game(HARD, 1348, 'Hard', 6, 600);
    game(EASY, 196, 'Easy', 2, 10);
    const start = starter();
    const making = start({ kind: 'level', level: 'Medium' });
    expect(g().keepAsk).toBeNull();
    await vi.waitFor(() => expect(made.waiting).toHaveLength(1));
    enter(9);
    made.waiting[0](entry());
    await vi.waitFor(() => expect(g().keepAsk).not.toBeNull());
    g().answerKeep(null);
    expect(await making).toBe(false);
    expect(g()).toMatchObject({ info: { puzzle: EASY }, setAside: { info: { puzzle: HARD } }, letGo: null });
    expect(poolSize(levelKey('Medium'))).toBe(1);
  });

  it('keeps the game the player chose when the question came first', async () => {
    two();
    const start = starter();
    const making = start({ kind: 'level', level: 'Medium' });
    g().answerKeep('board');
    await vi.waitFor(() => expect(made.waiting).toHaveLength(1));
    made.waiting[0](entry());
    expect(await making).toBe(true);
    expect(g()).toMatchObject({ info: { puzzle: S1.puzzle }, setAside: { info: { puzzle: EASY } }, keepAsk: null });
  });
});

describe('a puzzle being typed in', () => {
  it('goes aside with the game behind it, and is asked about when both it and the slot hold real work', async () => {
    game(HARD, 1348, 'Hard', 6, 600);
    game(EASY, 196, 'Easy', 3, 30);
    g().startCustomEntry();
    typeIn(2, HARD);
    const going = startFound(S1);
    g().answerKeep('board');
    expect(await going).toBe(true);
    expect(g().setAside).toMatchObject({ custom: true, customBackup: { info: { puzzle: EASY } } });
    expect(g().letGo).toContain('your Hard game is gone, the puzzle you were typing in, with your Easy game behind it is kept');
  });

  it('with nothing typed yet leaves the game behind it, not an empty board over it', async () => {
    game(EASY, 196, 'Easy', 3, 30);
    g().startCustomEntry();
    await startFound(S1);
    expect(g().setAside).toMatchObject({ info: { puzzle: EASY }, elapsedBefore: 30_000 });
    expect(g().setAside?.custom).toBeFalsy();
    g().backToSetAside();
    expect(g()).toMatchObject({ custom: false, info: { puzzle: EASY } });
    expect(digits()).toBe(3);
  });

  it('Check & play asks between the game behind it and the one that waits, and Cancel leaves the typed digits', async () => {
    two();
    g().startCustomEntry();
    typeIn(81, S2.puzzle);
    const before = all();
    const first = g().finishCustomEntry();
    await vi.waitFor(() => expect(g().keepAsk).toMatchObject({ board: { info: { puzzle: EASY } }, slot: { info: { puzzle: HARD } } }));
    g().answerKeep(null);
    expect(await first).toBeUndefined();
    // (the entry's own clock ran while the puzzle was checked)
    expect(all()).toEqual({ ...before, ms: g().elapsedMs() });
    const second = g().finishCustomEntry();
    await vi.waitFor(() => expect(g().keepAsk).not.toBeNull());
    g().answerKeep('slot');
    expect(await second).toBeNull();
    expect(g()).toMatchObject({ custom: false, info: { puzzle: S2.puzzle }, setAside: { info: { puzzle: HARD } } });
    expect(g().letGo).toContain('your Easy game is gone, your Hard game is kept');
  });
});

describe('a puzzle being typed in', () => {
  it('a photo read over digits already typed takes their place, and Undo brings them back', () => {
    game(EASY, 196, 'Easy', 6, 90);
    g().startCustomEntry();
    typeIn(24, HARD);
    const typed = g().cells.map((c) => c.value);
    g().loadScan([5, ...Array<number>(80).fill(0)], [], '');
    expect(g().cells.filter((c) => c.value)).toHaveLength(1);
    g().undo();
    expect(g()).toMatchObject({ custom: true, customBackup: { info: { puzzle: EASY } } });
    expect(g().cells.map((c) => c.value)).toEqual(typed);
    // and a board opened over a game starts with nothing to undo
    g().cancelCustomEntry();
    g().startCustomEntry();
    expect(g().history).toEqual([]);
  });
});

describe('from outside', () => {
  it('a challenge link that starts the daily over still says which game the slot let go', async () => {
    const cases = [
      // the Hard game played longer stays, the typed digits go
      { hard: [12, 20 * 60], won: false, told: 'the puzzle you were typing in is gone, your Hard game is kept' },
      { hard: [12, 20 * 60], won: true, told: 'the puzzle you were typing in is gone, your Hard game is kept' },
      // one hardly begun goes, and the typed digits stay
      { hard: [4, 45], won: false, told: 'your Hard game is gone, the puzzle you were typing in is kept' }
    ] as const;
    for (const { hard, won, told } of cases)
      for (const vs of ['', '?vs=300']) {
        useGame.setState({ info: null, setAside: null, custom: false, customBackup: null, won: false });
        game(HARD, 1348, 'Hard', hard[0], hard[1]);
        await playDaily();
        expect(g()).toMatchObject({ info: { dailyKey: TODAY }, setAside: { info: { puzzle: HARD } } });
        if (won) enter(81);
        expect(g().won).toBe(won);
        g().startCustomEntry();
        typeIn(20, S2.puzzle);
        await open(`https://sudokui.app/daily/${TODAY}${vs}`, 'tab');
        expect(g(), told + vs).toMatchObject({ custom: false, info: { dailyKey: TODAY } });
        expect(g().letGo, told + vs).toBe(`Only one game in progress is kept at a time: ${told}`);
      }
  });

  it('a link, Import and a Learn page’s Practice link ask nothing: the game played longer stays', async () => {
    for (const from of ['boot', 'tab', 'import'] as const) {
      useGame.setState({ info: null, setAside: null });
      two();
      await open(`https://sudokui.app/p/${S1.puzzle}/`, from);
      expect(g().keepAsk, from).toBeNull();
      expect(g(), from).toMatchObject({ info: { puzzle: S1.puzzle }, setAside: { info: { puzzle: HARD } } });
      expect(g().letGo, from).toContain('your Easy game is gone, your Hard game is kept');
    }
    useGame.setState({ info: null, setAside: null });
    two();
    filePoolEntries([entry({ techs: ['X_WING'] })]);
    expect(await starter()({ kind: 'tech', tech: 'X_WING' }, { link: true })).toBe(true);
    expect(g()).toMatchObject({ info: { practiceTech: 'X_WING' }, setAside: { info: { puzzle: HARD } }, keepAsk: null });
  });

  it('Back and Forward let nothing go and ask nothing', async () => {
    two();
    expect(backTo(readAppLink(new URL(`https://sudokui.app/p/${HARD}/`))!)).toBe(true);
    expect(g()).toMatchObject({ info: { puzzle: HARD }, setAside: { info: { puzzle: EASY } }, letGo: null, keepAsk: null });
  });
});

describe('how the question reads', () => {
  const stores = () => {
    for (const store of [useSettings, useGame, useLocales]) Object.assign(store.getInitialState() as object, store.getState());
  };
  const read = () => {
    stores();
    const html = renderToStaticMarkup(createElement(KeepGameDialog, { ask: g().keepAsk!, onAnswer: () => {} }));
    const words = (part: string) => decodeReactText(withoutTags(part, ' ')).replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
    return { html, all: words(html), buttons: [...html.matchAll(/<button class="level-btn"[^>]*>(.*?)<\/button>/gs)].map((m) => words(m[1])) };
  };

  it('names both games, where each is and how long it was played', () => {
    two();
    void whichToKeep();
    const { buttons, all, html } = read();
    expect(buttons).toEqual(['Keep your Easy game On the board now · 1:30 played', 'Keep your Hard game Set aside earlier · 10:00 played']);
    expect(all).toContain('Which game do you want to keep?');
    expect(all).toContain('Only one game can wait while you play another. The one you do not keep is lost.');
    expect(all).toContain('Cancel leaves both as they are.');
    expect(html).toContain('role="dialog"');
  });

  it('tells a hidden level or rating nowhere: neither the player’s setting’s nor Surprise me’s', () => {
    game(HARD, 1348, 'Hard', 6, 600);
    game(EASY, 1290, 'Hard', 5, 90);
    void whichToKeep();
    // two Hard games are told apart by their rating while it shows
    expect(read().buttons).toEqual([
      'Keep your Hard game (HoDoKu rating 1290) On the board now · 1:30 played',
      'Keep your Hard game (HoDoKu rating 1348) Set aside earlier · 10:00 played'
    ]);
    useSettings.setState({ hideRating: true });
    let { html, buttons } = read();
    expect(html).not.toMatch(/Hard|1290|1348/);
    expect(buttons[0]).not.toBe(buttons[1]);
    useSettings.setState({ hideRating: false });
    g().answerKeep(null);
    g().keepSecret();
    void whichToKeep();
    ({ html, buttons } = read());
    expect(html).not.toContain('1290');
    expect(buttons[0]).not.toMatch(/Hard|Easy/);
    expect(buttons[1]).toContain('your Hard game');
  });

  it('says what a typed puzzle holds: its digits, and the game behind it', () => {
    game(HARD, 1348, 'Hard', 6, 600);
    game(EASY, 196, 'Easy', 3, 75);
    g().startCustomEntry();
    typeIn(1, HARD);
    void whichToKeep();
    expect(read().buttons[0]).toBe('Keep the puzzle you were typing in, with your Easy game behind it On the board now · 1 digit typed in · 1:15 played');
    g().answerKeep(null);
    // nothing typed yet: the game behind is the one that would go
    g().restart();
    void whichToKeep();
    expect(read().buttons[0]).toBe('Keep your Easy game Behind the puzzle you are typing in · 1:15 played');
    // no game behind it: no playing time to tell
    g().answerKeep(null);
    useGame.setState({ customBackup: null });
    typeIn(6, HARD);
    void whichToKeep();
    expect(read().buttons[0]).toBe('Keep the puzzle you were typing in On the board now · 6 digits typed in');
  });

  it.each([
    ['nb', 'Hvilket spill vil du beholde?', 'Behold spillet ditt på nivået Lett På brettet nå · 1:30 spilt'],
    ['es', '¿Qué partida quieres conservar?', 'Conservar tu partida de nivel Fácil Ahora en el tablero · 1:30 de juego'],
    ['de', 'Welches Spiel möchtest du behalten?', 'Behalten: dein Spiel der Stufe Leicht Auf dem Spielfeld · 1:30 gespielt'],
    ['fr', 'Quelle partie voulez-vous garder\u202f?', 'Garder votre partie de niveau Facile À l’écran · 1:30 de jeu']
  ] as const)('is whole in %s', async (lang, title, first) => {
    await loadLocale(lang);
    useSettings.setState({ lang });
    two();
    void whichToKeep();
    const { html, all, buttons } = read();
    expect(html.replace(/\u00ad/g, '')).toContain(title);
    expect(buttons[0]).toBe(first);
    expect(all).not.toMatch(/\{|Keep|played|Easy|On the board/);
  });
});
