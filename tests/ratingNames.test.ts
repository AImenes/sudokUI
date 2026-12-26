/**
 * Whose number it is. The app shows HoDoKu's rating, and since 24 December
 * 2026 a player can choose sudokUI's own instead, so a number that leaves
 * the header says HoDoKu's name with it: in every line the app shares,
 * under the shared picture, on the advent calendar's doors and in the title
 * of a door's page. The older developer figure, a sum of step prices, is
 * "path cost", never a sudokUI rating. (The lines as they are sent are held
 * by tests/dailyTimes.test.ts, the doors and the developer dialog in the
 * browser by tests/e2e/advent.spec.ts and developerTools.spec.ts.)
 */
import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/engine/ratings';
import { makeTranslator } from '../src/content/i18n';
import type { Lang } from '../src/state/settings';
import { SHARE, shareCopy, renderSharePage, levelName, sharePath } from '../src/content/share';
import { BOARD_SIZE } from '../src/content/boardSvg';
import { positionSvg } from '../src/content/boardImage';
import { RATING_POINTS } from '../src/content/rating';
import { readFileSync } from 'node:fs';
import nb from '../src/content/locales/app.nb';
import es from '../src/content/locales/app.es';
import de from '../src/content/locales/app.de';
import fr from '../src/content/locales/app.fr';
import learnNb from '../src/content/locales/nb';
import learnEs from '../src/content/locales/es';
import learnDe from '../src/content/locales/de';
import learnFr from '../src/content/locales/fr';

const LANGS: Lang[] = ['en', 'nb', 'es', 'de', 'fr'];
const TABLES = { nb: nb.ui, es: es.ui, de: de.ui, fr: fr.ui };
const T = { en: makeTranslator('en'), nb: makeTranslator('nb', nb), es: makeTranslator('es', es), de: makeTranslator('de', de), fr: makeTranslator('fr', fr) };
const NBSP = '\u00a0';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

describe('a rating says whose it is', () => {
  it('in every sentence of the app that holds one, in every language', () => {
    let held = 0;
    for (const [lang, table] of Object.entries(TABLES))
      for (const [key, text] of Object.entries(table)) {
        if (!key.includes('{score}')) continue;
        held++;
        // {system} is the name itself, HoDoKu or sudokUI (a step's price in the hint panel); SE is the third scale, in the rating card alone
        const named = (s: string) => /HoDoKu|sudokUI|\bSE\b|\{system\}/.test(s.replace('sudokui.app', ''));
        expect(named(key), key).toBe(true);
        expect(named(text), `${lang}: ${text}`).toBe(true);
      }
    expect(held).toBeGreaterThan(60);
  });

  it('in every title and description of a shared address', () => {
    for (const lang of LANGS)
      for (const [field, text] of Object.entries(SHARE[lang])) if (text.includes('{score}')) expect(text, `${lang} ${field}`).toContain('HoDoKu');
  });

  it('in the title of a door’s page, whose address and description stay as they were', () => {
    const titles = {
      en: 'Door 24 · Hard (HoDoKu 1018) · sudokUI advent calendar',
      nb: 'Luke 24 · Vanskelig (HoDoKu 1018) · julekalenderen i sudokUI',
      es: 'Casilla 24 · Difícil (HoDoKu 1018) · calendario de adviento de sudokUI',
      de: 'Türchen 24 · Schwer (HoDoKu 1018) · sudokUI-Adventskalender',
      fr: 'Porte 24 · Difficile (HoDoKu 1018) · calendrier de l’Avent sudokUI'
    };
    const template = readFileSync('index.html', 'utf8');
    for (const lang of LANGS) {
      const p = { lang, puzzle: EASY, level: 'Hard' as const, score: 1018, advent: { year: 2026, door: 24, date: '2026-12-24', open: true } };
      expect(shareCopy(p).title).toBe(titles[lang as keyof typeof titles]);
      expect(renderSharePage(template, p)).toContain(`<title>${titles[lang as keyof typeof titles]}</title>`);
      // the longest band's name fits too (a title is cut past 75 characters)
      for (const level of LEVELS) expect(shareCopy({ ...p, level }).title.length, `${lang} ${level}`).toBeLessThanOrEqual(75);
      expect(shareCopy(p).description, lang).toMatch(/HoDoKu.* 1018\./);
      expect(sharePath(p)).toBe(`${lang === 'en' ? '' : `/${lang}`}/advent/2026/24`);
      // a door still locked shows neither its level nor its number
      expect(shareCopy({ lang, puzzle: '', advent: { ...p.advent, open: false } }).title).not.toMatch(/HoDoKu|\{/);
    }
  });
});

describe('the line under a shared picture', () => {
  /** every line the Share dialog writes there (src/ui/Dialogs.tsx, footer), with the longest of its numbers */
  const lines = (lang: keyof typeof T) => {
    const t = T[lang];
    return LEVELS.flatMap((l) => {
      const level = t.level(l);
      return [
        t('sudokui.app · {level} · HoDoKu\u00a0{score}', { level, score: 12345 }),
        t('sudokui.app · Daily #{no} · {level} · HoDoKu\u00a0{score}', { no: 451, level, score: 3376 }),
        t('sudokui.app · Daily #{no} · {level} · HoDoKu\u00a0{score}', { no: 1451, level, score: 12345 }),
        t('sudokui.app · Advent door {door} · {level} · HoDoKu\u00a0{score}', { door: 24, level, score: 1018 })
      ];
    });
  };

  it('ends in HoDoKu’s name and its number, never parted, in every language', () => {
    for (const lang of LANGS) for (const line of lines(lang as keyof typeof T)) expect(line, lang).toMatch(new RegExp(`^sudokui\\.app · .+ · HoDoKu${NBSP}\\d+$`));
    expect(lines('en')[0]).toBe(`sudokui.app · Easy · HoDoKu${NBSP}12345`);
  });

  it('fits the picture, a little smaller where it is long: no line runs off its edge, in the widest font', () => {
    // DejaVu Sans bold, the widest a browser falls back on, takes at most 0.62 of the
    // type's size per character of these lines (measured in the browser); the line is
    // centred on the grid, 276 units from the picture's right edge
    const room = 2 * (BOARD_SIZE - 294);
    const sizeOf = (footer: string) => Number(/\.ft\{font-size:([\d.]+)px/.exec(positionSvg({ cells: [], autoCandidates: false, footer }))![1]);
    for (const lang of LANGS)
      for (const line of lines(lang as keyof typeof T)) {
        const size = sizeOf(line);
        expect(size * 0.62 * line.length, `${lang}: ${line}`).toBeLessThanOrEqual(room);
        // and never much smaller than the plain size
        expect(size, `${lang}: ${line}`).toBeGreaterThanOrEqual(13.5);
      }
    expect(sizeOf('sudokui.app')).toBe(15);
    expect(sizeOf(`sudokui.app · Hard · HoDoKu${NBSP}1148`)).toBe(15);
    // a line longer than any there is today steps down, it is not cut
    expect(sizeOf('x'.repeat(87))).toBe(10);
  });
});

describe('sudokUI’s two figures', () => {
  it('the developer figure is called path cost, and no string calls it a rating or takes HoDoKu’s from it', () => {
    for (const [lang, table] of Object.entries(TABLES)) {
      expect(Object.keys(table), lang).toEqual(expect.arrayContaining(['Show path cost', 'Path cost', 'Path cost time', 'No path cost available']));
      for (const key of Object.keys(table)) expect(key).not.toMatch(/(Show|No) sudokUI rating|sudokUI rating time|official rating/);
    }
    const source = readFileSync('src/ui/DeveloperTools.tsx', 'utf8');
    expect(source).not.toMatch(/score\s*[-−]\s*\w+\.score|sudokUI [-−] HoDoKu/);
  });

  it('the rating page says that sudokUI’s own rating is there, as a preview, with HoDoKu’s as the default, in every language', () => {
    const at = RATING_POINTS.findIndex((p) => p.title === 'sudokUI’s own rating, a preview');
    expect(at).toBeGreaterThan(-1);
    const words = {
      en: [RATING_POINTS, /preview/, 'Puzzle rating'],
      nb: [learnNb.rating.points, /forhåndsversjon/, '«Vanskelighetsgrad»'],
      es: [learnEs.rating.points, /versión preliminar/, '«Dificultad del sudoku»'],
      de: [learnDe.rating.points, /Vorabversion/, '„Bewertung des Sudokus“'],
      fr: [learnFr.rating.points, /version préliminaire/, '«\u202fDifficulté de la grille\u202f»']
    } as const;
    const TUNED_ON = {
      en: /solving times from two other sites/,
      nb: /tider fra to andre nettsteder/,
      es: /tiempos de resolución de otros dos sitios/,
      de: /Lösungszeiten zweier anderer Websites/,
      fr: /temps de résolution de deux autres sites/
    };
    for (const [lang, [points, preview, setting]] of Object.entries(words)) {
      const p = points[at];
      expect(p.title, lang).toMatch(preview);
      expect(p.text, lang).toMatch(preview);
      // where its numbers come from, and no "500 points is twice the work"
      expect(p.text, lang).toMatch(TUNED_ON[lang as keyof typeof TUNED_ON]);
      expect(p.text, lang).not.toMatch(/500/);
      expect(p.text, lang).toContain(setting);
    }
  });
});
