/**
 * The Import dialog's rating before a puzzle is loaded (src/ui/importRating.ts,
 * suggested by a player's video), worked out as soon as a puzzle is pasted
 * and shown once "Reveal rating" is pressed (Dialogs.tsx): for every format
 * Import reads, the level and the score are the ones the board shows once
 * the puzzle is loaded, for a player who uses uniqueness and for one who
 * does not, with the top bar's mark where the figure is the player's own;
 * a game the page holds, which Load brings back, has its own; a position
 * shared on a day's address is rated as Load opens it, and the puzzle
 * under a position Load refuses; what Load refuses has none, so no Reveal;
 * the figures are all that come back from the worker, no technique and no
 * step; an answer for a puzzle the box no longer holds is never given; an
 * edit that leaves the same puzzle keeps the rating; a puzzle pasted is
 * "not yet" at once, never "none" in between, so a revealed stack keeps
 * its place while the next one is rated; and "Rating…" shows only when the
 * worker is slow to answer. The picture's sudokui.app tick is the board
 * picture's footer tick, both ways, and leaves the other ticks as they were.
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
const { readImportText, importTarget, previewAsk, ratingPreview, PREVIEW_WAIT, RATING_SAY } = await import('../src/ui/importRating');
type RatingLine = import('../src/ui/importRating').RatingLine;
type PreviewAsk = import('../src/ui/importRating').PreviewAsk;
type PreviewFigure = import('../src/ui/importRating').PreviewFigure;
const { ratingNote } = await import('../src/ui/ratingNote');
const { translator } = await import('../src/content/i18n');
const { serveRate, previewRating } = await import('../src/engine/worker');
type WorkerResponse = import('../src/engine/worker').WorkerResponse;
type Previewed = import('../src/engine/worker').Previewed;
const { formatPencilGrid } = await import('../src/content/textGrid');
const { compressToBase64 } = await import('../src/content/lzString');
const { parseGrid, gridToString, PEERS } = await import('../src/engine/board');
const { solve, countSolutions } = await import('../src/engine/bruteForce');
const { ratePuzzle } = await import('../src/engine/humanSolver');
const { NO_UNIQUENESS_ORDER, TECHS } = await import('../src/engine/ratings');
const seeds = (await import('../src/content/seeds.json')).default as Record<string, { puzzle: string }[]>;

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** the Washington Post puzzle of November 2026: Unfair 1322 with uniqueness, Extreme 2222 without (2226 until the chains were also searched breadth first, 18 December 2026) */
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

/** what the worker posts for a request, run here as the worker runs it */
function post(kind: 'rate' | 'preview', puzzle: string, noUniqueness: boolean): WorkerResponse {
  let out: WorkerResponse | null = null;
  serveRate({ id: 1, kind, puzzle, noUniqueness }, (msg) => (out = msg));
  if (!out) throw new Error('nothing posted');
  return out;
}

/** the rating the worker sends back for the board (playerRating.ts asks it) */
function rated(puzzle: string, noUniqueness: boolean) {
  const msg = post('rate', puzzle, noUniqueness);
  if (msg.type !== 'rated') throw new Error('no rating posted');
  return msg.rating;
}

/** what the worker sends back for the Import dialog's preview */
function previewed(puzzle: string, noUniqueness: boolean): Previewed | null {
  const msg = post('preview', puzzle, noUniqueness);
  if (msg.type !== 'previewed') throw new Error('no preview posted');
  return msg.preview;
}

/** the figure the dialog would come to show for the text, the store as it stands, the worker run here (ratingPreview's order: known, else the worker, else what Load opens instead) */
function figure(text: string): PreviewFigure | null {
  const target = importTarget(text, HOST);
  let ask: PreviewAsk | null = target && previewAsk(target, g(), useSettings.getState().useUniqueness);
  while (ask) {
    if (ask.known) return ask.known;
    const answer = previewed(ask.puzzle, ask.noUniqueness);
    if (answer) return ask.settle(answer);
    ask = ask.fallback;
  }
  return null;
}

/** the level and the score the line shows for the text */
function preview(text: string) {
  const f = figure(text);
  return f && { score: f.shown.score, level: f.shown.level };
}

/** the note the line's mark stands for, as the top bar's does (ratingNote): null where it shows HoDoKu's figure */
function mark(text: string) {
  const f = figure(text)!;
  return ratingNote(translator(), f.shown, f.base);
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

/** the rating the top bar shows for the game on the board, once the worker has the rating without uniqueness where the setting asks for it (playerRating.ts) */
function boardShown() {
  const info = g().info!;
  const uses = useSettings.getState().useUniqueness;
  const plain = uses ? g().plainRatings : { ...g().plainRatings, [info.puzzle]: g().plainRatings[info.puzzle] ?? rated(info.puzzle, true)! };
  return shownRating(info, uses, plain);
}

/** the level and the score the top bar shows */
function board() {
  const shown = boardShown();
  return { score: shown.score, level: shown.level };
}

/** the note behind the top bar's mark (App.tsx, ratingNote), null where it has none */
const boardMark = () => ratingNote(translator(), boardShown(), g().info!);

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

/** givens taken away from a puzzle until a second solution appears */
const severalOf = (puzzle: string) => {
  let p = puzzle;
  for (let i = 0; countSolutions(parseGrid(p)!, 2) < 2; i++) if (p[i] !== '.') p = p.slice(0, i) + '.' + p.slice(i + 1);
  return p;
};

describe('the rating before loading', () => {
  for (const uses of [true, false]) {
    for (const p of [EASY, WAPO]) {
      for (const [name, text] of formats(p)) {
        it(`is the level and score the board shows after Load, from ${name} (${p === EASY ? 'an Easy' : 'an Unfair'} puzzle, uniqueness ${uses ? 'on' : 'off'})`, async () => {
          useSettings.setState({ useUniqueness: uses });
          const before = preview(text);
          const note = mark(text);
          expect(before).not.toBeNull();
          // nothing on the board changed for it
          expect(g().info).toBeNull();
          expect(await load(text)).toBeNull();
          // the puzzle (a pencil-mark grid's single candidates are placed digits, as the forums read them)
          expect(g().info!.puzzle).toBe(importTarget(text, HOST)!.puzzle);
          expect(before).toEqual(board());
          // marked as the top bar marks it: a figure of the player's own, without uniqueness, where it is not HoDoKu's
          expect(note).toBe(boardMark());
          expect(note !== null).toBe(!uses && p === WAPO);
        });
      }
    }
  }

  it('is the figure the board shows for the setting: the Washington Post puzzle with and without uniqueness', () => {
    useSettings.setState({ useUniqueness: true });
    expect(preview(WAPO)).toEqual({ level: 'Unfair', score: 1322 });
    expect(mark(WAPO)).toBeNull();
    useSettings.setState({ useUniqueness: false });
    expect(preview(WAPO)).toEqual({ level: 'Extreme', score: 2222 });
    // not HoDoKu's figure (HoDoKu says 1322): marked, as the top bar marks it
    expect(mark(WAPO)).toBe('Rated without uniqueness techniques, as you play.');
    // a puzzle whose path takes no uniqueness step has one figure either way, unmarked
    expect(preview(EASY)).toEqual(previewRating(EASY, false) && { score: previewRating(EASY, false)!.score, level: previewRating(EASY, false)!.level });
    expect(mark(EASY)).toBeNull();
  });

  it('for a player without uniqueness, the figure this page has already worked out for the puzzle, as the board would show it', () => {
    useSettings.setState({ useUniqueness: false });
    useGame.setState({ plainRatings: { [WAPO]: { score: 2000, level: 'Extreme' } } });
    expect(preview(WAPO)).toEqual({ score: 2000, level: 'Extreme' });
    expect(mark(WAPO)).toBe('Rated without uniqueness techniques, as you play.');
  });

  it('rates without uniqueness exactly as the worker rates the board for such a player, path with uniqueness or not', () => {
    const puzzles = [WAPO, ...Object.values(seeds).flatMap((list) => list.slice(0, 3).map((e) => e.puzzle))];
    for (const p of puzzles) {
      const plain = ratePuzzle(p, NO_UNIQUENESS_ORDER)!;
      const hodoku = validatePuzzle(p);
      if (!hodoku.ok) throw new Error(p);
      const figure = { score: hodoku.score, level: hodoku.level };
      expect(previewRating(p, true), p).toEqual({ score: plain.score, level: plain.level, hodoku: figure });
      expect(previewRating(p, false), p).toEqual({ ...figure, hodoku: figure });
    }
  });

  it('sends back the figures alone: no technique, no step, no candidate, nothing of the solution', () => {
    for (const noUniqueness of [false, true]) {
      let posted: unknown = null;
      serveRate({ id: 7, kind: 'preview', puzzle: WAPO, noUniqueness }, (msg) => (posted = msg));
      expect(posted).toEqual({
        id: 7,
        type: 'previewed',
        preview: noUniqueness ? { score: 2222, level: 'Extreme', hodoku: { score: 1322, level: 'Unfair' } } : { score: 1322, level: 'Unfair', hodoku: { score: 1322, level: 'Unfair' } }
      });
      const text = JSON.stringify(posted);
      const solution = gridToString(solve(parseGrid(WAPO)!)!);
      expect(text).not.toContain(solution);
      for (const [key, tech] of Object.entries(TECHS)) {
        expect(text).not.toContain(key);
        expect(text).not.toContain(tech.name);
      }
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
    const target = importTarget(WAPO, HOST)!;
    expect(previewAsk(target, g(), false).known).toBeNull();
    expect(preview(WAPO)).toEqual({ score: 2222, level: 'Extreme' });
    expect(mark(WAPO)).toBe('Rated without uniqueness techniques, as you play.');
    g().setPlainRating(WAPO, { score: 2222, level: 'Extreme' });
    expect(previewAsk(target, g(), false).known?.shown).toMatchObject({ score: 2222, level: 'Extreme' });
    expect(mark(WAPO)).toBe(boardMark());
  });

  it("a daily kept with its published rating: the player's own figure, and the top bar's note that the published one differs", () => {
    useSettings.setState({ useUniqueness: false });
    g().startGame(WAPO, 1322, 'Unfair');
    useGame.setState({ info: { ...g().info!, dailyKey: '2026-11-20', dailyNo: 300 } });
    expect(preview(WAPO)).toEqual({ score: 2222, level: 'Extreme' });
    expect(mark(WAPO)).toBe('Rated without uniqueness techniques, as you play. The published rating is Unfair, 1322.');
    g().setPlainRating(WAPO, { score: 2222, level: 'Extreme' });
    expect(mark(WAPO)).toBe(boardMark());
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
    expect(importTarget(position, HOST)).toEqual({ puzzle: WAPO, resumes: false, fallback: { puzzle: WAPO, resumes: true } });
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
  const several = severalOf(EASY);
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
    for (const text of ['https://sudokui.app/daily/2026-11-01', 'https://sudokui.app/#daily', 'https://sudokui.app/advent/2026/3']) {
      expect(importTarget(text, HOST), text).toBeNull();
      expect(preview(text), text).toBeNull();
    }
  });
});

describe("a position shared on a day's address", () => {
  // the Share dialog writes a position on a daily or a door as the day's
  // address with #s= after it; Load opens it as a game of its givens, as
  // on any other address, unless the day has not come (links.ts, linkLock)
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 9, 12));
  });
  afterEach(() => vi.useRealTimers());
  const at = (address: string, p = EASY) => `https://sudokui.app/${address}#s=${encodePosition(cellsOf(p), false)}`;

  // today is 9 December 2026 here: a past daily, today's, and a door whose day has come
  for (const address of ['daily/2026-11-01', 'daily/2026-12-09', 'advent/2026/3']) {
    it(`is rated as Load opens it: ${address}`, async () => {
      const text = at(address);
      expect(importTarget(text, HOST)).toEqual({ puzzle: EASY, resumes: false });
      const before = preview(text);
      expect(before).not.toBeNull();
      expect(await load(text)).toBeNull();
      expect(g().info!.puzzle).toBe(EASY);
      expect(g().info!.fromPosition).toBe(true);
      expect(before).toEqual(board());
    });
  }

  // tomorrow's daily, a door to come, and a door of last year's calendar, which this page does not hold
  for (const address of ['daily/2026-12-10', 'advent/2026/24', 'advent/2025/3']) {
    it(`shows nothing where the day has not come or its calendar has closed: ${address}`, async () => {
      const text = at(address);
      expect(importTarget(text, HOST)).toBeNull();
      expect(preview(text)).toBeNull();
      expect(await load(text)).toBeTruthy();
      expect(g().info).toBeNull();
    });
  }

  it("shows nothing where its givens cannot be played: Load opens the day's puzzle then, from the day's list", () => {
    const several = severalOf(EASY);
    const text = at('daily/2026-11-01', several);
    expect(importTarget(text, HOST)).toEqual({ puzzle: several, resumes: false });
    expect(preview(text)).toBeNull();
  });
});

describe('a position whose givens Load refuses', () => {
  // only a damaged or hand-made link: Load opens the puzzle in its address
  // from the start (openAppLink), or brings back the game kept of it
  const several = severalOf(EASY);
  const text = `https://sudokui.app/p/${EASY}/#s=${encodePosition(cellsOf(several), false)}`;

  it('is rated as the puzzle in its address, which Load opens', async () => {
    expect(importTarget(text, HOST)).toEqual({ puzzle: several, resumes: false, fallback: { puzzle: EASY, resumes: true } });
    const before = preview(text);
    expect(before).not.toBeNull();
    expect(await load(text)).toBeNull();
    expect(g().info!.puzzle).toBe(EASY);
    expect(before).toEqual(board());
  });

  it('or as the game kept of it, which Load brings back', async () => {
    g().startGame(EASY, 999, 'Hard');
    expect(preview(text)).toEqual({ score: 999, level: 'Hard' });
    expect(await load(text)).toBeNull();
    // the game kept, back where it was (the notice says the marks could not be read)
    expect(g().info!.puzzle).toBe(EASY);
    expect(g().notice).toBe('The entries and marks this link shared could not be read');
    expect(board()).toEqual({ score: 999, level: 'Hard' });
  });
});

describe('the timing', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  type Level = 'Easy' | 'Hard';
  /** a figure as the line holds it: HoDoKu's, unmarked */
  const fig = (score: number, level: Level): PreviewFigure => ({ shown: { score, level, plain: false, pending: false, published: null }, base: { score, level } });
  const answerOf = (score: number, level: Level): Previewed => ({ score, level, hodoku: { score, level } });
  /** the line's figure, with the puzzle it is the figure of */
  const ratedLine = (score: number, level: Level, puzzle: string): RatingLine => ({ state: 'rated', figure: fig(score, level), puzzle });

  /**
   * A preview whose worker answers only when told to, and what it showed.
   * A key stands for the puzzle the box opens: 'no …' for none, a key in
   * `known` for a game the page holds, `fallbacks` for a position whose
   * address holds another puzzle.
   */
  function rig({ known = {}, fallbacks = {} }: { known?: Record<string, [number, Level]>; fallbacks?: Record<string, string> } = {}) {
    const shown: [string, RatingLine][] = [];
    const asked: string[] = [];
    const rates: string[] = [];
    const pending = new Map<string, ((r: Previewed | null | undefined) => void)[]>();
    const askOf = (puzzle: string): PreviewAsk => ({
      puzzle,
      noUniqueness: false,
      known: known[puzzle] ? fig(...known[puzzle]) : null,
      settle: (a) => fig(a.score, a.level as Level),
      fallback: fallbacks[puzzle] ? askOf(fallbacks[puzzle]) : null
    });
    const p = ratingPreview({
      ask: (key) => {
        asked.push(key);
        return key.startsWith('no ') ? null : askOf(key);
      },
      rate: (puzzle) => {
        rates.push(puzzle);
        return new Promise((resolve) => pending.set(puzzle, [...(pending.get(puzzle) ?? []), resolve]));
      },
      show: (key, line) => shown.push([key, line])
    });
    const answer = async (puzzle: string, rating: Previewed | null | undefined) => {
      const queue = pending.get(puzzle) ?? [];
      queue.shift()?.(rating);
      for (let i = 0; i < 4; i++) await Promise.resolve();
    };
    const last = () => shown[shown.length - 1];
    return { p, shown, asked, rates, pending, answer, last };
  }

  it('reads the box only once it has been still for a moment, and says "Rating…" only once the worker is slow to answer', async () => {
    const { p, asked, shown, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT - 50);
    p.read('AB');
    vi.advanceTimersByTime(PREVIEW_WAIT - 1);
    expect(asked).toEqual([]);
    // a puzzle in the box: not yet, from the moment it is there, and never "none" in between
    expect(shown).toEqual([
      ['A', { state: 'asked' }],
      ['AB', { state: 'asked' }]
    ]);
    vi.advanceTimersByTime(1);
    expect(asked).toEqual(['AB']);
    // asked, busy, but not saying so yet
    expect(last()).toEqual(['AB', { state: 'asked' }]);
    vi.advanceTimersByTime(RATING_SAY - 1);
    expect(last()).toEqual(['AB', { state: 'asked' }]);
    vi.advanceTimersByTime(1);
    expect(last()).toEqual(['AB', { state: 'rating' }]);
    await answer('AB', answerOf(773, 'Hard'));
    expect(last()).toEqual(['AB', ratedLine(773, 'Hard', 'AB')]);
  });

  it('never flashes "Rating…" for an answer that comes quickly, as most do', async () => {
    const { p, shown, answer, last } = rig();
    p.read('Q');
    vi.advanceTimersByTime(PREVIEW_WAIT + 30);
    await answer('Q', answerOf(64, 'Easy'));
    vi.advanceTimersByTime(RATING_SAY * 2);
    expect(shown.map(([, line]) => line.state)).toEqual(['asked', 'rated']);
    expect(last()).toEqual(['Q', ratedLine(64, 'Easy', 'Q')]);
  });

  it('keeps the line through an edit that leaves the same puzzle: no blank, no second rating', async () => {
    const { p, shown, rates, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('A', answerOf(1322, 'Hard'));
    const before = shown.length;
    // a space or a line break after the paste: the box still opens A
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT + RATING_SAY);
    expect(shown.length).toBe(before);
    expect(rates).toEqual(['A']);
    expect(last()).toEqual(['A', ratedLine(1322, 'Hard', 'A')]);
    // and while it is still being rated, the same: its answer still lands
    p.read('B');
    vi.advanceTimersByTime(PREVIEW_WAIT + RATING_SAY);
    p.read('B');
    vi.advanceTimersByTime(PREVIEW_WAIT + RATING_SAY);
    expect(rates).toEqual(['A', 'B']);
    expect(last()).toEqual(['B', { state: 'rating' }]);
    await answer('B', answerOf(64, 'Easy'));
    expect(last()).toEqual(['B', ratedLine(64, 'Easy', 'B')]);
  });

  it('drops an answer that comes after the box has changed: a later paste never shows an earlier puzzle', async () => {
    const { p, shown, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    p.read('B');
    // A's answer arrives while B waits, then after B has asked
    await answer('A', answerOf(64, 'Easy'));
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('B', answerOf(773, 'Hard'));
    expect(shown.filter(([, line]) => line.state === 'rated')).toEqual([['B', ratedLine(773, 'Hard', 'B')]]);
    expect(last()).toEqual(['B', ratedLine(773, 'Hard', 'B')]);
    // nor a "Rating…" left over from A
    vi.advanceTimersByTime(RATING_SAY * 2);
    expect(last()).toEqual(['B', ratedLine(773, 'Hard', 'B')]);
  });

  it('drops one that comes after the box went back to the same puzzle, and after the dialog closed', async () => {
    const { p, shown, answer, last } = rig();
    p.read('A');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    p.read('B');
    p.read('A');
    await answer('A', answerOf(64, 'Easy'));
    expect(shown.some(([, line]) => line.state === 'rated')).toBe(false);
    vi.advanceTimersByTime(PREVIEW_WAIT);
    p.stop();
    vi.advanceTimersByTime(RATING_SAY);
    await answer('A', answerOf(64, 'Easy'));
    expect(shown.some(([, line]) => line.state === 'rated' || line.state === 'rating')).toBe(false);
    expect(last()).toEqual(['A', { state: 'asked' }]);
  });

  it('shows a known rating at once, nothing for what is no puzzle, and nothing when the worker cannot answer twice', async () => {
    const { p, pending, answer, last } = rig({ known: { K: [999, 'Hard'] } });
    p.read('K');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    expect(last()).toEqual(['K', ratedLine(999, 'Hard', 'K')]);
    expect(pending.size).toBe(0);
    p.read('no puzzle');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    expect(last()).toEqual(['no puzzle', { state: 'none' }]);
    // an empty box: none at once, with nothing to wait for
    p.read('');
    expect(last()).toEqual(['', { state: 'none' }]);
    p.read('R');
    vi.advanceTimersByTime(PREVIEW_WAIT + RATING_SAY);
    // a worker that died is asked once more, and its fresh one answers
    await answer('R', undefined);
    expect(last()).toEqual(['R', { state: 'rating' }]);
    await answer('R', answerOf(64, 'Easy'));
    expect(last()).toEqual(['R', ratedLine(64, 'Easy', 'R')]);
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
    vi.advanceTimersByTime(RATING_SAY * 2);
    expect(last()).toEqual(['T', { state: 'none' }]);
  });

  it('rates what Load opens instead of a position it refuses, the figure of a game kept of it at once', async () => {
    const { p, rates, answer, last } = rig({ fallbacks: { P: 'U', Q: 'K' }, known: { K: [999, 'Hard'] } });
    p.read('P');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('P', null);
    expect(rates).toEqual(['P', 'U']);
    await answer('U', answerOf(64, 'Easy'));
    // the figure is U's, the puzzle Load opens, and the count of a rating shown goes by U (countRatingCheck)
    expect(last()).toEqual(['P', ratedLine(64, 'Easy', 'U')]);
    p.read('Q');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('Q', null);
    expect(rates).toEqual(['P', 'U', 'Q']);
    expect(last()).toEqual(['Q', ratedLine(999, 'Hard', 'K')]);
    // a position Load opens is rated as itself
    p.read('P');
    vi.advanceTimersByTime(PREVIEW_WAIT);
    await answer('P', answerOf(773, 'Hard'));
    expect(last()).toEqual(['P', ratedLine(773, 'Hard', 'P')]);
  });
});

describe("the picture's sudokui.app tick", () => {
  // the Import dialog's tick (Dialogs.tsx, RatingStack) is the board
  // picture's footer tick (ShareImage.tsx): one remembered switch for both
  // pictures, written without touching the board picture's other ticks
  const IMAGE_KEY = 'sudokui-image-v1';

  it('is on until turned off, and reads what the Share dialog left', async () => {
    const { readChoice } = await import('../src/ui/ShareImage');
    expect(readChoice().footer).toBe(true);
    storage.set(IMAGE_KEY, JSON.stringify({ candidates: true, colours: false, footer: false }));
    expect(readChoice().footer).toBe(false);
  });

  it('writes the footer alone, keeping the other ticks and anything else the key holds, both ways', async () => {
    const { readChoice, keepFooter } = await import('../src/ui/ShareImage');
    storage.set(IMAGE_KEY, JSON.stringify({ candidates: false, colours: false, footer: true, later: 'kept' }));
    keepFooter(false);
    expect(JSON.parse(storage.get(IMAGE_KEY)!)).toEqual({ candidates: false, colours: false, footer: false, later: 'kept' });
    expect(readChoice()).toEqual({ candidates: false, colours: false, footer: false });
    keepFooter(true);
    expect(JSON.parse(storage.get(IMAGE_KEY)!)).toEqual({ candidates: false, colours: false, footer: true, later: 'kept' });
    expect(readChoice()).toEqual({ candidates: false, colours: false, footer: true });
  });

  it('writes only the footer where nothing was kept, or what was kept cannot be read', async () => {
    const { readChoice, keepFooter } = await import('../src/ui/ShareImage');
    keepFooter(false);
    expect(JSON.parse(storage.get(IMAGE_KEY)!)).toEqual({ footer: false });
    expect(readChoice()).toEqual({ candidates: true, colours: true, footer: false });
    storage.set(IMAGE_KEY, '{not json');
    keepFooter(false);
    expect(JSON.parse(storage.get(IMAGE_KEY)!)).toEqual({ footer: false });
    storage.set(IMAGE_KEY, '[1,2]');
    keepFooter(true);
    expect(JSON.parse(storage.get(IMAGE_KEY)!)).toEqual({ footer: true });
  });
});
