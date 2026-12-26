/** The two ratings that are a number without a level, sudokUI's own and the
 * SE rating, drawn as a rule with a pointer (src/ui/scaleImage.ts): on the
 * rating page and as a picture to save. The pointer stands at the number, a
 * number beyond the end stays at the end, nothing is cut at the picture's
 * edge, a rating of 3000 or more is told as "3000+" and never by its own
 * figure, and the picture carries nothing but the rating and the site. */
import { describe, it, expect } from 'vitest';
import { SCALES, scaleSvg, scalePicture, ownFileName, seFileName } from '../src/ui/scaleImage';
import { emWidth, gaugeSvg, GAUGE_WIDTH, INK, LIGHT, LINE_SIZE, OUTLINE, SITE_SIZE } from '../src/ui/gaugeImage';
import { ownRatingText } from '../src/ui/ownRatingText';
import { SHOWN_UP_TO, VERSION } from '../src/sudokuiRating/parameters';
import { report } from '../src/sudokuiRating';
import { svgSize } from '../src/content/svgSize';
import { pageWords, translatorOf } from '../src/ratePage/words';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import uiDe from '../src/content/locales/ui.de';
import uiFr from '../src/content/locales/ui.fr';
import * as namesNb from '../src/content/locales/names.nb';
import * as namesEs from '../src/content/locales/names.es';
import * as namesDe from '../src/content/locales/names.de';
import * as namesFr from '../src/content/locales/names.fr';
import { withoutTags } from './htmlText';

/** the page's own translators, in every language */
const T = {
  en: translatorOf(pageWords('en')),
  nb: translatorOf(pageWords('nb', { ui: uiNb, levels: namesNb.levels, techNames: namesNb.techNames })),
  es: translatorOf(pageWords('es', { ui: uiEs, levels: namesEs.levels, techNames: namesEs.techNames })),
  de: translatorOf(pageWords('de', { ui: uiDe, levels: namesDe.levels, techNames: namesDe.techNames })),
  fr: translatorOf(pageWords('fr', { ui: uiFr, levels: namesFr.levels, techNames: namesFr.techNames }))
};
const own = (n: number, line = `sudokUI ${n}`, site = true) => scalePicture(SCALES.sudokui, n, line, site);
const se = (n: number, line = `SE ${n}`, site = true) => scalePicture(SCALES.se, n, line, site);

/** where each pointer drawn stands: its tip's place across */
const tips = (svg: string) => [...svg.matchAll(/d="M([\d.]+) [\d.]+ l-17 -34 h34 Z"/g)].map((m) => Number(m[1]));
/** the numbers under the bar: what each says and where it stands, once each */
const numbers = (svg: string) => new Map([...svg.matchAll(/<text x="([\d.]+)" y="[\d.]+">(\d+)<\/text>/g)].map((m) => [Number(m[2]), Number(m[1])]));
/** the bar: from where to where */
const bar = (svg: string) => {
  const [, x, , width] = /class="scale-rest" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/.exec(svg)!.map(Number);
  return { from: x, to: x + width };
};
/** how far the coloured part of the bar reaches */
const filled = (svg: string) => Number(/class="scale-done" d="M[\d.]+ [\d.]+H([\d.]+)v/.exec(svg)![1]);

describe('the rule of a rating that is a number', () => {
  it('stands the pointer at the number, on the page and in the picture: over its mark where it has one, and in step between two', () => {
    for (const [scale, all] of [
      [SCALES.sudokui, [0, 500, 1000, 1500, 2000, 2500, 3000]],
      [SCALES.se, [2, 4, 6, 8, 10, 12]]
    ] as const) {
      for (const draw of [(n: number) => scaleSvg(scale, n), (n: number) => scalePicture(scale, n, 'x', true)]) {
        const at = numbers(draw(all[0]));
        expect([...at.keys()]).toEqual([...all]);
        for (const n of all) for (const tip of tips(draw(n))) expect(tip, `${n}`).toBeCloseTo(at.get(n)!, 1);
        // half way between two marks, a tenth of the way, and nine tenths
        for (const part of [0.5, 0.1, 0.9]) {
          const [a, b] = [all[1], all[2]];
          for (const tip of tips(draw(a + part * (b - a)))) expect(tip).toBeCloseTo(at.get(a)! + part * (at.get(b)! - at.get(a)!), 1);
        }
      }
    }
    // drawn once on the page, and twice in the picture: its dark edge under it
    expect(tips(scaleSvg(SCALES.sudokui, 1730))).toHaveLength(1);
    expect(tips(own(1730))).toHaveLength(2);
    expect(new Set(tips(own(1730))).size).toBe(1);
  });

  it('fills the bar as far as the pointer, and spans it from the first number to the last', () => {
    for (const n of [610, 1730, 2390, 2720]) {
      expect(filled(own(n)), `${n}`).toBeCloseTo(tips(own(n))[0], 1);
      expect(filled(scaleSvg(SCALES.sudokui, n)), `${n}`).toBeCloseTo(tips(own(n))[0], 1);
    }
    for (const n of [1.2, 4.5, 7.2, 10.5]) expect(filled(se(n)), `${n}`).toBeCloseTo(tips(se(n))[0], 1);
    const { from, to } = bar(own(1730));
    expect(tips(own(0))[0]).toBe(from);
    expect(tips(own(3000))[0]).toBe(to);
    expect(tips(se(1))[0]).toBe(from);
    expect(tips(se(12))[0]).toBe(to);
  });

  it('leaves a number beyond either end at that end', () => {
    for (const n of [3010, 3900, 12000]) for (const draw of [own(n, 'sudokUI 3000+'), scaleSvg(SCALES.sudokui, n)]) {
      expect(new Set(tips(draw)), `${n}`).toEqual(new Set([bar(draw).to]));
      expect(filled(draw), `${n}`).toBe(bar(draw).to);
    }
    for (const n of [12.1, 20]) expect(new Set(tips(se(n))), `${n}`).toEqual(new Set([bar(se(n)).to]));
    for (const n of [0, 0.4]) {
      expect(new Set(tips(se(n))), `${n}`).toEqual(new Set([bar(se(n)).from]));
      // the coloured part never turns inside out
      expect(filled(se(n)), `${n}`).toBeGreaterThanOrEqual(bar(se(n)).from);
    }
    // (the hardest puzzles known are 11.9: docs/se-rating.md)
    expect(tips(se(11.9))[0]).toBeLessThan(bar(se(11.9)).to);
  });

  it('has a colour of its own for each, neither of them a level’s', () => {
    const levels = [...gaugeSvg({ level: 'Hard', score: 1148, line: 'x', site: true }).matchAll(/class="arc[^>]*fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);
    expect(levels).toHaveLength(5);
    expect(SCALES.se.colour).not.toBe(SCALES.sudokui.colour);
    expect(levels).not.toContain(SCALES.se.colour);
    for (const [svg, colour] of [[own(1730), SCALES.sudokui.colour], [se(4.5), SCALES.se.colour]]) expect(svg).toContain(`fill="${colour}"`);
  });

  it('on the page takes the page’s ink and is for the eye alone: the figure beside it says the rating', () => {
    const svg = scaleSvg(SCALES.sudokui, 1730);
    expect(svg).toContain('aria-hidden="true" focusable="false"');
    expect(svg).toContain('fill="currentColor"');
    expect(svg).not.toContain(LIGHT);
    expect(svg).not.toContain(INK);
    expect(svg).not.toContain('1730');
    // inside its own frame
    const { width, height } = svgSize(svg);
    expect(width).toBe(GAUGE_WIDTH);
    for (const [, y] of svg.matchAll(/<text x="[\d.]+" y="([\d.]+)"/g)) expect(Number(y) + 0.3 * 26).toBeLessThanOrEqual(height + 4);
  });
});

describe('the picture of such a rating', () => {
  /** every line either picture can print, in every language: the longest rating of each kind */
  const LINES = Object.entries(T).flatMap(([lang, t]) => [
    ...['610', '~2720', '3000+'].map((score) => ({ lang, line: t('sudokUI {score}', { score }), of: 'sudokui' as const, value: score === '610' ? 610 : score === '~2720' ? 2720 : 3900 })),
    ...[1.2, 10.5].map((n) => ({ lang, line: t('SE {score}', { score: t.num1(n) }), of: 'se' as const, value: n })),
    { lang, line: t('SE {score}', { score: t('at least {n}', { n: t.num1(11.3) }) }), of: 'se' as const, value: 11.3 }
  ]);

  it('fits every text in its width and its height, in every language, and no number under the bar meets the next', () => {
    expect(LINES).toHaveLength(5 * 6);
    for (const { lang, line, of, value } of LINES) {
      const svg = scalePicture(SCALES[of], value, line, true);
      const { width, height } = svgSize(svg);
      expect(width).toBe(GAUGE_WIDTH);
      const said = `${lang} ${line}`;
      // the rating's line and the site's name
      const big = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => ({ x: +m[1], y: +m[2], size: +m[3], words: m[4] }));
      expect(big.map((t) => t.words), said).toEqual([line, line, 'sudokui.app', 'sudokui.app']);
      for (const t of big) {
        const half = (emWidth(t.words) * t.size) / 2 + OUTLINE;
        expect(t.x - half, said).toBeGreaterThanOrEqual(0);
        expect(t.x + half, said).toBeLessThanOrEqual(width);
        // the foot of a "p", and its dark edge
        expect(t.y + 0.3 * t.size, said).toBeLessThanOrEqual(height);
      }
      // large: these lines are short
      expect(big[0].size, said).toBeGreaterThanOrEqual(LINE_SIZE - 12);
      expect(big[2].size, said).toBe(SITE_SIZE);
      // the numbers under the bar, clear of the line under them and of one another
      const [size, ...sizes] = [...svg.matchAll(/<g font-size="([\d.]+)"/g)].map((m) => +m[1]);
      expect(sizes, said).toEqual([size]);
      const under = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)">(\d+)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], half: (emWidth(m[3]) * size) / 2 }));
      const once = under.slice(under.length / 2);
      expect(once.length, said).toBeGreaterThan(5);
      expect(once.map((t) => t.x)).toEqual(under.slice(0, under.length / 2).map((t) => t.x));
      once.forEach((t, i) => {
        expect(t.x - t.half - 2.5, said).toBeGreaterThanOrEqual(0);
        expect(t.x + t.half + 2.5, said).toBeLessThanOrEqual(width);
        if (i) expect(t.x - t.half, said).toBeGreaterThan(once[i - 1].x + once[i - 1].half);
        expect(t.y, said).toBeLessThan(big[0].y - 0.74 * big[0].size);
      });
    }
  });

  it('writes 3000+ and ~2720 as the page does, and never the figure behind 3000+', () => {
    // the rating as the page writes it, from the engine: the Washington Post puzzle of November 2026, and AI Escargot
    const written = (puzzle: string) => {
      const found = report(puzzle);
      if (found.answer.status !== 'rated') throw new Error('not rated');
      return { rating: found.answer.rating, short: ownRatingText({ state: 'answered', report: found }, T.en).short };
    };
    const wapo = written('.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7');
    const escargot = written('1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..');
    expect(wapo).toEqual({ rating: 2720, short: '~2720' });
    expect(escargot).toEqual({ rating: 3900, short: '3000+' });
    for (const site of [true, false]) {
      expect(own(wapo.rating, `sudokUI ${wapo.short}`, site)).toContain('>sudokUI ~2720</text>');
      const svg = own(escargot.rating, `sudokUI ${escargot.short}`, site);
      expect(svg).toContain('>sudokUI 3000+</text>');
      expect(svg).toContain(`<title>sudokUI 3000+${site ? ', sudokui.app' : ''}</title>`);
      expect(svg).not.toContain('3900');
      // nor can it be read off the pointer: every rating up there gives the same picture
      expect(svg).toBe(own(3000, 'sudokUI 3000+', site));
    }
  });

  it('is named for the rating, and ours for the version it is from; a rating of 3000 or more without its figure', () => {
    expect(ownFileName(1730)).toBe('sudokui-rating-1730-v1.0.png');
    expect(ownFileName(2720)).toBe('sudokui-rating-2720-v1.0.png');
    expect(ownFileName(2990)).toBe('sudokui-rating-2990-v1.0.png');
    for (const n of [SHOWN_UP_TO, 3010, 3900]) expect(ownFileName(n), `${n}`).toBe('sudokui-rating-3000-plus-v1.0.png');
    expect(ownFileName(1730)).toContain(`-v${VERSION}.png`);
    expect(seFileName({ rating: 7.2, atLeast: false })).toBe('se-rating-7.2.png');
    expect(seFileName({ rating: 3, atLeast: false })).toBe('se-rating-3.0.png');
    expect(seFileName({ rating: 11, atLeast: true })).toBe('se-rating-at-least-11.0.png');
    // names any system takes: no "+", "~", space or comma
    for (const name of [ownFileName(2720), ownFileName(3900), seFileName({ rating: 10.5, atLeast: true })]) expect(name).toMatch(/^[a-z0-9.-]+\.png$/);
  });

  it('leaves sudokui.app out when the tick is off, and is the shorter for it', () => {
    const [on, off] = [own(1730), own(1730, 'sudokUI 1730', false)];
    expect(on).toContain('>sudokui.app</text>');
    expect(off).not.toContain('sudokui.app');
    expect(svgSize(off).height).toBeLessThan(svgSize(on).height);
    expect(svgSize(off).width).toBe(svgSize(on).width);
  });

  it('has a transparent ground, a dark edge under every shape and word, and holds nothing fetched', () => {
    for (const svg of [own(1730), se(4.5)]) {
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ')).toBe(true);
      expect(svg).not.toMatch(/background|<image|<foreignObject|href=|url\(|@import|<use|<script/);
      // the bar and its edge are the only rectangles, and neither fills the picture
      const rects = [...svg.matchAll(/<rect [^>]*?width="([\d.]+)" height="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
      expect(rects).toHaveLength(2);
      for (const [w, h] of rects) {
        expect(w).toBeLessThan(GAUGE_WIDTH);
        expect(h).toBeLessThan(svgSize(svg).height / 4);
      }
      const words = [...svg.matchAll(/<text [^>]*font-size[^>]*>/g)].map((m) => m[0]);
      expect(words).toHaveLength(4);
      expect(words[0]).toContain(`stroke="${INK}"`);
      expect(words[1]).toContain(`fill="${LIGHT}"`);
      expect(svg.indexOf(`fill="${INK}"`)).toBeLessThan(svg.indexOf('class="scale-done"'));
    }
  });

  it('prints the rating and the numbers of its rule, and nothing else', () => {
    const words = (svg: string) => withoutTags(svg.replace(/<title>[^<]*<\/title>|<style>[^<]*<\/style>/g, '')).split(/\s+/).filter(Boolean);
    expect(new Set(words(own(1730)))).toEqual(new Set(['050010001500200025003000', 'sudokUI', '1730', 'sudokui.app']));
    expect(new Set(words(se(4.5)))).toEqual(new Set(['24681012', 'SE', '4.5', 'sudokui.app']));
  });
});
