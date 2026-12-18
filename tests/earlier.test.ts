/**
 * Candidates a board no longer shows, and why (src/content/earlier.ts).
 *
 * From its digits alone the XY-Wing example's pivot r7c7 allows 7/8/9: a
 * W-Wing one step earlier in the solve path removed the 8, and nothing on
 * the example said so. tests/examples.test.ts holds
 * each example's `earlier` to its solve path; this holds what the Learn
 * pages and the diagrams make of it, and the line under a hint in the game
 * that needs a cell to hold only the digits it names there, where the
 * player's board shows the cell without a candidate its digits allow.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EXAMPLES } from '../src/content/examples';
import { earlierLine, piecesText, fold, earlierGroups, countOf, removalsOf, reliedOn, lacking, allowedBy, FEW } from '../src/content/earlier';
import type { Removal } from '../src/content/earlier';
import { learnText } from '../src/content/learnLocale';
import { buildLearnPages } from '../src/content/learnPages';
import { boardSvg } from '../src/content/boardSvg';
import type { Tech } from '../src/engine/ratings';
import type { Step } from '../src/engine/steps';
import { bit, gridFromValues, parseGrid, cellName } from '../src/engine/board';
import type { Grid } from '../src/engine/board';
import { findStep, findNextStep, ratePuzzle, applyStep } from '../src/engine/humanSolver';
import { solve } from '../src/engine/bruteForce';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';

const LT = { en: learnText('en'), nb: learnText('nb', nb), es: learnText('es', es) };

// the game's stores, which the hint panel reads, want a storage
const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame, encodePosition } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { useLocales } = await import('../src/content/i18n');
const { HintPanel } = await import('../src/ui/HintPanel');
useLocales.setState({ loaded: { nb: (await import('../src/content/locales/app.nb')).default, es: (await import('../src/content/locales/app.es')).default } });
const techs = Object.keys(EXAMPLES) as Tech[];
const removedCount = (tech: Tech) => (EXAMPLES[tech]!.earlier ?? []).reduce((n, e) => n + e.removed.length, 0);

describe("a worked example names the candidates earlier steps removed", () => {
  it('the XY-Wing: the 8 a W-Wing removed from its pivot r7c7, in English, Norwegian and Spanish', () => {
    const ex = EXAMPLES.XY_WING!;
    expect(ex.earlier).toEqual([{ step: 39, tech: 'W_WING', removed: [{ cell: 60, digit: 8 }] }]);
    const text = (lang: keyof typeof LT) => {
      const line = earlierLine(ex.earlier, LT[lang])!;
      expect(line.more, lang).toBe(0);
      expect(line.rest, lang).toEqual([]);
      return piecesText(line.line, LT[lang].techName);
    };
    expect(text('en')).toBe('Earlier steps already removed 8 from r7c7 (W-Wing).');
    expect(text('nb')).toBe('Tidligere steg har allerede fjernet 8 fra r7c7 (W-Wing).');
    expect(text('es')).toBe('Los pasos anteriores ya eliminaron el 8 de r7c7 (W-Wing).');
    // the technique is a piece of its own, which the pages link to its page
    expect(earlierLine(ex.earlier, LT.en)!.line).toEqual(['Earlier steps already removed 8 from r7c7 (', { tech: 'W_WING' }, ').']);
  });

  it('an example whose digits explain every candidate it shows says nothing', () => {
    for (const tech of ['NAKED_SINGLE', 'X_WING', 'SKYSCRAPER'] as Tech[]) {
      expect(EXAMPLES[tech]!.earlier, tech).toBeUndefined();
      expect(earlierLine(EXAMPLES[tech]!.earlier, LT.en), tech).toBeNull();
    }
    // most examples lack something, but not all
    const some = techs.filter((t) => EXAMPLES[t]!.earlier);
    expect(some.length).toBeGreaterThan(20);
    expect(some.length).toBeLessThan(techs.length);
  });

  it('names a few candidates, by technique in the order the path used them, and folds the rest away', () => {
    for (const tech of techs) {
      const ex = EXAMPLES[tech]!;
      if (!ex.earlier) continue;
      const groups = earlierGroups(ex.earlier);
      // every candidate once
      expect(groups.reduce((n, g) => n + countOf(g.removals), 0), tech).toBe(removedCount(tech));
      // a technique once, in the order the path first used it
      expect(groups.map((g) => g.tech), tech).toEqual([...new Set(ex.earlier.map((e) => e.tech))]);
      const { shown, rest, more } = fold(groups);
      const named = shown.reduce((n, g) => n + countOf(g.removals), 0);
      expect(named + more, tech).toBe(removedCount(tech));
      // at most a few, unless the first removal alone names more
      if (named > FEW) expect(shown.flatMap((g) => g.removals), tech).toHaveLength(1);
      // the line and the rest, in every language, as many pieces as techniques
      for (const lang of ['en', 'nb', 'es'] as const) {
        const line = earlierLine(ex.earlier, LT[lang])!;
        expect(line.more, `${tech} ${lang}`).toBe(more);
        expect(line.line.filter((p) => typeof p !== 'string'), `${tech} ${lang}`).toEqual(shown.map((g) => ({ tech: g.tech })));
        expect(line.rest.map((r) => r.filter((p) => typeof p !== 'string')), `${tech} ${lang}`).toEqual(rest.map((g) => [{ tech: g.tech }]));
        expect(piecesText(line.line, LT[lang].techName), `${tech} ${lang}`).toMatch(/^\S.*\.$/);
      }
    }
    // a long list: the Multi Colors example names its first Naked Pair removal and folds 27 more
    // (24 until rectangles with a missing candidate, 18 December 2026, added two steps before it)
    const multi = earlierLine(EXAMPLES.MULTI_COLORS!.earlier, LT.en)!;
    expect(piecesText(multi.line, LT.en.techName)).toBe('Earlier steps already removed 1 from r8c4 (Naked Pair).');
    expect(multi.more).toBe(27);
    expect(piecesText(multi.rest[1], LT.en.techName)).toBe('1 from r4c6, 2 from r9c4, 6 from r4c6 and r9c4 (Remote Pair)');
    // digits gone from the same cells go together
    expect(piecesText(earlierLine(EXAMPLES.HIDDEN_TRIPLE!.earlier, LT.en)!.line, LT.en.techName)).toBe(
      'Earlier steps already removed 2 and 4 from r7c9 and r8c9 (Naked Triple).'
    );
    expect(piecesText(earlierLine(EXAMPLES.HIDDEN_TRIPLE!.earlier, LT.es)!.line, LT.es.techName)).toBe(
      'Los pasos anteriores ya eliminaron los candidatos 2 y 4 de r7c9 y r8c9 (Trío desnudo).'
    );
  });

  it('groups candidates by digit, and digits gone from the same cells together', () => {
    const removals: Removal[] = removalsOf([
      { cell: 61, digit: 4 },
      { cell: 60, digit: 2 },
      { cell: 61, digit: 2 },
      { cell: 60, digit: 4 },
      { cell: 3, digit: 9 }
    ]);
    expect(removals).toEqual([
      { digits: [2, 4], cells: [60, 61] },
      { digits: [9], cells: [3] }
    ]);
    expect(countOf(removals)).toBe(5);
  });

  it('on the static pages: a line above the explanation, its techniques linked, the rest in a fold', () => {
    const pages = new Map(buildLearnPages().map((p) => [p.path, p.html]));
    const xy = pages.get('learn/xy-wing/index.html')!;
    const line = '<p class="earlier">Earlier steps already removed 8 from r7c7 (<a href="/learn/w-wing/">W-Wing</a>).</p>';
    expect(xy).toContain(line);
    // after the diagram, before the explanation
    expect(xy.indexOf(line)).toBeGreaterThan(xy.indexOf('</figure>'));
    expect(xy.indexOf(line)).toBeLessThan(xy.indexOf('<p>XY-Wing: pivot r7c7'));
    expect(xy).not.toContain('<details class="earlier">');
    expect(pages.get('nb/learn/xy-wing/index.html')).toContain(
      '<p class="earlier">Tidligere steg har allerede fjernet 8 fra r7c7 (<a href="/nb/learn/w-wing/">W-Wing</a>).</p>'
    );
    expect(pages.get('es/learn/xy-wing/index.html')).toContain(
      '<p class="earlier">Los pasos anteriores ya eliminaron el 8 de r7c7 (<a href="/es/learn/w-wing/">W-Wing</a>).</p>'
    );
    // none where nothing is lacking
    for (const lang of ['', 'nb/', 'es/']) expect(pages.get(`${lang}learn/x-wing/index.html`), lang).not.toContain('class="earlier"');
    // the fold
    const multi = pages.get('learn/multi-colors/index.html')!;
    expect(multi).toContain('<details class="earlier"><summary>and 27 more</summary><ul><li>');
    expect(pages.get('nb/learn/multi-colors/index.html')).toContain('<summary>og 27 til</summary>');
    expect(pages.get('es/learn/multi-colors/index.html')).toContain('<summary>y 27 más</summary>');
  });

  it('on the diagram: each such candidate faint and struck through in its own spot, and nothing else', () => {
    for (const tech of techs) {
      const ex = EXAMPLES[tech]!;
      const svg = boardSvg(ex, tech);
      expect((svg.match(/class="gh"/g) ?? []).length, tech).toBe(removedCount(tech));
      expect((svg.match(/<rect class="gs" /g) ?? []).length, tech).toBe(removedCount(tech));
      for (const { cell, digit } of (ex.earlier ?? []).flatMap((e) => e.removed)) {
        // never a candidate the position shows
        expect(ex.cands[cell] & (1 << (digit - 1)), `${tech} ${cell}:${digit}`).toBe(0);
        const x = (24 + (cell % 9) * 60 + (0.22 + ((digit - 1) % 3) * 0.28) * 60).toFixed(1);
        const y = (24 + Math.floor(cell / 9) * 60 + (0.23 + Math.floor((digit - 1) / 3) * 0.28) * 60 + 4.4).toFixed(1);
        expect(svg, `${tech} ${cell}:${digit}`).toContain(`<text x="${x}" y="${y}" class="gh" font-size="13" fill="#aab0bd">${digit}</text>`);
      }
    }
    // a picture of a player's board never draws one: it has no earlier steps
    const { earlier: _, ...plain } = EXAMPLES.XY_WING!;
    expect(boardSvg(plain, 'XY_WING')).not.toContain('class="gh"');
  });
});

describe('a hint says when it relies on candidates already removed from the board', () => {
  // the XY-Wing example's digits, with only the 8 of r7c7 struck
  const VALUES = '561789432237415000984263517792531648345678291816942375150300004403800150600154003';
  const PUZZLE = EXAMPLES.XY_WING!.puzzle;
  const cellsOf = (excluded: (cell: number) => number, values: string = VALUES, puzzle = PUZZLE) =>
    Array.from({ length: 81 }, (_, i) => {
      const value = Number(values[i]);
      return { given: puzzle[i] >= '1' && puzzle[i] <= '9', value, corner: 0, center: 0, excluded: value ? 0 : excluded(i), colors: [] };
    });
  const struck = cellsOf((i) => (i === 60 ? bit(8) : 0));
  const full = cellsOf(() => 0);
  /** a position on the board as the game holds it: its digits, and each empty cell's other candidates struck */
  const boardOf = (puzzle: string, values: ArrayLike<number>, cands: ArrayLike<number>) =>
    cellsOf((i) => 0x1ff & ~cands[i], Array.from(values).join(''), puzzle);
  /** a puzzle's solve path played to a step, each step before it struck or placed as Apply does: the position and the step */
  const ratings = new Map<string, ReturnType<typeof ratePuzzle>>();
  function replay(puzzle: string, at: number): { g: Grid; step: Step } {
    if (!ratings.has(puzzle)) ratings.set(puzzle, ratePuzzle(puzzle));
    const steps = ratings.get(puzzle)!.steps;
    const g = parseGrid(puzzle)!;
    for (let i = 0; i < at; i++) applyStep(g, steps[i]);
    return { g, step: steps[at] };
  }
  /** the empty cells a step names in its pattern, the cells it acts through and its fins */
  const patternCells = (step: Step, values: ArrayLike<number>) =>
    [...new Set([...(step.primary ?? []), ...(step.secondary ?? []), ...(step.fins ?? [])].map((cd) => cd.cell))].filter((c) => !values[c]);
  const named = (cds: { cell: number; digit: number }[]) => cds.map((cd) => `${cd.digit} from ${cellName(cd.cell)}`);
  afterEach(() => useSettings.getState().set({ lang: 'en' }));

  /** the hint panel showing a step in full on a board, in a language: the line under the hint, or null */
  function lineOf(cells: ReturnType<typeof cellsOf>, hint: Step, lang: 'en' | 'nb' | 'es', puzzle = PUZZLE, openedWith: ReturnType<typeof cellsOf> | null = cells): string | null {
    useGame.setState({
      cells,
      autoCandidates: true,
      hint,
      // found on this board (requestHint)
      hintWith: null,
      hintStage: 'full',
      walkIndex: 0,
      paused: false,
      won: false,
      chain: null,
      // opened as a position link or a Learn example is (GameInfo.opening),
      // with these strikes unless a test says otherwise; null: the player's own game
      info: { puzzle, score: 1000, level: 'hard', ...(openedWith ? { opening: encodePosition(openedWith, true) } : {}) } as any
    });
    return panelLine(lang);
  }

  /** the line under the hint the game shows, in a language, or null */
  function panelLine(lang: 'en' | 'nb' | 'es'): string | null {
    useSettings.getState().set({ lang });
    // a server render reads the stores' initial state: give them the one set here
    for (const store of [useGame, useSettings, useLocales] as { getInitialState(): unknown; getState(): unknown }[]) {
      Object.assign(store.getInitialState() as Record<string, unknown>, store.getState());
    }
    const html = renderToStaticMarkup(React.createElement(HintPanel, { onLearn: () => {} }));
    expect(html, lang).toContain('class="hint-panel"');
    return /<p class="hint-relies">([^<]*)<\/p>/.exec(html)?.[1] ?? null;
  }

  it('the XY-Wing on pivot r7c7 relies on the 8 struck there, in English, Norwegian and Spanish', () => {
    const g = gridFromValues(Array.from(VALUES, Number));
    g.cands[60] &= ~bit(8);
    const wing = findStep('XY_WING', g)!;
    expect(wing.description).toBe(EXAMPLES.XY_WING!.step.description);
    expect(reliedOn(wing, g.values, g.cands)).toEqual([{ cell: 60, digit: 8 }]);
    expect(lineOf(struck, wing, 'en')).toBe('This step relies on candidates already removed from your board: 8 from r7c7.');
    expect(lineOf(struck, wing, 'nb')).toBe('Dette steget bygger på kandidater som allerede er fjernet fra brettet ditt: 8 fra r7c7.');
    expect(lineOf(struck, wing, 'es')).toBe('Este paso se apoya en candidatos ya eliminados de tu tablero: el 8 de r7c7.');
    // the Learn example opened on the board (every earlier step's strikes):
    // still only the pivot's 8, the one cell of its pattern that lacks one
    const example = cellsOf((i) => 0x1ff & ~EXAMPLES.XY_WING!.cands[i]);
    expect(lineOf(example, EXAMPLES.XY_WING!.step, 'en')).toBe('This step relies on candidates already removed from your board: 8 from r7c7.');
  });

  it("never in the player's own game: only removals the game opened with are named", () => {
    const g = gridFromValues(Array.from(VALUES, Number));
    g.cands[60] &= ~bit(8);
    const wing = findStep('XY_WING', g)!;
    // the same board, struck by the player in a game with no opening: nothing
    expect(lineOf(struck, wing, 'en', PUZZLE, null)).toBeNull();
    // opened with every candidate, the 8 struck after: the player's own, nothing
    expect(lineOf(struck, wing, 'en', PUZZLE, full)).toBeNull();
    // opened with the 8 already struck (a shared position, a Learn example): named
    expect(lineOf(struck, wing, 'en', PUZZLE, struck)).toBe('This step relies on candidates already removed from your board: 8 from r7c7.');
  });

  it('none on a board with every candidate its digits allow', () => {
    const g = gridFromValues(Array.from(VALUES, Number));
    const next = findNextStep(g)!;
    expect(next).not.toBeNull();
    expect(reliedOn(next, g.values, g.cands)).toEqual([]);
    expect(lineOf(full, next, 'en')).toBeNull();
    // nor for the wing itself: the board shows the 8 it would rely on
    expect(lineOf(full, EXAMPLES.XY_WING!.step, 'en')).toBeNull();
  });

  it('none for a step that uses one digit of a cell: a fish, a Pattern Overlay, a Hidden Single, Pointing, a 2-String Kite', () => {
    // the Learn examples opened on the board: their corners lack
    // candidates their digits allow, which the fish on 8, the overlay on 9
    // and the jellyfish on 6 have no use for
    const examples: [Tech, string[]][] = [
      ['FINNED_X_WING', ['3 from r4c3', '1 from r8c3']],
      ['PATTERN_OVERLAY', ['1 from r9c1']],
      ['SASHIMI_JELLYFISH', ['1 from r3c1', '5 from r4c2', '5 from r7c2']]
    ];
    for (const [tech, lacks] of examples) {
      const ex = EXAMPLES[tech]!;
      const values = Array.from(ex.values, Number);
      expect(named(lacking(values, ex.cands, patternCells(ex.step, values))), tech).toEqual(lacks);
      expect(reliedOn(ex.step, values, ex.cands), tech).toEqual([]);
      expect(lineOf(boardOf(ex.puzzle, values, ex.cands), ex.step, 'en', ex.puzzle), tech).toBeNull();
    }
    // in play, every step before applied as Apply does
    const played: [Tech, number, string, string[]][] = [
      ['UNIQUENESS_3', 34, 'Hidden Single: 2 fits only in r2c6 within column 6.', ['3 from r2c6']],
      ['SIMPLE_COLORS', 19, 'Locked Candidates (Pointing): in box 7, every 9 lies in row 7', ['7 from r7c3']],
      ['SIMPLE_COLORS', 27, '2-String Kite on 4: r4c2 and r4c8', ['7 from r4c8']]
    ];
    for (const [tech, at, says, lacks] of played) {
      const puzzle = EXAMPLES[tech]!.puzzle;
      const { g, step } = replay(puzzle, at);
      expect(step.description.startsWith(says), step.description).toBe(true);
      expect(named(lacking(g.values, g.cands, patternCells(step, g.values))), says).toEqual(lacks);
      expect(reliedOn(step, g.values, g.cands), says).toEqual([]);
      expect(lineOf(boardOf(puzzle, g.values, g.cands), step, 'en', puzzle), says).toBeNull();
    }
  });

  it('none for a step that uses a cell for where its digits go: a hidden triple, Fireworks', () => {
    // r8c9 shows only 5 and 9 of the triple's digits; with 2 or 4 back the
    // triple would hold, and remove them
    for (const [tech, lacks] of [
      ['HIDDEN_TRIPLE', ['2 from r8c9', '4 from r8c9']],
      ['FIREWORKS', ['3 from r2c6', '5 from r8c3', '6 from r8c3', '5 from r8c6', '6 from r8c6']]
    ] as [Tech, string[]][]) {
      const ex = EXAMPLES[tech]!;
      const values = Array.from(ex.values, Number);
      expect(named(lacking(values, ex.cands, patternCells(ex.step, values))), tech).toEqual(lacks);
      expect(reliedOn(ex.step, values, ex.cands), tech).toEqual([]);
    }
  });

  it('names what the cells a step needs whole lack, and no digit the step holds elsewhere', () => {
    // every Learn example opened on the board that has a line: a wing's
    // pivot, a unique rectangle's floor, a chain's bivalue cell (r1c6: 4
    // or 3), an almost locked set's cell
    const lines: Partial<Record<Tech, string[]>> = {};
    for (const tech of techs) {
      const ex = EXAMPLES[tech]!;
      const cds = reliedOn(ex.step, Array.from(ex.values, Number), ex.cands);
      if (cds.length) lines[tech] = named(cds);
    }
    expect(lines).toEqual({
      XY_WING: ['8 from r7c7'],
      UNIQUENESS_3: ['3 from r3c4', '3 from r3c5'],
      XY_CHAIN: ['7 from r1c6'],
      ALS_XZ: ['7 from r2c4']
      // and the AIC with ALS's 3 from r7c8, until its example changed (18 December 2026)
    });
    // set A of the ALS-XZ, r2c3 and r2c4, holds 3, 6 and 9: r2c4 lacks
    // the 3 too, but with it back A would still be 2 cells with 3 digits
    const als = EXAMPLES.ALS_XZ!;
    expect(named(lacking(Array.from(als.values, Number), als.cands, [12]))).toContain('3 from r2c4');
    expect(als.step.sets![0]).toMatchObject({ cells: [11, 12], digits: [3, 6, 9] });
  });

  it('a strong link inside a cell needs the cell to hold its two digits only; a weak one does not', () => {
    // r7c7 shows 7 and 9 with its 8 struck: a chain that leaves 7 for 9
    // inside it needs no more than that the two cannot both be true
    const g = gridFromValues(Array.from(VALUES, Number));
    g.cands[60] &= ~bit(8);
    const chain = (strong: boolean): Step => ({
      tech: 'AIC',
      truth: 'derived',
      placements: [],
      eliminations: [],
      primary: [{ cell: 60, digit: 7 }, { cell: 60, digit: 9 }],
      links: [{ from: [{ cell: 60, digit: 7 }], to: [{ cell: 60, digit: 9 }], strong }],
      description: ''
    });
    expect(reliedOn(chain(false), g.values, g.cands)).toEqual([]);
    expect(reliedOn(chain(true), g.values, g.cands)).toEqual([{ cell: 60, digit: 8 }]);
  });

  it("names a step's cells only, a few candidates, and counts the rest", () => {
    const wing = EXAMPLES.XY_WING!.step;
    // struck outside the pattern (r7c8, where the wing removes a 6): nothing to say
    expect(lineOf(cellsOf((i) => (i === 61 ? bit(2) : 0)), wing, 'en')).toBeNull();
    // a Unique Rectangle Type 1 in play, three of its corners holding only
    // 1 and 4: the 3 gone from r8c2 named, the 5 gone from all three
    // counted
    const puzzle = EXAMPLES.AVOIDABLE_RECTANGLE_2!.puzzle;
    const { g, step } = replay(puzzle, 37);
    expect(step.description.startsWith('Unique Rectangle Type 1: r8c2, r8c9, r9c2, r9c9')).toBe(true);
    expect(named(reliedOn(step, g.values, g.cands))).toEqual(['3 from r8c2', '5 from r8c2', '5 from r8c9', '5 from r9c9']);
    const board = boardOf(puzzle, g.values, g.cands);
    expect(lineOf(board, step, 'en', puzzle)).toBe('This step relies on candidates already removed from your board: 3 from r8c2, and 3 more.');
    expect(lineOf(board, step, 'nb', puzzle)).toBe('Dette steget bygger på kandidater som allerede er fjernet fra brettet ditt: 3 fra r8c2, og 3 til.');
    expect(lineOf(board, step, 'es', puzzle)).toBe('Este paso se apoya en candidatos ya eliminados de tu tablero: el 3 de r8c2 y 3 más.');
    // with r8c2 showing a 3 (no longer the step's whole), the 5 gone from
    // the other two corners is named once
    const back = boardOf(puzzle, g.values, Array.from(g.cands, (c, i) => (i === 64 ? c | bit(3) : c)));
    expect(lineOf(back, step, 'en', puzzle)).toBe('This step relies on candidates already removed from your board: 5 from r8c9 and r9c9.');
  });

  it("Check's proof: read on the candidates it was found among, not the player's older strikes", () => {
    // the XY-Wing as the last step of a proof (gameStore.ts, showProof),
    // found from the digits alone and the steps played to it; the player
    // had struck r7c7's 8 before Check ran
    const solution = solve(parseGrid(PUZZLE)!)!.values.join('');
    const wWing = replay(PUZZLE, 39).step;
    expect(wWing.tech).toBe('W_WING');
    expect(wWing.eliminations).toContainEqual({ cell: 60, digit: 8 });
    const show = (steps: Step[]) => {
      useGame.setState({
        cells: struck,
        autoCandidates: true,
        hint: null,
        hintWith: null,
        paused: false,
        won: false,
        chain: null,
        info: { puzzle: PUZZLE, solution, score: 1000, level: 'hard' } as any,
        proofs: [{ cell: 0, wrong: 0, right: 0, conflict: null, tech: 'XY_WING', steps, places: false, trail: false, useUniqueness: true }]
      });
      useGame.getState().showProof(0);
      expect(useGame.getState().hint).toBe(steps[steps.length - 1]);
      return useGame.getState().hintWith!.cands!;
    };
    // found with r7c7's 8 there: the step names 7 and 9 of 7, 8 and 9, so
    // it does not need the cell whole, and the player's strike is not its
    const alone = show([EXAMPLES.XY_WING!.step]);
    expect(alone).toEqual(allowedBy(Array.from(VALUES, Number)));
    expect(panelLine('en')).toBeNull();
    // the W-Wing played first removed the 8: the step relies on that
    const after = show([wWing, EXAMPLES.XY_WING!.step]);
    expect(after[60]).toBe(bit(7) | bit(9));
    // the proof's own W-Wing removed it, in the player's own game: the proof
    // shows that step, and the line names only what the game opened without
    expect(panelLine('en')).toBeNull();
  });
});
