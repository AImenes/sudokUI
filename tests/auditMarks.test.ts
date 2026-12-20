import { describe, expect, it } from 'vitest';
import { bit, cellName, digitsOf, gridToString, parseGrid, UNITS } from '../src/engine/board';
import { countSolutions, solve } from '../src/engine/bruteForce';
import { findStep } from '../src/engine/humanSolver';
import { contractGrid, markSlip, type CellState } from '../src/state/gameStore';
import { EN, type LearnLocale } from '../src/content/learnLocale';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import de from '../src/content/locales/de';
import fr from '../src/content/locales/fr';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import uiDe from '../src/content/locales/ui.de';
import uiFr from '../src/content/locales/ui.fr';

// The same position illustrates both traps in the scanning article.
const puzzle = '2.7....1.4.........6.54...3..8.14.7..1435.......6....19.....1.514..3.6.........9.';

describe('Scanning and Snyder notation', () => {
  it('a naked single can survive a full sweep for hidden singles in all 27 houses', () => {
    const grid = parseGrid(puzzle)!;
    expect(countSolutions(grid)).toBe(1);
    expect(findStep('HIDDEN_SINGLE', grid)).toBeNull();
    expect(findStep('NAKED_SINGLE', grid)?.placements).toEqual([{ cell: 18, digit: 8 }]);
  });

  it('the two places for 6 in the article prove pointing but do not prove claiming', () => {
    const grid = parseGrid(puzzle)!;
    const places = (unit: number) => UNITS[unit].filter(i => grid.cands[i] & bit(6)).map(cellName);
    expect(places(18 + 3)).toEqual(['r4c1', 'r5c1']);
    expect(places(9)).toEqual(['r4c1', 'r5c1', 'r9c1']);
    expect(findStep('LOCKED_CANDIDATES_1', grid)?.eliminations).toContainEqual({ cell: 72, digit: 6 });
  });

  it('declaring the two corner marks complete would rule out the true digit at r5c1', () => {
    const grid = parseGrid(puzzle)!;
    const cells: CellState[] = Array.from(grid.values, value => ({
      given: !!value, value, corner: 0, center: 0, excluded: 0, colors: []
    }));
    cells[27].corner = cells[36].corner = bit(6);
    const solution = gridToString(solve(grid)!);
    expect(solution[36]).toBe('7');
    expect(digitsOf(contractGrid(cells, false, 'open').cands[36])).toEqual([6, 7]);
    expect(markSlip(cells, solution)).toBe(36);

    // The partial-notes choice still respects eliminations already applied.
    cells[72].excluded = bit(6);
    expect(contractGrid(cells, false, 'open').cands[72] & bit(6)).toBe(0);
    cells[27].center = bit(3) | bit(5);
    cells[36].center = bit(7);
    expect(markSlip(cells, solution)).toBe(-1);
    expect(digitsOf(contractGrid(cells, false, 'exhaustive').cands[36])).toEqual([6, 7]);
  });

  const versions: [string, LearnLocale, Record<string, string>, string, string][] = [
    ['en', EN, {}, 'hidden single', 'naked single'],
    ['nb', nb, uiNb, 'skjulte singler', 'nakne singler'],
    ['es', es, uiEs, 'únicos ocultos', 'únicos desnudos'],
    ['de', de, uiDe, 'versteckten singles', 'nackten single'],
    ['fr', fr, uiFr, 'singletons cachés', 'singletons nus']
  ];
  for (const [lang, locale, ui, hidden, naked] of versions) {
    it(`${lang} covers both singles, gives the same pair and names the real mark choices`, () => {
      const sections = locale.method.sections;
      const sweep = sections[0].paragraphs.join(' ').toLowerCase();
      expect(sweep).toContain(hidden);
      expect(sweep).toContain(naked);
      const article = sections.flatMap(s => s.paragraphs).join(' ');
      for (const key of ['r4c1', 'r5c1', 'Hint', 'Scan', 'They are partial notes', 'They are my remaining candidates']) {
        expect(article).toContain(ui[key] ?? key);
      }
      expect(locale.glossary['snyder-notation'].definition).toContain(ui['They are partial notes'] ?? 'They are partial notes');
    });
  }
});
