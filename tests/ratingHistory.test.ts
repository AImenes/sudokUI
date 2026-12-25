/**
 * The player's own rating as the game keeps it (src/state/ratingHistory.ts;
 * docs/sudokui-rating-app.md, section 3): which finished puzzles count, what
 * help is put on a puzzle's account and what is free, that the account
 * follows the puzzle through Restart and other games, and that nothing at
 * all is written while HoDoKu's rating is shown or the setting is off.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
let full = false;
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (full && k === 'sudokui-rating-v1') throw new DOMException('full', 'QuotaExceededError');
    storage.set(k, v);
  },
  removeItem: (k: string) => void storage.delete(k)
};
(globalThis as any).fetch = async () => new Response('{}', { status: 200 });

const { report } = await import('../src/sudokuiRating');
/** the engine's worker, answering at once, or not at all */
let deaf = false;
(globalThis as any).Worker = class {
  onmessage: ((e: MessageEvent) => void) | null = null;
  postMessage(puzzle: string) {
    if (!deaf) queueMicrotask(() => this.onmessage?.({ data: report(puzzle) } as MessageEvent));
  }
  terminate() {}
};

const { useGame } = await import('../src/state/gameStore');
const { useSettings, keepsRating } = await import('../src/state/settings');
const { useRatingHistory, ratingFrom, freshCredit, eraseRating, helpOf, unmetLast, boardWord, bringIn, RATING_KEY } = await import('../src/state/ratingHistory');
const { lineText } = await import('../src/personalRating/history');

const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
const g = useGame.getState;
const kept = useRatingHistory.getState;
const start = (puzzle = WORKED) => g().startGame(puzzle, 1000, 'Hard');
const settle = () => new Promise((done) => setTimeout(done, 5));

/** fills in what is left, as a player would, some minutes after the start */
async function finish({ seconds = 600 } = {}) {
  const { solution } = g().info!;
  useGame.setState((s) => ({ startedAt: Date.now() - seconds * 1000, elapsedBefore: 0, cells: s.cells.map((c) => ({ ...c })) }));
  for (let i = 0; i < 81; i++) if (g().cells[i].value !== Number(solution[i])) {
    g().select([i], false);
    g().input(Number(solution[i]));
  }
  expect(g().won).toBe(true);
  await settle();
}
const notes = () => Object.values(kept().notes);

beforeEach(async () => {
  full = deaf = false;
  await settle();
  eraseRating();
  useSettings.getState().set({ ratingShown: 'sudokui', personalRating: true, useUniqueness: true });
  start();
});

describe('what counts', () => {
  it('a puzzle finished alone counts as its rating, once', async () => {
    await finish();
    expect(kept().lines).toHaveLength(1);
    expect(kept().lines[0]).toMatchObject({ alone: true, no: 1 });
    expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1730, alone: true, first: null, title: null });
    start();
    await finish();
    expect(kept().lines).toHaveLength(1);
    expect(freshCredit(kept(), WORKED)).toBe('again');
    // turned round it is the same puzzle
    const turned = [...WORKED].reverse().join('');
    start(turned);
    await finish();
    expect(kept().lines).toHaveLength(1);
    expect(freshCredit(kept(), turned)).toBe('again');
  });

  it('a player with HoDoKu’s rating has no trace of it in the browser', async () => {
    useSettings.getState().set({ ratingShown: 'hodoku' });
    storage.delete(RATING_KEY);
    start(EASY);
    g().check();
    await finish();
    expect(storage.has(RATING_KEY)).toBe(false);
  });

  it('nothing is written while HoDoKu’s rating is shown, or with the setting off, and what was kept stays', async () => {
    await finish();
    const before = storage.get(RATING_KEY);
    for (const off of [{ ratingShown: 'hodoku' as const }, { ratingShown: 'sudokui' as const, personalRating: false }]) {
      useSettings.getState().set(off);
      expect(keepsRating(useSettings.getState())).toBe(false);
      start(EASY);
      g().check();
      await finish();
      expect(kept().lines).toHaveLength(1);
      expect(notes()).toHaveLength(0);
    }
    expect(JSON.parse(storage.get(RATING_KEY)!).state).toEqual(JSON.parse(before!).state);
  });

  it('on is the default, and HoDoKu’s rating still is', () => {
    expect(useSettings.getInitialState()).toMatchObject({ personalRating: true, ratingShown: 'hodoku' });
    expect(keepsRating(useSettings.getInitialState())).toBe(false);
  });

  it('not practice, not a board that opened part-way, not one copied in faster than anyone can solve', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    g().startGame(EASY, 1000, 'Easy', 'X_WING');
    g().check();
    await finish();
    start(EASY);
    useGame.setState((s) => ({ info: { ...s.info!, fromPosition: true } }));
    g().check();
    await finish();
    start(EASY);
    await finish({ seconds: 5 });
    expect(kept().lines).toHaveLength(0);
    expect(notes()).toHaveLength(0);
  });

  it('a slow solve counts, and so does a puzzle that was typed in', async () => {
    g().startCustomEntry();
    for (let i = 0; i < 81; i++) if (EASY[i] !== '.') {
      g().select([i], false);
      g().input(Number(EASY[i]));
    }
    await g().finishCustomEntry();
    expect(g().info?.puzzle).toBe(EASY);
    await finish({ seconds: 86_400 });
    expect(kept().lines).toHaveLength(1);
  });

  it('not a pasted grid whose pencil marks came with it', async () => {
    const values = [...WORKED].map(Number).map((v) => v || 0);
    await g().importText({ values, given: values.map(Boolean), cands: values.map((v) => (v ? 0 : 0x1ff)) });
    expect(g().info?.puzzle).toBe(WORKED);
    expect(g().info?.fromPosition).toBeUndefined();
    await finish();
    expect(kept().lines).toHaveLength(0);
    expect(kept().fresh).toBeNull();
  });

  describe('help from a time when the rating was off: nobody knows what it was, so the puzzle leaves no line', () => {
    const off = (help: () => void) => {
      useSettings.getState().set({ ratingShown: 'hodoku' });
      help();
      useSettings.getState().set({ ratingShown: 'sudokui' });
    };
    it.each([
      ['and none after it', () => off(() => g().check())],
      ['and more after it', () => (off(() => g().check()), g().fillCandidates())],
      ['between other help', () => (g().check(), off(() => g().requestHint()), g().fillCandidates())],
      ['and Restart', () => (off(() => g().viewSolution()), g().restart())],
      ['and Restart, and more', () => (off(() => g().viewSolution()), g().restart(), g().check())]
    ])('%s', async (_, play) => {
      play();
      await finish();
      expect(kept().lines).toHaveLength(0);
      // and the win screen says so
      expect(freshCredit(kept(), WORKED)).toBe('none');
    });

    it('a look at HoDoKu’s number without help costs nothing', async () => {
      g().check();
      off(() => {});
      await finish();
      expect(freshCredit(kept(), WORKED)).toMatchObject({ credit: 1720 });
    });

    it('a game that had help before the app kept an account of it', async () => {
      useGame.setState({ assisted: true });
      g().check();
      await finish();
      expect(kept().lines).toHaveLength(0);
    });
  });
});

const account = () => notes()[0];

describe('the account of the help', () => {

  it('a hint: its name is one half share, seeing it the other, and seeing it again is free', () => {
    // up to the first step that is no digit
    for (let i = 0; i < 60 && (!g().hint || g().hint!.placements.length); i++) {
      if (g().hint) g().applyHint();
      g().requestHint();
    }
    const step = g().hint!;
    const total = () => account().simple + account().hard;
    expect(total()).toBe(1);
    expect(account().shown).toBe(false);
    g().revealHint();
    expect(total()).toBe(2);
    expect(account().shown).toBe(true);
    const { digits } = account();
    g().walkHint();
    g().walkHint(1);
    g().dismissHint();
    g().requestHint();
    expect(g().hint?.tech).toBe(step.tech);
    g().revealHint();
    g().applyHint();
    expect(total()).toBe(2);
    expect(account().digits).toBe(digits);
  });

  it('a digit’s name is free, and still help; a digit given is one digit', async () => {
    start(EASY);
    g().requestHint();
    expect(g().hint?.placements).toHaveLength(1);
    expect(account()).toMatchObject({ digits: 0, simple: 0, hard: 0 });
    g().applyHint();
    expect(account()).toMatchObject({ digits: 1, simple: 0, hard: 0, shown: false });
    await finish();
    expect(kept().lines[0]).toMatchObject({ alone: false, help: { digits: 1 } });
    expect(notes()).toHaveLength(0);
  });

  it('a chain the player builds in the trainer is their own, also when they read it back', () => {
    g().startChain();
    const chain = [[1, 2], [2, 3], [2, 6], [1, 6]].map(([r, c]) => (r - 1) * 9 + c - 1);
    for (const cell of chain) g().chainTap(cell, 1);
    expect(g().hint?.eliminations.length).toBeGreaterThan(0);
    g().walkHint();
    g().walkHint(1);
    g().revealHint();
    expect(account()).toMatchObject({ marks: true, simple: 0, hard: 0, shown: false });
  });

  it('a Check, or a hint that only says something is wrong: one each time the board has changed', () => {
    g().check();
    g().check();
    expect(account().checks).toBe(1);
    const i = WORKED.indexOf('.');
    const wrong = (Number(g().info!.solution[i]) % 9) + 1;
    g().select([i], false);
    g().input(wrong);
    g().check();
    expect(account().checks).toBe(2);
    g().requestHint();
    expect(g().hint).toBeNull();
    expect(account().checks).toBe(2);
  });

  it('automatic candidates, Fill and the chain trainer are the same help, paid for once', () => {
    g().fillCandidates();
    expect(account()).toMatchObject({ marks: true, checks: 0 });
    g().toggleAutoCandidates();
    g().toggleAutoCandidates();
    g().startChain();
    expect(notes()).toHaveLength(1);
    expect(account()).toMatchObject({ marks: true, digits: 0, simple: 0, hard: 0, checks: 0 });
  });

  it('follows the puzzle through Restart and other games, and lowers what it counts as', async () => {
    g().check();
    g().restart();
    expect(g().assisted).toBe(false);
    start(EASY);
    await finish();
    start();
    await finish();
    expect(kept().lines).toHaveLength(2);
    expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1720, alone: false, first: null, title: null });
    expect(notes()).toHaveLength(0);
  });

  it('the solution shown: the puzzle leaves no line, not after Restart either', async () => {
    g().viewSolution();
    await finish();
    start();
    await finish();
    expect(kept().lines).toHaveLength(0);
    start(EASY);
    g().jumpToStep(5);
    g().restart();
    await finish();
    expect(kept().lines).toHaveLength(0);
  });

  it('what is told before the end agrees with it: a puzzle that can no longer count has no prices', async () => {
    const now = () => helpOf(kept(), { info: g().info!, assisted: g().assisted });
    expect(now()).toMatchObject({ digits: 0 });
    g().check();
    expect(now()).toMatchObject({ checks: 1 });
    useSettings.getState().set({ ratingShown: 'hodoku' });
    g().check();
    g().requestHint();
    useSettings.getState().set({ ratingShown: 'sudokui' });
    expect(now()).toBeNull();
    start(EASY);
    useGame.setState({ assisted: true });
    expect(now()).toBeNull();
  });

  it('New game deals stored puzzles the player has not met first', async () => {
    const stored = [EASY, HARD, WORKED, [...EASY].reverse().join(''), [...WORKED].reverse().join('')];
    expect(unmetLast(stored)).toBe(stored);
    await finish();
    start(EASY);
    g().check();
    const dealt = unmetLast(stored);
    expect(dealt.at(-1)).toBe(HARD);
    expect([...dealt].sort()).toEqual([...stored].sort());
    useSettings.getState().set({ ratingShown: 'hodoku' });
    expect(unmetLast(stored)).toBe(stored);
  });

  it('a Check costs again when a digit has taken the place of its marks', () => {
    // (corner marks 1 and 6, then the digit 1: the same word, when it was multiplied by 33)
    expect(boardWord([{ value: 0, corner: 33, center: 0, excluded: 0 }] as never)).not.toBe(boardWord([{ value: 1, corner: 0, center: 0, excluded: 0 }] as never));
  });

  it('help on a puzzle that has been finished is study and is not kept', async () => {
    await finish();
    start();
    g().check();
    g().toggleAutoCandidates();
    expect(notes()).toHaveLength(0);
  });

  it('what Scan lists is one name; that a mark is wrong is a Check; and nothing found costs nothing', async () => {
    for (let i = 0; i < 60 && (!g().hint || g().hint!.placements.length); i++) {
      if (g().hint) g().applyHint();
      g().requestHint();
    }
    const step = g().hint!;
    g().restart();
    useRatingHistory.setState({ notes: {} });
    g().markAssisted();
    g().scanned(undefined);
    expect(account()).toMatchObject({ digits: 0, simple: 0, hard: 0, checks: 0 });
    g().scanned('slip');
    g().scanned('slip');
    expect(account()).toMatchObject({ simple: 0, hard: 0, checks: 1 });
    g().scanned(step);
    expect(account().simple + account().hard).toBe(1);
    await finish();
    expect(kept().lines[0]).toMatchObject({ alone: false, help: { checks: 1, shown: false } });
  });

  it('a Scan that found nothing is still help: the puzzle counts whole, among those with help', async () => {
    g().markAssisted();
    g().scanned(undefined);
    await finish();
    expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1730, alone: false, first: null, title: null });
  });

  it('the solution one digit at a time counts as nothing, and the win screen says so', async () => {
    start(EASY);
    useGame.setState({ startedAt: Date.now() - 600_000 });
    for (let i = 0; i < 81 && !g().won; i++) {
      g().requestHint();
      g().applyHint();
    }
    expect(g().won).toBe(true);
    await settle();
    expect(kept().lines).toHaveLength(1);
    expect(freshCredit(kept(), EASY)).toBe('none');
    expect(ratingFrom(kept().lines)).toMatchObject({ finished: 0, missing: 5, helped: { credits: [] } });
  });

  it('is kept for 500 puzzles, and what exactly was shown for the last twenty', () => {
    g().check();
    const [form, note] = Object.entries(kept().notes)[0];
    useRatingHistory.setState({ notes: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`${i + 1000}`.padEnd(81, '0'), note])) });
    start(EASY);
    g().check();
    expect(notes()).toHaveLength(500);
    expect(Object.keys(kept().notes)[0]).toBe('1001'.padEnd(81, '0'));
    expect(notes().filter((n) => Object.keys(n.seen).length)).toHaveLength(20);
    expect(notes()[0].checks).toBe(1);
    expect(form).toHaveLength(81);
  });
});

describe('a title', () => {
  /** lines of other puzzles that count as these ratings, solved alone */
  const had = (...ratings: number[]) =>
    ratings.map((rating, i) => ({ id: `${i}`.repeat(8), puzzle: `${i + 11}`.padEnd(81, '0'), day: '2026-12-01', no: i + 1, alone: true, parts: { ...report(WORKED).parts!, digits: Math.round(100_000 * (2 ** (rating / 500) - 1)), simple: 0, hard: 0, simpleRounds: 0, hardRounds: 0 } }));

  it('comes with the first number, and with the solve that reaches a higher one', async () => {
    useRatingHistory.setState({ lines: had(1500, 1500, 1300, 1200) });
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ first: 1500, title: 3 });
    eraseRating();
    useRatingHistory.setState({ lines: had(...Array(10).fill(1390)) });
    expect(ratingFrom(kept().lines)).toMatchObject({ number: 1400, title: 3 });
    eraseRating();
    useRatingHistory.setState({ lines: had(...Array(10).fill(1370)) });
    expect(ratingFrom(kept().lines)).toMatchObject({ number: 1350, title: 2 });
    start();
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ first: null, title: 3 });
    // the next solve doesn't reach it again
    start(EASY);
    await finish();
    expect(freshCredit(kept(), EASY)).toMatchObject({ title: null });
    expect(ratingFrom(kept().lines).title).toBe(3);
  });

  it('is not celebrated again after a reload, nor for a copy brought in', async () => {
    useRatingHistory.setState({ lines: had(...Array(10).fill(1370)) });
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ title: 3 });
    const { lines, notes } = kept();
    await useRatingHistory.persist.rehydrate();
    useRatingHistory.setState({ fresh: null });
    expect(kept().fresh).toBeNull();
    eraseRating();
    expect(bringIn({ engine: JSON.parse(storage.get(RATING_KEY)!).state.engine, lines, notes })).toBe(true);
    await settle();
    expect(ratingFrom(kept().lines).title).toBe(3);
    expect(kept().fresh).toBeNull();
  });
});

describe('storage and the engine’s work', () => {
  it('a line waits for the engine, and the number with it', async () => {
    deaf = true;
    // (one the engine has not had in this file: its answers are kept for the visit)
    start(HARD);
    await finish();
    expect(kept().lines[0].parts).toBeUndefined();
    expect(freshCredit(kept(), HARD)).toBeNull();
    expect(ratingFrom(kept().lines)).toMatchObject({ number: null, waiting: 1, finished: 0, missing: 4 });
    // a number that is there already stays as it was
    const parts = report(WORKED).parts;
    const done = Array.from({ length: 6 }, (_, i) => ({ ...kept().lines[0], id: `${i}`.repeat(8), parts }));
    expect(ratingFrom([...done, ...kept().lines])).toMatchObject({ number: 1750, waiting: 1, finished: 6, missing: 0 });
  });

  it('is read back as it was written, and worked out afresh for another version of the engine', async () => {
    await finish();
    expect(kept().fresh).not.toBeNull();
    const [line] = kept().lines;
    const stored = JSON.parse(storage.get(RATING_KEY)!);
    expect(stored.state.lines).toEqual([lineText(line)]);
    await useRatingHistory.persist.rehydrate();
    expect(kept().lines).toEqual([line]);
    // (read again, it may hold what another window brought in: nothing of it is this solve's doing)
    expect(kept().fresh).toBeNull();
    storage.set(RATING_KEY, JSON.stringify({ ...stored, state: { ...stored.state, engine: '0.9', lines: [...stored.state.lines, 'rubbish', 7] } }));
    await useRatingHistory.persist.rehydrate();
    // by itself: nobody has to win a game or press anything first
    await settle();
    expect(kept().lines).toEqual([line]);
  });

  it('what is damaged in the storage is left out, and help still works', async () => {
    g().check();
    const stored = JSON.parse(storage.get(RATING_KEY)!);
    const [[form, note]] = Object.entries<any>(stored.state.notes);
    const { seen: _, ...unseen } = note;
    for (const bad of [null, 7, { [form]: null }, { [form]: 'x' }, { [form]: { ...note, hard: -1 } }, { short: note }]) {
      storage.set(RATING_KEY, JSON.stringify({ ...stored, state: { ...stored.state, notes: bad } }));
      await useRatingHistory.persist.rehydrate();
      expect(kept().notes, JSON.stringify(bad)).toEqual({});
    }
    storage.set(RATING_KEY, JSON.stringify({ ...stored, state: { ...stored.state, notes: { [form]: unseen } } }));
    await useRatingHistory.persist.rehydrate();
    g().requestHint();
    expect(g().hint).not.toBeNull();
    expect(account()).toMatchObject({ checks: 1 });
  });

  it('a full storage never stops the game', async () => {
    full = true;
    g().check();
    g().requestHint();
    expect(g().hint).not.toBeNull();
    await finish();
    expect(g().solved).toBe(true);
  });

  it('nothing goes over the network', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    useSettings.getState().set({ countPlays: false });
    g().check();
    await finish();
    expect(fetched).not.toHaveBeenCalled();
  });
});
