/**
 * The rating page's rating (src/ratePage/ratePage.ts, words.ts; the page
 * itself, src/content/learnPages.ts ratingForm), apart from the browser,
 * which tests/e2e/ratePage.spec.ts drives: the page reads a pasted text as
 * Import reads it and refuses what Import refuses, in Import's words
 * (src/content/importRead.ts, importWords.ts); the engine's worker answers
 * with the rating Load gives the puzzle and with its crux, the Steps
 * panel's (worker.ts, explainRating); the words the page's script says
 * are exactly the keys its files use, each in Norwegian and Spanish, and
 * travel in the page by their place; the page carries them and its script's
 * address, the solver's page keeps its own box as it was, and nothing
 * reaches a search engine but the page's own copy.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from '../scripts/i18n-source';
import { PAGE_KEYS, pageWords, translatorOf } from '../src/ratePage/words';
import type { PageWords } from '../src/ratePage/words';
import { readForPage, readImportText, targetOf } from '../src/content/importRead';
import { refusalText, unreadText, faultReason } from '../src/content/importWords';
import { explainRating } from '../src/engine/worker';
import { ratePuzzle } from '../src/engine/humanSolver';
import { cruxIndex } from '../src/engine/generator';
import { SOLVE_ORDER, TECHS } from '../src/engine/ratings';
import { encodePosition } from '../src/state/positionCode';
import { parseGrid } from '../src/engine/board';
import { formatPencilGrid } from '../src/content/textGrid';
import { compressToBase64 } from '../src/content/lzString';
import { buildLearnPages, DEV_RATE_SCRIPT } from '../src/content/learnPages';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import * as namesNb from '../src/content/locales/names.nb';
import * as namesEs from '../src/content/locales/names.es';

const HOST = 'localhost:4173';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a Hard puzzle: 1348 */
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** the Washington Post puzzle of November 2026: Unfair 1322 with uniqueness */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';

const cellsOf = (puzzle: string) => {
  const grid = parseGrid(puzzle)!;
  return [...puzzle].map((ch, i) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: ch === '.' ? grid.cands[i] : 0, excluded: 0, colors: [] as number[] }));
};

const fpuzzles = (puzzle: string) =>
  `https://www.f-puzzles.com/?load=${compressToBase64(
    JSON.stringify({ size: 9, grid: Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => (puzzle[r * 9 + c] === '.' ? {} : { value: Number(puzzle[r * 9 + c]), given: true }))) })
  )}`;

describe('the words the page’s script says', () => {
  const source = readSource();
  /** the files whose keys the page carries: the script, its words, and Load's refusals it borrows */
  const PAGE_FILES = ['src/ratePage/ratePage.ts', 'src/ratePage/words.ts', 'src/content/importWords.ts'];
  const used = [...source.uiKeys.entries()].filter(([, places]) => places.some((p) => PAGE_FILES.includes(p.file))).map(([key]) => key);

  it('are exactly the keys its files use, each once', () => {
    expect(new Set(PAGE_KEYS).size).toBe(PAGE_KEYS.length);
    expect([...used].sort()).toEqual([...PAGE_KEYS].sort());
  });

  it('are the app’s own, in Norwegian and Spanish', () => {
    for (const key of PAGE_KEYS) {
      expect(uiNb[key], `nb ${key}`).toBeTruthy();
      expect(uiEs[key], `es ${key}`).toBeTruthy();
    }
  });

  it('travel in the page by their place, the words alone, and read back as the app says them', () => {
    const nb = pageWords('nb', { ui: uiNb, levels: namesNb.levels, techNames: namesNb.techNames });
    expect(nb.ui).toHaveLength(PAGE_KEYS.length);
    expect(nb.ui).not.toContain(null);
    // the English stays out of the page: only the words
    expect(JSON.stringify(nb)).not.toContain('Reveal the crux');
    const t = translatorOf(JSON.parse(JSON.stringify(nb)) as PageWords);
    expect(t('Reveal the crux')).toBe('Vis nøkkeltrinnet');
    expect(t('{level} · HoDoKu {score}', { level: t.level('Hard'), score: 1348 })).toBe('Vanskelig · HoDoKu 1348');
    expect(t('Rating…')).toBe('Regner ut vanskelighetsgraden…');
    expect(nb.app).toBe('/nb/');
    expect(nb.learn).toBe('/nb/learn/');
    expect(nb.techs.HIDDEN_SINGLE).toBe('Skjult singel');
    // English carries nothing: its words are the keys
    const en = pageWords('en');
    expect(en).toEqual({ lang: 'en', app: '/', learn: '/learn/', ui: [], levels: {}, techs: {} });
    const te = translatorOf(en);
    expect(te('Reveal the crux')).toBe('Reveal the crux');
    expect(te.level('Unfair')).toBe('Unfair');
    // a word the language lacks reads English, as in the app
    const es = translatorOf({ ...pageWords('es', { ui: uiEs, levels: namesEs.levels, techNames: namesEs.techNames }), ui: [] });
    expect(es('Play this puzzle in sudokUI')).toBe('Play this puzzle in sudokUI');
  });
});

describe('a pasted text, read as Import reads it', () => {
  it('rates what Load would open, in every form Import takes', () => {
    const lines = Array.from({ length: 9 }, (_, r) => HARD.slice(r * 9, r * 9 + 9)).join('\n');
    const spaced = HARD.replace(/\./g, '0').replace(/(.{9})/g, '$1 ');
    const texts = [HARD, HARD.replace(/\./g, '0'), lines, spaced, formatPencilGrid(cellsOf(HARD), false, 'exhaustive'), `https://sudokui.app/p/${HARD}`, `https://sudokui.app/#p=${HARD}`, `http://${HOST}/nb/p/${HARD}`, fpuzzles(HARD)];
    for (const text of texts) {
      const read = readForPage(text, HOST);
      expect(read.kind, text).toBe('puzzle');
      if (read.kind === 'puzzle') expect(read.target.puzzle, text).toBe(HARD);
      // the same puzzle as the Import dialog's rating reads
      expect(read.kind === 'puzzle' && read.target, text).toEqual(targetOf(readImportText(text, HOST)));
    }
  });

  it('rates a position link’s givens, and the puzzle under them where the position cannot be read', () => {
    const position = encodePosition(cellsOf(WAPO), false);
    expect(readForPage(`https://sudokui.app/#s=${position}`, HOST)).toEqual({ kind: 'puzzle', target: { puzzle: WAPO, resumes: false }, position: true });
    expect(readForPage(`https://sudokui.app/p/${EASY}#s=${position}`, HOST)).toEqual({
      kind: 'puzzle',
      target: { puzzle: WAPO, resumes: false, fallback: { puzzle: EASY, resumes: true } },
      position: false
    });
    // cut short: the puzzle under it, or, with none, Import's words for a link cut off
    expect(readForPage(`https://sudokui.app/p/${EASY}#s=${position.slice(0, 40)}`, HOST)).toEqual({ kind: 'puzzle', target: { puzzle: EASY, resumes: true }, position: false });
    expect(readForPage(`https://sudokui.app/#s=${position.slice(0, 40)}`, HOST)).toEqual({ kind: 'refused', why: { position: 'cut' } });
    expect(readForPage('https://sudokui.app/#s=!!!', HOST)).toEqual({ kind: 'refused', why: { position: 'unreadable' } });
  });

  it('sends a day’s address to the app, which names a day rather than a puzzle', () => {
    expect(readForPage('https://sudokui.app/daily/2026-12-09', HOST).kind).toBe('day');
    expect(readForPage('https://sudokui.app/nb/advent/2026/9', HOST).kind).toBe('day');
    // a position shared on a day's address is rated as its givens, the day kept for a refusal
    const position = encodePosition(cellsOf(WAPO), false);
    const read = readForPage(`https://sudokui.app/daily/2026-12-09#s=${position}`, HOST);
    expect(read).toMatchObject({ kind: 'puzzle', target: { puzzle: WAPO, resumes: false }, position: true, day: { daily: { date: '2026-12-09' } } });
  });

  it('refuses what Import refuses before any puzzle is checked, in Import’s words', () => {
    const t = translatorOf(pageWords('en'));
    const short = readForPage(HARD.slice(1), HOST);
    expect(short).toEqual({ kind: 'refused', why: { unread: HARD.slice(1) } });
    expect(unreadText(HARD.slice(1), t)).toBe(
      'A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a link from SudokuPad, f-puzzles, Sudoku Exchange or sudoku.coach.'
    );
    const grid = Array.from({ length: 9 }, () => '1 2 3').join('\n');
    expect(readForPage(grid, HOST)).toEqual({ kind: 'refused', why: { unread: grid } });
    expect(unreadText(grid, t)).toContain('The pencil-mark grid could not be read');
    const variant = readForPage('https://sudokupad.app/abc123', HOST);
    expect(variant.kind).toBe('refused');
    if (variant.kind === 'refused' && 'link' in variant.why) expect(refusalText(variant.why.link, t)).toContain('SudokuPad');
    // in Norwegian, the app's own words
    const nb = translatorOf(pageWords('nb', { ui: uiNb, levels: namesNb.levels, techNames: namesNb.techNames }));
    expect(faultReason(nb, { fault: 'several' })).toBe(uiNb['The puzzle has more than one solution.']);
  });
});

describe('the engine’s answer for the page', () => {
  it('is the rating Load gives the puzzle, HoDoKu’s with uniqueness on, and the crux the Steps panel marks', () => {
    for (const puzzle of [EASY, HARD, WAPO]) {
      const answer = explainRating(puzzle);
      const rating = ratePuzzle(puzzle, SOLVE_ORDER)!;
      const crux = rating.steps[cruxIndex(rating.steps)].tech;
      expect(answer).toEqual({ score: rating.score, level: rating.level, crux });
    }
    expect(explainRating(HARD)).toEqual({ score: 1348, level: 'Hard', crux: expect.any(String) });
    expect(explainRating(WAPO)).toMatchObject({ score: 1322, level: 'Unfair' });
    // the crux is the single most expensive step: no step of the path costs more
    const steps = ratePuzzle(HARD, SOLVE_ORDER)!.steps;
    const { crux } = explainRating(HARD) as { crux: keyof typeof TECHS };
    expect(Math.max(...steps.map((s) => TECHS[s.tech].score))).toBe(TECHS[crux].score);
  });

  it('says why Load would refuse a puzzle, and nothing more', () => {
    expect(explainRating(EASY.replace(/[1-9]/g, '.'))).toEqual({ fault: { fault: 'few', givens: 0 } });
    expect(explainRating('11' + EASY.slice(2))).toMatchObject({ fault: { fault: 'clash' } });
    let several = EASY;
    for (let i = 0; i < 81 && !('fault' in explainRating(several)); i++) if (several[i] !== '.') several = several.slice(0, i) + '.' + several.slice(i + 1);
    expect(explainRating(several)).toEqual({ fault: { fault: 'several' } });
  });
});

describe('the page', () => {
  const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
  const page = (url: string) => pages.find((p) => p.url === url)!.html;

  it('rates on the page in every language: its box, its quiet region, its words, and its script imported only on Rate', () => {
    for (const [url, rate, label] of [
      ['/sudoku-difficulty-rating/', 'Rate this puzzle', 'Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine'],
      ['/nb/sudoku-difficulty-rating/', 'Vurder denne oppgaven', 'Lim inn en oppgave: 81 tegn'],
      ['/es/sudoku-difficulty-rating/', 'Puntuar este sudoku', 'Pega un sudoku: 81 caracteres']
    ]) {
      const html = page(url);
      expect(html, url).toContain(`<button type="submit" class="cta">${rate}</button>`);
      expect(html, url).toContain(label);
      expect(html, url).toContain('<div id="rate-result" class="rated" hidden></div>');
      expect(html, url).toContain('<p id="rate-said" class="sr-only" aria-live="polite"></p>');
      expect(html, url).toContain('<p id="rate-error" role="alert"></p>');
      // the script is imported on the first press, never loaded with the page
      expect(html, url).toContain('import("/assets/ratePage-TEST.js")');
      expect(html, url).not.toMatch(/<script[^>]+src=/);
      expect(html, url).not.toContain('modulepreload');
      // the old way, the app with the puzzle at once, is gone from the button
      expect(html, url).not.toContain("location.href = '");
      // without JavaScript, the way to the app's Import
      expect(html, url).toMatch(/<noscript><p>[^<]*<a href="\/(nb\/|es\/)?">/);
      // the words, by their place
      const words = JSON.parse(/<script type="application\/json" id="rate-words">([\s\S]*?)<\/script>/.exec(html)![1]) as PageWords;
      expect(words.lang).toBe(url.startsWith('/nb/') ? 'nb' : url.startsWith('/es/') ? 'es' : 'en');
      expect(words.ui.length).toBe(words.lang === 'en' ? 0 : PAGE_KEYS.length);
    }
    // the dev server serves the source
    expect(buildLearnPages().find((p) => p.url === '/sudoku-difficulty-rating/')!.html).toContain(`import(${JSON.stringify(DEV_RATE_SCRIPT)})`);
  });

  it('says the puzzle is rated on the device and never sent, and what is counted, linking the privacy page', () => {
    expect(page('/sudoku-difficulty-rating/')).toContain(
      'The puzzle is rated here, on your own device, by the same engine as the app, and is never sent anywhere: only a count that a rating was shown, or that its picture was saved, goes to sudokUI, as the <a href="/privacy/">privacy page</a> explains.'
    );
    expect(page('/nb/sudoku-difficulty-rating/')).toContain('slik <a href="/nb/privacy/">personvernsiden</a> forklarer');
    expect(page('/es/sudoku-difficulty-rating/')).toContain('como explica la <a href="/es/privacy/">página de privacidad</a>');
    for (const html of pages.map((p) => p.html)) expect(html).not.toContain('The puzzle opens in sudokUI with its HoDoKu rating');
  });

  it('is built as an entry of its own, which keeps its exports, and stays out of the app’s precache', () => {
    const config = readFileSync('vite.config.ts', 'utf8');
    expect(config).toContain("ratePage: resolve(__dirname, 'src/ratePage/ratePage.ts')");
    expect(config).toContain("preserveEntrySignatures: 'exports-only'");
    expect(config).toMatch(/globIgnores: \[[^\]]*'assets\/ratePage-\*\.js'/);
    // and the Learn build finds it by that name
    expect(readFileSync('scripts/build-learn.ts', 'utf8')).toContain('/^ratePage-[\\w-]+\\.js$/');
  });

  it('keeps the solver page’s box as it was: the puzzle opens in the app', () => {
    for (const url of ['/sudoku-solver/', '/nb/sudoku-solver/', '/es/sudoku-solver/']) {
      const html = page(url);
      expect(html, url).toContain("location.href = '");
      expect(html, url).toContain('#p=');
      expect(html, url).not.toContain('rate-words');
      expect(html, url).not.toContain('ratePage');
    }
  });
});
