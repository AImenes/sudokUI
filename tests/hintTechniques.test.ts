/**
 * The setting for the techniques hints and Steps take (docs/hodoku-rater.md,
 * 3.76; the owner's decisions of 19 December 2026; src/engine/hintOrders.ts):
 * HoDoKu's techniques first, the default, or all of sudokUI's. It changes
 * hints and Steps only: practice, Scan, the why-not proofs and the credit of
 * a move keep the full engine, and the rating is HoDoKu's either way. Where
 * the full engine takes one of sudokUI's own techniques instead, the hint
 * offers it; a hint report records the setting and where the step came from.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

const { parseGrid, gridToString, bit } = await import('../src/engine/board');
type Grid = import('../src/engine/board').Grid;
const { findNextStep, applyStep } = await import('../src/engine/humanSolver');
const { TECHS, SOLVE_ORDER, NO_UNIQUENESS_ORDER, hintOrder } = await import('../src/engine/ratings');
type Tech = import('../src/engine/ratings').Tech;
type Step = import('../src/engine/steps').Step;
const { HODOKU_FIRST_ORDER, HODOKU_FIRST_NO_UNIQUENESS_ORDER, stepsOrder } = await import('../src/engine/hintOrders');
const { HODOKU_TECHS, HODOKU_KIND, sudokuiOwn, enginesOf, hodokuPrice, hodokuFigure } = await import('../src/engine/published');
const { serveJustify } = await import('../src/engine/worker');
type WorkerRequest = import('../src/engine/worker').WorkerRequest;
const { useGame, solvePath, contractGrid } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { useStats } = await import('../src/state/stats');
const { reportHint } = await import('../src/ui/report');
const practice = (await import('../src/content/practicePuzzles.json')).default as Record<string, { puzzle: string }[]>;

/** HoDoKu's Hard 1410; the full engine's path takes a WXYZ-Wing, HoDoKu's an XYZ-Wing (tests/ratePage.test.ts, UR3) */
const UR3 = '.8.5.6........817..3.9...8..71...2....9...5....3...84..6...5.1..926........3.4.9.';

const stillClock = () => vi.spyOn(performance, 'now').mockReturnValue(0);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useSettings.getState().set({ useUniqueness: true, hintTechniques: 'hodoku', practiceFastForward: true, dontCount: false });
});

/** the board the store shows, as the engine reads it */
const shown = (): Grid => contractGrid(useGame.getState().cells, useGame.getState().autoCandidates, useGame.getState().markContract);

function replayed(puzzle: string, steps: Step[], k: number): Grid {
  const g = parseGrid(puzzle)!;
  for (const step of steps.slice(0, k)) applyStep(g, step);
  return g;
}
const sameBoard = (a: Grid, b: Grid) => gridToString(a) === gridToString(b) && a.cands.every((m, i) => a.values[i] !== 0 || m === b.cands[i]);

describe('the orders', () => {
  it("HoDoKu's techniques first: the same techniques as the full engine's, HoDoKu's before sudokUI's own, each in the solver's order", () => {
    for (const [first, full] of [
      [HODOKU_FIRST_ORDER, SOLVE_ORDER],
      [HODOKU_FIRST_NO_UNIQUENESS_ORDER, NO_UNIQUENESS_ORDER]
    ]) {
      expect([...first].sort()).toEqual([...full].sort());
      const at = first.findIndex((t) => !HODOKU_TECHS.has(t));
      expect(first.slice(0, at).every((t) => HODOKU_TECHS.has(t))).toBe(true);
      expect(first.slice(at).every((t) => !HODOKU_TECHS.has(t))).toBe(true);
      for (const part of [first.slice(0, at), first.slice(at)]) expect(part).toEqual(full.filter((t) => part.includes(t)));
    }
  });

  it("counts AIC as HoDoKu's Nice Loop and the four forcing chains as its Forcing Chain; X-Cycles, which the solver tries before XY-Chain, stay sudokUI's in the order; WXYZ-Wing, 3D Medusa and Death Blossom are sudokUI's own", () => {
    for (const t of ['AIC', 'AIC_GROUPED', 'DIGIT_FORCING_CHAIN', 'NISHIO_FORCING_CHAIN', 'CELL_FORCING_CHAIN', 'UNIT_FORCING_CHAIN'] as Tech[]) {
      expect(sudokuiOwn(t), t).toBe(false);
      expect(HODOKU_TECHS.has(HODOKU_KIND[t]!), t).toBe(true);
    }
    // HoDoKu finds X-Cycles' loops as Nice Loops, but only after XY-Chain:
    // in the order they are sudokUI's; in Learn's labels, both engines'
    for (const t of ['X_CYCLES', 'GROUPED_X_CYCLES'] as Tech[]) {
      expect(sudokuiOwn(t), t).toBe(true);
      expect(enginesOf(t), t).toBe('both');
    }
    expect(enginesOf('DEATH_BLOSSOM')).toBe('off');
    expect(enginesOf('MEDUSA_3D')).toBe('own');
    expect(enginesOf('X_WING')).toBe('both');
    // HoDoKu's price for a kind: a Cell Forcing Chain is its Forcing Chain, 500, where sudokUI asks 550
    expect([hodokuPrice('CELL_FORCING_CHAIN'), TECHS.CELL_FORCING_CHAIN.score]).toEqual([500, 550]);
    expect(hodokuPrice('MEDUSA_3D')).toBeNull();
    for (const t of ['WXYZ_WING', 'MEDUSA_3D', 'DEATH_BLOSSOM', 'AIC_ALS', 'CHUTE_REMOTE_PAIR', 'FIREWORKS', 'EXOCET'] as Tech[]) expect(sudokuiOwn(t), t).toBe(true);
    // every technique HoDoKu's rating takes is one of sudokUI's, with its level and score
    for (const t of HODOKU_TECHS) expect(TECHS[t], t).toBeDefined();
  });

  it('by the settings: all of sudokUI\'s is the full engine\'s order, and a practice game takes it whatever the setting; each order is one array, which the path cache keys', () => {
    expect(stepsOrder('all', true)).toBe(hintOrder(true));
    expect(stepsOrder('all', false)).toBe(hintOrder(false));
    expect(stepsOrder('hodoku', true)).toBe(HODOKU_FIRST_ORDER);
    expect(stepsOrder('hodoku', false)).toBe(HODOKU_FIRST_NO_UNIQUENESS_ORDER);
    expect(stepsOrder('hodoku', true, true)).toBe(SOLVE_ORDER);
    expect(stepsOrder('hodoku', false, true)).toBe(NO_UNIQUENESS_ORDER);
  });
});

it('shows the HoDoKu price named by the tooltip in both Learn and Hint', async () => {
  const { LearnDialog } = await import('../src/ui/Learn');
  const { HintPanel } = await import('../src/ui/HintPanel');
  const learn = renderToStaticMarkup(createElement(LearnDialog, {
    target: { tab: 'techniques' }, onClose() {}, onPractice() {}, onExample() {}
  }));
  // A server render reads the store's initial snapshot.
  const initial = useGame.getInitialState();
  const previous = { hint: initial.hint, hintStage: initial.hintStage };
  try {
    for (const tech of ['CELL_FORCING_CHAIN', 'UNIT_FORCING_CHAIN', 'DEATH_BLOSSOM'] as const) {
      const price = tech === 'DEATH_BLOSSOM' ? TECHS[tech].score : 500;
      const card = learn.split(`id="learn-${tech}"`)[1].split('</summary>')[0];
      const system = tech === 'DEATH_BLOSSOM' ? 'sudokUI' : 'HoDoKu';
      expect(card).toContain(`>${system === 'HoDoKu' ? '+' : ''}${price}</span>`);
      expect(card.match(/class="learn-score" title="([^"]+)"/)?.[1]).toContain(system);
      const hint: Step = { tech, placements: [], eliminations: [], description: '' };
      Object.assign(initial, { hint, hintStage: 'tech' });
      const panel = renderToStaticMarkup(createElement(HintPanel, { onLearn() {} }));
      expect(panel).toContain(`· ${system} ${price}</span>`);
      expect(panel.match(/class="hint-score" title="([^"]+)"/)?.[1]).toContain(String(price));
    }
  } finally {
    Object.assign(initial, previous);
  }
});

describe('hints and Steps follow the setting', () => {
  it('the hint is the step of the chosen order, from the start to the end of a puzzle, and the rating never moves', () => {
    useSettings.getState().set({ dontCount: true });
    for (const techniques of ['hodoku', 'all'] as const) {
      useSettings.getState().set({ hintTechniques: techniques });
      useGame.getState().startGame(UR3, 1410, 'Hard');
      const order = stepsOrder(techniques, true);
      for (let i = 0; i < 120 && !useGame.getState().won; i++) {
        const expected = findNextStep(shown(), order);
        useGame.getState().requestHint();
        expect(useGame.getState().hint, `${techniques}, hint ${i}`).toEqual(expected);
        expect(useGame.getState().hintWith).toMatchObject({ techniques, source: 'hint' });
        useGame.getState().applyHint();
      }
      expect(useGame.getState().won).toBe(true);
      expect(useGame.getState().info).toMatchObject({ score: 1410, level: 'Hard' });
    }
    expect(hodokuFigure(UR3)).toEqual({ level: 'Hard', score: 1410 });
  });

  it("with HoDoKu's techniques first the path takes HoDoKu's XYZ-Wing where the full engine takes its own WXYZ-Wing", () => {
    const techs = (order: Tech[]) => solvePath(UR3, order).map((s) => s.tech);
    expect(techs(SOLVE_ORDER)).toContain('WXYZ_WING');
    expect(techs(HODOKU_FIRST_ORDER)).not.toContain('WXYZ_WING');
    expect(techs(HODOKU_FIRST_ORDER)).toContain('XYZ_WING');
  });

  it('a row of Steps sets the board to the path the dialog lists by the setting, and the hint there is that row', () => {
    useSettings.getState().set({ dontCount: true });
    for (const techniques of ['hodoku', 'all'] as const) {
      useSettings.getState().set({ hintTechniques: techniques });
      useGame.getState().startGame(UR3, 1410, 'Hard');
      const path = solvePath(UR3, stepsOrder(techniques, true));
      const k = path.findIndex((s) => s.tech === (techniques === 'hodoku' ? 'XYZ_WING' : 'WXYZ_WING'));
      expect(k).toBeGreaterThan(0);
      useGame.getState().jumpToStep(k);
      expect(sameBoard(shown(), replayed(UR3, path, k))).toBe(true);
      useGame.getState().requestHint();
      expect(useGame.getState().hint?.tech).toBe(path[k].tech);
    }
  });

  it("a practice game's hints take the full engine, so they reach the technique it practises", () => {
    useSettings.getState().set({ dontCount: true, hintTechniques: 'hodoku', practiceFastForward: true });
    // Death Blossom: sudokUI's own (HoDoKu has it, off by default)
    expect(sudokuiOwn('DEATH_BLOSSOM')).toBe(true);
    const puzzle = practice.DEATH_BLOSSOM[0].puzzle;
    useGame.getState().startGame(puzzle, 0, 'Unfair', 'DEATH_BLOSSOM');
    // fast-forwarded to where the practised technique applies
    useGame.getState().requestHint();
    expect(useGame.getState().info?.practiceTech).toBe('DEATH_BLOSSOM');
    expect(useGame.getState().hint?.tech).toBe('DEATH_BLOSSOM');
    // and a report of it says it came from a practice game's hint, the full engine's
    expect(useGame.getState().hintWith).toMatchObject({ techniques: 'hodoku', source: 'practice' });
  });
});

describe("the offer: sudokUI's own step beside a hint", () => {
  it('names the step the full engine takes here, one of its own, and Show it puts that step in the hint\'s place; the report says where it came from', () => {
    useSettings.getState().set({ dontCount: true, hintTechniques: 'hodoku' });
    useGame.getState().startGame(UR3, 1410, 'Hard');
    let offered: Step | null = null;
    for (let i = 0; i < 120 && !useGame.getState().won && !offered; i++) {
      const s = useGame.getState();
      s.requestHint();
      const { hint, hintAlso } = useGame.getState();
      const full = findNextStep(shown(), SOLVE_ORDER);
      if (full && sudokuiOwn(full.tech) && full.tech !== hint?.tech) {
        // the full engine takes one of its own here: offered, beside a HoDoKu hint
        expect(sudokuiOwn(hint!.tech)).toBe(false);
        expect(hintAlso).toEqual({ for: hint, step: full });
        offered = full;
      } else {
        expect(hintAlso === null || hintAlso.for !== hint, `hint ${i}: nothing offered where the engines agree`).toBe(true);
        useGame.getState().applyHint();
      }
    }
    expect(offered?.tech).toBe('WXYZ_WING');
    useGame.getState().revealHint();
    useGame.getState().showAlso();
    expect(useGame.getState().hint).toEqual(offered);
    expect(useGame.getState().hintStage).toBe('full');
    expect(useGame.getState().hintWith).toMatchObject({ techniques: 'hodoku', source: 'offer' });
    const g = useGame.getState();
    expect(reportHint(g.hint!, g.info!.solution, g.hintWith!)).toMatchObject({ tech: 'WXYZ_WING', techniques: 'hodoku', source: 'offer', agrees: true });
  });

  it('is never made with all of sudokUI\'s techniques, nor in practice', () => {
    useSettings.getState().set({ dontCount: true, hintTechniques: 'all' });
    useGame.getState().startGame(UR3, 1410, 'Hard');
    for (let i = 0; i < 120 && !useGame.getState().won; i++) {
      useGame.getState().requestHint();
      expect(useGame.getState().hintAlso).toBeNull();
      useGame.getState().applyHint();
    }
  });
});

/** a Worker that answers in-process as src/engine/worker.ts does (tests/noUniquenessWiring.test.ts) */
class StandInWorker {
  static sent: WorkerRequest[] = [];
  private listeners = new Map<string, Set<(e: { data: unknown }) => void>>();
  addEventListener(type: string, fn: (e: { data: unknown }) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: (e: { data: unknown }) => void) {
    this.listeners.get(type)?.delete(fn);
  }
  postMessage(req: WorkerRequest) {
    StandInWorker.sent.push(req);
    if (req.kind !== 'justify') return;
    serveJustify(req, (data) => queueMicrotask(() => this.listeners.get('message')?.forEach((fn) => fn({ data }))));
  }
  terminate() {}
}

describe('the full engine stays where it was', () => {
  it("a player's own WXYZ-Wing move is credited to the WXYZ-Wing with HoDoKu's techniques first, as with all of sudokUI's", async () => {
    stillClock();
    vi.stubGlobal('Worker', StandInWorker);
    useSettings.getState().set({ dontCount: true });
    const full = solvePath(UR3, SOLVE_ORDER);
    const k = full.findIndex((s) => s.tech === 'WXYZ_WING');
    const credited: Record<string, Partial<Record<Tech, number>>> = {};
    for (const techniques of ['hodoku', 'all'] as const) {
      // the board where the full engine takes its own technique, auto candidates on
      useSettings.getState().set({ hintTechniques: 'all' });
      useGame.getState().startGame(UR3, 1410, 'Hard');
      useGame.getState().jumpToStep(k);
      expect(sameBoard(shown(), replayed(UR3, full, k))).toBe(true);
      const { cell, digit } = full[k].eliminations[0];
      // the player strikes the candidate the WXYZ-Wing removes, by hand, under the setting
      useSettings.getState().set({ hintTechniques: techniques });
      StandInWorker.sent = [];
      useGame.getState().select([cell], false);
      useGame.getState().input(digit, 'corner');
      expect(useGame.getState().cells[cell].excluded & bit(digit)).not.toBe(0);
      await new Promise((r) => setTimeout(r, 0));
      // the request carries no hint setting: the worker credits by the full engine
      expect(StandInWorker.sent).toEqual([expect.objectContaining({ kind: 'justify', move: { cell, digit, placed: false } })]);
      expect(StandInWorker.sent[0]).not.toHaveProperty('techniques');
      credited[techniques] = { ...useStats.getState().game.unaided };
    }
    expect(credited.hodoku).toEqual(credited.all);
    expect(Object.keys(credited.hodoku)).toEqual(['WXYZ_WING']);
  });

  it("a player's own 3D Medusa move counts as the 3D Medusa with HoDoKu's techniques first (the owner's example)", async () => {
    stillClock();
    vi.stubGlobal('Worker', StandInWorker);
    useSettings.getState().set({ dontCount: true });
    // the first puzzle among the stored ones whose full path takes a 3D Medusa
    // that a stroke of its first removal is credited to
    const { justify } = await import('../src/engine/justify');
    let found: { puzzle: string; k: number; path: Step[] } | null = null;
    for (const list of Object.values(practice)) {
      for (const { puzzle } of list) {
        const path = solvePath(puzzle, SOLVE_ORDER);
        const k = path.findIndex((s) => s.tech === 'MEDUSA_3D');
        if (k < 0) continue;
        const g = replayed(puzzle, path, k);
        const { cell, digit } = path[k].eliminations[0];
        if (justify(g, { cell, digit, placed: false }, undefined, SOLVE_ORDER).tech === 'MEDUSA_3D') found = { puzzle, k, path };
        if (found) break;
      }
      if (found) break;
    }
    expect(found).not.toBeNull();
    const { puzzle, k, path } = found!;
    useSettings.getState().set({ hintTechniques: 'all' });
    useGame.getState().startGame(puzzle, 0, 'Unfair');
    useGame.getState().jumpToStep(k);
    expect(sameBoard(shown(), replayed(puzzle, path, k))).toBe(true);
    useSettings.getState().set({ hintTechniques: 'hodoku' });
    const { cell, digit } = path[k].eliminations[0];
    useGame.getState().select([cell], false);
    useGame.getState().input(digit, 'corner');
    await new Promise((r) => setTimeout(r, 0));
    expect(useStats.getState().game.unaided).toEqual({ MEDUSA_3D: 1 });
  });
});
