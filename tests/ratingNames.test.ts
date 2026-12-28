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
import { RATING_GUIDE } from '../src/content/ratingGuide';
import { GLOSSARY } from '../src/content/glossary';
import { linkGlossary } from '../src/content/glossaryLinks';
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

// docs/translations.md: a puzzle's number and the player's own have a word each, so that neither is taken for the other.
// English has one word for both, and says whose it is where it matters
describe('a puzzle’s number and the player’s own are two words', () => {
  const PLAYERS = { nb: /rating/i, es: /puntuaci[oó]n/i, de: /\bWertung/, fr: /\bcotes?\b/i };
  const PUZZLES = { nb: /vanskelighetsgrad/i, es: /dificultad/i, de: /Bewertung/, fr: /difficulté/i };
  // (a level is HoDoKu's, and a player has none)
  const LEVELS_WORD = { nb: /nivået ditt/i, es: /tu nivel/i, de: /deine[rm]? (?:Stufe|Niveau)/i, fr: /votre niveau/i };
  /** whether the English is about the player's rating ("your sudokUI rating"), and whether it is about both */
  const ofPlayer = /\b(?:your|my|personal)(?: sudokUI)? rating|rating of your own|a rating and a title|^Rating now$|^Puzzles in rating history$/i;
  // the section of Settings holds both, and so do the sentences that name it
  const ofBoth = /^Ratings$|\bin Ratings\b|\{ratings\}/;
  /** what is about a puzzle's rating once the player's is taken out of the sentence; "Rating…" and its like are the act */
  const ofPuzzle = (key: string) => /\bratings?\b/i.test(key.split('||')[0].replace(/\{\w+\}/g, ''));

  it('in every sentence of the app, in every language but English', () => {
    let held = 0;
    for (const [lang, table] of Object.entries(TABLES) as [keyof typeof PLAYERS, Record<string, string>][])
      for (const [key, text] of Object.entries(table)) {
        const words = text.replace(/\{\w+\}/g, '');
        if (ofPlayer.test(key)) expect(words, `${lang}: ${key}`).toMatch(PLAYERS[lang]);
        else if (ofPuzzle(key) && !ofBoth.test(key)) {
          held++;
          expect(words, `${lang}: ${key}`).not.toMatch(PLAYERS[lang]);
        }
        expect(words, `${lang}: ${key}`).not.toMatch(LEVELS_WORD[lang]);
      }
    expect(held).toBeGreaterThan(200);
  });

  it('in the comparison: its heading, its guide, its spoken name and the dial', () => {
    for (const lang of ['nb', 'es', 'de', 'fr'] as const) {
      const t = T[lang];
      for (const text of [t('Rating guide'), t('Compare and switch puzzle ratings'), t('Tap the number on the board to compare all three ratings or switch the one you see.'), t('In New, the dial finds a puzzle near the sudokUI rating you choose.'), RATING_GUIDE[lang].action]) {
        expect(text, lang).toMatch(PUZZLES[lang]);
        expect(text, lang).not.toMatch(PLAYERS[lang]);
      }
      expect(t('Why the ratings differ'), lang).not.toMatch(PLAYERS[lang]);
    }
  });

  it('the glossary explains each number under its own name, and no name is said to be HoDoKu’s alone when it is not', () => {
    const LEARN = { nb: learnNb, es: learnEs, de: learnDe, fr: learnFr };
    const entry = (id: string) => GLOSSARY.find((e) => e.id === id)!;
    expect(entry('rating').aka).not.toContain('puzzle score');
    for (const id of ['sudokui-rating', 'se-rating']) expect(entry('rating').see).toContain(id);
    for (const [lang, learn] of Object.entries(LEARN) as [keyof typeof LEARN, (typeof LEARN)['nb']][]) {
      for (const id of ['rating', 'sudokui-rating', 'se-rating']) {
        const { term, definition } = learn.glossary[id];
        expect(term, `${lang} ${id}`).toMatch(PUZZLES[lang]);
        // (HoDoKu's own entry speaks of its techniques' scores too, which are puntuaciones in Spanish)
        expect(id === 'rating' ? term : `${term} ${definition}`, `${lang} ${id}`).not.toMatch(PLAYERS[lang]);
      }
      expect(learn.glossary['personal-rating'].term, lang).toMatch(PLAYERS[lang]);
    }
  });

  it('and none of the three new entries sends the word rating to HoDoKu’s', () => {
    for (const [lang, texts] of [['en', undefined], ['nb', learnNb.glossary], ['es', learnEs.glossary], ['de', learnDe.glossary], ['fr', learnFr.glossary]] as const)
      for (const id of ['sudokui-rating', 'se-rating', 'personal-rating']) {
        const { definition } = texts?.[id] ?? GLOSSARY.find((e) => e.id === id)!;
        expect(linkGlossary(definition, id, lang, texts).map((part) => part.term), `${lang} ${id}`).not.toContain('rating');
      }
  });

  it('the rating’s button in the top bar is named for the words on it, so that a voice finds it', () => {
    for (const lang of LANGS) {
      const t = T[lang as keyof typeof T];
      // (the colon is not said)
      const said = (key: string) => t(key, { score: 862 }).replace(/\s*:/, '');
      expect(said('HoDoKu rating {score}. Compare and switch puzzle ratings').startsWith(`${t("HoDoKu rating||the puzzle's score, before the number")} 862. `), lang).toBe(true);
      expect(said('sudokUI rating: {score}. Compare and switch puzzle ratings').startsWith(`${t("sudokUI rating||the puzzle's number, before it")} 862. `), lang).toBe(true);
    }
  });

  it('the dial in New and the gauge in the top bar are two things with two names', () => {
    const names = { en: [/\bdial\b/, /\bgauge\b/i], nb: [/skiven/, /måler/i], es: [/\bdial\b/, /indicador/i], de: [/Skala/, /anzeige/i], fr: [/cadran/, /jauge/i] } as const;
    for (const lang of LANGS) {
      const t = T[lang as keyof typeof T];
      const [dial, gauge] = names[lang as keyof typeof names];
      const near = t('In New, the dial finds a puzzle near the sudokUI rating you choose.');
      expect(near, lang).toMatch(dial);
      expect(near, lang).not.toMatch(gauge);
      expect(t('Show rating gauge'), lang).toMatch(gauge);
      expect(t('Show rating gauge'), lang).not.toMatch(dial);
      expect(t('The gauge uses the HoDoKu scale.'), lang).toMatch(gauge);
      // the sentence that names both: the dial in New first, then the gauge that only HoDoKu has
      const both = t('Your choice sets the number on the board, in the browser tab, at the finish and on the dial in New. On a small screen H marks HoDoKu. Only HoDoKu has a gauge in the top bar. Import always shows HoDoKu and adds sudokUI when selected.');
      const only = both.split('. ').find((s) => gauge.test(s))!;
      expect(only, lang).toMatch(/HoDoKu/);
      expect(only, lang).not.toMatch(dial);
      expect(both.split('. ')[0], lang).toMatch(dial);
      expect(both.split('. ')[0], lang).not.toMatch(gauge);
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
