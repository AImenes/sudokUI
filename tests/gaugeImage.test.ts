/**
 * The rating gauge as a picture for a video's thumbnail (src/ui/gaugeImage.ts),
 * saved from the Import dialog: the app's gauge, its five arcs in the app's
 * geometry and colours, the needle standing where the top bar's gauge
 * stands for the level and the score (dialAngle), under it the level and
 * the score as the Import dialog's line says them in each language, with
 * the line's mark where it has one, and, smaller, sudokui.app unless the
 * tick is off (22: the owner asked for it very small, then a little
 * bigger once the tick could leave it out, then bigger again; about three
 * eighths of the level line, smaller than the line at its smallest, and
 * nothing of it cut off, for every level, the mark and all three
 * languages); nothing else (no technique, no step, no puzzle); a
 * transparent ground, an outline that holds it on any ground, and a size
 * that stays sharp at half a 1280 by 720 thumbnail. Nothing a canvas would
 * refuse to export: no link, no image, no foreign object, nothing fetched.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { gaugeSvg, gaugeFileName, lineSize, ARC_COLOURS, GAUGE_WIDTH, GAUGE_SCALE, LINE_SIZE, SITE_SIZE, INK, LIGHT, type GaugePicture } from '../src/ui/gaugeImage';
import { dialAngle, arcRange, DIAL, SEG, GAP } from '../src/ui/RatingGauge';
import { svgSize } from '../src/content/boardImage';
import { LEVELS, LEVEL_MAX_SCORE, TECHS, type Level } from '../src/engine/ratings';
import { makeTranslator, type Translator } from '../src/content/i18n';
import app from '../src/content/locales/app.nb';
import appEs from '../src/content/locales/app.es';
import { techNames as nbNames } from '../src/content/locales/names.nb';
import { techNames as esNames } from '../src/content/locales/names.es';
import { withoutTags } from './htmlText';

const T: Record<'en' | 'nb' | 'es', Translator> = { en: makeTranslator('en'), nb: makeTranslator('nb', app), es: makeTranslator('es', appEs) };
/** the line as the Import dialog says it (Dialogs.tsx, ImportDialog) */
const lineOf = (t: Translator, level: Level, score: number) => t('{level} · HoDoKu {score}', { level: t.level(level), score });
const picture = (over: Partial<GaugePicture> = {}): GaugePicture => ({ level: 'Hard', score: 773, line: 'Hard · HoDoKu 773', site: true, ...over });

/** the words the picture prints, each text element's contents with its tspans, once per element */
const printed = (svg: string) => [...svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => withoutTags(m[1]));
/** the needle's angle: its rotation about the dial's centre */
const needleAngle = (svg: string) => Number(/<line class="needle"[^>]*transform="rotate\(([\d.]+) /.exec(svg)![1]);
const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

describe('the picture of the rating gauge', () => {
  it('stands the needle where the gauge stands it for the level and the score, still, inside the level’s arc', () => {
    for (const level of LEVELS) {
      const top = level === 'Extreme' ? 4500 : LEVEL_MAX_SCORE[level];
      for (const score of [0, 120, 400, 801, 999, 1001, 1350, 1601, 1799, 1801, 2226, 3999, top]) {
        const svg = gaugeSvg(picture({ level, score, line: `${level} · HoDoKu ${score}` }));
        const angle = needleAngle(svg);
        expect(angle, `${level} ${score}`).toBeCloseTo(dialAngle(level, score), 2);
        const [lo, hi] = arcRange(LEVELS.indexOf(level));
        expect(angle).toBeGreaterThanOrEqual(lo - 0.01);
        expect(angle).toBeLessThanOrEqual(hi + 0.01);
        // its outline turns with it, and nothing in the picture moves: no animation, no transition
        expect(svg.match(new RegExp(`rotate\\(${angle} `, 'g'))).toHaveLength(2);
        expect(svg).not.toMatch(/<animate|transition|@keyframes/);
      }
    }
  });

  it('draws the app’s dial: its five arcs in their order and the light themes’ colours, the needle and the hub, scaled', () => {
    const svg = gaugeSvg(picture());
    const arcs = [...svg.matchAll(/<path class="arc level-(\w+)" d="([^"]+)" fill="(#[0-9a-f]{6})"\/>/g)];
    expect(arcs.map((m) => m[1])).toEqual(LEVELS.map((l) => l.toLowerCase()));
    expect(arcs.map((m) => m[3])).toEqual(LEVELS.map((l) => ARC_COLOURS[l]));
    // the colours are the app's own: the light themes' arcs in styles.css
    const css = readFileSync('src/ui/styles.css', 'utf8');
    for (const level of LEVELS) expect(css, level).toContain(`.gauge-arc.level-${level.toLowerCase()} { color: ${ARC_COLOURS[level]}; }`);
    // each arc spans its level's sixth of the half circle, less the gaps, at the app's radius and band, six times as large
    const k = 6;
    const cx = GAUGE_WIDTH / 2;
    for (const [i, m] of arcs.entries()) {
      const nums = m[2].match(/-?[\d.]+/g)!.map(Number);
      const [x0, y0] = nums;
      const radius = nums[2];
      expect(radius).toBe((DIAL.r + DIAL.band / 2) * k);
      // the arc starts where the app's starts: its level's place on the dial, less half the gap
      const deg = i * SEG + GAP / 2;
      const t = Math.PI - (deg * Math.PI) / 180;
      expect(x0).toBeCloseTo(cx + radius * Math.cos(t), 1);
      expect(y0).toBeLessThan(Number(/cy="([\d.]+)"/.exec(svg)![1]));
    }
    expect(svg).toContain(`stroke="${LIGHT}" stroke-width="${DIAL.needleWidth * k}" stroke-linecap="round"`);
    expect(svg).toMatch(new RegExp(`<line class="needle" x1="${cx}" y1="[\\d.]+" x2="${cx - DIAL.needle * k}"`));
    expect(svg).toContain(`r="${DIAL.hub * k}" fill="${LIGHT}"`);
  });

  it('prints the level and the score as the Import dialog’s line says them, in each language, and the mark where the line has it', () => {
    for (const [lang, t] of Object.entries(T)) {
      for (const level of LEVELS) {
        const line = lineOf(t, level, 1234);
        expect(line, lang).toContain(t.level(level));
        const svg = gaugeSvg(picture({ level, score: 1234, line }));
        expect(printed(svg).map(unescape), `${lang} ${level}`).toEqual([line, line, 'sudokui.app', 'sudokui.app']);
      }
    }
    expect(lineOf(T.nb, 'Unfair', 1800)).toBe('Urettferdig · HoDoKu 1800');
    expect(lineOf(T.es, 'Extreme', 2226)).toBe('Extremo · HoDoKu 2226');
    // a figure of the player's own carries the top bar's mark after the score, small and raised, and nothing that explains it
    const marked = gaugeSvg(picture({ level: 'Extreme', score: 2226, line: 'Extreme · HoDoKu 2226', mark: true }));
    expect(printed(marked)[1]).toBe('Extreme · HoDoKu 2226*');
    expect(marked).toMatch(/HoDoKu 2226<tspan font-size="[\d.]+" dy="-[\d.]+">\*<\/tspan><\/text>/);
    expect(marked).not.toMatch(/uniqueness|Rated without/i);
    expect(gaugeSvg(picture())).not.toContain('*');
  });

  it('puts the line in large type, smaller only where a language’s words would not fit, and sudokui.app small', () => {
    const size = (svg: string) => Number(/<text x="[\d.]+" y="[\d.]+" font-size="([\d.]+)"/.exec(svg)![1]);
    // the English line of a Hard puzzle: near the full size
    expect(size(gaugeSvg(picture()))).toBe(lineSize('Hard · HoDoKu 773'));
    expect(size(gaugeSvg(picture()))).toBeGreaterThanOrEqual(LINE_SIZE - 6);
    expect(lineSize('Easy 5')).toBe(LINE_SIZE);
    for (const [lang, t] of Object.entries(T))
      for (const level of LEVELS) {
        const line = lineOf(t, level, level === 'Extreme' ? 4000 : 1800);
        const svg = gaugeSvg(picture({ level, line, mark: true }));
        // large even for the longest words (Urettferdig · HoDoKu 1800*): over half its full size, three times the site's name
        expect(size(svg), `${lang} ${line}`).toBeGreaterThanOrEqual(36);
        expect(size(svg)).toBe(lineSize(line, true));
      }
    // the site's name: 22 (the owner: "increase the text size of sudokui.app
    // in the png"; it was 16, and 12 before that), about three eighths of
    // the line's full size, and under two thirds of the line's size in
    // every language and level, the mark too
    expect(SITE_SIZE).toBe(22);
    expect(SITE_SIZE / LINE_SIZE).toBeCloseTo(0.37, 1);
    let smallest = LINE_SIZE;
    for (const [, t] of Object.entries(T))
      for (const level of LEVELS)
        for (const mark of [false, true]) {
          const svg = gaugeSvg(picture({ level, score: 1800, line: lineOf(t, level, 1800), mark }));
          const site = [...svg.matchAll(/font-size="([\d.]+)"[^>]*>sudokui\.app</g)].map((m) => Number(m[1]));
          expect(site).toEqual([SITE_SIZE, SITE_SIZE]);
          smallest = Math.min(smallest, size(svg));
        }
    expect(SITE_SIZE).toBeLessThan((smallest * 2) / 3);
  });

  it('cuts nothing off: the line naming sudokui.app sits under the level line with room to spare, its descenders inside the picture, for every level, the mark and each language', () => {
    for (const [lang, t] of Object.entries(T))
      for (const level of LEVELS)
        for (const mark of [false, true]) {
          const line = lineOf(t, level, level === 'Extreme' ? 4000 : 1800);
          const svg = gaugeSvg(picture({ level, line, mark }));
          const { width, height } = svgSize(svg);
          const texts = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), size: Number(m[3]) }));
          const [words, , site] = texts;
          // the site's line clear of the level line's descenders, its own (the p) and its outline inside the picture
          expect(site.y - site.size * 0.8, `${lang} ${level} ${mark}`).toBeGreaterThan(words.y + words.size * 0.26);
          expect(site.y + site.size * 0.3 + site.size * 0.12).toBeLessThanOrEqual(height);
          // centred, and as wide as a wide face sets it, well inside the picture's width
          expect(site.x).toBe(width / 2);
          expect(site.size * 0.75 * 'sudokui.app'.length).toBeLessThan(width - 40);
        }
  });

  it('leaves sudokui.app out when the switch is off, and is the shorter for it', () => {
    const on = gaugeSvg(picture({ site: true }));
    const off = gaugeSvg(picture({ site: false }));
    expect(on).toContain('>sudokui.app</text>');
    expect(off).not.toContain('sudokui.app');
    expect(printed(off)).toEqual(['Hard · HoDoKu 773', 'Hard · HoDoKu 773']);
    expect(svgSize(off).height).toBeLessThan(svgSize(on).height);
    expect(svgSize(off).width).toBe(svgSize(on).width);
  });

  it('shows no technique, no step and no puzzle, in any language', () => {
    const names = [...Object.values(TECHS).map((x) => x.name), ...Object.values(nbNames), ...Object.values(esNames)];
    for (const [lang, t] of Object.entries(T))
      for (const level of LEVELS) {
        const svg = gaugeSvg(picture({ level, score: 1500, line: lineOf(t, level, 1500), mark: true }));
        const words = printed(svg).join(' ') + ' ' + /<title>([^<]*)<\/title>/.exec(svg)![1];
        for (const name of names) expect(words, `${lang} ${name}`).not.toContain(name);
        // no digits but the score's, no grid of 81
        expect(words.replace(/1500/g, '').match(/\d/g), `${lang} ${words}`).toBeNull();
      }
  });

  it('has a transparent ground, and an outline round every shape and word that holds it on light, dark and busy pictures', () => {
    const svg = gaugeSvg(picture());
    // no rectangle, no background, nothing filled behind it
    expect(svg).not.toMatch(/<rect|background|<image|<foreignObject|href=|url\(|@import|<use/);
    // the outlines: one group, dark, under the arcs, the needle and the hub, and a dark copy under each word
    const outline = /<g class="outline" opacity="([\d.]+)" fill="([^"]+)" stroke="([^"]+)" stroke-width="([\d.]+)"/.exec(svg)!;
    expect(outline[2]).toBe(INK);
    expect(outline[3]).toBe(INK);
    expect(Number(outline[1])).toBeGreaterThan(0.3);
    expect(Number(outline[1])).toBeLessThan(1);
    expect(svg.indexOf('<g class="outline"')).toBeLessThan(svg.indexOf('<path class="arc'));
    const group = svg.slice(svg.indexOf('<g class="outline"'), svg.indexOf('</g>'));
    expect(group.match(/<path /g)).toHaveLength(LEVELS.length);
    expect(group).toContain('<line ');
    expect(group).toContain('<circle ');
    // each word twice: dark and stroked first, then light on it
    const words = [...svg.matchAll(/<text [^>]*>/g)].map((m) => m[0]);
    expect(words).toHaveLength(4);
    expect(words[0]).toContain(`stroke="${INK}"`);
    expect(words[1]).toContain(`fill="${LIGHT}"`);
    expect(words[1]).not.toContain('stroke=');
  });

  it('is at least 1200 pixels wide as a PNG, sharp at half a thumbnail, and named for the level and the score', () => {
    for (const site of [true, false]) {
      const { width, height } = svgSize(gaugeSvg(picture({ site })));
      expect(width * GAUGE_SCALE).toBeGreaterThanOrEqual(1200);
      expect(height).toBeGreaterThan(width / 2);
      expect(height).toBeLessThan(width);
    }
    expect(gaugeFileName('Hard', 773)).toBe('sudokui-rating-hard-773.png');
    expect(gaugeFileName('Extreme', 2226)).toBe('sudokui-rating-extreme-2226.png');
  });

  it('starts as an SVG the PNG maker can size, with its title the line it prints', () => {
    const svg = gaugeSvg(picture({ line: 'Hard · HoDoKu 773 <&>' }));
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ')).toBe(true);
    expect(svg).toContain('<title>Hard · HoDoKu 773 &lt;&amp;&gt;, sudokui.app</title>');
    expect(svg).not.toContain('<&>');
  });
});
