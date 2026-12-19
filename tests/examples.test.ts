/**
 * The worked examples shown in the guide are stored data, so they are held
 * to the engine: every stored position and step must be exactly what the
 * solver produces from the example's puzzle today. If a finder or one of
 * its descriptions changes, this fails until the examples are re-derived:
 *
 *   npx vite-node scripts/hunt-examples.ts refresh
 *
 * The guide and the static pages explain an example in the reader's
 * language by having the engine find the step again at the stored
 * position, so that must give the stored step, in every language the same
 * step, only in other words.
 */
import { describe, it, expect } from 'vitest';
import { Grid, parseGrid, gridFromValues, bit, cellNames } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { ratePuzzle, applyStep, findStep } from '../src/engine/humanSolver';
import { TECHS, Tech } from '../src/engine/ratings';
import type { Step } from '../src/engine/steps';
import { isParity, isTie } from '../src/engine/steps';
import { setEngineText, engineLang, unitName } from '../src/engine/text';
import { cleanTechniques } from '../src/engine/generator';
import { EXAMPLES } from '../src/content/examples';
import { boardSvg } from '../src/content/boardSvg';
import { frameMarks } from '../src/content/hintMarks';
import { deriveTruth } from '../src/engine/truth';
import { techSlug } from '../src/content/slugs';
import { buildLearnAssets } from '../src/content/learnPages';
import { exampleGrid, exampleStep } from '../src/content/learnLocale';
import engineNb from '../src/content/locales/engine.nb';
import engineEs from '../src/content/locales/engine.es';

const techs = Object.keys(EXAMPLES) as Tech[];

/** a step as stored: plain data */
const plain = (step: Step | null) => JSON.parse(JSON.stringify(step));
/** what a step does and draws, without its words (description, legend labels, the walk's sentences and its conclusion's lead) */
const deeds = (step: Step | null) =>
  JSON.parse(JSON.stringify(step, (key, value) => (['description', 'labels', 'text', 'lead'].includes(key) ? undefined : value)));

describe('worked examples', () => {
  it('cover most of the catalogue', () => {
    // rare patterns may never turn up in a hunt; the common ones must
    expect(techs.length).toBeGreaterThanOrEqual(40);
    for (const must of ['NAKED_SINGLE', 'HIDDEN_SINGLE', 'NAKED_PAIR', 'X_WING', 'XY_WING', 'SKYSCRAPER', 'MEDUSA_3D', 'UNIQUENESS_4', 'TURBOT_FISH'] as Tech[]) {
      expect(techs, must).toContain(must);
    }
  });

  for (const tech of techs) {
    it(`${tech}: is what the engine does with this puzzle`, { timeout: 120_000 }, () => {
      const ex = EXAMPLES[tech]!;
      expect(ex.puzzle).toMatch(/^[0-9.]{81}$/);
      if (ex.credit !== undefined) expect(ex.credit.trim()).not.toBe('');
      const rating = ratePuzzle(ex.puzzle)!;
      expect(rating, 'puzzle must be valid').not.toBeNull();
      expect(rating.solvable, 'solved by techniques alone').toBe(true);

      // the stored step is the solver's own step at that index...
      expect(rating.steps[ex.stepIndex].tech).toBe(tech);
      expect(rating.steps.findIndex((s) => s.tech === tech), 'its first occurrence').toBe(ex.stepIndex);
      expect(JSON.parse(JSON.stringify(rating.steps[ex.stepIndex]))).toEqual(ex.step);
      // ...reached without anything harder before it (singles are the
      // floor of every puzzle, so their order among themselves is free),
      // unless it says so: the rarest techniques have no clean position
      if (TECHS[tech].category !== 'Singles') {
        if (ex.afterHarder) expect(cleanTechniques(rating), 'honest about harder steps').not.toContain(tech);
        else expect(cleanTechniques(rating)).toContain(tech);
      }

      // the stored position is the solver's position just before that step
      // (and the step that first removed each candidate, on the way)
      const g = parseGrid(ex.puzzle) as Grid;
      const remover = new Map<string, number>();
      for (let i = 0; i < ex.stepIndex; i++) {
        for (const { cell, digit } of rating.steps[i].eliminations) {
          if (!g.values[cell] && g.cands[cell] & bit(digit) && !remover.has(`${cell}:${digit}`)) remover.set(`${cell}:${digit}`, i);
        }
        applyStep(g, rating.steps[i]);
      }
      expect(Array.from(g.values).join('')).toBe(ex.values);
      expect(Array.from(g.cands).map((c, i) => (g.values[i] ? 0 : c))).toEqual(ex.cands);

      // every candidate the digits allow that the position lacks is named
      // with the earlier step that removed it, and nothing else is
      // (src/content/earlier.ts; the Learn pages name them above the
      // explanation and strike them through on the board)
      const free = gridFromValues(Array.from(ex.values, Number));
      const lacks: string[] = [];
      for (let cell = 0; cell < 81; cell++) {
        if (ex.values[cell] !== '0') continue;
        for (let digit = 1; digit <= 9; digit++) {
          if (!(free.cands[cell] & bit(digit)) || ex.cands[cell] & bit(digit)) continue;
          const step = remover.get(`${cell}:${digit}`);
          expect(step, `${tech}: a step removed ${digit} from ${cellNames([cell])}`).toBeDefined();
          lacks.push(`${step} ${rating.steps[step!].tech} ${cell}:${digit}`);
        }
      }
      const earlier = ex.earlier ?? [];
      if (!lacks.length) expect(ex.earlier, `${tech}: no earlier steps when nothing is lacking`).toBeUndefined();
      expect(earlier.map((e) => e.step), `${tech}: one entry per step, in path order`).toEqual([...new Set(earlier.map((e) => e.step))].sort((a, b) => a - b));
      for (const e of earlier) {
        expect(e.step).toBeLessThan(ex.stepIndex);
        expect(e.tech).toBe(rating.steps[e.step].tech);
        expect(e.removed.length).toBeGreaterThan(0);
      }
      expect(earlier.flatMap((e) => e.removed.map((cd) => `${e.step} ${e.tech} ${cd.cell}:${cd.digit}`)).sort(), tech).toEqual(lacks.sort());

      // and the step is sound against the true solution
      const solution = solve(parseGrid(ex.puzzle) as Grid)!;
      for (const { cell, digit } of ex.step.placements) expect(solution.values[cell]).toBe(digit);
      for (const { cell, digit } of ex.step.eliminations) expect(solution.values[cell]).not.toBe(digit);

      // everything the diagram highlights is really on the board
      const marked = [
        ...(ex.step.primary ?? []),
        ...(ex.step.secondary ?? []),
        ...(ex.step.fins ?? []),
        ...ex.step.eliminations,
        ...ex.step.placements,
        ...(ex.step.links ?? []).flatMap((l) => [...l.from, ...l.to])
      ];
      for (const { cell, digit } of marked) {
        if (ex.values[cell] !== '0') {
          // a solved cell may be part of a drawing (the digits that force a
          // single, the solved corners of an avoidable rectangle), shown by
          // its own digit and nothing else
          expect(ex.values[cell], `${TECHS[tech].name}: a solved cell is marked with its own digit`).toBe(String(digit));
          continue;
        }
        expect((ex.cands[cell] & bit(digit)) !== 0, `${TECHS[tech].name}: marked candidate exists`).toBe(true);
      }
      // and every band is a real house
      for (const band of ex.step.units ?? []) {
        expect(band.unit).toBeGreaterThanOrEqual(0);
        expect(band.unit).toBeLessThan(27);
      }
    });

    it(`${tech}: is found again at its stored position, the same step in every language`, () => {
      const ex = EXAMPLES[tech]!;
      // English: at the stored position (the test above holds it to the
      // solver's), the technique's finder takes exactly the stored step
      expect(engineLang()).toBe('en');
      expect(plain(findStep(tech, exampleGrid(ex)))).toEqual(ex.step);
      expect(exampleStep(tech, ex)).toBe(ex.step);
      // another language: the finder takes the same step, only its words differ
      for (const [lang, table] of [
        ['nb', engineNb],
        ['es', engineEs]
      ] as const) {
        setEngineText(lang, table);
        try {
          const step = findStep(tech, exampleGrid(ex));
          expect(step, `${lang}: found`).not.toBeNull();
          expect(deeds(step), lang).toEqual(deeds(ex.step));
          expect(deeds(exampleStep(tech, ex)), lang).toEqual(deeds(ex.step));
        } finally {
          setEngineText('en', null);
        }
      }
    });
  }

  it('draw as well-formed SVG, one marker per highlighted candidate', () => {
    for (const tech of techs) {
      const ex = EXAMPLES[tech]!;
      const whole = boardSvg(ex, `${TECHS[tech].name} example`);
      expect(whole.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
      // the digits cut out of the arrows, drawn again in the mask: once, when there are lines
      const mask = whole.match(/<mask [\s\S]*?<\/mask>/)?.[0] ?? '';
      const svg = whole.replace(/<mask [\s\S]*?<\/mask>/, '');
      const lines = (svg.match(/<path d="[^"]+" fill="none"/g) ?? []).length;
      expect((whole.match(/<mask /g) ?? []).length, tech).toBe(lines ? 1 : 0);
      // and every head painted back, white, after the digits, so no head is cut
      const heads = [...svg.matchAll(/<polygon points="([^"]+)" fill="#151a24"\/>/g)].map((m) => m[1]);
      const back = [...mask.matchAll(/<polygon points="([^"]+)" fill="#ffffff"/g)].map((m) => m[1]);
      expect(back, tech).toEqual(heads);
      if (heads.length) expect(mask.indexOf('<polygon'), tech).toBeGreaterThan(mask.indexOf('</g>'));
      expect(svg.trim().endsWith('</svg>')).toBe(true);
      expect(svg).not.toMatch(/NaN|undefined/);
      // one mark per highlighted candidate of an empty cell (a solved cell
      // shows its colour on the digit; docs/hint-drawing.md G1-G5): a disc
      // for a role, a disc and an outer ring for a placement, a tinted ring
      // for a removal (a chain node's removal fills its ring with the colour
      // it carried), and a bar over each removed digit; a colouring's every
      // coloured candidate, a disc in its shade or a true disc, or the
      // removal its colour is proven to be, and the ends of its weak ties
      const key = (cd: { cell: number; digit: number }) => `${cd.cell}:${cd.digit}`;
      const empty = (cd: { cell: number }) => ex.values[cd.cell] === '0';
      const parity = isParity(ex.step);
      // the links the full view draws: a colouring's weak ties, not its ties
      const links = (ex.step.links ?? []).filter((l) => !parity || !isTie(l));
      const marked = new Set(
        [
          ...(ex.step.primary ?? []),
          ...(ex.step.secondary ?? []),
          ...(ex.step.fins ?? []),
          ...(ex.step.colouring?.clusters ?? []).flatMap((cl) => [...cl.dark, ...cl.light]),
          ...ex.step.eliminations,
          ...ex.step.placements,
          ...links.flatMap((l) => [...l.from, ...l.to])
        ]
          .filter(empty)
          .map(key)
      );
      const removed = new Set(ex.step.eliminations.filter(empty).map(key));
      const placed = new Set(ex.step.placements.filter(empty).map(key));
      const named = new Set([...(ex.step.primary ?? []), ...(ex.step.secondary ?? []), ...(ex.step.fins ?? [])].map(key));
      // a removal keeps a named colour inside its ring, one filled ring, on
      // a chain node (Nishio's assumption)
      const nodes = new Set((ex.step.links ?? []).flatMap((l) => [...l.from, ...l.to]).map(key));
      const circlesOf = (k: string) => (removed.has(k) ? (named.has(k) && nodes.has(k) ? 1 : 2) : placed.has(k) ? 2 : 1);
      // a "one of these" square is a rounded square, not a circle; a group's
      // members on its bar keep a keyline, a circle round a ring or a disc and
      // a rounded square round a square (docs/hint-drawing-sets.md, decisions 1 and 2)
      const full = frameMarks(ex.step, null, (c) => ex.values[c] !== '0');
      const kindOf = (k: string) => full.cands.get(Number(k.split(':')[0]))?.get(Number(k.split(':')[1]));
      const squares = [...marked].filter((k) => kindOf(k) === 'oneOf');
      const groups = full.sets.filter((x) => x.style !== 'als');
      const onBar = new Set(groups.flatMap(({ set }) => ex.step.sets![set].members.map(key)));
      expect((svg.match(/<rect class="sq" /g) ?? []).length, tech).toBe(squares.length);
      expect((svg.match(/<rect class="kl" /g) ?? []).length, tech).toBe(squares.filter((k) => onBar.has(k)).length);
      expect((svg.match(/<circle class="kl" /g) ?? []).length, tech).toBe([...onBar].filter((k) => kindOf(k) !== 'oneOf').length);
      // one bar per group the full view draws
      expect((svg.match(/<line class="gb" /g) ?? []).length, tech).toBe(groups.length);
      // an almost locked set: a tile in each of its cells, filled and
      // outlined, a cell in two sets the smaller's tile and the other's
      // outline dashed; a tab with its keyline and its letter on each
      // (docs/hint-drawing-sets.md, decisions 5-7); its members drawn as
      // their digits alone, bold in the ring's ink
      const lettered = full.sets.filter((x) => x.style === 'als').map(({ set }) => ex.step.sets![set]);
      const tiles = lettered.flatMap((set) => set.cells);
      expect((svg.match(/<rect class="to" /g) ?? []).length, tech).toBe(tiles.length);
      expect((svg.match(/<rect class="tl" /g) ?? []).length, tech).toBe(new Set(tiles).size);
      expect((svg.match(/<rect class="tb" /g) ?? []).length, tech).toBe(tiles.length);
      expect((svg.match(/<rect class="tk" /g) ?? []).length, tech).toBe(tiles.length);
      expect([...svg.matchAll(/<text [^>]*class="tab">([A-D])<\/text>/g)].map((m) => m[1]).sort(), tech).toEqual(lettered.flatMap((set) => set.cells.map(() => set.letter!)).sort());
      // each tile inside its cell on the diagram's board too, 6 units of a 100-unit cell off its edges, 3 clear of a box line
      for (const t of svg.matchAll(/<rect class="tl" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)) {
        const [x, y, w, h] = t.slice(1).map(Number);
        const [col, row] = [Math.floor((x - 24) / 60), Math.floor((y - 24) / 60)];
        const margin = Math.min(x - (24 + col * 60), y - (24 + row * 60), 24 + (col + 1) * 60 - (x + w), 24 + (row + 1) * 60 - (y + h));
        expect(margin, `${tech}: a tile`).toBeGreaterThanOrEqual(0.06 * 60 - 0.05);
      }
      const members = [...full.cands].flatMap(([cell, m]) => [...m].filter(([, k]) => k === 'member').map(([digit]) => ({ cell, digit })));
      for (const { cell, digit } of members) {
        const x = (24 + (cell % 9) * 60 + (0.22 + ((digit - 1) % 3) * 0.28) * 60).toFixed(1);
        const y = (24 + Math.floor(cell / 9) * 60 + (0.23 + Math.floor((digit - 1) / 3) * 0.28) * 60 + 4.4).toFixed(1);
        expect(svg, `${tech}: the member ${digit} of cell ${cell}`).toContain(`<text x="${x}" y="${y}" class="rm">${digit}</text>`);
      }
      // the arrows: none for a link whose ends share a cell and differ in
      // digit (a switch inside a cell, or a set's change of digit: its
      // marks say it), but a colouring's weak tie there is corner brackets;
      // and a dot beside the first node of each branch that infers
      // something (a cluster of ties has no reading order, a weak tie no
      // direction, and a set's lock draws nothing, so a Death Blossom's
      // branches, a weak tie and a petal's lock, have no dot; a chain goes on
      // through a node it reached, or through another digit of a set it
      // reached)
      const share = (a: { cell: number }[], b: { cell: number }[]) => a.some((x) => b.some((y) => y.cell === x.cell));
      const digits = (node: { digit: number }[]) => [...new Set(node.map((cd) => cd.digit))].sort().join(',');
      const silent = (l: (typeof links)[number]) => !parity && ((share(l.from, l.to) && digits(l.from) !== digits(l.to)) || (l.fromSet !== undefined && l.fromSet === l.toSet));
      const drawn = links.filter((l) => !silent(l));
      let starts = 0;
      let counted = false;
      links.forEach((l, i) => {
        const continues = i > 0 && share(links[i - 1].to, l.from);
        if (!continues) counted = false;
        if (l.undirected || (l.fromSet !== undefined && l.fromSet === l.toSet) || counted) return;
        starts++;
        counted = true;
      });
      const circles = [...marked].filter((k) => kindOf(k) !== 'oneOf').reduce((n, k) => n + circlesOf(k), 0) + starts;
      expect((svg.match(/<circle (?!class="kl")/g) ?? []).length, tech).toBe(circles);
      // the grid's 20 lines, and one bar over each removed candidate
      expect((svg.match(/<line (?!class="gb")/g) ?? []).length, tech).toBe(20 + removed.size);
      // every drawn link twice: a halo under the line
      expect((svg.match(/<path d="[^"]+" fill="none"/g) ?? []).length, tech).toBe(2 * drawn.length);
      const givens = ex.puzzle.replace(/[^1-9]/g, '').length;
      expect((svg.match(/class="giv"/g) ?? []).length, tech).toBe(givens);
    }
  });

  it("name their sets: the set techniques' groups and lettered sets, at each link end, and no other technique any", () => {
    // each set (docs/hint-drawing-sets.md, Data and Per technique): its letter, or a group's kind; its cells, digits and house
    const sets: Record<string, string[]> = {};
    // each link from set to set by name, '·' for a lone candidate
    const ends: Record<string, string[]> = {};
    for (const tech of techs) {
      const { sets: own, links } = EXAMPLES[tech]!.step;
      if (!own) continue;
      const name = (i?: number) => (i === undefined ? '·' : (own[i].letter ?? own[i].kind));
      sets[tech] = own.map((s) => `${name(own.indexOf(s))} ${cellNames(s.cells)} {${s.digits.join('')}} in ${unitName(s.unit)}`);
      ends[tech] = (links ?? []).map((l) => `${name(l.fromSet)}-${name(l.toSet)}`);
    }
    expect(sets).toEqual({
      GROUPED_X_CYCLES: ['group r2c4, r3c4 {2} in column 4'],
      // decision 22's swaps, chosen again when the AIC was filed with the Nice
      // Loops (docs/rating-chains.md), and again when the general Sue de Coq
      // (17 December 2026) took that puzzle's loop: a TRUE group of three, and
      // a TRUE group of two, on a continuous loop
      GROUPED_NICE_LOOP: ['group r4c4, r5c4, r6c4 {4} in column 4', 'group r1c3, r2c3 {1} in column 3'],
      ALS_XZ: ['A r2c3, r2c4 {369} in row 2', 'B r8c2, r8c4 {136} in row 8'],
      // the ALS-XZ it is: the bivalue cell A, where the chain starts, and its three cells B
      WXYZ_WING: ['A r4c3 {49} in row 4', 'B r4c4, r5c5, r6c5 {1479} in box 5'],
      // the example of 18 December 2026: the one before (C a lone cell) no longer needs it
      ALS_XY_WING: ['A r1c6 {89} in row 1', 'B r4c4, r5c4, r5c5, r5c6 {26789} in box 5', 'C r1c4, r2c4, r9c4 {2568} in column 4'],
      ALS_XY_CHAIN: [
        'A r7c1, r7c2, r7c4, r7c8 {12369} in row 7',
        'B r5c2, r5c3, r5c4, r5c8 {13679} in row 5',
        'C r5c9 {16} in row 5',
        'D r1c9, r2c9, r7c9, r8c9 {13679} in column 9'
      ],
      AIC_GROUPED: ['group r8c6, r9c6 {8} in column 6'],
      // the examples of 18 December 2026: the ones before no longer need their technique
      AIC_ALS: ['group r1c5, r2c5, r3c5 {4} in column 5', 'A r5c5, r5c8 {469} in row 5'],
      DEATH_BLOSSOM: ['A r6c4 {27} in row 6', 'B r2c5, r3c5, r7c5 {2367} in column 5', 'C r1c2, r2c1, r3c1 {1479} in box 1']
    });
    expect(ends).toEqual({
      GROUPED_X_CYCLES: ['·-·', '·-group', 'group-·', '·-·', '·-·', '·-·'],
      GROUPED_NICE_LOOP: ['·-·', '·-·', '·-·', '·-·', '·-group', 'group-·', '·-·', '·-·', '·-group', 'group-·'],
      // the chains they derive (decision 11): each set's lock inside it, and
      // the restricted commons between them, A's 1 to B's; the wing A's to
      // the hinge C, and the hinge's to the wing B
      ALS_XZ: ['A-A', 'A-B', 'B-B'],
      WXYZ_WING: ['A-A', 'A-B', 'B-B'],
      ALS_XY_WING: ['A-A', 'A-C', 'C-C', 'C-B', 'B-B'],
      ALS_XY_CHAIN: ['A-A', 'A-B', 'B-B', 'B-C', 'C-C', 'C-D', 'D-D'],
      AIC_GROUPED: ['·-·', '·-·', '·-·', '·-·', '·-·', '·-·', '·-group'],
      // into set A on 8, inside it from 8 to 9, out of it on 9
      AIC_ALS: ['·-·', '·-·', '·-group', 'group-A', 'A-A'],
      // the stem is no set: a weak tie from it into each petal, and the petal's lock (decision 15)
      DEATH_BLOSSOM: ['·-A', 'A-A', '·-B', 'B-B', '·-C', 'C-C']
    });
  });

  it("explain the ALS patterns' and Death Blossom's removals with the board's letters, so the Learn page needs no walk (docs/hint-drawing-sets.md, decision 22)", () => {
    expect(EXAMPLES.ALS_XZ!.step.description).toBe(
      'ALS-XZ: sets A (r2c3, r2c4) and B (r8c2, r8c4) each hold one digit more than they have cells, and every 6 of A sees every 6 of B, so at most one of them keeps a 6. The other loses its 6, its other digits fill its cells, and it holds a 3: A or B holds a 3, so 3 is removed from every cell that sees every 3 of both.'
    );
    // the hinge C holds 8 or 6, and so takes one of them from a wing: one lead line, in plain
    // words (the readability report's L2 and L3), the links and their notation left to the
    // walk and Copy step
    expect(EXAMPLES.ALS_XY_WING!.step.description).toBe(
      'ALS-XY-Wing: the hinge C (r1c4, r2c4, r9c4) holds an 8 or a 6, so wing A (r1c6) holds no 8 or wing B (r4c4, r5c4, r5c5, r5c6) no 6, and that wing then holds a 9. A or B holds a 9, so no cell that sees every 9 of both can be 9.'
    );
    // each set in turn loses its link digit and fills its cells
    expect(EXAMPLES.ALS_XY_CHAIN!.step.description).toBe(
      'ALS-XY-Chain: if set A (r7c1, r7c2, r7c4, r7c8) holds no 1, it holds a 6; then set B (r5c2, r5c3, r5c4, r5c8) holds no 6 and holds a 1, C (r5c9) no 1 and a 6, and D (r1c9, r2c9, r7c9, r8c9) no 6 and a 1. A or D holds a 1, so no cell that sees every 1 of both can be 1.'
    );
    // whichever digit the stem takes, its petal loses it and holds z
    expect(EXAMPLES.DEATH_BLOSSOM!.step.description).toMatch(
      /^Death Blossom: the stem r3c4 holds 2, 3 and 9, .*: A \(r6c4\) for 2, B \(r2c5, r3c5, r7c5\) for 3 and C \(r1c2, r2c1, r3c1\) for 9\. Whichever digit the stem takes, its petal loses that digit, fills its cells with its other digits and holds a 7, so 7 is removed from every cell that sees every 7 of every petal\.$/
    );
    // and the Learn page reads each with its removals named, in every language
    for (const [lang, table] of [['nb', engineNb], ['es', engineEs]] as const) {
      setEngineText(lang, table);
      try {
        for (const tech of ['ALS_XZ', 'ALS_XY_WING', 'ALS_XY_CHAIN', 'DEATH_BLOSSOM'] as Tech[]) {
          const text = exampleStep(tech, EXAMPLES[tech]!)!.description;
          expect(text, `${lang} ${tech}`).not.toMatch(/ sets? A \(| every petal/);
          for (const L of tech === 'DEATH_BLOSSOM' ? ['A', 'B', 'C'] : EXAMPLES[tech]!.step.sets!.map((x) => x.letter!)) expect(text, `${lang} ${tech}`).toContain(`${L} (`);
        }
      } finally {
        setEngineText('en', null);
      }
    }
  });

  it('show a group as it mostly is, TRUE, and a group of three (docs/hint-drawing-sets.md, decision 22)', () => {
    const truthOf = (tech: Tech) => {
      const d = deriveTruth(EXAMPLES[tech]!.step)!;
      expect(d.problems, tech).toEqual([]);
      return EXAMPLES[tech]!.step.sets!.map((set) => {
        const node = d.nodes.find((n) => n.node.length === set.members.length && set.members.every((m) => n.node.some((x) => x.cell === m.cell && x.digit === m.digit)))!;
        return `${set.members.length} ${node.truth ? 'TRUE' : 'FALSE'}`;
      });
    };
    // the end group of AIC with Groups is TRUE, its two members "one of these" squares
    expect(truthOf('AIC_GROUPED')).toEqual(['2 TRUE']);
    // the Grouped Nice Loop: the 4s of r4c4-r6c4 TRUE and the 1s of r1c3, r2c3 TRUE (until the
    // general Sue de Coq of 17 December 2026, whose puzzle it took, the 1s of r7c3-r9c3 TRUE and
    // the 3s of r4c1, r6c1 FALSE; until the AIC was filed with the Nice Loops, docs/rating-chains.md,
    // a false and a true group of three on the same cells)
    expect(truthOf('GROUPED_NICE_LOOP')).toEqual(['3 TRUE', '2 TRUE']);
    // Grouped X-Cycles keeps its false group
    expect(truthOf('GROUPED_X_CYCLES')).toEqual(['2 FALSE']);
    // both swaps are the first use of their technique on their puzzle's path, as exampleFrom takes it
    // (AIC with Groups at step 14 until the chains were searched breadth first where depth first
    // finds none, 18 December 2026, which took one step more before it)
    expect([EXAMPLES.AIC_GROUPED!.stepIndex, EXAMPLES.GROUPED_NICE_LOOP!.stepIndex]).toEqual([15, 18]);
  });

  it('ship one diagram per example', () => {
    // the Intuition guide's schematic diagrams ship alongside (tests/intuition.test.ts)
    const assets = buildLearnAssets().filter((a) => !a.path.startsWith('learn/img/intuition-'));
    const diagrams = assets.filter((a) => !a.path.endsWith('-position.svg'));
    expect(diagrams.map((a) => a.path).sort()).toEqual(techs.map((tech) => `learn/img/${techSlug(tech)}.svg`).sort());
    for (const a of assets) expect(a.path).toMatch(/^learn\/img\/[a-z0-9-]+\.svg$/);
  });

  it('offers the exact position without the answer on all six trial pages', () => {
    const trial = buildLearnAssets().filter((a) => a.path.endsWith('-position.svg'));
    expect(trial).toHaveLength(6);
    for (const tech of ['X_WING', 'XY_WING', 'SKYSCRAPER', 'MEDUSA_3D', 'UNIQUENESS_4', 'TURBOT_FISH'] as const) {
      const example = EXAMPLES[tech]!;
      const asset = trial.find((a) => a.path === `learn/img/${techSlug(tech)}-position.svg`)!;
      expect(asset.content).toBe(boardSvg({ ...example, step: null, earlier: undefined }, `${TECHS[tech].name} example on a sudoku board`));
      expect(asset.content).not.toContain('class="gh"');
    }
    // r7c7 is 7/9. Restoring the 8 here would break the XY-Wing.
    expect(EXAMPLES.XY_WING!.cands[60]).toBe(bit(7) | bit(9));
  });
});

describe("the Learn diagrams after phase 4's first review (docs/hint-drawing-sets.md, decision 4)", () => {
  /** a point's distance from another */
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  /** the numbers of an SVG path's or polygon's points */
  const pointsIn = (s: string) => {
    const n = (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    return Array.from({ length: n.length >> 1 }, (_, k) => ({ x: n[2 * k], y: n[2 * k + 1] }));
  };
  /** the style block every diagram had before phase 4, as main's boardSvg writes it */
  const MAIN_STYLE =
    '<style>text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-anchor:middle}.giv{font-size:34px;font-weight:700;fill:#1b2233}.ent{font-size:34px;font-weight:600;fill:#2f6fd0}.cd{font-size:13px;fill:#5d6577}.mk{font-size:12.5px;font-weight:700;fill:#10131c}.rm{font-size:12.5px;font-weight:700;fill:#1b2233}.lab{font-size:12px;fill:#7a8294}.ko text{fill:#000!important;stroke:#000;stroke-width:max(.12em,2.4px);stroke-linejoin:round}</style>';
  const styleOf = (svg: string) => svg.match(/<style>[\s\S]*?<\/style>/)![0];

  it("end an arrow at a \"one of these\" square's reach and a gap, further than a disc's off its axes, as the app's board does", async () => {
    const { squareReach, SIZES } = await import('../src/content/hintGeometry');
    const { MARK } = await import('../src/content/hintPalette');
    // a diagram's cell is 60 units
    const S = 60;
    const reach = (dir: { x: number; y: number }) => squareReach(dir, MARK.oneOf * S, MARK.oneOfRadius * S);
    let ends = 0;
    let beyondDisc = 0;
    for (const tech of ['AIC_GROUPED', 'GROUPED_NICE_LOOP', 'GROUPED_X_CYCLES', 'AIC_ALS'] as Tech[]) {
      const svg = boardSvg(EXAMPLES[tech]!, tech);
      // the squares' centres, and where each arrow's shaft starts and its head's tip
      const squares = [...svg.matchAll(/<rect class="sq" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => ({
        x: Number(m[1]) + Number(m[3]) / 2,
        y: Number(m[2]) + Number(m[4]) / 2
      }));
      const tails = [...svg.matchAll(/<path d="([^"]+)" fill="none" stroke="(?!#ffffff)[^"]+" stroke-width="[\d.]+" stroke-linecap/g)].map((m) => pointsIn(m[1])[0]);
      const tips = [...svg.matchAll(/<polygon points="([^"]+)" fill="(?!#ffffff)[^"]+"\/>/g)].map((m) => pointsIn(m[1])[0]);
      expect(tails.length, tech).toBeGreaterThan(0);
      for (const p of [...tails, ...tips]) {
        // the square it is at: no further off than a square's corner and a gap
        const c = squares.find((q) => dist(p, q) < reach({ x: Math.SQRT1_2, y: Math.SQRT1_2 }) + SIZES.gap * S + 0.5);
        if (!c) continue;
        ends++;
        const dir = { x: (p.x - c.x) / dist(p, c), y: (p.y - c.y) / dist(p, c) };
        // to the diagram's tenth of a unit
        expect(Math.abs(dist(p, c) - (reach(dir) + SIZES.gap * S)), `${tech}: an arrow at the square at ${c.x}, ${c.y}`).toBeLessThan(0.2);
        if (reach(dir) - SIZES.r * S > 0.5) beyondDisc++;
      }
    }
    // the stored AIC with Groups and Grouped Nice Loop each end an arrow at a square's corner side
    expect(ends).toBeGreaterThanOrEqual(3);
    expect(beyondDisc).toBeGreaterThanOrEqual(2);
  });

  it('write the tabs\' style rule only where a diagram draws a tab: a diagram with none keeps the style block it had before phase 4, byte for byte', () => {
    let tabbed = 0;
    for (const tech of techs) {
      const svg = boardSvg(EXAMPLES[tech]!, tech);
      const tabs = svg.includes('class="tab"');
      expect(styleOf(svg).includes('.tab{'), tech).toBe(tabs);
      if (tabs) {
        tabbed++;
        expect(styleOf(svg).replace(/\.tab\{[^}]*\}/, ''), tech).toBe(MAIN_STYLE);
      } else expect(styleOf(svg), tech).toBe(MAIN_STYLE);
      // a diagram with no set draws no tab
      if (!EXAMPLES[tech]!.step.sets?.length) expect(tabs, tech).toBe(false);
    }
    // the five techniques with almost locked sets, and the WXYZ-Wing, the ALS-XZ it is; the groups draw none
    expect(tabbed).toBe(6);
    expect(styleOf(boardSvg(EXAMPLES.AIC_GROUPED!, 'AIC_GROUPED'))).toBe(MAIN_STYLE);
    // and so every Learn asset of an example
    for (const a of buildLearnAssets().filter((x) => !x.path.startsWith('learn/img/intuition-'))) expect(styleOf(a.content).includes('.tab{'), a.path).toBe(a.content.includes('class="tab"'));
  });
});
