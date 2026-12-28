/**
 * The player's own rating as the game keeps it (src/state/ratingHistory.ts;
 * docs/sudokui-rating-app.md, section 3): which finished puzzles count, what
 * help is put on a puzzle's account and what is free, that the account
 * follows the puzzle through Restart and other games, that both are kept
 * whichever rating is chosen and while the rating is hidden, with no work
 * for the engine then, and that a title once reached stays.
 */
import { readFileSync } from 'node:fs';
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
/** the engine's worker, answering at once, or not at all; and what it was asked */
let deaf = false;
/** how many of its next workers die before they answer; and one puzzle it always dies of */
let broken = 0;
let deadly = '';
/** those it never answers for */
let slow = new Set<string>();
/** a puzzle it has no rating for */
let tooHard = '';
let asked: string[] = [];
(globalThis as any).Worker = class {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  postMessage(puzzle: string) {
    asked.push(puzzle);
    if (puzzle === deadly || (broken && broken--)) return queueMicrotask(() => this.onerror?.({} as ErrorEvent));
    const answer = puzzle === tooHard ? { ...report(puzzle), answer: { version: VERSION, status: 'beyond' }, parts: null } : report(puzzle);
    if (!deaf && !slow.has(puzzle)) queueMicrotask(() => this.onmessage?.({ data: answer } as MessageEvent));
  }
  terminate() {}
};

const { useGame } = await import('../src/state/gameStore');
const { useSettings, showsYourRating } = await import('../src/state/settings');
const { useRatingHistory, ratingFrom, freshCredit, eraseRating, startOver, helpOf, unmetLast, boardWord, highestOf, joinCopy, leftOut, noteHelp, noteUntold, askAgain, tryAgain, workOut, NOTES_KEPT, RATING_KEY } = await import('../src/state/ratingHistory');
const { ownRatingRequests } = await import('../src/state/ownRating');
const { useAppStatus } = await import('../src/state/appStatus');
const { useTelemetry } = await import('../src/state/telemetry');
const { lineText } = await import('../src/personalRating/history');
const { newAccount } = await import('../src/personalRating/help');
const { VERSION } = await import('../src/sudokuiRating/parameters');
const { fixedForm } = await import('../src/sudokuiRating/fixedForm');
const { gridToString, parseGrid } = await import('../src/engine/board');
const { solve: solutionOf } = await import('../src/engine/bruteForce');
const { encodePosition } = await import('../src/state/positionCode');
const { readImportText } = await import('../src/content/importRead');
const solutionTo = (puzzle: string) => gridToString(solutionOf(parseGrid(puzzle)!)!);

const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** puzzles whose parts are known, for what must be read back or be new to the engine (its answers are kept for the visit) */
const RATED: { puzzle: string; fixedForm: string; rating: number; parts: object }[] = JSON.parse(readFileSync('tests/fixtures/sudokui-rating-1.0.json', 'utf8')).puzzles;
let used = 0;
const unseen = () => RATED[used++];
/** puzzles as the engine is asked for them */
const givens = (form: string) => form.replaceAll('0', '.');
const SHOWN = { ratingShown: 'sudokui', personalRating: true, showProgress: true } as const;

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
const account = () => notes()[0];
const inBrowser = () => JSON.parse(storage.get(RATING_KEY)!).state;

beforeEach(async () => {
  full = deaf = false;
  tooHard = deadly = '';
  slow = new Set();
  broken = 0;
  await settle();
  eraseRating();
  // (a puzzle finished with the rating shown keeps it beside HoDoKu's score from then on: not from one test to the next)
  useSettings.getState().set({ ...SHOWN, personalAlongside: false, useUniqueness: true });
  // (no game kept beside the board by the test before)
  useGame.setState({ setAside: null, custom: false, customBackup: null });
  start();
  asked = [];
});

describe('what counts', () => {
  for (const seconds of [10 * 60, 2 * 24 * 60 * 60]) {
    it(`the same puzzle earns the same credit after ${seconds} seconds`, async () => {
      await finish({ seconds });
      expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1730, alone: true, first: null, title: null });
    });
  }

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

  it.each([
    ['HoDoKu’s rating is chosen', { ratingShown: 'hodoku' }],
    ['Personal rating is off', { personalRating: false }],
    ['the progress is hidden', { showProgress: false }]
  ] as const)('while %s, a finished puzzle and the help on another are noted all the same, and the engine works nothing out', async (_, off) => {
    const { puzzle, fixedForm, parts } = unseen();
    useSettings.getState().set(off);
    expect(showsYourRating(useSettings.getState())).toBe(false);
    start(puzzle);
    await finish();
    start(EASY);
    g().check();
    expect(kept().lines).toHaveLength(1);
    expect(kept().lines[0]).toMatchObject({ puzzle: fixedForm, alone: true, no: 1 });
    expect(kept().lines[0].parts).toBeUndefined();
    expect(account()).toMatchObject({ checks: 1 });
    // in the browser, and not on this page alone
    expect(inBrowser()).toMatchObject({ lines: kept().lines.map(lineText), notes: kept().notes });
    // nor when the page takes the play, or reads its saves again
    workOut();
    await useRatingHistory.persist.rehydrate();
    await settle();
    expect(asked).toEqual([]);
    // shown, it is worked out by itself
    useSettings.getState().set(SHOWN);
    await settle();
    expect(asked).toEqual([givens(fixedForm)]);
    expect(kept().lines[0].parts).toEqual(parts);
    expect(account()).toMatchObject({ checks: 1 });
  });

  it('is shown by default, but for HoDoKu’s rating, which still is the default', () => {
    expect(useSettings.getInitialState()).toMatchObject({ personalRating: true, showProgress: true, ratingShown: 'hodoku' });
    expect(showsYourRating(useSettings.getInitialState())).toBe(false);
    expect(showsYourRating({ ...useSettings.getInitialState(), ratingShown: 'sudokui' })).toBe(true);
  });

  it('not practice, not a board that opened part-way, not one copied in faster than anyone can solve', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    g().startGame(EASY, 1000, 'Easy', 'X_WING');
    g().check();
    await finish();
    expect(notes()).toHaveLength(0);
    start(EASY);
    useGame.setState((s) => ({ info: { ...s.info!, fromPosition: true } }));
    await finish();
    start(EASY);
    await finish({ seconds: 5 });
    expect(kept().lines).toHaveLength(0);
    expect(notes()).toHaveLength(0);
  });

  describe('a board that opened with more than its givens, started again from them', () => {
    /** each way to open one */
    const ways: [string, () => Promise<unknown>][] = [
      ['a line from HoDoKu’s library', async () => {
        const read = readImportText(`:0000:x:${WORKED}:::`, 'sudokui.app');
        if (read.kind !== 'grid') throw new Error('not read');
        await g().importText(read.position);
      }],
      ['a link to a position', () => {
        const cells = [...WORKED].map((sign) => ({ given: sign !== '.', value: Number(sign) || 0, corner: 0, center: 0, excluded: 0, colors: [] as number[] }));
        const open = WORKED.indexOf('.');
        cells[open].value = Number(solutionTo(WORKED)[open]);
        return g().loadPosition(encodePosition(cells, false));
      }],
      ['a link made with auto candidates on', () => {
        const cells = [...WORKED].map((sign) => ({ given: sign !== '.', value: Number(sign) || 0, corner: 0, center: 0, excluded: 0, colors: [] as number[] }));
        return g().loadPosition(encodePosition(cells, true));
      }]
    ];
    it.each(ways)('%s: the solution shown there stays with the puzzle, after Restart and opened afresh', async (_, open) => {
      for (const again of [() => g().restart(), () => start()]) {
        eraseRating();
        await open();
        expect(g().info?.opening).toBeTruthy();
        g().viewSolution();
        again();
        expect(g().info?.opening).toBeUndefined();
        await finish();
        expect(kept().lines).toHaveLength(0);
        expect(freshCredit(kept(), WORKED)).toBe('none');
      }
    });

    it.each(ways)('%s: so it does when the solution was looked at after the solve', async (_, open) => {
      await open();
      await finish();
      expect(freshCredit(kept(), WORKED)).toBe('begun');
      g().viewSolution();
      expect(g().assisted).toBe(open === ways[2][1]);
      g().restart();
      await finish();
      expect(freshCredit(kept(), WORKED)).toBe('none');
    });

    it.each(ways)('%s: smaller help costs what it does on any board', async (_, open) => {
      await open();
      g().check();
      await finish();
      expect(freshCredit(kept(), WORKED)).toBe('begun');
      g().restart();
      await finish();
      expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1720, alone: false, first: null, title: null });
    });

    it.each(ways)('%s: without help it is a puzzle like any other', async (_, open) => {
      await open();
      expect(notes()).toHaveLength(0);
      g().restart();
      await finish();
      expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1730, alone: true, first: null, title: null });
    });
  });

  it('the auto candidates a link brought cost nothing: switched off, nor with the chain trainer on them; switched on, they do', async () => {
    const cells = [...WORKED].map((sign) => ({ given: sign !== '.', value: Number(sign) || 0, corner: 0, center: 0, excluded: 0, colors: [] as number[] }));
    const [off, on, chain] = [() => g().toggleAutoCandidates(), () => g().toggleAutoCandidates(), () => (g().startChain(), g().endChain())];
    for (const [acts, credit] of [[[off], 1730], [[chain, off], 1730], [[off, on], 1630], [[off, chain], 1630]] as const) {
      eraseRating();
      await g().loadPosition(encodePosition(cells, true));
      expect(g().autoCandidates).toBe(true);
      for (const act of acts) act();
      g().restart();
      await finish();
      expect(freshCredit(kept(), WORKED)).toEqual({ credit, alone: credit === 1730, first: null, title: null });
    }
  });

  it('the solution shown in practice stays with the puzzle too, met again outside it', async () => {
    g().startGame(WORKED, 1000, 'Hard', 'X_WING');
    g().viewSolution();
    start();
    await finish();
    expect(freshCredit(kept(), WORKED)).toBe('none');
  });

  it('help from before there was an account of it does not go away either: with Restart, opened afresh, or set aside; solved in between or not', async () => {
    const position = encodePosition([...WORKED].map((sign) => ({ given: sign !== '.', value: Number(sign) || 0, corner: 0, center: 0, excluded: 0, colors: [] as number[] })), true);
    for (const open of [() => start(), () => g().loadPosition(position)])
      for (const solved of [false, true])
        for (const again of [() => g().restart(), () => start(), () => (start(EASY), start())]) {
          eraseRating();
          await open();
          // (as a game saved by an older version comes back)
          useGame.setState({ assisted: true, untimed: true });
          noteUntold();
          expect(notes()).toEqual([{ ...newAccount(), noCredit: true }]);
          noteUntold();
          expect(notes()).toHaveLength(1);
          if (solved) await finish();
          again();
          await finish();
          expect(kept().lines).toHaveLength(0);
          expect(freshCredit(kept(), WORKED)).toBe('none');
        }
    // the one set aside, and the one a puzzle being typed in was opened over
    eraseRating();
    start();
    useGame.setState({ assisted: true });
    useGame.setState((s) => ({ setAside: { ...s, assisted: true } as never }));
    start(EASY);
    useGame.setState({ assisted: true });
    noteUntold();
    expect(notes()).toHaveLength(2);
  });

  it('nothing is made of a game that had none, of practice, of a link’s own auto candidates, or of a puzzle finished before', async () => {
    const position = encodePosition([...WORKED].map((sign) => ({ given: sign !== '.', value: Number(sign) || 0, corner: 0, center: 0, excluded: 0, colors: [] as number[] })), true);
    noteUntold();
    await g().loadPosition(position);
    expect(g().assisted).toBe(true);
    noteUntold();
    useSettings.getState().set({ practiceFastForward: true });
    g().startGame(WORKED, 1000, 'Hard', 'X_WING');
    expect(g().assisted).toBe(true);
    noteUntold();
    expect(notes()).toHaveLength(0);
    // finished in the version before, with help: like every puzzle finished then, it counts anew
    start();
    useGame.setState({ assisted: true, untimed: true, won: true, solved: true });
    noteUntold();
    expect(notes()).toHaveLength(0);
    g().restart();
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ credit: 1730, alone: true });
    // and help on one that has its line is only study
    start();
    g().check();
    noteUntold();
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
    // and the win screen says why
    expect(freshCredit(kept(), WORKED)).toBe('begun');
  });

  it('a position link counts when it holds the puzzle from its start, and not with anything put on it', async () => {
    const plain = () => [...WORKED].map((sign) => ({ given: sign !== '.', value: Number(sign) || 0, corner: 0, center: 0, excluded: 0, colors: [] as number[] }));
    const open = WORKED.indexOf('.');
    for (const [what, change, auto] of [
      ['nothing', {}, false],
      ['a colour', { colors: [3] }, false],
      ['a digit', { value: 3 }, false],
      ['a corner mark', { corner: 4 }, false],
      ['a centre mark', { center: 4 }, false],
      ['a strike', { excluded: 1 }, true],
      ['auto candidates', {}, true]
    ] as const) {
      eraseRating();
      const cells = plain();
      cells[open] = { ...cells[open], ...change } as (typeof cells)[number];
      if ('value' in change) cells[open].value = Number(solutionTo(WORKED)[open]);
      expect(await g().loadPosition(encodePosition(cells, auto))).toBe(true);
      const counts = what === 'nothing';
      expect(!!g().info?.fromPosition, what).toBe(!counts);
      await finish();
      expect(kept().lines, what).toHaveLength(counts ? 1 : 0);
      if (counts) expect(freshCredit(kept(), WORKED), what).toMatchObject({ credit: 1730 });
      else expect(freshCredit(kept(), WORKED), what).toBe('begun');
    }
  });

  it('not a puzzle beyond the rating, and the win screen says so once that is known', async () => {
    const its = unseen();
    const puzzle = givens(its.puzzle);
    // (it is asked for as it was dealt, as the header asks)
    tooHard = puzzle;
    start(puzzle);
    await finish();
    const [{ parts, ...line }] = kept().lines;
    expect(parts).toBeNull();
    expect(freshCredit(kept(), puzzle)).toBe('beyond');
    expect(freshCredit({ ...kept(), lines: [line] }, puzzle)).toBeNull();
    expect(ratingFrom(kept().lines)).toMatchObject({ finished: 0, waiting: 0, missing: 10 });
  });

  describe('help while HoDoKu’s rating was chosen', () => {
    const off = (help: () => void) => {
      useSettings.getState().set({ ratingShown: 'hodoku' });
      help();
      useSettings.getState().set({ ratingShown: 'sudokui' });
    };
    it.each([
      ['and none after it', () => off(() => g().check()), 1720],
      ['and more after it', () => (off(() => g().check()), g().fillCandidates()), 1620],
      ['between other help', () => (g().check(), off(() => g().fillCandidates()), g().check()), 1610],
      ['and Restart', () => (off(() => g().check()), g().restart()), 1720]
    ])('is on the puzzle’s account like any other: %s', async (_, play, credit) => {
      play();
      await finish();
      expect(freshCredit(kept(), WORKED)).toMatchObject({ credit, alone: false });
    });

    it.each([
      ['Restart', () => (off(() => g().viewSolution()), g().restart())],
      ['Restart, and more help', () => (off(() => g().viewSolution()), g().restart(), g().check())]
    ])('the solution shown then leaves no line: %s', async (_, play) => {
      play();
      await finish();
      expect(kept().lines).toHaveLength(0);
      expect(freshCredit(kept(), WORKED)).toBe('none');
    });

    it('a look at HoDoKu’s number without help costs nothing', async () => {
      g().check();
      off(() => {});
      await finish();
      expect(freshCredit(kept(), WORKED)).toMatchObject({ credit: 1720 });
    });
  });

  describe('help nobody noted, from before the app did or in a tab of an older version: nobody knows what it was, so the puzzle leaves no line', () => {
    /** the game remembers that there was help, and nothing else does */
    const unnoted = (help: () => void) => {
      const before = kept().notes;
      help();
      useRatingHistory.setState({ notes: before });
      expect(g().assisted).toBe(true);
    };
    it.each([
      ['and none after it', () => unnoted(() => g().check())],
      ['and more after it', () => (unnoted(() => g().check()), g().fillCandidates())],
      ['and more after it, then Restart', () => (unnoted(() => g().requestHint()), g().check(), g().restart())],
      ['and more after it, then Restart and more', () => (unnoted(() => g().requestHint()), g().check(), g().restart(), g().check())]
    ])('%s', async (_, play) => {
      play();
      await finish();
      expect(kept().lines).toHaveLength(0);
      // and the win screen says so
      expect(freshCredit(kept(), WORKED)).toBe('none');
    });
  });
});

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
    // the solution shown, whichever rating was chosen then
    useSettings.getState().set({ ratingShown: 'hodoku' });
    g().viewSolution();
    useSettings.getState().set({ ratingShown: 'sudokui' });
    expect(now()).toBeNull();
    // help nobody noted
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
    // whichever rating is chosen
    useSettings.getState().set({ ratingShown: 'hodoku' });
    expect(unmetLast(stored)).toEqual(dealt);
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
    expect(ratingFrom(kept().lines)).toMatchObject({ finished: 0, missing: 10, helped: { credits: [] } });
  });

  it('is kept for 2000 puzzles, and what exactly was shown for the last twenty', () => {
    expect(NOTES_KEPT).toBe(2000);
    g().check();
    const [form, note] = Object.entries(kept().notes)[0];
    useRatingHistory.setState({ notes: Object.fromEntries(Array.from({ length: NOTES_KEPT }, (_, i) => [`${i + 1000}`.padEnd(81, '0'), note])) });
    start(EASY);
    g().check();
    expect(notes()).toHaveLength(NOTES_KEPT);
    expect(Object.keys(kept().notes)[0]).toBe('1001'.padEnd(81, '0'));
    expect(notes().filter((n) => Object.keys(n.seen).length)).toHaveLength(20);
    expect(notes()[0].checks).toBe(1);
    expect(form).toHaveLength(81);
  });

  it('is never forgotten for a game that can be gone on with, the one on the board or the one set aside, however many come after it', () => {
    const note = { ...newAccount(), hard: 1, seen: { 'X_WING +1': 2 as const } };
    const others = (from: number) => Object.fromEntries(Array.from({ length: NOTES_KEPT }, (_, i) => [`${i + from}`.padEnd(81, '0'), note]));
    g().check();
    const parked = { ...g(), info: g().info! };
    const [form] = Object.keys(kept().notes);
    start(EASY);
    useGame.setState({ setAside: parked as never });
    g().check();
    const onBoard = Object.keys(kept().notes).find((one) => one !== form)!;
    // a year of others here, and as many in a copy
    useRatingHistory.setState((s) => ({ notes: { ...s.notes, ...others(1000) } }));
    start(HARD);
    useGame.setState({ setAside: parked as never });
    g().check();
    expect(Object.keys(kept().notes)).toHaveLength(NOTES_KEPT);
    expect(kept().notes[form]).toMatchObject({ checks: 1 });
    expect(Object.keys(kept().notes[form].seen)).toHaveLength(1);
    expect(kept().notes[onBoard]).toBeUndefined();
    const { notes } = joinCopy(kept(), { engine: VERSION, title: null, lines: [], notes: { ...others(5000), [form]: { ...newAccount(), digits: 7 } } });
    expect(Object.keys(notes)).toHaveLength(NOTES_KEPT);
    expect(notes[form]).toMatchObject({ checks: 1, digits: 7 });
  });

  it('nor when only a copy knows of it, as its very first: another of the copy’s goes for it, or one of this device’s own, and that is told', () => {
    const note = { ...newAccount(), hard: 1 };
    const others = (from: number, many = NOTES_KEPT) => Object.fromEntries(Array.from({ length: many }, (_, i) => [`${i + from}`.padEnd(81, '0'), note]));
    g().check();
    const [form] = Object.keys(kept().notes);
    const copyOf = (notes: object) => ({ engine: VERSION, title: null, lines: [], notes: notes as Record<string, typeof note> });
    for (const [mine, theirs] of [
      [{}, { [form]: note, ...others(5000) }],
      [others(1000), { [form]: note }],
      [others(1000, 1500), { [form]: note, ...others(5000, 500) }]
    ]) {
      const here = { ...kept(), notes: mine as Record<string, typeof note> };
      const after = joinCopy(here, copyOf(theirs));
      expect(after.notes[form]).toEqual(note);
      expect(Object.keys(after.notes)).toHaveLength(NOTES_KEPT);
      expect(leftOut(copyOf(theirs), here, after)).toBe(1);
    }
  });

  it('several acts of one press are one write, and come to what they would one by one', () => {
    const step = (cell: number) => ({ act: 'shown', step: { tech: 'NAKED_SINGLE', placements: [{ cell, digit: 1 }], eliminations: [] } }) as never;
    const game = { info: g().info, assisted: false };
    const acts = [step(1), step(2), { act: 'marks' }] as never[];
    let writes = 0;
    const stop = useRatingHistory.subscribe(() => writes++);
    noteHelp(game, ...acts);
    expect(writes).toBe(1);
    const at_once = kept().notes;
    useRatingHistory.setState({ notes: {} });
    for (const act of acts) noteHelp(game, act);
    expect(kept().notes).toEqual(at_once);
    writes = 0;
    noteHelp(game);
    expect(writes).toBe(0);
    stop();
  });

  describe('goes with the puzzle however it is turned, mirrored, reordered or relabelled', () => {
    const order = [4, 3, 5, 0, 2, 1, 8, 7, 6];
    const names = [0, 7, 1, 9, 3, 2, 6, 5, 8, 4];
    /** where a cell of the puzzle stands in its other shape, and what a digit is called there */
    const shapes: [string, (cell: number) => number, (digit: number) => number][] = [
      ['a quarter turn', (c) => (c % 9) * 9 + 8 - Math.floor(c / 9), (d) => d],
      ['mirrored', (c) => Math.floor(c / 9) * 9 + 8 - (c % 9), (d) => d],
      ['on its diagonal', (c) => (c % 9) * 9 + Math.floor(c / 9), (d) => d],
      ['rows and bands in another order', (c) => order[Math.floor(c / 9)] * 9 + (c % 9), (d) => d],
      ['columns and stacks in another order', (c) => Math.floor(c / 9) * 9 + order[c % 9], (d) => d],
      ['two digits swapped', (c) => c, (d) => (d === 2 ? 5 : d === 5 ? 2 : d)],
      ['all of it at once', (c) => order[c % 9] * 9 + 8 - order[Math.floor(c / 9)], (d) => names[d]]
    ];
    const infoOf = (puzzle: string) => ({ puzzle, solution: gridToString(solutionOf(parseGrid(puzzle)!)!), level: 'Hard', score: 1000 }) as never;
    const step = (tech: string, placements: [number, number][], eliminations: [number, number][] = []) => {
      const cells = (all: [number, number][]) => all.map(([cell, digit]) => ({ cell, digit }));
      return { tech, placements: cells(placements), eliminations: cells(eliminations) } as never;
    };

    it.each(shapes)('%s: a step that was shown is free there, and another one is not', (_, cell, digit) => {
      eraseRating();
      const shape: string[] = [];
      [...WORKED].forEach((given, c) => void (shape[cell(c)] = given === '.' ? '.' : `${digit(Number(given))}`));
      const [here, there] = [infoOf(WORKED), infoOf(shape.join(''))];
      const tell = (info: never, act: 'named' | 'shown', one: never) => noteHelp({ info, assisted: false }, { act, step: one });
      const turned = (all: [number, number][]) => all.map(([c, d]): [number, number] => [cell(c), digit(d)]);
      const [put, out]: [number, number][][] = [[[0, 1], [40, 2]], [[12, 5], [77, 9], [30, 2]]];
      tell(here, 'shown', step('FULL_HOUSE', [put[0]]));
      tell(here, 'shown', step('FULL_HOUSE', [put[1]]));
      tell(here, 'shown', step('X_WING', [], out));
      const [was] = Object.entries(kept().notes);
      expect(was[1]).toMatchObject({ digits: 2, hard: 2 });
      for (const act of ['named', 'shown'] as const) {
        tell(there, act, step('FULL_HOUSE', turned([put[0]])));
        tell(there, act, step('FULL_HOUSE', turned([put[1]])));
        tell(there, act, step('X_WING', [], turned(out)));
      }
      expect(Object.entries(kept().notes)).toEqual([was]);
      // the crosses under other cells or digits are another step
      tell(there, 'shown', step('X_WING', [], turned([[13, 5], [77, 9], [30, 2]])));
      expect(account()).toMatchObject({ digits: 2, hard: 4 });
      tell(there, 'shown', step('FULL_HOUSE', turned([[0, 2]])));
      expect(account()).toMatchObject({ digits: 3, hard: 4 });
      // and back on the puzzle as it was, all of them have been shown
      const now = account();
      tell(here, 'shown', step('X_WING', [], [[13, 5], [77, 9], [30, 2]]));
      tell(here, 'shown', step('FULL_HOUSE', [[0, 2]]));
      expect(account()).toEqual(now);
      expect(Object.keys(kept().notes)).toEqual([fixedForm(WORKED, (here as { solution: string }).solution)]);
    });
  });
});

describe('a title', () => {
  /** lines of other puzzles that count as these ratings, solved alone */
  const had = (ratings: number[], { of = RATED.slice(10), day = '2026-12-01' } = {}) =>
    ratings.map((rating, i) => {
      const puzzle = of[i].fixedForm;
      const parts = { open: puzzle.split('0').length - 1, digits: Math.round(100_000 * (2 ** (rating / 500) - 1)), simple: 0, simpleRounds: 0, hard: 0, hardRounds: 0 };
      return { id: `${i}`.padEnd(3, 'x') + day.slice(5).replace('-', 'y'), puzzle, day, no: i + 1, alone: true, parts };
    });
  const times = (n: number, rating: number): number[] => Array(n).fill(rating);
  const now = () => ratingFrom(kept().lines, kept().title);

  it('comes with the first number, and with the solve that reaches a higher one', async () => {
    useRatingHistory.setState({ lines: had([1500, 1500, 1500, 1500, 1300, 1200, 1100, 1100, 1100]) });
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ first: 1500, title: 3 });
    eraseRating();
    // the number comes near, but only four of the puzzles were worth it
    useRatingHistory.setState({ lines: had([...times(16, 1390), ...times(4, 1500)]) });
    expect(ratingFrom(kept().lines)).toMatchObject({ number: 1350, title: 2, nextTitle: { title: 3, done: 4, takes: 5 } });
    start();
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ first: null, title: 3 });
    expect(ratingFrom(kept().lines)).toMatchObject({ title: 3, nextTitle: { title: 4, done: 1, takes: 5 } });
    // the next solve doesn't reach it again
    start(EASY);
    await finish();
    expect(freshCredit(kept(), EASY)).toMatchObject({ title: null });
    expect(ratingFrom(kept().lines).title).toBe(3);
  });

  it('and the way to the next one wait for a puzzle still to be worked out', () => {
    const lines = had([...times(16, 1390), ...times(3, 1500), 1100, 1500, 1500]);
    expect(ratingFrom(lines)).toMatchObject({ title: 3, nextTitle: { title: 4, done: 0 } });
    const { parts: _, ...waits } = lines[19];
    expect(ratingFrom([...lines.slice(0, 19), waits, ...lines.slice(20)])).toMatchObject({ title: 2, nextTitle: { title: 3, done: 3, takes: 5 }, waiting: 1 });
  });

  it('goes with the number when the rating starts over; the help on the board’s puzzle does not', async () => {
    useRatingHistory.setState({ lines: had(times(20, 1390)), title: 4 });
    start();
    g().check();
    const help = account();
    expect(help).toMatchObject({ checks: 1 });
    expect(startOver()).toBe(true);
    expect(now()).toMatchObject({ number: null, title: null, nextTitle: null, finished: 0, moved: null });
    expect(account()).toEqual(help);
    // restarted too, it is a puzzle solved with help, and it counts
    g().restart();
    await finish();
    expect(kept().lines).toHaveLength(1);
    expect(kept().lines[0]).toMatchObject({ alone: false, no: 1, help: { checks: 1 } });
  });

  it('stands while the puzzles finished with the rating hidden wait for the engine', async () => {
    useRatingHistory.setState({ lines: had(times(10, 1850)) });
    expect(now()).toMatchObject({ number: 1850, title: 5 });
    for (const hidden of [{ showProgress: false }, { personalRating: false }, { ratingShown: 'hodoku' as const }]) {
      useRatingHistory.setState({ lines: had(times(10, 1850)), title: null });
      useSettings.getState().set(hidden);
      const later = had(times(8, 900), { of: RATED.slice(60), day: '2026-12-24' }).map(({ parts: _, ...line }) => line);
      useRatingHistory.setState(({ lines }) => ({ lines: [...lines, ...later] }));
      useSettings.getState().set(SHOWN);
      expect(now()).toMatchObject({ number: null, title: 5, waiting: 8 });
      expect(inBrowser().title).toBe(5);
      await settle();
      expect(now()).toMatchObject({ number: 1850, title: 5, waiting: 0 });
    }
  });

  it('new on the win screen is still told there when the progress is hidden and shown again', async () => {
    useRatingHistory.setState({ lines: had([...times(16, 1390), ...times(4, 1500)]) });
    await finish();
    const told = freshCredit(kept(), WORKED);
    expect(told).toMatchObject({ title: 3 });
    useSettings.getState().set({ showProgress: false });
    useSettings.getState().set(SHOWN);
    expect(freshCredit(kept(), WORKED)).toEqual(told);
    expect(inBrowser().title).toBe(2);
  });

  it('of a tab whose save another tab has written since stays on that page, and so do the engine’s answers: without Web Locks every tab writes', async () => {
    const lines = had(times(12, 1850));
    const bare = lines.map(({ parts: _, ...line }) => line);
    let theirs = '';
    /** this tab holds the first eleven, and the other tab has written the twelfth (`meanwhile`: as the engine works here) */
    const behind = (its: typeof bare, meanwhile = () => {}) => {
      useSettings.getState().set({ personalRating: false });
      useRatingHistory.setState({ lines: its.slice(0, 11), title: null });
      meanwhile();
      const save = JSON.parse(storage.get(RATING_KEY)!);
      storage.set(RATING_KEY, (theirs = JSON.stringify({ ...save, state: { ...save.state, lines: its.map(lineText) } })));
    };
    // the rating is chosen in the other tab, and this one hears of it: there is a title to keep
    behind(lines);
    useSettings.getState().set(SHOWN);
    expect(storage.get(RATING_KEY)).toBe(theirs);
    expect(kept()).toMatchObject({ title: 5 });
    // or the engine is to work them out, or is at work already
    for (const meanwhile of [undefined, () => useSettings.getState().set(SHOWN)]) {
      behind(bare, meanwhile);
      useSettings.getState().set(SHOWN);
      await settle();
      expect(storage.get(RATING_KEY)).toBe(theirs);
      expect(kept().lines).toHaveLength(11);
      expect(kept().lines.every((line) => line.parts !== undefined)).toBe(true);
    }
    // the save read as it now stands, they are written
    useRatingHistory.setState({ lines: bare });
    workOut();
    await settle();
    expect(inBrowser().lines).toHaveLength(12);
    expect(inBrowser().lines).toEqual(kept().lines.map(lineText));
    useRatingHistory.setState({ lines });
    useSettings.getState().set({ personalRating: false });
    useSettings.getState().set(SHOWN);
    expect(inBrowser()).toMatchObject({ title: 5 });
  });

  it('tells which way the last puzzle moved the number, and nothing while one is worked out', () => {
    const lines = had([...times(20, 1390), 1700]);
    expect(ratingFrom(lines).moved).toBe('up');
    expect(ratingFrom([...lines, ...had([900], { of: RATED.slice(40), day: '2026-12-02' })]).moved).toBeNull();
    const { parts: _, ...waits } = lines[20];
    expect(ratingFrom([...lines.slice(0, 20), waits]).moved).toBeNull();
  });

  it('is not celebrated again after a reload, nor for a copy brought in', async () => {
    useRatingHistory.setState({ lines: had([...times(6, 1370), ...times(4, 1500)]) });
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ title: 3 });
    const { lines, notes } = kept();
    const copy = { engine: VERSION, title: highestOf(kept()), lines, notes };
    await useRatingHistory.persist.rehydrate();
    expect(now().title).toBe(3);
    expect(kept().fresh).toBeNull();
    // on another device, whose last solve is still on its win screen
    eraseRating();
    start(EASY);
    await finish();
    useRatingHistory.setState(joinCopy(kept(), copy));
    expect(now().title).toBe(3);
    expect(freshCredit(kept(), EASY)).toMatchObject({ first: null, title: null });
    expect(freshCredit(kept(), WORKED)).toBeNull();
  });

  it('of a copy is the one its own puzzles come to, also in a file that names a lower one or none', () => {
    const lines = had(times(10, 1850)) as never;
    for (const title of [null, 2]) expect(joinCopy({ ...kept(), lines: [], notes: {} }, { engine: VERSION, title, lines, notes: {} }).title).toBe(5);
    expect(joinCopy({ ...kept(), lines: [], notes: {} }, { engine: VERSION, title: 7, lines, notes: {} }).title).toBe(7);
  });

  it('that had been reached before is not told as new', async () => {
    useRatingHistory.setState({ lines: had([...times(16, 1370), ...times(4, 1500)]), title: 3 });
    await finish();
    expect(now()).toMatchObject({ number: 1400, title: 3 });
    expect(freshCredit(kept(), WORKED)).toMatchObject({ credit: 1730, title: null });
  });

  it('that a tester had by the first rule stays, in a save, through a write, and in a copy made there', async () => {
    /** the save as the builds before the rule of 26 December 2026 wrote it: without a rule */
    const asBefore = (lines: ReturnType<typeof had>, title: number | null = null) => {
      eraseRating();
      const { version } = JSON.parse(storage.get(RATING_KEY)!);
      storage.set(RATING_KEY, JSON.stringify({ state: { engine: VERSION, lines: lines.map((line) => lineText(line as never)), notes: {}, title }, version }));
      return useRatingHistory.persist.rehydrate();
    };
    // three puzzles near 1800 among five were a Strategist, told as 1800 from 1780. The new rule has nothing for five
    await asBefore(had([1780, 1780, 1780, 900, 900]));
    expect(ratingFrom(kept().lines).title).toBeNull();
    expect(now()).toMatchObject({ number: null, title: 5, nextTitle: null, finished: 5, missing: 5 });
    // it is written with the next change, with the rule's own mark, and is not worked out by the old rule again
    g().check();
    expect(inBrowser()).toMatchObject({ rule: 2, title: 5 });
    useRatingHistory.setState({ lines: [], title: null });
    useRatingHistory.setState({ lines: had([2500, 2500, 2500, 900, 900]) });
    await useRatingHistory.persist.rehydrate();
    expect(now().title).toBeNull();
    // one that had been stored there already is kept too, and the higher of the two stands
    await asBefore(had([1780, 1780, 1780, 900, 900]), 7);
    expect(now().title).toBe(7);
    await asBefore(had([1780, 1780, 1780, 900, 900]), 2);
    expect(now().title).toBe(5);
    // an older build that writes a save of this rule back leaves the mark out: with a new engine then, both rules are asked
    await asBefore(had([...times(12, 1200), ...times(5, 1850)]));
    expect(now().title).toBe(5);
    const { state, version } = JSON.parse(storage.get(RATING_KEY)!);
    storage.set(RATING_KEY, JSON.stringify({ state: { ...state, engine: '0.9' }, version }));
    await useRatingHistory.persist.rehydrate();
    expect(now()).toMatchObject({ waiting: 17, title: 5 });
    // and a rule from after this one is not taken for the first: no title from here that it would not give itself
    const later = (title: number | null) => storage.set(RATING_KEY, JSON.stringify({ state: { ...state, rule: 3, title, lines: had([...times(3, 1600), ...times(7, 900)]).map((line) => lineText(line as never)) }, version }));
    later(null);
    await useRatingHistory.persist.rehydrate();
    expect(now()).toMatchObject({ number: 900, title: 0 });
    later(7);
    await useRatingHistory.persist.rehydrate();
    expect(now().title).toBe(7);
    // a copy made by such a build carries the title it told
    eraseRating();
    useRatingHistory.setState(joinCopy(kept(), { engine: VERSION, title: 5, lines: had([1780, 1780, 1780, 900, 900]) as never, notes: {} }));
    expect(now()).toMatchObject({ title: 5, finished: 5 });
    // and the solve that brings the first number of the new rule does not bring that title again
    await asBefore(had([...times(4, 1410), ...times(5, 1000)]));
    expect(now()).toMatchObject({ number: null, title: 3 });
    start();
    await finish();
    expect(freshCredit(kept(), WORKED)).toMatchObject({ first: 1400, title: null });
    expect(ratingFrom(kept().lines).title).toBe(3);
  });

  it('once reached stays through a new version of the engine that rates the puzzles lower', async () => {
    // ten puzzles this version rates under 1350, as an older one had them at 1800
    useRatingHistory.setState({ lines: had(times(10, 1800), { of: RATED.slice(10).filter(({ rating }) => rating < 1350) }) });
    expect(now()).toMatchObject({ number: 1800, title: 5 });
    const stored = JSON.parse(storage.get(RATING_KEY)!);
    storage.set(RATING_KEY, JSON.stringify({ ...stored, state: { ...stored.state, engine: '0.9' } }));
    await useRatingHistory.persist.rehydrate();
    expect(now()).toMatchObject({ number: null, title: 5, waiting: 10 });
    await settle();
    expect(now()).toMatchObject({ title: 5, waiting: 0 });
    expect(now().number).toBeLessThan(1400);
    expect(ratingFrom(kept().lines).title).toBeLessThan(3);
    // and it is written, for the version after this one
    expect(inBrowser()).toMatchObject({ engine: VERSION, title: 5 });
    await useRatingHistory.persist.rehydrate();
    expect(now().title).toBe(5);
  });

  it('once reached stays through a copy brought in whose puzzles bring the number down, and the higher of two is kept', () => {
    // five of 2000 on five days here. On the days between them the other device had six of 1700 at a time, which
    // are among the twenty for Expert too: in one list, no twenty in a row have more than three of the five
    const on = (day: number) => `2026-12-${String(day).padStart(2, '0')}`;
    const here = [...had(times(6, 900), { day: on(1) }), ...[2, 4, 6, 8, 10].flatMap((day, i) => had([2000], { of: RATED.slice(20 + i), day: on(day) }))];
    const there = [3, 5, 7, 9].flatMap((day, i) => had(times(6, 1700), { of: RATED.slice(30 + 6 * i), day: on(day) }));
    const copyOf = (lines: typeof here) => ({ engine: VERSION, title: highestOf({ lines, title: null }), lines, notes: {} });
    const at = (lines: typeof here) => ({ ...kept(), lines, title: null });
    const joined = joinCopy(at(here), copyOf(there));
    expect(joined.lines).toHaveLength(35);
    expect(ratingFrom(at(here).lines)).toMatchObject({ number: 2000, title: 6 });
    // (the lines of both together tell of less, for the number and for the title)
    expect(ratingFrom(joined.lines)).toMatchObject({ number: 1750, title: 4 });
    expect(joined.title).toBe(6);
    expect(ratingFrom(joined.lines, joined.title)).toMatchObject({ number: 1750, title: 6 });
    // the same on the other device, and brought in twice
    expect(joinCopy(at(there), copyOf(here))).toEqual(joined);
    expect(joinCopy({ ...at(here), ...joined }, copyOf(there))).toEqual(joined);
  });

  it('goes when the rating starts over, from the browser too', async () => {
    useRatingHistory.setState({ lines: had(times(5, 1800)), title: 6 });
    g().check();
    expect(now().title).toBe(6);
    eraseRating();
    for (const state of [kept(), inBrowser()]) expect(state).toMatchObject({ lines: [], notes: {}, title: null });
    expect(now()).toMatchObject({ number: null, title: null, finished: 0, missing: 10 });
    await useRatingHistory.persist.rehydrate();
    expect(now().title).toBeNull();
  });

  it('stays when the browser refuses to let go of it, here and there, and so does all that is solved after it', async () => {
    useRatingHistory.setState({ lines: had(times(10, 1800)), title: 6 });
    g().check();
    const was = { ...kept() };
    const stored = storage.get(RATING_KEY);
    full = true;
    for (const away of [startOver, eraseRating]) {
      expect(away()).toBe(false);
      expect(kept()).toMatchObject({ lines: was.lines, notes: was.notes, title: 6 });
      expect(now()).toMatchObject({ number: 1800, title: 6, finished: 10 });
      expect(storage.get(RATING_KEY)).toBe(stored);
    }
    // and there is no half of it in the save when that takes something again
    full = false;
    await finish();
    expect(inBrowser()).toMatchObject({ title: 6, lines: [...was.lines, kept().lines[10]].map(lineText) });
    await useRatingHistory.persist.rehydrate();
    expect(now()).toMatchObject({ title: 6, finished: 11 });
    expect(startOver()).toBe(true);
    expect(now()).toMatchObject({ number: null, title: null, finished: 0 });
  });

  it('goes from the page where the browser never had room for a save of it: there is nothing that could come back', () => {
    useRatingHistory.setState({ lines: had(times(10, 1800)), title: 6 });
    storage.delete(RATING_KEY);
    full = true;
    expect(startOver()).toBe(true);
    expect(now()).toMatchObject({ number: null, title: null, finished: 0 });
  });

  describe('started over, the puzzles count anew', () => {
    const over = async () => {
      expect(kept().lines).toHaveLength(1);
      expect(startOver()).toBe(true);
      // (nor does a reload make help of what was study)
      noteUntold();
    };
    it.each([
      ['Restart', () => g().restart()],
      ['opened afresh', () => start()]
    ])('the one still on the board too, whatever help it had before the solve or after it: %s', async (_, again) => {
      for (const help of [() => {}, () => g().check()])
        for (const study of [() => {}, () => (g().undo(), g().check()), () => g().viewSolution()]) {
          eraseRating();
          start();
          help();
          await finish();
          study();
          await over();
          expect(notes()).toHaveLength(0);
          again();
          await finish();
          expect(freshCredit(kept(), WORKED)).toEqual({ credit: 1730, alone: true, first: null, title: null });
        }
    });

    it('help on it after that is help again, and costs what it does', async () => {
      g().check();
      await finish();
      await over();
      g().undo();
      g().check();
      g().restart();
      await finish();
      expect(freshCredit(kept(), WORKED)).toMatchObject({ credit: 1720, alone: false });
    });

    it('but not one being played again with help: how much it was, nobody noted', async () => {
      await finish();
      start();
      g().viewSolution();
      expect(notes()).toHaveLength(0);
      await over();
      expect(notes()).toEqual([{ ...newAccount(), noCredit: true }]);
      g().restart();
      await finish();
      expect(freshCredit(kept(), WORKED)).toBe('none');
    });
  });

  it('that is none is not believed from the storage', async () => {
    useRatingHistory.setState({ lines: had(times(10, 1500)) });
    const stored = JSON.parse(storage.get(RATING_KEY)!);
    for (const bad of [undefined, null, 'x', 9, -1, 2.5, {}]) {
      storage.set(RATING_KEY, JSON.stringify({ ...stored, state: { ...stored.state, title: bad } }));
      await useRatingHistory.persist.rehydrate();
      expect(kept().title, String(bad)).toBeNull();
      expect(now().title, String(bad)).toBe(3);
    }
  });

  it('and number are not told while a long history is being worked out, so that nothing runs up through them', () => {
    const waiting = (n: number) => had(times(n, 0), { of: RATED.slice(60), day: '2026-12-02' }).map(({ parts: _, ...line }) => line);
    const lines = had(times(10, 1500));
    // up to five that wait, it stands as it was before the first of them
    expect(ratingFrom([...lines, ...waiting(5)])).toMatchObject({ number: 1500, title: 3, waiting: 5, finished: 10, missing: 0 });
    expect(ratingFrom([...lines, ...waiting(6)])).toMatchObject({ number: null, title: null, waiting: 6, finished: 10, missing: 0 });
    // but for a title reached before
    expect(ratingFrom([...lines, ...waiting(6)], 4)).toMatchObject({ number: null, title: 4 });
  });
});

describe('a copy put to the rating (its file: tests/progressCopy.test.ts; the whole of it: tests/history.test.ts)', () => {
  const note = (more: object = {}) => ({ ...newAccount(), ...more });
  const form = (n: number) => `${n + 1000}`.padEnd(81, '0');
  const line = (n: number, day: string, more: object = {}) => ({ id: `${n}`.padEnd(8, 'x'), puzzle: RATED[n].fixedForm, day, no: 1, alone: true, ...more });
  const here = (more: object) => ({ ...kept(), lines: [], notes: {}, title: null, ...more });

  it('this device’s own notes come last, so they are the last to be forgotten, and a puzzle helped in both has the larger account', () => {
    const [mine, both] = [form(900), form(901)];
    const theirs = Object.fromEntries(Array.from({ length: NOTES_KEPT }, (_, i) => [form(i + 1000), note({ digits: 1 })]));
    const { notes } = joinCopy(here({ notes: { [mine]: note({ hard: 1 }), [both]: note({ digits: 2 }) } }), { engine: VERSION, title: null, lines: [], notes: { [both]: note({ checks: 3 }), ...theirs } });
    expect(Object.keys(notes)).toHaveLength(NOTES_KEPT);
    expect(Object.keys(notes).slice(-2)).toEqual([mine, both]);
    // two of the copy's went for them, its oldest
    expect(Object.keys(notes)[0]).toBe(form(1002));
    expect(notes[mine]).toEqual(note({ hard: 1 }));
    expect(notes[both]).toEqual(note({ digits: 2, checks: 3 }));
  });

  it('help on a puzzle finished on either device is done with', () => {
    const [a, b] = [line(90, '2026-12-01'), line(91, '2026-12-02')];
    const { lines, notes } = joinCopy(here({ lines: [a], notes: { [b.puzzle]: note({ digits: 1 }), [form(1)]: note() } }), { engine: VERSION, title: null, lines: [b], notes: { [a.puzzle]: note({ hard: 2 }) } });
    expect(lines).toEqual([a, b]);
    expect(Object.keys(notes)).toEqual([form(1)]);
  });

  it('parts another version of the engine worked out are worked out afresh, and what is known here stands', () => {
    const { parts } = RATED[92];
    const theirs = { ...parts, digits: 1 };
    const { lines } = joinCopy(here({ lines: [line(92, '2026-12-05', { parts })] }), {
      engine: '0.9',
      title: null,
      lines: [line(92, '2026-12-01', { parts: theirs }), line(93, '2026-12-02', { parts: theirs })] as never,
      notes: {}
    });
    // (the first time it was finished counts, whoever worked out its parts)
    expect(lines).toEqual([line(92, '2026-12-01', { parts }), line(93, '2026-12-02')]);
  });
});

describe('storage and the engine’s work', () => {
  describe('a worker that dies', () => {
    /** lines without their parts, of puzzles the engine has not had in this file */
    let from = 0;
    const others = [...new Map(RATED.filter(({ fixedForm: form, parts }) => form && parts).map((one) => [one.fixedForm, one])).values()].reverse();
    // (the engine keeps its answers for the visit, those from the tests above too)
    const next = () => {
      while (ownRatingRequests.peek(givens(others[from].fixedForm))) from++;
      return others[from++].fixedForm;
    };
    const unmet = (many: number) => Array.from({ length: many }, (_, i) => ({ id: `waiting${i + 1}0`.padEnd(8, '0'), puzzle: next(), day: '2026-12-24', no: i + 1, alone: true }));
    const still = () => kept().lines.filter((line) => line.parts === undefined).length;

    it('the puzzle has another try when the rating is shown again, and when You is opened', async () => {
      for (const again of [() => (useSettings.getState().set({ personalRating: false }), useSettings.getState().set({ personalRating: true })), tryAgain]) {
        broken = 1;
        useRatingHistory.setState({ lines: unmet(1) });
        workOut();
        await settle();
        expect(still()).toBe(1);
        // (by itself it tries no more)
        expect(asked).toHaveLength(1);
        again();
        await settle();
        expect(still()).toBe(0);
        asked = [];
      }
    });

    it('and once another puzzle has gone well: a gap further back closes too', async () => {
      const parts = report(WORKED).parts!;
      broken = 1;
      const [first, last] = unmet(2);
      useRatingHistory.setState({ lines: [first, ...Array.from({ length: 10 }, (_, i) => ({ ...first, id: `known${i}00`, puzzle: givens(first.puzzle).replaceAll('.', `${i}`).slice(0, 81), parts })), last] });
      workOut();
      await settle();
      expect(asked).toEqual([givens(first.puzzle), givens(last.puzzle), givens(first.puzzle)]);
      expect(still()).toBe(0);
    });

    it('also where the answer came for the header, or was there before the solve', async () => {
      // the header wants a puzzle, and gets its number: the worker is well again
      const [first, next] = unmet(2);
      broken = 1;
      useRatingHistory.setState({ lines: [first] });
      workOut();
      await settle();
      expect(still()).toBe(1);
      const letGo = ownRatingRequests.want(givens(next.puzzle));
      await settle();
      expect(asked).toEqual([givens(first.puzzle), givens(next.puzzle), givens(first.puzzle)]);
      expect(still()).toBe(0);
      letGo();
      // or it had it all along, and the puzzle is solved
      const [second] = unmet(1);
      start(EASY);
      const known = ownRatingRequests.want(EASY);
      await settle();
      broken = 1;
      useRatingHistory.setState({ lines: [second] });
      workOut();
      await settle();
      expect(still()).toBe(1);
      await finish();
      expect(kept().lines).toHaveLength(2);
      expect(still()).toBe(0);
      known();
    });

    it('a worker that never answers is given up after a few puzzles, not after each has had its time; and a puzzle that takes too long waits for the player', async () => {
      vi.useFakeTimers();
      try {
        const minute = () => vi.advanceTimersByTimeAsync(60_100);
        deaf = true;
        useRatingHistory.setState({ lines: unmet(12) });
        tryAgain();
        await minute();
        expect(asked).toHaveLength(3);
        await minute();
        expect(asked).toHaveLength(3);
        // the next round begins with the others
        tryAgain();
        await minute();
        expect(new Set(asked).size).toBe(6);
        deaf = false;
        // a solve, or another answer, is no reason to spend a phone's battery on those three again
        const late = kept().lines[5];
        useRatingHistory.setState({ lines: [late] });
        asked = [];
        const letGo = ownRatingRequests.want(givens(unmet(1)[0].puzzle));
        await minute();
        expect(asked).toHaveLength(1);
        tryAgain();
        await minute();
        expect(asked).toEqual([asked[0], givens(late.puzzle)]);
        expect(still()).toBe(0);
        letGo();
      } finally {
        vi.useRealTimers();
      }
    });

    /** puzzles as they are dealt, whose fixed form is another: so is every one the app deals, and the header asks for it as it was dealt */
    const deal = () => {
      while (ownRatingRequests.peek(others[from].puzzle)) from++;
      const { puzzle, fixedForm: form } = others[from++];
      expect(puzzle).not.toBe(givens(form));
      return puzzle;
    };

    it('the puzzle on the board is worked out once, for the header and for its line', async () => {
      const puzzle = deal();
      vi.useFakeTimers();
      try {
        slow.add(puzzle);
        start(puzzle);
        const letGo = ownRatingRequests.want(puzzle);
        const over = finish();
        await vi.advanceTimersByTimeAsync(5000);
        await over;
        expect(still()).toBe(1);
        expect(asked).toEqual([puzzle]);
        // (until its time is up)
        await vi.advanceTimersByTimeAsync(20_000);
        letGo();
      } finally {
        vi.useRealTimers();
      }
    });

    for (const [how, fail, mend] of [
      ['took too long', (puzzle: string) => void slow.add(puzzle), () => slow.clear()],
      ['died', () => void (broken = Infinity), () => void (broken = 0)]
    ] as const) {
      it(`its line is closed as soon as the header has its number: the worker ${how}, and the player pressed Try again on its card from the win screen`, async () => {
        const puzzle = deal();
        vi.useFakeTimers();
        try {
          fail(puzzle);
          start(puzzle);
          const letGo = ownRatingRequests.want(puzzle);
          const over = finish();
          await vi.advanceTimersByTimeAsync(65_000);
          await over;
          expect(still()).toBe(1);
          expect(freshCredit(kept(), puzzle)).toBeNull();
          mend();
          ownRatingRequests.retry(puzzle);
          await vi.advanceTimersByTimeAsync(10);
          expect(still()).toBe(0);
          expect(freshCredit(kept(), puzzle)).toMatchObject({ alone: true });
          letGo();
        } finally {
          vi.useRealTimers();
        }
      });
    }

    it('every puzzle that is finished starts a new try, one that counts for nothing new too', async () => {
      await finish();
      await settle();
      const [line] = unmet(1);
      broken = Infinity;
      useRatingHistory.setState({ lines: [...kept().lines, line] });
      tryAgain();
      await settle();
      expect(still()).toBe(1);
      broken = 0;
      // (its number is known already, so the header asks the engine for nothing)
      start();
      await finish();
      expect(freshCredit(kept(), WORKED)).toBe('again');
      await settle();
      expect(still()).toBe(0);
    });

    it('those it always fails on do not shut out the others: the one tried longest ago comes first', async () => {
      vi.useFakeTimers();
      try {
        const lines = unmet(5);
        slow = new Set(lines.map(({ puzzle }) => givens(puzzle)));
        useRatingHistory.setState({ lines });
        for (let i = 0; i < 2; i++) {
          tryAgain();
          await vi.advanceTimersByTimeAsync(61_000);
        }
        expect(new Set(asked).size).toBe(5);
        for (const { puzzle } of lines.slice(3)) slow.delete(givens(puzzle));
        for (let i = 0; i < 2; i++) {
          tryAgain();
          await vi.advanceTimersByTimeAsync(61_000);
        }
        expect(still()).toBe(3);
      } finally {
        vi.useRealTimers();
      }
    });

    it('the reload is offered where nothing at all is answered after Try again, there is a connection, and the player asked', async () => {
      const [dies, goes] = unmet(2);
      const bar = async (press: () => void, onLine = true) => {
        vi.stubGlobal('navigator', { onLine });
        useAppStatus.setState({ updateReady: false, reason: null });
        press();
        await settle();
        vi.unstubAllGlobals();
        return useAppStatus.getState().reason;
      };
      useRatingHistory.setState({ lines: [dies] });
      broken = Infinity;
      expect(await bar(tryAgain)).toBeNull();
      expect(await bar(askAgain, false)).toBeNull();
      expect(await bar(askAgain)).toBe('chunk');
      expect(await bar(tryAgain)).toBeNull();
      // it answers for another, so it is there: a reload would change nothing
      broken = 0;
      deadly = givens(dies.puzzle);
      useRatingHistory.setState({ lines: [dies, goes] });
      expect(await bar(askAgain)).toBeNull();
      expect(still()).toBe(1);
      useAppStatus.setState({ updateReady: false, reason: null });
    });

    it('a puzzle it always dies of holds up no other, and is tried once a round', async () => {
      const lines = unmet(6);
      deadly = givens(lines[0].puzzle);
      useRatingHistory.setState({ lines });
      workOut();
      await settle();
      expect(still()).toBe(1);
      expect(asked.filter((puzzle) => puzzle === deadly)).toHaveLength(2);
      tryAgain();
      await settle();
      expect(asked.filter((puzzle) => puzzle === deadly)).toHaveLength(3);
      // solved puzzles are worked out all the same
      start(EASY);
      await finish();
      expect(still()).toBe(1);
    });

    it('every time: it stops after a few, and a long history does not start a worker for each line, until the player is back', async () => {
      broken = Infinity;
      const lines = unmet(12);
      useRatingHistory.setState({ lines });
      tryAgain();
      await settle();
      expect(asked).toHaveLength(3);
      tryAgain();
      await settle();
      expect(asked).toHaveLength(6);
      // the next round begins with those that have had no try yet
      expect(new Set(asked).size).toBe(6);
      broken = 0;
      tryAgain();
      await settle();
      expect(still()).toBe(0);
    });
  });

  it('a line waits for the engine, and the number with it', async () => {
    vi.useFakeTimers();
    slow.add(HARD);
    // (one the engine has not had in this file: its answers are kept for the visit)
    start(HARD);
    const over = finish();
    await vi.advanceTimersByTimeAsync(5000);
    await over;
    expect(kept().lines[0].parts).toBeUndefined();
    expect(freshCredit(kept(), HARD)).toBeNull();
    expect(ratingFrom(kept().lines)).toMatchObject({ number: null, waiting: 1, finished: 0, missing: 9 });
    // a number that is there already stays as it was
    const parts = report(WORKED).parts;
    const done = Array.from({ length: 11 }, (_, i) => ({ ...kept().lines[0], id: `${i}`.repeat(8), parts }));
    expect(ratingFrom([...done, ...kept().lines])).toMatchObject({ number: 1700, waiting: 1, finished: 11, missing: 0 });
    // (its time is up, so that the engine is free for the next test)
    await vi.advanceTimersByTimeAsync(20_000);
    vi.useRealTimers();
  });

  it('is read back as it was written, and worked out afresh for another version of the engine', async () => {
    await finish();
    expect(kept().fresh).not.toBeNull();
    const [line] = kept().lines;
    expect(line.parts).toEqual(report(WORKED).parts);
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

  it('a solve the storage had no room for is written with the next save of the board that finds room, and an erase that was refused is not', async () => {
    useRatingHistory.setState({ title: 2 });
    full = true;
    await finish();
    expect(kept().lines).toHaveLength(1);
    expect(inBrowser().lines).toEqual([]);
    expect(eraseRating()).toBe(false);
    expect(useAppStatus.getState().ratingUnsaved).toBe(true);
    full = false;
    g().select([0], false);
    expect(inBrowser()).toMatchObject({ title: 2, lines: kept().lines.map(lineText) });
    expect(useAppStatus.getState().ratingUnsaved).toBe(false);
  });

  it('nothing of it goes over the network: a game sends its two lines, which say of the rating only that it is on or off, at the start, and a device left out sends none', async () => {
    // (the counts wait a second for company: what earlier tests left goes first)
    const send = useTelemetry.getState().flush;
    await send();
    const fetched = vi.spyOn(globalThis, 'fetch');
    g().check();
    await finish();
    expect(kept().lines).toHaveLength(1);
    await send();
    expect(fetched.mock.calls.map(([to]) => to)).toEqual(['/api/t']);
    const lines: Record<string, unknown>[] = JSON.parse(String(fetched.mock.calls[0][1]!.body));
    expect(lines.map((line) => line.event)).toEqual(['started', 'completed']);
    const says = ['event', 'band', 'bucket', 'standalone', 'version', 'source', 'kind', 'lang'];
    // the start says which rating is shown and whether the player's own is on, two words from closed lists
    expect(Object.keys(lines[0]).sort()).toEqual([...says, 'shown', 'personal'].sort());
    expect([typeof lines[0].personal, ['hodoku', 'sudokui', 'hidden'].includes(String(lines[0].shown))]).toEqual(['boolean', true]);
    expect(Object.keys(lines[1]).sort()).toEqual([...says, 'assisted'].sort());

    fetched.mockClear();
    useSettings.getState().set({ dontCount: true });
    eraseRating();
    start();
    g().check();
    await finish();
    expect(kept().lines).toHaveLength(1);
    await send();
    expect(fetched).not.toHaveBeenCalled();
    useSettings.getState().set({ dontCount: false });
    fetched.mockRestore();
  });
});
