/**
 * Candidates a board no longer shows, and why (src/content/earlier.ts).
 *
 * From its digits alone the XY-Wing example's pivot r7c7 allows 7/8/9: a
 * W-Wing one step earlier in the solve path removed the 8, and nothing on
 * the example said so. tests/examples.test.ts holds
 * each example's `earlier` to its solve path; this holds what the Learn
 * pages and the diagrams make of it.
 */
import { describe, it, expect } from 'vitest';
import { EXAMPLES } from '../src/content/examples';
import { earlierLine, piecesText, fold, earlierGroups, countOf, removalsOf, FEW } from '../src/content/earlier';
import type { Removal } from '../src/content/earlier';
import { learnText } from '../src/content/learnLocale';
import { buildLearnPages } from '../src/content/learnPages';
import { boardSvg } from '../src/content/boardSvg';
import type { Tech } from '../src/engine/ratings';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';

const LT = { en: learnText('en'), nb: learnText('nb', nb), es: learnText('es', es) };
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
    expect(text('es')).toBe('Pasos anteriores ya eliminaron el 8 de r7c7 (W-Wing).');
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
    // a long list: the Multi Colors example names its first Naked Pair removal and folds 24 more
    const multi = earlierLine(EXAMPLES.MULTI_COLORS!.earlier, LT.en)!;
    expect(piecesText(multi.line, LT.en.techName)).toBe('Earlier steps already removed 1 from r8c4 (Naked Pair).');
    expect(multi.more).toBe(24);
    expect(piecesText(multi.rest[1], LT.en.techName)).toBe('1 from r4c6, 2 from r9c4, 6 from r4c6 and r9c4 (Remote Pair)');
    // digits gone from the same cells go together
    expect(piecesText(earlierLine(EXAMPLES.HIDDEN_TRIPLE!.earlier, LT.en)!.line, LT.en.techName)).toBe(
      'Earlier steps already removed 2 and 4 from r7c9 and r8c9 (Naked Triple).'
    );
    expect(piecesText(earlierLine(EXAMPLES.HIDDEN_TRIPLE!.earlier, LT.es)!.line, LT.es.techName)).toBe(
      'Pasos anteriores ya eliminaron los candidatos 2 y 4 de r7c9 y r8c9 (Trío desnudo).'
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
      '<p class="earlier">Pasos anteriores ya eliminaron el 8 de r7c7 (<a href="/es/learn/w-wing/">W-Wing</a>).</p>'
    );
    // none where nothing is lacking
    for (const lang of ['', 'nb/', 'es/']) expect(pages.get(`${lang}learn/x-wing/index.html`), lang).not.toContain('class="earlier"');
    // the fold
    const multi = pages.get('learn/multi-colors/index.html')!;
    expect(multi).toContain('<details class="earlier"><summary>and 24 more</summary><ul><li>');
    expect(pages.get('nb/learn/multi-colors/index.html')).toContain('<summary>og 24 til</summary>');
    expect(pages.get('es/learn/multi-colors/index.html')).toContain('<summary>y 24 más</summary>');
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
