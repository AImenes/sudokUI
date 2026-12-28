/**
 * Practice says "found" for any instance of the technique, when the move
 * needs it (the owner, 14 December 2026: "there might be more than one
 * hidden single on the board, and they might find a correct hidden single
 * but not get the 'found' message"; and: a move an easier technique also
 * explains must not count, or practising one technique loses its point).
 * The prepared step's own move is found at once, as ever. Any other move
 * of the player's own is found when its credit comes back from the worker
 * naming the practised technique (src/state/gameStore.ts, credit and
 * practised): the easiest technique that justifies the move is that one,
 * whichever instance of it. A move credited to an easier technique, to a
 * harder one or to none is no find. The credit lands only in the game it
 * was asked for: not after Restart, in another game, behind a puzzle
 * being typed in or on a page that no longer holds the play; once; after
 * an Undo too, since the move was still the player's own. A single (Full
 * House, Naked Single, Hidden Single) is found only by the move that is
 * that single on the board as it stands: a digit placed steps ahead, or a
 * candidate struck out, is credited with the single and is no find (the
 * owner, the same day: "we should only get found if we use the practising
 * method; it might just appear in several places on the board"). A
 * chain's finder returns the instance it comes to first, not every one,
 * so a credit that names a harder technique than the practised one, or
 * none, is asked twice more with the board turned, and the easiest of the
 * three is the move's credit. Every find is kept and counted, the first
 * with its notice and the rest without a word (the owner, 16 December
 * 2026: "found several naked singles on the board whilst still only one
 * of them reported found"): each instance of the technique once, however
 * many of its moves are played and however often. The browser's side is
 * tests/e2e/practiceFound.spec.ts.
 *
 * The worker is a stand-in, since node has none: it keeps what the game
 * asked it and answers, as src/engine/worker.ts does, when the test says.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

type WorkerRequest = import('../src/engine/worker').WorkerRequest;
type JustifyRequest = import('../src/engine/worker').JustifyRequest;
type Tech = import('../src/engine/ratings').Tech;

/** a Worker that keeps the credits it is asked for and answers them in-process when told to */
class StandInWorker {
  /** a browser that cannot start a worker */
  static broken = false;
  static asked: { worker: StandInWorker; req: JustifyRequest }[] = [];
  private listeners = new Map<string, Set<(e: { data: unknown }) => void>>();
  constructor() {
    if (StandInWorker.broken) throw new Error('no worker here');
  }
  addEventListener(type: string, fn: (e: { data: unknown }) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: (e: { data: unknown }) => void) {
    this.listeners.get(type)?.delete(fn);
  }
  postMessage(req: WorkerRequest) {
    if (req.kind === 'justify') StandInWorker.asked.push({ worker: this, req });
  }
  emit(type: string, data?: unknown) {
    [...(this.listeners.get(type) ?? [])].forEach((fn) => fn({ data }));
  }
  terminate() {}
}
(globalThis as any).Worker = StandInWorker;

const { useGame, practiceProgress, PRACTICE_BUDGET } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { useStats } = await import('../src/state/stats');
const { useTelemetry } = await import('../src/state/telemetry');
const { play } = await import('../src/state/play');
const { serveJustify } = await import('../src/engine/worker');
const { DEFAULT_BUDGET } = await import('../src/engine/justify');
const { bit } = await import('../src/engine/board');

/** the promise's own turn, and the game's after it */
const settled = async () => {
  for (let i = 0; i < 4; i++) await Promise.resolve();
};

/** what a step of the credited technique does, as the worker tells it */
type Did = { placements: { cell: number; digit: number }[]; eliminations: { cell: number; digit: number }[] };

/** whether the worker's last answer said the move was a single on the board as it stood (justify's direct) */
let direct = false;

/**
 * The worker answers its oldest question, as the real one would; the
 * technique it credited the move with (null: none in its budget). Given
 * `made`, it answers with that credit instead, whatever the board says:
 * one worked out by playing on, or with `single` the board's own single.
 */
async function answer(made?: Tech | null, single = false, did?: Did[]): Promise<Tech | null> {
  const { worker, req } = StandInWorker.asked.shift()!;
  let tech: Tech | null = null;
  const post = (data: import('../src/engine/worker').WorkerResponse) => {
    if (data.type === 'justified') {
      tech = data.tech;
      direct = data.direct;
    }
    worker.emit('message', data);
  };
  if (made === undefined) serveJustify(req, post);
  else post({ id: req.id, type: 'justified', tech: made, direct: single, steps: 1, ...(did ? { did } : {}) });
  await settled();
  return tech;
}

/** an Easy puzzle of singles: where Hidden Single is first the next step, r2c5 is the app's target and r1c1, r5c5 and r6c9 are hidden singles too */
const SINGLES = '..6..9..78........7..5..9...13.6..4...71.42...5..9.78...1..7..2........44..9..1..';
/** Medium: where Locked Candidates (Pointing) is the next step, the app's target takes 9 out of r7c4, and more instances take 1 out of r6c8 and 7 out of r4c9; 9 goes out of r3c2 by Claiming, a harder technique */
const POINTING = '7..62.8.32....57..8.5......3.1..9......563......8..3.6......1.8..83....51.7.58..9';
/** Hard, an X-Wing puzzle: from its start, singles and then Locked Candidates (Pointing) take 6 out of r3c8, long before the X-Wing */
const XWING = '.24.9.....3.6.7.8.5........2...3....6....5.92.8....6...18......9..36.8..3....9.7.';
/** Hard, a saved Unique Rectangle Type 2 practice: the rectangle takes 4 out of r2c4 and r6c6, which leaves r6c4 the only place for 4 in its row; without uniqueness only 3D Medusa places it */
const RECTANGLE = '9..6..87.7...8.3...5...96..4.2.6..5...........1..9.2.7..49...3...5.4...6.87..1..4';
/**
 * Extreme, a saved AIC practice: the prepared chain takes 5 out of r4c3. Another AIC takes 8 out of r6c7,
 * which the solver did not come to on this board (it removed the 8 by a grouped AIC, 17 steps on) but did
 * with the rows read from the bottom up. Since the chains are searched breadth first where depth first finds
 * none (18 December 2026), the solver comes to that AIC on the board as it stands too, and no board of the
 * chain practices was found where only a turned one comes to the practised chain; the tests below make up
 * the two answers the solver gave before, and the last is the solver's own.
 */
const CHAIN = '.316..29......9..39....76..4...26....2..9..6....57...2..24....15..7......76..243.';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/**
 * Unfair, a saved X-Chain practice: the prepared chain takes 4 out of r7c5, along r7c2 = r3c2 -
 * r1c3 = r1c7 - r9c7 = r9c5, and can be built in the chain trainer. (Until the general Sue de Coq
 * of 17 December 2026 it was .79.251........8...4..81.7..., whose path no longer reaches an X-Chain.)
 */
const XCHAIN = '.7...5.9...98.4...1....6...26..3.8..48.....19..1.8..53...1....7...7.81...1.6...3.';

const cellOf = (name: string) => (Number(name[1]) - 1) * 9 + Number(name[3]) - 1;
const g = () => useGame.getState();
/** may the cell still hold the digit, by the digits on the board */
const candidate = (cell: number, digit: number) =>
  !g().cells.some(
    (c, at) =>
      c.value === digit &&
      (Math.floor(at / 9) === Math.floor(cell / 9) || at % 9 === cell % 9 || (Math.floor(at / 27) === Math.floor(cell / 27) && Math.floor((at % 9) / 3) === Math.floor((cell % 9) / 3)))
  );
const saved = () => JSON.parse(storage.get('sudokui-game-v1')!).state;
const due = () => useStats.getState().pending;

/** the player places a digit */
function place(name: string, digit: number) {
  g().setMode('digit');
  g().select([cellOf(name)], false);
  g().input(digit);
  expect(g().cells[cellOf(name)].value, `${digit} in ${name}`).toBe(digit);
}

/** the player strikes a candidate out (auto candidates are on) */
function strike(name: string, digit: number) {
  expect(g().autoCandidates).toBe(true);
  g().select([cellOf(name)], false);
  g().input(digit, 'center');
  expect(g().cells[cellOf(name)].excluded & bit(digit), `${digit} struck out of ${name}`).toBeTruthy();
}

const singles = () => {
  g().startGame(SINGLES, 400, 'Easy', 'HIDDEN_SINGLE');
  expect(g().practiceTarget?.placements).toEqual([{ cell: cellOf('r2c5'), digit: 7 }]);
};

const pointing = () => {
  g().startGame(POINTING, 648, 'Medium', 'LOCKED_CANDIDATES_1');
  expect(g().practiceTarget?.eliminations).toEqual([{ cell: cellOf('r7c4'), digit: 9 }]);
};

beforeEach(() => {
  storage.clear();
  StandInWorker.asked = [];
  StandInWorker.broken = false;
  useSettings.getState().set({ practiceFastForward: true, dontCount: true, useUniqueness: true });
  useTelemetry.setState({ track: () => {} } as never);
  useGame.setState({ info: null, custom: false, customBackup: null, setAside: null, notice: null });
});

afterEach(() => {
  play.role = 'solo';
});

describe('drill progress counts only the player’s actual eliminations', () => {
  const start = () => g().startGame(XWING, 1534, 'Hard', 'LOCKED_CANDIDATES_1');
  const progress = () => practiceProgress(g());
  const half = { removed: 1, total: 2 };
  const done = { removed: 2, total: 2 };

  it('reveals no count before the find, survives saving and restores the count with Undo and Redo', () => {
    start();
    expect(progress()).toBeNull();
    strike('r3c8', 6);
    expect(progress()).toEqual(half);
    expect(practiceProgress(saved())).toEqual(half);
    strike('r3c9', 6);
    expect(progress()).toEqual(done);
    g().undo();
    expect(progress()).toEqual(half);
    g().undo();
    expect(progress()).toBeNull();
    expect(g().practiceFound).toBe(true);
    g().redo();
    g().redo();
    expect(progress()).toEqual(done);
    g().input(6, 'center'); // write it back
    expect(progress()).toEqual(half);
    expect(g().practiceFinds).toHaveLength(1);
    start();
    expect(progress()).toBeNull();
    expect(g().cells.some(c => c.practiceStrikes)).toBe(false);
  });

  it('counts a multi-selection once and retains explicit manual strikes after materialising and swapping', () => {
    start();
    g().select([cellOf('r3c8'), cellOf('r3c9')], false);
    g().input(6, 'center');
    expect(progress()).toEqual(done);
    expect(g().practiceFinds).toHaveLength(1);
    useSettings.getState().set({ autoOffMaterialize: true });
    g().toggleAutoCandidates('corner');
    expect(progress()).toEqual(done);
    g().convertMarks();
    expect(progress()).toEqual(done);
    g().select([cellOf('r3c9')], false);
    g().fillCandidates();
    expect(progress()).toEqual(half);
    g().input(6, 'center');
    expect(progress()).toEqual(done);
    g().undo();
    expect(progress()).toEqual(half);
  });

  it('keeps an earned find, without counting a hint, a placement or a stale save as the remaining strike', () => {
    start();
    strike('r3c8', 6);
    expect(progress()).toEqual(half);
    const old = saved();
    for (const c of old.cells) delete c.practiceStrikes;
    expect(practiceProgress(old)).toBeNull();
    g().requestHint();
    expect(g().hint?.eliminations).toContainEqual({ cell: cellOf('r3c9'), digit: 6 });
    g().applyHint();
    expect(progress()).toBeNull();
    expect(g().practiceFinds).toHaveLength(1);
    g().undo();
    expect(progress()).toEqual(half);
    place('r3c9', Number(g().info!.solution[cellOf('r3c9')]));
    expect(progress()).toBeNull();
  });

  it('follows the last pattern worked on, including when alternating two finds', async () => {
    start();
    strike('r3c8', 6);
    await answer();
    strike('r3c7', 7);
    await answer();
    expect(g().practiceFinds).toHaveLength(2);
    expect(progress()).toEqual(half);
    strike('r3c9', 6);
    expect(progress()).toEqual(done);
    expect(practiceProgress(saved())).toEqual(done);
    g().undo();
    g().undo();
    expect(progress()).toEqual(half);
  });

  it('merges a remaining strike credited first into the whole pattern when its proof arrives later', async () => {
    start();
    strike('r3c7', 7);
    strike('r3c9', 7);
    StandInWorker.asked.reverse();
    await answer();
    await answer();
    expect(g().practiceFinds).toHaveLength(1);
    expect(progress()).toEqual(done);
  });

  it('never presents a single elimination as more work, including a chain solved without drawing links', () => {
    g().startGame(XCHAIN, 1122, 'Unfair', 'X_CHAIN');
    strike('r7c5', 4);
    expect(g().practiceFound).toBe(true);
    expect(progress()).toBeNull();
  });

  it('rejects a guessed future rectangle or future X-Wing even when another X-Wing is available', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    for (const [board, tech, cell] of [[RECTANGLE, 'UNIQUENESS_2', 'r2c4'], [XWING, 'X_WING', 'r4c8']] as const) {
      g().startGame(board, 1000, 'Hard', tech);
      g().toggleAutoCandidates();
      strike(cell, 4);
      expect(g().practiceFound).toBe(false);
      expect(await answer()).toBe(tech);
      expect(g().practiceFound).toBe(false);
      expect(progress()).toBeNull();
    }
  });

  it('credits an available pointing triple even if the proof later uses just two of its cells', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    g().startGame('.8.........4.1.7832...7.....4.5..3....8..71.9.3.29..7.9......64............128...', 1000, 'Hard', 'LOCKED_CANDIDATES_1');
    g().jumpToStep(26);
    strike('r1c7', 4);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('recognises the second available pattern even if a different one comes first on the path', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    for (const [tech, puzzle, step, cell, digit] of [
      ['TWO_STRING_KITE', '..691.8.3......65.2...3......2...37...78....5...12..8.74..9..6..........6.175.9..', 20, 'r8c8', 4],
      ['W_WING', '...653.....6...38..35..4.9....14..7...8...6...9..86....6.9..23..13...9.....435...', 32, 'r9c1', 7],
      ['EMPTY_RECTANGLE', '...41...8.49.3....5...2.....6.............3.5..478..16.....3.6..732.15.4....4...1', 13, 'r8c1', 9],
      ['NAKED_PAIR', '....2.8.4.3.........97.8.1..9..4.6...2..3..5.........7...2......1387....754..1...', 23, 'r6c7', 3],
      ['LOCKED_PAIR', '..9.....2.5.6...3.1....9....6..8...7.1.46....5.4...1..683.4...1...29.8..........4', 4, 'r8c3', 7]
    ] as const) {
      g().startGame(puzzle, 1000, 'Hard', tech);
      g().jumpToStep(step);
      strike(cell, digit);
      expect(await answer()).toBe(tech);
      expect(g().practiceFound).toBe(true);
      expect(g().practiceFinds).toHaveLength(1);
    }
  });

  it('an earlier puzzle position cannot award a predicted Full House for an actual Hidden Single', async () => {
    for (const jump of [false, true]) {
      useSettings.getState().set({ practiceFastForward: jump });
      g().startGame(SINGLES, 400, 'Easy', 'FULL_HOUSE');
      if (jump) g().jumpToStep(0);
      place('r4c4', 7);
      expect(g().practiceFound).toBe(false);
      expect(await answer()).toBe('HIDDEN_SINGLE');
      expect(g().practiceFound).toBe(false);
    }
  });
});

describe('practice: another instance of the technique is found when the credit of the move names it', () => {
  it('Hidden Single: a hidden single that is not the prepared one is found once its credit is back, with the notice, and kept with the game', async () => {
    singles();
    place('r1c1', 1);
    // not known yet: the board went on at once, and the credit is on its way
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    expect(due()).toBe(1);
    expect(StandInWorker.asked.map((a) => a.req.move)).toEqual([{ cell: 0, digit: 1, placed: true }]);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Hidden Single 🎯');
    expect(due()).toBe(0);
    expect(saved().practiceFound).toBe(true);
    // the prepared one is still the one Hint shows, and still to be placed
    expect(g().practiceTarget?.placements).toEqual([{ cell: cellOf('r2c5'), digit: 7 }]);
    expect(g().cells[cellOf('r2c5')].value).toBe(0);
    // the move is in the tally as ever
    expect(useStats.getState().game.unaided).toEqual({ HIDDEN_SINGLE: 1 });
  });

  it('each of the other hidden singles on the board counts as well', async () => {
    for (const [name, digit] of [['r5c5', 5], ['r6c9', 1]] as const) {
      singles();
      place(name, digit);
      expect(g().practiceFound, name).toBe(false);
      expect(await answer()).toBe('HIDDEN_SINGLE');
      expect(g().practiceFound, name).toBe(true);
    }
  });

  it('Locked Candidates (Pointing): a candidate another instance removes, struck out by hand, is found once its credit is back', async () => {
    pointing();
    strike('r6c8', 1);
    expect(g().practiceFound).toBe(false);
    expect(StandInWorker.asked).toHaveLength(1);
    const { req } = StandInWorker.asked[0];
    expect(req.move).toEqual({ cell: cellOf('r6c8'), digit: 1, placed: false });
    // the position before the move: the candidate is still there
    expect(req.cands[cellOf('r6c8')] & bit(1)).toBeTruthy();
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Locked Candidates (Pointing) 🎯');
    expect(saved().practiceFound).toBe(true);
    // the prepared removal is still on the board
    expect(g().cells[cellOf('r7c4')].excluded & bit(9)).toBe(0);
  });

  it('the first find says so until it has been read: Undo of the move that made it leaves both', () => {
    pointing();
    strike('r7c4', 9);
    expect(g().notice).toBe('You found the Locked Candidates (Pointing) 🎯');
    g().undo();
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Locked Candidates (Pointing) 🎯');
  });

  it("the prepared step's own move is found at once, as ever, before any credit is back; a practice gives the worker the longer time for every move, found or not", async () => {
    pointing();
    // another instance first: asked with the time a heavy technique takes
    strike('r6c8', 1);
    expect(g().practiceFound).toBe(false);
    expect(PRACTICE_BUDGET.steps).toBe(DEFAULT_BUDGET.steps);
    expect(PRACTICE_BUDGET.ms).toBeGreaterThan(DEFAULT_BUDGET.ms);
    expect(StandInWorker.asked[0].req.budget).toEqual(PRACTICE_BUDGET);
    // the prepared one: found with the move
    strike('r7c4', 9);
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Locked Candidates (Pointing) 🎯');
    expect(StandInWorker.asked).toHaveLength(2);
    expect(g().practiceFinds).toHaveLength(1);
    // found: its credit, and every later one, is asked as before, since a second find is counted by the rule that made the first
    expect(StandInWorker.asked[1].req.budget).toEqual(PRACTICE_BUDGET);
    // the credits come back and say nothing more: the other instance is a second find, the prepared step's own credit none
    g().clearNotice();
    const said = g().noticeId;
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFinds).toHaveLength(2);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFinds).toHaveLength(2);
    expect(g().notice).toBeNull();
    expect(g().noticeId).toBe(said);
    expect(g().practiceFound).toBe(true);
    expect(useStats.getState().game.unaided).toEqual({ LOCKED_CANDIDATES_1: 2 });
  });
});

describe('practice: a move the practised technique is not credited with is no find', () => {
  it('Hidden Single, played from the start: a naked single is credited to the easier technique and not found; the first hidden single placed is, though the solver comes to another first', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    g().startGame(SINGLES, 400, 'Easy', 'HIDDEN_SINGLE');
    expect(g().autoCandidates).toBe(false);
    // r4c7 holds one candidate, 5, which has other places in its row, column and box
    place('r4c7', 5);
    expect(await answer()).toBe('NAKED_SINGLE');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    expect(due()).toBe(0);
    // r6c3 is the only place for 4 in its box, and holds other candidates
    place('r6c3', 4);
    expect(g().practiceTarget?.placements[0].cell).not.toBe(cellOf('r6c3'));
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(g().practiceFound).toBe(true);
    expect(useStats.getState().game.unaided).toEqual({ NAKED_SINGLE: 1, HIDDEN_SINGLE: 1 });
  });

  it('X-Wing, played from the start: a candidate Locked Candidates removes is credited to it and not found; a move whose credit names the X-Wing is', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    g().startGame(XWING, 1534, 'Hard', 'X_WING');
    expect(g().practiceTarget?.tech).toBe('X_WING');
    g().toggleAutoCandidates();
    strike('r3c8', 6);
    expect(useStats.getState().game.errors).toBe(0);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).not.toBe('You found the X-Wing 🎯');
    expect(useStats.getState().game.unaided).toEqual({ LOCKED_CANDIDATES_1: 1 });
    // (a credit made up for the next move: the worker says X-Wing)
    place('r1c1', Number(g().info!.solution[0]));
    await answer('X_WING');
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the X-Wing 🎯');
  });

  it('Locked Candidates (Pointing): a candidate the technique removed a moment ago, once a hidden single explains its removal, is credited to the single and not found', async () => {
    pointing();
    // Pointing takes 7 out of r4c9; its credit never comes (the worker died)
    strike('r4c9', 7);
    StandInWorker.asked.shift()!.worker.emit('error');
    await settled();
    expect(g().practiceFound).toBe(false);
    // with that 7 gone a hidden single takes 7 out of r5c8, where Pointing alone did before
    strike('r5c8', 7);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    // the prepared step still needs the technique
    strike('r7c4', 9);
    expect(g().practiceFound).toBe(true);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    // and on the board as it was prepared, the same 7 out of r5c8 needs Pointing: found
    pointing();
    strike('r5c8', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('nor is a move credited to a harder technique, or to none: only the practised one counts', async () => {
    pointing();
    // Claiming takes 9 out of r3c2; Pointing does not, however the board is turned
    strike('r3c2', 9);
    expect(await answer()).toBe('LOCKED_CANDIDATES_2');
    expect(await answer()).toBe('LOCKED_CANDIDATES_2');
    expect(await answer()).toBe('LOCKED_CANDIDATES_2');
    expect(StandInWorker.asked).toHaveLength(0);
    expect(useStats.getState().game.unaided).toEqual({ LOCKED_CANDIDATES_2: 1 });
    expect(g().practiceFound).toBe(false);
    // a move the engine could not justify in its budget, however the board is turned (credits made up: none)
    strike('r6c8', 1);
    await answer(null);
    await answer(null);
    await answer(null);
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(false);
    expect(useStats.getState().game.beyond).toBe(1);
    expect(g().notice).toBeNull();
    expect(due()).toBe(0);
    strike('r4c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('a wrong digit is a mistake, never asked about and never found; the hidden single placed after it is', async () => {
    singles();
    // r1c1 is 1
    place('r1c1', 2);
    expect(useStats.getState().game.errors).toBe(1);
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(false);
    place('r5c5', 5);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(g().practiceFound).toBe(true);
    expect(useStats.getState().game.errors).toBe(1);
  });
});

describe('practice of a single: found only by the move that is that single on the board as it stands', () => {
  it('Hidden Single: a digit placed steps ahead is credited with the technique and is no find, nor is a candidate struck out; a hidden single placed is', async () => {
    singles();
    // r9c9 is 5: it holds 3, 5, 6 and 8, and 5 has other places in its row, column and box. Six steps of singles on, it is one
    place('r9c9', 5);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(direct).toBe(false);
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    expect(due()).toBe(0);
    // 3 goes out of r1c1 because 1 is placed there, a few singles on: no single of the player's
    strike('r1c1', 3);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(direct).toBe(false);
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    // the record credits both as ever: the easiest technique that justifies each
    expect(useStats.getState().game.unaided).toEqual({ HIDDEN_SINGLE: 2 });
    // r6c9 is the only place for 1 in its box: a hidden single on the board, and not the prepared one
    place('r6c9', 1);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(direct).toBe(true);
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Hidden Single 🎯');
    expect(saved().practiceFound).toBe(true);
  });

  it('Naked Single and Full House as well: a credit worked out by playing on is no find, the single itself is (credits made up)', async () => {
    for (const tech of ['NAKED_SINGLE', 'FULL_HOUSE'] as const) {
      useSettings.getState().set({ practiceFastForward: false });
      g().startGame(SINGLES, 400, 'Easy', tech);
      const solution = g().info!.solution;
      const target = g().practiceTarget!.placements[0].cell;
      const [first, second] = [...solution].map((_, cell) => cell).filter((cell) => !g().cells[cell].value && cell !== target);
      place(`r${Math.floor(first / 9) + 1}c${(first % 9) + 1}`, Number(solution[first]));
      await answer(tech);
      expect(g().practiceFound, tech).toBe(false);
      expect(g().notice, tech).toBeNull();
      place(`r${Math.floor(second / 9) + 1}c${(second % 9) + 1}`, Number(solution[second]));
      await answer(tech, true);
      expect(g().practiceFound, tech).toBe(true);
    }
  });

  it('a technique that is no single keeps the path: a digit that follows from its removals is found, though no single on the board', async () => {
    g().startGame(RECTANGLE, 638, 'Hard', 'UNIQUENESS_2');
    // the rectangle takes 4 out of r6c6, which leaves r6c4 the only place for 4 in its row
    place('r6c4', 4);
    expect(await answer()).toBe('UNIQUENESS_2');
    expect(direct).toBe(false);
    expect(g().practiceFound).toBe(true);
  });
});

describe('practice of a technique that is no single: a credit that names a harder one, or none, is asked again with the board turned', () => {
  const chain = () => {
    g().startGame(CHAIN, 3058, 'Extreme', 'AIC');
    expect(g().practiceTarget?.tech).toBe('AIC');
    expect(g().practiceTarget?.eliminations).toEqual([{ cell: cellOf('r4c3'), digit: 5 }]);
  };

  it('AIC: another chain, which the solver passes by on this board and comes to with the rows read from the bottom up, is found', async () => {
    chain();
    strike('r6c7', 8);
    expect(StandInWorker.asked).toHaveLength(1);
    // the board as it stands: the 8 went by a grouped AIC, a harder technique, many steps on (made up, as it was)
    expect(await answer('AIC_GROUPED')).toBe('AIC_GROUPED');
    expect(g().practiceFound).toBe(false);
    // not counted yet: the same move is asked with rows and columns changed places, and with the rows from the bottom up
    expect(due()).toBe(1);
    expect(useStats.getState().game.unaided).toEqual({});
    expect(StandInWorker.asked.map((a) => a.req.move)).toEqual([
      { cell: cellOf('r7c6'), digit: 8, placed: false },
      { cell: cellOf('r4c7'), digit: 8, placed: false }
    ]);
    // each the same position, turned: the candidate is where the move says, and the time is the practice's
    for (const { req } of StandInWorker.asked) {
      expect(req.cands[req.move.cell] & bit(8)).toBeTruthy();
      expect(req.budget).toEqual(PRACTICE_BUDGET);
    }
    expect(StandInWorker.asked[0].req.values[cellOf('r2c1')]).toBe('3');
    expect(StandInWorker.asked[1].req.values[cellOf('r9c2')]).toBe('3');
    expect(await answer('AIC_GROUPED')).toBe('AIC_GROUPED');
    expect(g().practiceFound).toBe(false);
    expect(due()).toBe(1);
    expect(await answer()).toBe('AIC');
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Alternating Inference Chain 🎯');
    expect(saved().practiceFound).toBe(true);
    // one move, one credit: the easiest of the three
    expect(due()).toBe(0);
    expect(useStats.getState().game.unaided).toEqual({ AIC: 1 });
  });

  it('the easiest of the three answers is the credit: an easier technique on a turned board is no find, though another turn names the practised one (credits made up)', async () => {
    pointing();
    strike('r6c8', 1);
    await answer('LOCKED_CANDIDATES_2');
    expect(StandInWorker.asked).toHaveLength(2);
    await answer('LOCKED_CANDIDATES_1');
    await answer('HIDDEN_SINGLE');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    expect(due()).toBe(0);
    expect(useStats.getState().game.unaided).toEqual({ HIDDEN_SINGLE: 1 });
    // and a turn that names a harder one still, or none, takes nothing from the one that names the technique
    strike('r4c9', 7);
    await answer('X_WING');
    await answer(null);
    await answer('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
    expect(useStats.getState().game.unaided).toEqual({ HIDDEN_SINGLE: 1, LOCKED_CANDIDATES_1: 1 });
  });

  it('a credit of none, the time run out on a slow device, is asked again too: a turned board that names the technique in time finds it', async () => {
    pointing();
    strike('r6c8', 1);
    await answer(null);
    expect(StandInWorker.asked.map((a) => a.req.move)).toEqual([
      { cell: cellOf('r8c6'), digit: 1, placed: false },
      { cell: cellOf('r4c8'), digit: 1, placed: false }
    ]);
    expect(due()).toBe(1);
    expect(useStats.getState().game.beyond).toBe(0);
    await answer(null);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
    expect(due()).toBe(0);
    expect(useStats.getState().game).toMatchObject({ unaided: { LOCKED_CANDIDATES_1: 1 }, beyond: 0 });
  });

  it('asked again only when it could matter: not for an easier credit, not for the practised one, not in a practice of a single; and once found as before', async () => {
    pointing();
    strike('r6c8', 1);
    await answer('HIDDEN_SINGLE');
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(false);
    expect(due()).toBe(0);
    // found by its own step meanwhile: the harder credit of a move made before is asked again all the same, the practised one is not
    strike('r3c2', 9);
    strike('r7c4', 9);
    expect(g().practiceFound).toBe(true);
    expect(await answer()).toBe('LOCKED_CANDIDATES_2');
    expect(StandInWorker.asked).toHaveLength(3);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(StandInWorker.asked.map((a) => a.req.move)).toEqual([
      { cell: cellOf('r2c3'), digit: 9, placed: false },
      { cell: cellOf('r7c2'), digit: 9, placed: false }
    ]);
    expect(await answer()).toBe('LOCKED_CANDIDATES_2');
    expect(await answer()).toBe('LOCKED_CANDIDATES_2');
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFinds).toHaveLength(1);
    expect(due()).toBe(0);
    // a single on the board is one however the board is turned
    singles();
    place('r9c9', 5);
    await answer('LOCKED_CANDIDATES_1');
    expect(StandInWorker.asked).toHaveLength(0);
    strike('r1c1', 3);
    await answer(null);
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(false);
    expect(due()).toBe(0);
  });

  it('the turned answers land only in the game the move was made in, and a worker that dies over them leaves the first credit standing', async () => {
    pointing();
    strike('r6c8', 1);
    await answer('LOCKED_CANDIDATES_2');
    g().restart();
    await answer('LOCKED_CANDIDATES_1');
    await answer('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBe('Puzzle restarted');
    expect(due()).toBe(0);
    expect(useStats.getState().game.unaided).toEqual({});
    // the worker dies with both turned questions waiting: the move is credited as the board itself said
    strike('r6c8', 1);
    await answer('LOCKED_CANDIDATES_2');
    expect(StandInWorker.asked).toHaveLength(2);
    StandInWorker.asked[0].worker.emit('error');
    StandInWorker.asked = [];
    await settled();
    expect(due()).toBe(0);
    expect(g().practiceFound).toBe(false);
    expect(useStats.getState().game.unaided).toEqual({ LOCKED_CANDIDATES_2: 1 });
    // and the next move finds the technique with a fresh worker
    strike('r4c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });
});

describe('practice: the credit lands only in the game it was asked for', () => {
  it('not after Restart, nor in a new game: the credit of a move of the game before finds nothing; the same move in the game on the board does', async () => {
    pointing();
    strike('r6c8', 1);
    g().restart();
    expect(g().practiceFound).toBe(false);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBe('Puzzle restarted');
    expect(saved().practiceFound).toBe(false);
    // the game on the board finds it by its own move
    strike('r6c8', 1);
    // and a new game opened before that credit is back is told nothing
    g().startGame(EASY, 196, 'Easy');
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    expect(g().info?.practiceTech ?? null).toBeNull();
    pointing();
    strike('r6c8', 1);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('not while a puzzle is being typed in over it; back by Cancel, the game finds it by its next move', async () => {
    pointing();
    strike('r6c8', 1);
    g().startCustomEntry();
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    g().cancelCustomEntry();
    expect(g().info?.practiceTech).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    strike('r4c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it("after an Undo of the move it is still found: the move was the player's own", async () => {
    pointing();
    strike('r6c8', 1);
    g().undo();
    expect(g().cells[cellOf('r6c8')].excluded & bit(1)).toBe(0);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Locked Candidates (Pointing) 🎯');
    // and Redo of it changes nothing: no new move, nothing asked
    g().redo();
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(true);
  });

  it('a second credit after the first says nothing more', async () => {
    pointing();
    strike('r6c8', 1);
    strike('r4c9', 7);
    expect(StandInWorker.asked).toHaveLength(2);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
    expect(due()).toBe(1);
    g().clearNotice();
    const said = g().noticeId;
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().notice).toBeNull();
    expect(g().noticeId).toBe(said);
    expect(due()).toBe(0);
  });

  it('a page that no longer holds the play changes nothing when the credit comes; holding it again, it finds the technique by its next move', async () => {
    pointing();
    strike('r6c8', 1);
    play.role = 'view';
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    play.role = 'solo';
    strike('r4c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('on a board solved before, a move is no new work: nothing is asked and nothing found; in play, it is', async () => {
    pointing();
    useGame.setState({ solved: true });
    strike('r6c8', 1);
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(false);
    useGame.setState({ solved: false });
    strike('r4c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('a worker that dies, and a browser that cannot start one, leave nothing due, nothing found and no error; with a worker again, the next move is found', async () => {
    pointing();
    strike('r6c8', 1);
    expect(due()).toBe(1);
    StandInWorker.asked.shift()!.worker.emit('error');
    await settled();
    expect(due()).toBe(0);
    expect(g().practiceFound).toBe(false);
    // no worker can be started now: the move is made as on any board, and its credit never comes
    StandInWorker.broken = true;
    strike('r3c2', 9);
    await settled();
    expect(StandInWorker.asked).toHaveLength(0);
    expect(due()).toBe(0);
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    // the prepared step's own move would still be found at once; another instance, once a worker answers
    StandInWorker.broken = false;
    strike('r4c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(g().practiceFound).toBe(true);
  });

  it('a game that is no practice is asked in the usual time and finds nothing', async () => {
    g().startGame(EASY, 196, 'Easy');
    place('r1c1', 4);
    expect(StandInWorker.asked).toHaveLength(1);
    expect(StandInWorker.asked[0].req.budget).toBeUndefined();
    await answer();
    expect(g().practiceFound).toBe(false);
    expect(g().notice).toBeNull();
    // a practice still looking is given longer
    pointing();
    strike('r6c8', 1);
    expect(StandInWorker.asked[0].req.budget).toEqual({ steps: 60, ms: 4000 });
  });
});

describe('practice: every find is counted, each instance once', () => {
  const finds = () => g().practiceFinds.length;
  const at = (name: string, digit: number) => ({ cell: cellOf(name), digit });

  it('each way of finding adds one: a credit, another credit, the prepared step at once; only the first says so, and the count is kept with the game', async () => {
    singles();
    expect(finds()).toBe(0);
    place('r1c1', 1);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(1);
    expect(g().notice).toBe('You found the Hidden Single 🎯');
    g().clearNotice();
    const said = g().noticeId;
    // a second hidden single of the player's own: counted, and not a word
    place('r5c5', 5);
    expect(finds()).toBe(1);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(2);
    // the prepared one: counted with the move, and its credit adds nothing
    place('r2c5', 7);
    expect(finds()).toBe(3);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(3);
    expect(g().notice).toBeNull();
    expect(g().noticeId).toBe(said);
    expect(g().practiceFound).toBe(true);
    expect(saved().practiceFinds).toEqual([
      { placements: [at('r1c1', 1)], eliminations: [] },
      { placements: [at('r5c5', 5)], eliminations: [] },
      { placements: [at('r2c5', 7)], eliminations: [] }
    ]);
    expect(useStats.getState().game.unaided).toEqual({ HIDDEN_SINGLE: 3 });
  });

  it('the same move made again after an Undo counts once, by its credit and by the prepared step alike', async () => {
    singles();
    place('r1c1', 1);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(1);
    g().undo();
    expect(g().cells[cellOf('r1c1')].value).toBe(0);
    place('r1c1', 1);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(1);
    // the prepared step: found at once, undone, played again
    place('r2c5', 7);
    expect(finds()).toBe(2);
    g().undo();
    place('r2c5', 7);
    expect(finds()).toBe(2);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(2);
  });

  it('a move an easier technique explains adds none, before the find or after it', async () => {
    useSettings.getState().set({ practiceFastForward: false });
    g().startGame(SINGLES, 400, 'Easy', 'HIDDEN_SINGLE');
    place('r4c7', 5);
    expect(await answer()).toBe('NAKED_SINGLE');
    expect(finds()).toBe(0);
    place('r6c3', 4);
    expect(await answer()).toBe('HIDDEN_SINGLE');
    expect(finds()).toBe(1);
    // r4c9 holds one candidate now, 9: a naked single, the easier technique
    place('r4c9', 9);
    expect(await answer()).toBe('NAKED_SINGLE');
    expect(finds()).toBe(1);
    expect(g().practiceFound).toBe(true);
  });

  it('one instance is one find however many of its candidates are struck out: the prepared step, and another instance its credit tells whole', async () => {
    g().startGame(XWING, 1534, 'Hard', 'LOCKED_CANDIDATES_1');
    // the prepared step takes 6 out of r3c8 and r3c9; another instance takes 7 out of r3c7 and r3c9
    expect(g().practiceTarget?.eliminations).toEqual([at('r3c8', 6), at('r3c9', 6)]);
    strike('r3c8', 6);
    expect(finds()).toBe(1);
    strike('r3c9', 6);
    expect(finds()).toBe(1);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(finds()).toBe(1);
    strike('r3c7', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(finds()).toBe(2);
    expect(g().practiceFinds[1]).toEqual({ placements: [], eliminations: [at('r3c7', 7), at('r3c9', 7)] });
    // its other candidate: the same instance, known with the move, and no more when the credit comes
    strike('r3c9', 7);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(finds()).toBe(2);
  });

  it('a credit that comes to the prepared step by another way is that step: its own move adds nothing after, nor does an instance met again with fewer candidates left (credits made up)', async () => {
    g().startGame(XWING, 1534, 'Hard', 'LOCKED_CANDIDATES_1');
    const target = g().practiceTarget!;
    /** the player places the right digit in the first empty cell */
    const placeNext = () => {
      const cell = g().cells.findIndex((c) => !c.value);
      const digit = Number(g().info!.solution[cell]);
      g().setMode('digit');
      g().select([cell], false);
      g().input(digit);
      expect(g().cells[cell].value).toBe(digit);
      return { cell, digit };
    };
    // a digit that follows from the prepared step: the credit names the technique and tells the step
    placeNext();
    await answer('LOCKED_CANDIDATES_1', false, [{ placements: [], eliminations: [at('r3c9', 6)] }]);
    expect(finds()).toBe(1);
    expect(g().practiceFinds[0]).toEqual({ placements: target.placements, eliminations: target.eliminations });
    strike('r3c8', 6);
    expect(finds()).toBe(1);
    expect(await answer()).toBe('LOCKED_CANDIDATES_1');
    expect(finds()).toBe(1);
    // another instance, told with two removals; then met again with one of them left
    placeNext();
    await answer('LOCKED_CANDIDATES_1', false, [{ placements: [], eliminations: [at('r8c3', 5), at('r9c3', 5)] }]);
    expect(finds()).toBe(2);
    placeNext();
    await answer('LOCKED_CANDIDATES_1', false, [{ placements: [], eliminations: [at('r9c3', 5)] }]);
    expect(finds()).toBe(2);
    // a worker that tells no step: the move alone is the find, once
    const alone = placeNext();
    await answer('LOCKED_CANDIDATES_1');
    expect(finds()).toBe(3);
    expect(g().practiceFinds[2]).toEqual({ placements: [alone], eliminations: [] });
  });

  it('a find the turned board comes to is told where the board stands, so the instance is known again', async () => {
    g().startGame(CHAIN, 3058, 'Extreme', 'AIC');
    strike('r6c7', 8);
    // the first two made up, as the solver gave them before (CHAIN)
    expect(await answer('AIC_GROUPED')).toBe('AIC_GROUPED');
    expect(await answer('AIC_GROUPED')).toBe('AIC_GROUPED');
    expect(await answer()).toBe('AIC');
    expect(finds()).toBe(1);
    // the chain's removal, read back from the rows counted from the bottom up
    expect(g().practiceFinds[0].eliminations).toContainEqual(at('r6c7', 8));
    g().undo();
    strike('r6c7', 8);
    expect(await answer('AIC_GROUPED')).toBe('AIC_GROUPED');
    expect(await answer('AIC_GROUPED')).toBe('AIC_GROUPED');
    expect(await answer()).toBe('AIC');
    expect(finds()).toBe(1);
  });

  it("a move a hint made is not the player's own: nothing is asked, nothing found and nothing counted", async () => {
    singles();
    g().requestHint();
    expect(g().hint?.tech).toBe('HIDDEN_SINGLE');
    g().applyHint();
    expect(g().cells[cellOf('r2c5')].value).toBe(7);
    expect(StandInWorker.asked).toHaveLength(0);
    expect(g().practiceFound).toBe(false);
    expect(finds()).toBe(0);
    expect(useStats.getState().game.hinted).toEqual({ HIDDEN_SINGLE: 1 });
  });

  describe('the third way: the chain built in the trainer (Build it yourself)', () => {
    /** the prepared X-Chain, and the trainer opened with its removal as the goal */
    const trainer = () => {
      g().startGame(XCHAIN, 1000, 'Hard', 'X_CHAIN');
      const target = g().practiceTarget!;
      expect(target.tech).toBe('X_CHAIN');
      expect(target.eliminations).toEqual([at('r7c5', 4)]);
      expect(target.links).toHaveLength(5);
      return target;
    };
    /** the player builds the prepared chain, candidate by candidate; before its last link nothing is found */
    const build = (target: NonNullable<ReturnType<typeof g>['practiceTarget']>, findsBefore: number) => {
      g().startChain(target.eliminations);
      expect(g().chain).not.toBeNull();
      const links = target.links!;
      g().chainTap(links[0].from[0].cell, links[0].from[0].digit);
      links.forEach((l, i) => {
        expect(finds(), `before link ${i + 1}`).toBe(findsBefore);
        g().chainTap(l.to[0].cell, l.to[0].digit);
      });
    };

    it('a chain rejected by Apply earns no practice find even if it includes the goal', () => {
      const target = trainer();
      strike('r8c8', 4);
      g().startChain(target.eliminations);
      for (const cell of ['r7c8', 'r3c8', 'r3c2', 'r7c2']) g().chainTap(cellOf(cell), 4);
      expect(g().hint?.eliminations).toEqual(expect.arrayContaining([at('r7c3', 4), at('r7c5', 4)]));
      expect(finds()).toBe(0);
      expect(g().practiceFound).toBe(false);
      const before = g().cells;
      g().chainApply();
      expect(g().chainNote).toContain('remove a true digit');
      expect(g().cells).toBe(before);
      expect(finds()).toBe(0);
    });

    for (const action of ['undo', 'wipe', 'erase'] as const) {
      it(action + ' restores a third candidate and invalidates a formerly strong link', () => {
        const target = trainer();
        strike('r3c3', 4);
        g().startChain(target.eliminations);
        g().chainTap(cellOf('r3c2'), 4);
        g().chainTap(cellOf('r1c3'), 4);
        expect(g().chain?.links).toEqual(['strong']);
        g().select([cellOf('r3c3')], false);
        g().setMode('corner');
        g()[action]();
        expect(g().cells[cellOf('r3c3')].excluded & bit(4)).toBe(0);
        expect(g().chain?.nodes).toHaveLength(0);
        expect(g().chainGoal).toEqual(target.eliminations);
        g().chainToggleSuggest();
        expect(g().hint).toBeNull();
        g().chainApply();
        expect(g().cells[cellOf('r3c3')].excluded & bit(4)).toBe(0);
      });
    }

    it('Hint cannot replace or apply a training chain. Its own Apply still works.', () => {
      const target = trainer();
      build(target, 0);
      const drawn = g().hint;
      const before = g().cells;
      g().requestHint();
      g().showStep({ ...target, description: 'a Scan result' });
      g().applyHint();
      expect(g().cells).toBe(before);
      expect(g().hint).toBe(drawn);
      expect(useStats.getState().game.hinted).toEqual({});
      g().chainApply();
      expect(g().chainNote).toContain('or Close');
      g().undo();
      expect(g().chainNote).not.toContain('Applied');
      g().redo();
      expect(g().cells[cellOf('r7c5')].practiceStrikes?.[4]).toBeGreaterThan(0);
      expect(g().practiceFinds).toHaveLength(1);
      expect(useStats.getState().game.hinted).toEqual({});
    });

    it("built, the technique is found: one find, the prepared step, with the trainer's own notice; its removal struck out by hand after adds none", async () => {
      const target = trainer();
      build(target, 0);
      expect(g().practiceFound).toBe(true);
      expect(g().practiceFinds).toEqual([{ placements: target.placements, eliminations: target.eliminations }]);
      expect(g().notice).toBe('You built the X-Chain yourself 🎯');
      expect(g().chainNote).toContain('That reaches the goal: you built it yourself.');
      expect(saved().practiceFinds).toHaveLength(1);
      g().clearNotice();
      const said = g().noticeId;
      // its last link taken back and drawn again reaches the goal again: the same find, and not a word
      const last = target.links![target.links!.length - 1].to[0];
      g().chainUndo();
      expect(g().chain!.links).toHaveLength(4);
      g().chainTap(last.cell, last.digit);
      expect(g().chain!.links).toHaveLength(5);
      expect(finds()).toBe(1);
      expect(g().notice).toBeNull();
      g().endChain();
      // the chain's own removal, by hand: the same instance, with the move and when its credit comes
      strike('r7c5', 4);
      expect(finds()).toBe(1);
      while (StandInWorker.asked.length) await answer('X_CHAIN', false, [{ placements: [], eliminations: target.eliminations }]);
      expect(finds()).toBe(1);
      expect(g().notice).toBeNull();
      expect(g().noticeId).toBe(said);
    });

    it('built after another instance was found, it is the second find, and no second notice', async () => {
      const target = trainer();
      // another chain's removal, found by its credit (made up): a candidate that is no digit of the chain's and no cell of the goal's
      const solution = g().info!.solution;
      const cell = g().cells.findIndex((c, i) => !c.value && i !== cellOf('r7c5') && solution[i] !== '5' && solution[i] !== '4' && !(c.excluded & bit(5)) && candidate(i, 5));
      expect(cell).toBeGreaterThanOrEqual(0);
      const name = `r${Math.floor(cell / 9) + 1}c${(cell % 9) + 1}`;
      strike(name, 5);
      expect(await answer('X_CHAIN', false, [{ placements: [], eliminations: [at(name, 5)] }])).toBe('X_CHAIN');
      expect(finds()).toBe(1);
      expect(g().notice).toBe('You found the X-Chain 🎯');
      g().clearNotice();
      const said = g().noticeId;
      build(target, 1);
      expect(finds()).toBe(2);
      expect(g().practiceFinds[1]).toEqual({ placements: target.placements, eliminations: target.eliminations });
      expect(g().notice).toBeNull();
      expect(g().noticeId).toBe(said);
      // the trainer still says the goal is reached
      expect(g().chainNote).toContain('That reaches the goal: you built it yourself.');
    });
  });

  it('Restart and a new puzzle start from none', async () => {
    singles();
    place('r2c5', 7);
    place('r1c1', 1);
    await answer();
    await answer();
    expect(finds()).toBe(2);
    g().restart();
    expect(finds()).toBe(0);
    expect(g().practiceFound).toBe(false);
    expect(saved().practiceFinds).toEqual([]);
    place('r2c5', 7);
    expect(finds()).toBe(1);
    pointing();
    expect(finds()).toBe(0);
    expect(g().practiceFound).toBe(false);
  });

  it("the count goes with the game behind a puzzle being typed in, into the error screen's backup, and with a game kept aside", async () => {
    singles();
    place('r2c5', 7);
    place('r1c1', 1);
    await answer();
    await answer();
    const kept = g().practiceFinds;
    expect(kept).toHaveLength(2);
    g().startCustomEntry();
    expect(g().customBackup?.practiceFinds).toEqual(kept);
    // the error screen's cleared board keeps that game, its finds with it
    const { boardCleared } = await import('../src/ui/ErrorBoundary');
    expect(JSON.parse(boardCleared(storage.get('sudokui-game-v1')!)!).state.setAside.practiceFinds).toEqual(kept);
    g().cancelCustomEntry();
    expect(g().practiceFinds).toEqual(kept);
    expect(g().practiceFound).toBe(true);
    // a link opens another game over it: kept aside, and back whole
    expect(g().openOver(() => (g().startGame(EASY, 196, 'Easy'), true))).toBe(true);
    expect(g().practiceFinds).toEqual([]);
    expect(g().setAside?.practiceFinds).toEqual(kept);
    g().backToSetAside();
    expect(g().info?.practiceTech).toBe('HIDDEN_SINGLE');
    expect(g().practiceFinds).toEqual(kept);
  });

  it('an old saved game that says found reads as one find, the prepared step; one not found as none', async () => {
    singles();
    place('r1c1', 1);
    await answer();
    const save = JSON.parse(storage.get('sudokui-game-v1')!);
    expect(save.state.practiceFound).toBe(true);
    // as a build from before the finds were kept wrote it
    delete save.state.practiceFinds;
    useGame.setState({ practiceFinds: [], practiceFound: false });
    storage.set('sudokui-game-v1', JSON.stringify(save));
    await useGame.persist.rehydrate();
    expect(g().practiceFound).toBe(true);
    expect(g().practiceFinds).toEqual([{ placements: [at('r2c5', 7)], eliminations: [] }]);
    // the same for a game behind a puzzle being typed in, and none where it was not found
    const { findsOf } = await import('../src/state/gameStore');
    expect(findsOf({ practiceFound: true, practiceTarget: null })).toEqual([{ placements: [], eliminations: [] }]);
    expect(findsOf({ practiceFound: false, practiceTarget: g().practiceTarget })).toEqual([]);
    expect(findsOf({})).toEqual([]);
    save.state.practiceFound = false;
    storage.set('sudokui-game-v1', JSON.stringify(save));
    await useGame.persist.rehydrate();
    expect(g().practiceFound).toBe(false);
    expect(g().practiceFinds).toEqual([]);
  });

  it('the count is nothing a solve sends: the event of a solved practice is its level, its time, its kind and whether it was assisted', async () => {
    const sent: unknown[][] = [];
    useTelemetry.setState({ track: (...args: unknown[]) => void sent.push(args) } as never);
    useSettings.getState().set({ dontCount: false });
    singles();
    place('r2c5', 7);
    place('r1c1', 1);
    await answer();
    await answer();
    expect(finds()).toBe(2);
    const solution = g().info!.solution;
    for (let cell = 0; cell < 81; cell++) {
      if (g().cells[cell].value) continue;
      g().select([cell], false);
      g().input(Number(solution[cell]));
    }
    expect(g().won).toBe(true);
    StandInWorker.asked = [];
    const done = sent.filter((e) => e[0] === 'completed');
    expect(done).toHaveLength(1);
    expect(JSON.stringify(sent)).not.toMatch(/practiceFinds|finds/);
    for (const event of sent) for (const arg of event) expect(typeof arg === 'object' && arg !== null, JSON.stringify(event)).toBe(false);
  });
});

describe('the words', () => {

  it('Info says what found takes in each language: one is enough, any example counts, each further one is counted, and what does not count; the Spanish names the easier technique before its verb (the technique explains the move, not the move the technique)', async () => {
    const ui = { nb: (await import('../src/content/locales/ui.nb')).default, es: (await import('../src/content/locales/ui.es')).default };
    const key = Object.keys(ui.es).find((k) => k.startsWith('In a practice puzzle, {found} means'))!;
    expect(key).toBe(
      'In a practice puzzle, {found} means a move of your own needed the technique. One is enough, and any example of it on the board counts; each further one is counted beside the mark (×2, ×3). A move an easier technique explains does not count, nor does a move a hint made.'
    );
    const source = (await import('node:fs')).readFileSync(new URL('../src/ui/SettingsInfo.tsx', import.meta.url), 'utf8');
    expect(source).toContain(`'${key}'`);
    for (const lang of ['nb', 'es'] as const) {
      expect(ui[lang][key], lang).toContain('{found}');
      expect(ui[lang][key], lang).toContain('(×2, ×3)');
    }
    expect(ui.nb[key]).toContain('Ett er nok, uansett hvilket eksempel på den på brettet;');
    expect(ui.nb[key]).toContain('Et trekk som en lettere teknikk forklarer, teller ikke, og heller ikke et trekk som et hint gjorde.');
    // "un movimiento que explique una técnica más fácil" reads either way round in Spanish
    expect(ui.es[key]).not.toMatch(/que expli\w+ una técnica/);
    expect(ui.es[key]).toContain('Basta uno, y cuenta cualquier ejemplo de ella en el tablero;');
    expect(ui.es[key]).toContain('No cuenta un movimiento que una técnica más fácil también explique, ni uno hecho por una pista.');
    // and so does "uno que hizo una pista": the hint made the move, not the move a hint
    expect(ui.es[key]).not.toMatch(/que hizo una pista/);
  });

  it("the bar's goal says one and any in each language, and no language's goal says all or names a chosen one", async () => {
    const ui = { nb: (await import('../src/content/locales/ui.nb')).default as Record<string, string>, es: (await import('../src/content/locales/ui.es')).default as Record<string, string> };
    const goal = 'find any one||the goal of a practice puzzle';
    const source = (await import('node:fs')).readFileSync(new URL('../src/ui/App.tsx', import.meta.url), 'utf8');
    for (const key of [goal, 'found, {n} times||the technique being practised']) expect(source).toContain(`'${key}'`);
    expect(ui.nb[goal]).toBe('én er nok');
    expect(ui.es[goal]).toBe('basta con uno');
    for (const words of [ui.nb[goal], ui.es[goal]]) expect(words).not.toMatch(/\b(alle|todos|todas|den ene|el único)\b/i);
  });

  it('where there is no goal any more and no find, the bar says what happened and asks for nothing: a hint played the technique, or the board was solved without it', async () => {
    const ui = { nb: (await import('../src/content/locales/ui.nb')).default as Record<string, string>, es: (await import('../src/content/locales/ui.es')).default as Record<string, string> };
    const hint = 'a hint played it||a practice puzzle whose technique a hint has played';
    const over = 'not found||a practice puzzle solved without its technique';
    const source = (await import('node:fs')).readFileSync(new URL('../src/ui/App.tsx', import.meta.url), 'utf8');
    for (const key of [hint, over]) expect(source).toContain(`'${key}'`);
    expect(ui.nb[hint]).toBe('et hint spilte den');
    expect(ui.es[hint]).toBe('lo jugó una pista');
    expect(ui.nb[over]).toBe('ikke funnet');
    expect(ui.es[over]).toBe('no encontrado');
    // after a hint the bar asked "find one yourself", which most boards could not grant once the prepared step was played: no state but the goal asks for a find
    expect(source).not.toContain("t('find one yourself");
    for (const table of [ui.nb, ui.es]) expect(Object.keys(table).filter((k) => k.startsWith('find one yourself'))).toEqual([]);
    for (const words of [hint, over, ui.nb[hint], ui.es[hint], ui.nb[over], ui.es[over]]) expect(words.split('||')[0]).not.toMatch(/\b(find|finn|encuentra|busca|let)\b/i);
    // The bar is measured before and after a hint in the browser. A
    // character count can't say how many lines a translated label needs.
  });

  it('the win screen says found and not how often: the count is the bar\'s, where the tally under the line counts moves by their credit', async () => {
    const fs = await import('node:fs');
    const dialogs = fs.readFileSync(new URL('../src/ui/Dialogs.tsx', import.meta.url), 'utf8');
    expect(dialogs).toContain("t('You found the {name} yourself', { name: practiceName })");
    expect(dialogs).not.toContain('yourself, {n} times');
    expect(dialogs).not.toContain('practiceFinds');
    for (const lang of ['nb', 'es']) expect(fs.readFileSync(new URL(`../src/content/locales/ui.${lang}.ts`, import.meta.url), 'utf8')).not.toContain('yourself, {n} times');
  });
});

describe('practice of a uniqueness technique, by a player who does not use uniqueness', () => {
  it('its moves are credited with uniqueness all the same, so the technique can be found; another game of that player is credited without', async () => {
    useSettings.getState().set({ useUniqueness: false });
    g().startGame(RECTANGLE, 638, 'Hard', 'UNIQUENESS_2');
    expect(g().practiceTarget?.eliminations).toEqual([
      { cell: cellOf('r2c4'), digit: 4 },
      { cell: cellOf('r6c6'), digit: 4 }
    ]);
    // the rectangle's removals leave r6c4 the only place for 4 in its row: not the prepared step's own move
    place('r6c4', 4);
    expect(g().practiceFound).toBe(false);
    expect(StandInWorker.asked[0].req.noUniqueness).toBe(false);
    expect(await answer()).toBe('UNIQUENESS_2');
    expect(g().practiceFound).toBe(true);
    expect(g().notice).toBe('You found the Unique Rectangle Type 2 🎯');
    // the same puzzle as a game of its own: no credit from uniqueness, as ever
    g().startGame(RECTANGLE, 638, 'Hard');
    place('r1c2', Number(g().info!.solution[1]));
    expect(StandInWorker.asked[0].req.noUniqueness).toBe(true);
  });
});
