/**
 * The Import dialog's rating before a puzzle is loaded (src/ui/importRating.ts,
 * suggested by a player's video): for every format Import reads, the level
 * and the score it shows are the ones the board shows once the puzzle is
 * loaded, for a player who uses uniqueness and for one who does not; a
 * game the page holds, which Load brings back, shows its own; what Load
 * refuses shows nothing; the figure is all that comes back from the
 * worker, no technique and no step; and an answer for text the box no
 * longer holds is never shown.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

const { useGame, encodePosition, shownRating, keptGame, validatePuzzle } = await import('../src/state/gameStore');
type CellState = import('../src/state/gameStore').CellState;
type GameInfo = import('../src/state/gameStore').GameInfo;
const { useTelemetry } = await import('../src/state/telemetry');
const { useSettings } = await import('../src/state/settings');
const { useStats } = await import('../src/state/stats');
const { openAppLink } = await import('../src/ui/links');
const { readImportText, importTarget, previewAsk, ratingPreview, PREVIEW_WAIT } = await import('../src/ui/importRating');
type RatingLine = import('../src/ui/importRating').RatingLine;
const { serveRate, previewRating } = await import('../src/engine/worker');
type WorkerResponse = import('../src/engine/worker').WorkerResponse;
const { formatPencilGrid } = await import('../src/content/textGrid');
const { compressToBase64 } = await import('../src/content/lzString');
const { parseGrid, gridToString, PEERS } = await import('../src/engine/board');
const { solve, countSolutions } = await import('../src/engine/bruteForce');
const { ratePuzzle } = await import('../src/engine/humanSolver');
const { NO_UNIQUENESS_ORDER, TECHS } = await import('../src/engine/ratings');
const seeds = (await import('../src/content/seeds.json')).default as Record<string, { puzzle: string }[]>;

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** the Washington Post puzzle of November 2026: Unfair 1322 with uniqueness, Extreme 2226 without */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
const HOST = 'localhost:4173';

beforeEach(() => {
  storage.clear();
  useSettings.setState({ dontCount: false, countPlays: false, practiceFastForward: false, useUniqueness: true, hideRating: false });
  useTelemetry.setState({ track: () => {} } as never);
  useStats.setState({ recordSolve: () => {} } as never);
  useGame.setState({
    info: null,
    custom: false,
    customBackup: null,
    setAside: null,
    won: false,
    solved: false,
    history: [],
    future: [],
    notice: null,
    letGo: null,
    away: false,
    chain: null,
    plainRatings: {}
  });
});

const g = () => useGame.getState();

/** what the worker answers for a request, run here as the worker runs it */
function worker(kind: 'rate' | 'preview', puzzle: string, noUniqueness: boolean) {
  let out: WorkerResponse | null = null;
  serveRate({ id: 1, kind, puzzle, noUniqueness }, (msg) => (out = msg));
  const msg = out as WorkerResponse | null;
  if (msg?.type !== 'rated') throw new Error('no rating posted');
  return msg.rating;
}

/** the line the dialog would come to show for the text, the store as it stands, the worker run here */
function preview(text: string) {
  const uses = useSettings.getState().useUniqueness;
  const ask = previewAsk(text, HOST, g(), uses);
  if (!ask) return null;
  return ask.known ?? worker('preview', ask.puzzle, ask.noUniqueness);
}

/** Load puzzle, as the dialog's doImport does it: the refusal it shows, or null once the game is on the board */
async function load(text: string): Promise<string | null> {
  const read = readImportText(text, HOST);
  if (read.kind === 'grid') return g().importText(read.position);
  if (read.kind === 'app') {
    const { opened, refused } = await openAppLink(read.link, 'import');
    return opened ? null : (refused ?? 'refused');
  }
  if (!read.link) return 'not a puzzle';
  if (!read.link.ok) return read.link.reason;
  return g().importPuzzle(read.link.puzzle, null);
}

/** the level and the score the top bar shows for the game on the board, once the worker has the rating without uniqueness where the setting asks for it (playerRating.ts) */
function board() {
  const info = g().info!;
  const uses = useSettings.getState().useUniqueness;
  const plain = uses ? g().plainRatings : { ...g().plainRatings, [info.puzzle]: g().plainRatings[info.puzzle] ?? worker('rate', info.puzzle, true)! };
  const shown = shownRating(info, uses, plain);
  return { score: shown.score, level: shown.level };
}

/** f-puzzles' JSON for a classic, as its export writes one */
const fpuzzles = (puzzle: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    size: 9,
    grid: Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => {
        const ch = puzzle[r * 9 + c];
        return ch === '.' ? {} : { value: Number(ch), given: true };
      })
    ),
    ...extra
  });

/** the board of a puzzle as the store holds it, its empty cells with every candidate as centre marks */
const cellsOf = (puzzle: string): CellState[] => {
  const grid = parseGrid(puzzle)!;
  return [...puzzle].map((ch, i) => ({
    given: ch !== '.',
    value: ch === '.' ? 0 : Number(ch),
    corner: 0,
    center: ch === '.' ? grid.cands[i] : 0,
    excluded: 0,
    colors: []
  }));
};

/** every way Import reads a puzzle, written for one puzzle */
const formats = (p: string): [string, string][] => [
  ['81 characters with dots', p],
  ['81 characters with zeros', p.replace(/\./g, '0')],
  ['81 characters in rows', p.match(/.{9}/g)!.join('\n')],
  ['a pencil-mark grid', formatPencilGrid(cellsOf(p), false, 'exhaustive')],
  ['a HoDoKu library string', `:0000:x:${p}::`],
  ['the 81 characters with their candidates', `${p} ${cellsOf(p).map((c) => (c.value ? String(c.value) : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => c.center & (1 << (d - 1))).join(''))).join(' ')}`],
  ['an f-puzzles link', `https://www.f-puzzles.com/?load=${compressToBase64(fpuzzles(p))}`],
  ['a SudokuPad link', `https://sudokupad.app/fpuzzles${compressToBase64(fpuzzles(p))}`],
  ['a Sudoku Exchange link', `https://sudokuexchange.com/play/?s=${p}`],
  ['a sudoku.coach link', `https://sudoku.coach/en/play/${p}`],
  ['a sudokUI share link', `https://sudokui.app/p/${p}/?b=hard&s=1`],
  ['a sudokUI #p= link', `https://sudokui.app/#p=${p}`],
  ['a sudokUI position link', `https://sudokui.app/p/${p}/#s=${encodePosition(cellsOf(p), false)}`],
  ['a link in a sentence', `Try this one, https://sudokuexchange.com/play/?s=${p.replace(/\./g, '0')}, it is lovely`]
];

describe('the rating before loading', () => {
  for (const uses of [true, false]) {
    for (const p of [EASY, WAPO]) {
      for (const [name, text] of formats(p)) {
        it(`is the level and score the board shows after Load, from ${name} (${p === EASY ? 'an Easy' : 'an Unfair'} puzzle, uniqueness ${uses ? 'on' : 'off'})`, async () => {
          useSettings.setState({ useUniqueness: uses });
          const before = preview(text);
          expect(before).not.toBeNull();
          // nothing on the board changed for it
          expect(g().info).toBeNull();
          expect(await load(text)).toBeNull();
          // the puzzle (a pencil-mark grid's single candidates are placed digits, as the forums read them)
          expect(g().info!.puzzle).toBe(importTarget(text, HOST)!.puzzle);
          expect(before).toEqual(board());
        });
      }
    }
  }

  it('is the figure the board shows for the setting: the Washington Post puzzle with and without uniqueness', () => {
    useSettings.setState({ useUniqueness: true });
    expect(preview(WAPO)).toEqual({ level: 'Unfair', score: 1322 });
    useSettings.setState({ useUniqueness: false });
    expect(preview(WAPO)).toEqual({ level: 'Extreme', score: 2226 });
  });

  it('rates without uniqueness exactly as the worker rates the board for such a player, path with uniqueness or not', () => {
    const puzzles = [WAPO, ...Object.values(seeds).flatMap((list) => list.slice(0, 3).map((e) => e.puzzle))];
    for (const p of puzzles) {
      const plain = ratePuzzle(p, NO_UNIQUENESS_ORDER)!;
      expect(previewRating(p, true), p).toEqual({ score: plain.score, level: plain.level });
      const hodoku = validatePuzzle(p);
      expect(hodoku.ok && previewRating(p, false), p).toEqual(hodoku.ok && { score: hodoku.score, level: hodoku.level });
    }
  });

  it('sends back the level and the score alone: no technique, no step, no candidate, nothing of the solution', () => {
    let posted: unknown = null;
    serveRate({ id: 7, kind: 'preview', puzzle: WAPO, noUniqueness: false }, (msg) => (posted = msg));
    expect(posted).toEqual({ id: 7, type: 'rated', rating: { score: 1322, level: 'Unfair' } });
    const text = JSON.stringify(posted);
    const solution = gridToString(solve(parseGrid(WAPO)!)!);
    expect(text).not.toContain(solution);
    for (const [key, tech] of Object.entries(TECHS)) {
      expect(text).not.toContain(key);
      expect(text).not.toContain(tech.name);
    }
  });
});

describe('a game the page holds', () => {
  /** the puzzle on the board as an older build rated it: Load brings it back with that rating */
  const older = (extra: Partial<GameInfo> = {}) => ({ ...g().info!, score: 999, level: 'Hard' as const, ...extra });

  it('shows the rating it shows on the board, which Load brings back, and not a fresh one', async () => {
    g().startGame(WAPO, 1322, 'Unfair');
    useGame.setState({ info: older() });
    for (const text of [WAPO, `https://sudokui.app/p/${WAPO}/`, `https://www.f-puzzles.com/?load=${compressToBase64(fpuzzles(WAPO))}`]) {
      expect(preview(text)).toEqual({ score: 999, level: 'Hard' });
    }
    expect(await load(WAPO)).toBeNull();
    expect(g().notice).toBe('Your game on this puzzle, where you left it');
    expect(board()).toEqual({ score: 999, level: 'Hard' });
  });

  it('for a player without uniqueness, its figure without it, once worked out; until then the worker works it out', async () => {
    useSettings.setState({ useUniqueness: false });
    g().startGame(WAPO, 1322, 'Unfair');
    expect(previewAsk(WAPO, HOST, g(), false)!.known).toBeNull();
    expect(preview(WAPO)).toEqual({ score: 2226, level: 'Extreme' });
    g().setPlainRating(WAPO, { score: 2226, level: 'Extreme' });
    expect(previewAsk(WAPO, HOST, g(), false)!.known).toEqual({ score: 2226, level: 'Extreme' });
  });

  it('set aside, or behind a puzzle being typed in, as Load brings it back', async () => {
    g().startGame(WAPO, 1322, 'Unfair');
    useGame.setState({ info: older() });
    g().startCustomEntry();
    expect(keptGame(g(), WAPO)?.score).toBe(999);
    expect(preview(WAPO)).toEqual({ score: 999, level: 'Hard' });
    expect(await load(WAPO)).toBeNull();
    expect(g().custom).toBe(false);
    expect(board()).toEqual({ score: 999, level: 'Hard' });
    // the same game set aside, under another one with a move on it
    g().startGame(EASY, 0, 'Easy');
    const empty = [...EASY].findIndex((ch) => ch === '.');
    g().select([empty], false);
    g().input(Number(g().info!.solution[empty]));
    useGame.setState({ setAside: { info: older({ puzzle: WAPO }), cells: cellsOf(WAPO), autoCandidates: false, elapsedBefore: 0, won: false } });
    expect(preview(WAPO)).toEqual({ score: 999, level: 'Hard' });
    expect(await load(WAPO)).toBeNull();
    expect(g().info!.puzzle).toBe(WAPO);
    expect(board()).toEqual({ score: 999, level: 'Hard' });
  });

  it('not when it is solved, a practice, or the link is a position, which Load opens afresh', async () => {
    const fresh = { score: 1322, level: 'Unfair' };
    g().startGame(WAPO, 999, 'Hard');
    useGame.setState({ won: true });
    expect(keptGame(g(), WAPO)).toBeNull();
    expect(preview(WAPO)).toEqual(fresh);
    useGame.setState({ won: false, info: { ...g().info!, practiceTech: 'X_WING' } });
    expect(keptGame(g(), WAPO)).toBeNull();
    expect(preview(WAPO)).toEqual(fresh);
    useGame.setState({ info: { ...g().info!, practiceTech: null } });
    const position = `https://sudokui.app/p/${WAPO}/#s=${encodePosition(cellsOf(WAPO), false)}`;
    expect(importTarget(position, HOST)).toEqual({ puzzle: WAPO, resumes: false });
    expect(preview(position)).toEqual(fresh);
    expect(await load(position)).toBeNull();
    expect(board()).toEqual(fresh);
  });
});

describe('what Load refuses', () => {
  const solution = gridToString(solve(parseGrid(EASY)!)!);
  // a wrong digit where no given rules it out: no solution, and no clash to say so
  const wrong = (() => {
    for (let i = 0; i < 81; i++) {
      if (EASY[i] !== '.') continue;
      for (let d = 1; d <= 9; d++) {
        if (String(d) === solution[i] || PEERS[i].some((p) => EASY[p] === String(d))) continue;
        return EASY.slice(0, i) + d + EASY.slice(i + 1);
      }
    }
    throw new Error('no such digit');
  })();
  // givens taken away until a second solution appears
  const several = (() => {
    let p = EASY;
    for (let i = 0; countSolutions(parseGrid(p)!, 2) < 2; i++) if (p[i] !== '.') p = p.slice(0, i) + '.' + p.slice(i + 1);
    return p;
  })();
  const firstGiven = EASY.search(/\d/);
  const refused: [string, string][] = [
    ['an empty box', ''],
    ['words', 'the hardest one I could find'],
    ['80 characters', EASY.slice(1)],
    ['too few givens', `${'123456789'.slice(0, 8)}${'.'.repeat(73)}`],
    ['two givens that clash', EASY.slice(0, firstGiven + 1) + EASY[firstGiven] + EASY.slice(firstGiven + 2)],
    ['no solution', wrong],
    ['several solutions', several],
    ['a grid that is not 9×9', `https://www.f-puzzles.com/?load=${compressToBase64(JSON.stringify({ size: 6, grid: Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => ({}))) }))}`],
    ['a variant', `https://www.f-puzzles.com/?load=${compressToBase64(fpuzzles(EASY, { 'diagonal+': true }))}`],
    ['an unreadable link', 'https://www.f-puzzles.com/?load=garbage'],
    ['a short id', 'https://www.f-puzzles.com/?id=abc123'],
    ['a sudokUI position link cut short', `https://sudokui.app/#s=${encodePosition(cellsOf(EASY), false).slice(0, 20)}`]
  ];

  for (const [name, text] of refused) {
    it(`shows nothing for ${name}, which Load refuses`, async () => {
      expect(preview(text)).toBeNull();
      expect(await load(text)).toBeTruthy();
      expect(g().info).toBeNull();
    });
  }

  it("shows nothing for a daily's or a door's address, which names a day, not a puzzle", () => {
    for (const text of ['https://sudokui.app/daily/2026-11-01', 'https://sudokui.app/#daily', 'https://sudokui.app/advent/2026/3', `https://sudokui.app/daily/2026-11-01#s=${encodePosition(cellsOf(EASY), false)}`]) {
      expect(importTarget(text, HOST), text).toBeNull();
      expect(preview(text), text).toBeNull();
    }
  });
});

describe('the timing', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  /** a preview whose worker answers only when told to, and what it showed */
  function rig(known: Record<string, { score: number; level: 'Easy' | 'Hard' }> = {}) {
    const shown: [string, RatingLine][] = [];
    const asked: string[] = [];
    const pending = new Map<string, ((r: { score: number; level: 'Easy' | 'Hard' } | null | undefined) => void)[]>();
    const p = ratingPreview({
      ask: (text) => {
        asked.push(text);
        return text.startsWith('no ') ? null : { puzzle: text, known: known[text] ?? null, noUniqueness: false };
      },
      rate: (puzzle) => new Promise((resolve) => pending.set(puzzle, [...(pending.get(puzzle) ?? []), resolve])),
      show: (text, line) => shown.push([text, line])
    });
    const answer = async (puzzle: string, rating: { score: number; level: 'Easy' | 'Hard' } | null | undefined) => {
      const queue = pending.get(puzzle) ?? [];
      queue.shift()?.(rating);
      await Promise.resolve();
      await Promise.resolve();
    };
    const last = () => shown[shown.length - 1];
    return { p, shown, asked, pending, answer, last };
  }

  it('reads the box only once it has been still for a moment, and says it is rating meanwhile', async () => {
    const { p, asked, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT - 50);
    p.read('AB');
    vi.advanceTimersByTime(PREVIEW_WAIT - 1);
    expect(asked).toEqual([]);
    expect(last()).toEqual(['AB', { state: 'none' }]);
    vi.advanceTimersByTime(1);
    expect(asked).toEqual(['AB']);
    expect(last()).toEqual(['AB', { state: 'rating' }]);
    await answer('AB', { score: 773, level: 'Hard' });
    expect(last()).toEqual(['AB', { state: 'rated', score: 773, level: 'Hard' }]);
  });

  it('drops an answer that comes after the box has changed: a later paste never shows an earlier puzzle', async () => {
    const { p, shown, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    p.read('B');
    // A's answer arrives while B waits, then after B has asked
    await answer('A', { score: 64, level: 'Easy' });
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('B', { score: 773, level: 'Hard' });
    expect(shown.filter(([, line]) => line.state === 'rated')).toEqual([['B', { state: 'rated', score: 773, level: 'Hard' }]]);
    expect(last()).toEqual(['B', { state: 'rated', score: 773, level: 'Hard' }]);
  });

  it('drops one that comes after the box went back to the same text, and after the dialog closed', async () => {
    const { p, shown, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    p.read('B');
    p.read('A');
    await answer('A', { score: 64, level: 'Easy' });
    expect(shown.some(([, line]) => line.state === 'rated')).toBe(false);
    vi.advanceTimersByTime(PREVIEW_WAIT);
    p.stop();
    await answer('A', { score: 64, level: 'Easy' });
    expect(shown.some(([, line]) => line.state === 'rated')).toBe(false);
    expect(last()).toEqual(['A', { state: 'rating' }]);
  });

  it('shows a known rating at once, nothing for what is no puzzle, and nothing when the worker cannot answer twice', async () => {
    const { p, pending, answer, last } = rig({ K: { score: 999, level: 'Hard' } });
    p.read('K');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    expect(last()).toEqual(['K', { state: 'rated', score: 999, level: 'Hard' }]);
    expect(pending.size).toBe(0);
    p.read('no puzzle');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    expect(last()).toEqual(['no puzzle', { state: 'none' }]);
    p.read('R');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    // a worker that died is asked once more, and its fresh one answers
    await answer('R', undefined);
    expect(last()).toEqual(['R', { state: 'rating' }]);
    await answer('R', { score: 64, level: 'Easy' });
    expect(last()).toEqual(['R', { state: 'rated', score: 64, level: 'Easy' }]);
    p.read('S');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('S', undefined);
    await answer('S', undefined);
    expect(last()).toEqual(['S', { state: 'none' }]);
    // and a puzzle Load would refuse comes back as null: nothing
    p.read('T');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('T', null);
    expect(last()).toEqual(['T', { state: 'none' }]);
  });
});
