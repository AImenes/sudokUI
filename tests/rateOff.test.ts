/**
 * The worker's ratings, kept for the page's life (src/state/rateOff.ts),
 * and every load that rates a puzzle through them (gameStore.ts,
 * validatePuzzleOff): Import's Load, a link, a grid as text, a puzzle typed
 * in, a position link. Until 1.2.1 those rated on the main thread, and AI
 * Escargot froze the page for a second and a half.
 *
 * The worker here is a stand-in (pools.ts, previewOff): it counts what it
 * is asked, and answers when the test says, with a figure the main thread
 * would never give (4242), so a game that holds it was rated by the worker.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

type Answer = { score: number; level: string } | null | undefined;
const worker = vi.hoisted(() => ({
  asked: [] as string[],
  /** what the stand-in answers: by default at once, the figure 4242 */
  answer: (_p: string): Promise<Answer> => Promise.resolve({ score: 4242, level: 'Hard' })
}));
vi.mock('../src/state/pools', async (actual) => ({
  ...(await actual<typeof import('../src/state/pools')>()),
  previewOff: (p: string) => {
    worker.asked.push(p);
    return worker.answer(p);
  }
}));

const { figureCache, givensKey, rateOff } = await import('../src/state/rateOff');
const { useGame, validatePuzzle, validatePuzzleOff, encodePosition } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { useTelemetry } = await import('../src/state/telemetry');
const { useStats } = await import('../src/state/stats');
const { openAppLink } = await import('../src/ui/links');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** EASY with its digits renamed and the grid turned: another proper puzzle, never asked before in this file */
let named = 0;
const fresh = () => {
  named++;
  const shift = named % 9;
  const renamed = EASY.replace(/[1-9]/g, (d) => String(((Number(d) - 1 + shift) % 9) + 1));
  const turn = Math.floor(named / 9) % 4;
  const at = (i: number) => (turn & 1 ? (i % 9) * 9 + Math.floor(i / 9) : i);
  const cells = [...renamed].map((_, i) => renamed[at(i)]);
  return (turn & 2 ? cells.reverse() : cells).join('');
};
/** two 1s in the first row: refused before any rating */
const CLASH = '11'.padEnd(81, '.');

/** a promise the test settles */
function later<T>() {
  let settle!: (v: T) => void;
  const promise = new Promise<T>((r) => (settle = r));
  return { promise, settle };
}

const g = () => useGame.getState();

beforeEach(() => {
  storage.clear();
  worker.asked.length = 0;
  worker.answer = () => Promise.resolve({ score: 4242, level: 'Hard' });
  useSettings.setState({ dontCount: false, countPlays: false, practiceFastForward: false, useUniqueness: true, hideRating: false });
  useTelemetry.setState({ track: () => {} } as never);
  useStats.setState({ recordSolve: () => {} } as never);
  useGame.setState({ info: null, custom: false, customBackup: null, setAside: null, won: false, solved: false, history: [], future: [], notice: null, letGo: null, away: false, chain: null });
});

describe('the cache of the worker’s ratings', () => {
  it('keeps an answer: the same puzzle again is not asked again', async () => {
    const ask = vi.fn((p: string) => Promise.resolve({ score: 3, level: 'Easy' as const }));
    const c = figureCache(ask);
    expect(await c.rate(EASY)).toEqual({ score: 3, level: 'Easy' });
    expect(await c.rate(EASY)).toEqual({ score: 3, level: 'Easy' });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(c.peek(EASY)).toEqual({ score: 3, level: 'Easy' });
  });

  it('joins a request under way: one ask, both get its answer', async () => {
    const w = later<{ score: number; level: 'Hard' }>();
    const ask = vi.fn(() => w.promise);
    const c = figureCache(ask);
    const a = c.rate(EASY);
    const b = c.rate(EASY);
    expect(c.peek(EASY)).toBe('asked');
    w.settle({ score: 7, level: 'Hard' });
    expect(await a).toEqual({ score: 7, level: 'Hard' });
    expect(await b).toEqual({ score: 7, level: 'Hard' });
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('knows a puzzle by its givens, dots for empty cells, whatever the text had there', async () => {
    const ask = vi.fn((p: string) => Promise.resolve({ score: p.length, level: 'Easy' as const }));
    const c = figureCache(ask);
    await c.rate(EASY.replace(/\./g, '0'));
    await c.rate(EASY);
    await c.rate(EASY.replace(/\./g, '-'));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith(EASY);
    expect(givensKey(EASY.replace(/\./g, '0'))).toBe(EASY);
  });

  it('keeps no failure: a worker that could not answer, or threw, is asked again next time', async () => {
    let n = 0;
    const ask = vi.fn(() => {
      n++;
      if (n === 1) return Promise.resolve(undefined);
      if (n === 2) return Promise.reject(new Error('gone'));
      return Promise.resolve({ score: 9, level: 'Medium' as const });
    });
    const c = figureCache(ask);
    expect(await c.rate(EASY)).toBeUndefined();
    expect(c.peek(EASY)).toBeUndefined();
    expect(await c.rate(EASY)).toBeUndefined();
    expect(c.peek(EASY)).toBeUndefined();
    expect(await c.rate(EASY)).toEqual({ score: 9, level: 'Medium' });
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it('keeps a refusal as an answer (the worker found no rating), and the oldest goes once it holds its fill', async () => {
    const ask = vi.fn((p: string) => Promise.resolve(p === EASY ? null : { score: 1, level: 'Easy' as const }));
    const c = figureCache(ask, 2);
    expect(await c.rate(EASY)).toBeNull();
    expect(await c.rate(EASY)).toBeNull();
    expect(ask).toHaveBeenCalledTimes(1);
    await c.rate('1'.padEnd(81, '.'));
    await c.rate('2'.padEnd(81, '.'));
    expect(c.peek(EASY)).toBeUndefined();
  });
});

describe('every load rates in the worker, through the cache', () => {
  it('Load after the preview has its answer opens with it, asking nothing more', async () => {
    const p = fresh();
    await rateOff(p);
    expect(worker.asked).toEqual([p]);
    expect(await g().importPuzzle(p)).toBeNull();
    expect(g().info).toMatchObject({ puzzle: p, score: 4242, level: 'Hard' });
    expect(worker.asked).toEqual([p]);
  });

  it('Load while the preview waits on the worker joins its request', async () => {
    const p = fresh();
    const w = later<Answer>();
    worker.answer = () => w.promise;
    const preview = rateOff(p);
    const loading = g().importPuzzle(p);
    expect(g().info).toBeNull();
    w.settle({ score: 4242, level: 'Hard' });
    await preview;
    expect(await loading).toBeNull();
    expect(worker.asked).toEqual([p]);
    expect(g().info).toMatchObject({ puzzle: p, score: 4242 });
  });

  it('Load at once asks the worker at once, and a grid as text, a puzzle typed in and a #p= or #s= link go the same way', async () => {
    const a = fresh();
    expect(await g().importPuzzle(a)).toBeNull();
    expect(g().info).toMatchObject({ puzzle: a, score: 4242 });
    const b = fresh();
    const values = [...b].map((c) => (c === '.' ? 0 : Number(c)));
    expect(await g().importText({ values, given: values.map(Boolean), cands: null })).toBeNull();
    expect(g().info).toMatchObject({ puzzle: b, score: 4242 });
    const c = fresh();
    g().startCustomEntry();
    useGame.setState((s) => ({ cells: s.cells.map((cell, i) => ({ ...cell, value: c[i] === '.' ? 0 : Number(c[i]) })) }));
    expect(await g().finishCustomEntry()).toBeNull();
    expect(g().info).toMatchObject({ puzzle: c, score: 4242 });
    const d = fresh();
    expect(await openAppLink({ puzzle: { cells: d, share: false } } as never, 'tab')).toEqual({ opened: true });
    expect(g().info).toMatchObject({ puzzle: d, score: 4242 });
    const e = fresh();
    const cells = [...e].map((ch) => ({ value: ch === '.' ? 0 : Number(ch), given: ch !== '.', corner: 0, center: 0, excluded: 0, colors: [] }));
    expect(await g().loadPosition(encodePosition(cells as never, false))).toBe(true);
    expect(g().info).toMatchObject({ puzzle: e, score: 4242 });
    expect(worker.asked).toEqual([a, b, c, d, e]);
  });

  it('the puzzle already on the board goes on where it was left, and nothing is rated', async () => {
    const p = fresh();
    expect(await g().importPuzzle(p)).toBeNull();
    worker.asked.length = 0;
    expect(await g().importPuzzle(p.replace(/\./g, '0'))).toBeNull();
    expect(g().notice).toBe('Your game on this puzzle, where you left it');
    expect(worker.asked).toEqual([]);
  });

  it('why a puzzle is refused is said in the player’s words, worked out here: the worker is not asked', async () => {
    const reason = validatePuzzle(CLASH);
    expect(reason.ok).toBe(false);
    expect(await g().importPuzzle(CLASH)).toBe((reason as { reason: string }).reason);
    expect(worker.asked).toEqual([]);
    expect(g().info).toBeNull();
  });

  it('a puzzle the worker finds no rating for is refused as the main thread refuses one', async () => {
    worker.answer = () => Promise.resolve(null);
    const v = await validatePuzzleOff(fresh());
    expect(v).toEqual({ ok: false, reason: expect.stringMatching(/./) });
  });

  it('a worker that cannot answer is asked once more, then the main thread rates as before, and nothing is kept', async () => {
    worker.answer = () => Promise.resolve(undefined);
    const p = fresh();
    expect(await g().importPuzzle(p)).toBeNull();
    const main = validatePuzzle(p) as { score: number; level: string };
    expect(g().info).toMatchObject({ puzzle: p, score: main.score, level: main.level });
    expect(worker.asked).toEqual([p, p]);
    worker.answer = () => Promise.resolve({ score: 4242, level: 'Hard' });
    expect(await rateOff(p)).toEqual({ score: 4242, level: 'Hard' });
    expect(worker.asked).toEqual([p, p, p]);
  });

  it('a request no longer wanted when its rating comes opens nothing and says nothing; the game on the board stays', async () => {
    const before = fresh();
    expect(await g().importPuzzle(before)).toBeNull();
    useGame.setState({ notice: null });
    const p = fresh();
    let wanted = true;
    const w = later<Answer>();
    worker.answer = () => w.promise;
    const loading = g().importPuzzle(p, null, () => wanted);
    wanted = false;
    w.settle({ score: 4242, level: 'Hard' });
    expect(await loading).toBeUndefined();
    expect(g().info?.puzzle).toBe(before);
    expect(g().notice).toBeNull();
    // and a game started meanwhile wins over it, the caller's word or not
    const q = fresh();
    const w2 = later<Answer>();
    worker.answer = () => w2.promise;
    const late = g().importPuzzle(q);
    g().startGame(EASY, 1, 'Easy');
    w2.settle({ score: 4242, level: 'Hard' });
    expect(await late).toBeUndefined();
    expect(g().info?.puzzle).toBe(EASY);
  });

  it('the newest load asked wins, though an older one’s rating comes first: Load, a link, Check & play', async () => {
    const before = fresh();
    expect(await g().importPuzzle(before)).toBeNull();
    useGame.setState({ notice: null });
    const answers = new Map<string, ReturnType<typeof later<Answer>>>();
    worker.answer = (p) => {
      const w = later<Answer>();
      answers.set(p, w);
      return w.promise;
    };
    // Load of A waits; an address for B is opened meanwhile; A's rating comes first
    const a = fresh();
    const b = fresh();
    const loadA = g().importPuzzle(a);
    const linkB = openAppLink({ puzzle: { cells: b, share: false } }, 'tab');
    answers.get(a)!.settle({ score: 4242, level: 'Hard' });
    expect(await loadA).toBeUndefined();
    expect(g().info?.puzzle).toBe(before);
    answers.get(b)!.settle({ score: 4242, level: 'Hard' });
    expect(await linkB).toEqual({ opened: true });
    expect(g().info?.puzzle).toBe(b);
    // a link's puzzle waits; Load of D is pressed meanwhile; the link's rating comes first
    const c = fresh();
    const d = fresh();
    const linkC = openAppLink({ puzzle: { cells: c, share: false } }, 'boot');
    const loadD = g().importPuzzle(d);
    answers.get(c)!.settle({ score: 4242, level: 'Hard' });
    expect(await linkC).toEqual({ opened: false, dropped: true });
    expect(g().info?.puzzle).toBe(b);
    answers.get(d)!.settle({ score: 4242, level: 'Hard' });
    expect(await loadD).toBeNull();
    expect(g().info?.puzzle).toBe(d);
    // and an address that opens the game already on the board is still the newer ask
    const e = fresh();
    const loadE = g().importPuzzle(e);
    expect(await openAppLink({ puzzle: { cells: d, share: false } }, 'tab')).toEqual({ opened: true });
    answers.get(e)!.settle({ score: 4242, level: 'Hard' });
    expect(await loadE).toBeUndefined();
    expect(g().info?.puzzle).toBe(d);
  });

  it('a paste that resumes the current board cancels an older link still rating in the worker', async () => {
    g().startGame(EASY, 196, 'Easy');
    const w = later<Answer>();
    worker.answer = () => w.promise;
    const waiting = openAppLink({ puzzle: { cells: fresh(), share: true } }, 'tab');
    expect(await g().importPuzzle(EASY)).toBeNull();
    w.settle({ score: 4242, level: 'Hard' });
    expect(await waiting).toEqual({ opened: false, dropped: true });
    expect(g().info?.puzzle).toBe(EASY);
  });

  it('hides level and score in load notices for third-party links, app links, pencil-mark grids and typed puzzles', async () => {
    useSettings.setState({ hideRating: true });
    expect(await g().importPuzzle(fresh(), 'another site')).toBeNull();
    expect(g().notice).toBe('Imported from another site');
    expect(await openAppLink({ puzzle: { cells: fresh(), share: true } }, 'import')).toEqual({ opened: true });
    expect(g().notice).toBe('Imported from a sudokUI link');
    const values = [...fresh()].map(c => c === '.' ? 0 : Number(c));
    expect(await g().importText({ values, given: values.map(Boolean), cands: values.map(() => 0) })).toBeNull();
    expect(g().notice).toBe('Pencil-mark grid loaded. Its candidates are your centre marks');
    const typed = fresh();
    g().startCustomEntry();
    useGame.setState((s) => ({ cells: s.cells.map((cell, i) => ({ ...cell, value: typed[i] === '.' ? 0 : Number(typed[i]) })) }));
    expect(await g().finishCustomEntry()).toBeNull();
    expect(g().notice).toBe('Puzzle checked. It has a unique solution');
  });

  it('a rating worked out while the difficulty is hidden is neither counted nor shown by its working out', async () => {
    useSettings.setState({ hideRating: true });
    const rated = vi.fn(() => true);
    useTelemetry.setState({ rated } as never);
    const p = fresh();
    expect(await g().importPuzzle(p)).toBeNull();
    expect(rated).not.toHaveBeenCalled();
    expect(g().notice).toBeNull();
  });
});
