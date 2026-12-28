/**
 * The rating page's rating (src/ratePage/ratePage.ts, words.ts; the page
 * itself, src/content/learnPages.ts ratingForm), apart from the browser,
 * which tests/e2e/ratePage.spec.ts drives: the page reads a pasted text as
 * Import reads it and refuses what Import refuses, in Import's words
 * (src/content/importRead.ts, importWords.ts); the engine's worker answers
 * with the rating Load gives the puzzle and with its crux, the Steps
 * panel's (worker.ts, explainRating); the words the page's script says
 * are exactly the keys its files use, each in every language, and travel in
 * the page by their place; the page carries them and its script's address,
 * and leads to the article about sudokUI's own rating; the solver's page
 * keeps its own box as it was, and nothing reaches a search engine but the
 * page's own copy. The pictures of the two ratings above HoDoKu's:
 * tests/scaleImage.test.ts; the article: tests/ourRating.test.ts.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from '../scripts/i18n-source';
import { PAGE_KEYS, pageWords, translatorOf } from '../src/ratePage/words';
import { onThisSite } from '../src/ratePage/ratePage';
import type { PageWords } from '../src/ratePage/words';
import { readForPage, readImportText, targetOf } from '../src/content/importRead';
import { refusalText, unreadText, faultReason, SOURCE_NAMES } from '../src/content/importWords';
import { explainRating } from '../src/engine/worker';
import { ratePuzzle } from '../src/engine/humanSolver';
import { hodokuFigure } from '../src/engine/published';
import { rateHodoku } from '../src/rater/rate';
import { SOLVE_ORDER, TECHS } from '../src/engine/ratings';
import type { Tech } from '../src/engine/ratings';
import { encodePosition } from '../src/state/positionCode';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { puzzleFault } from '../src/engine/validity';
import { formatPencilGrid } from '../src/content/textGrid';
import { compressToBase64 } from '../src/content/lzString';
import { buildLearnPages, DEV_RATE_SCRIPT } from '../src/content/learnPages';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import uiDe from '../src/content/locales/ui.de';
import uiFr from '../src/content/locales/ui.fr';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import engineNb from '../src/content/locales/engine.nb';
import engineEs from '../src/content/locales/engine.es';
import { renderHome } from '../src/content/home';
import { SHARE } from '../src/content/share';
import { ADVENT_PAGE } from '../src/content/adventPage';
import { WHY } from '../src/content/why';
import { YOUTUBERS, CREATORS } from '../src/content/youtubers';
import * as namesNb from '../src/content/locales/names.nb';
import * as namesEs from '../src/content/locales/names.es';
import { softHyphens, nameIfBroken, headingHtml } from '../src/content/softHyphens';
import { scriptsOf, withoutScripts, withoutTags } from './htmlText';

const HOST = 'localhost:4173';

/**
 * The other puzzle sites Import reads links from, the guide a worked
 * example was taken from, and the program whose rating scale the Intuition
 * guide quotes, however they are written: the app and the pages name none
 * of them (the owner, 9 December 2026: "remove the competitors names, and
 * just say other sudoku services"; only HoDoKu is credited). Import still
 * reads their links; only their names are gone from what people read.
 */
const OTHER_SITES = /sudoku ?pad|f-?puzzles|sudoku ?exchange|sudoku\.coach|sudoku ?wiki|sudoku ?explainer/gi;
const namedSites = (text: string) => [...text.matchAll(OTHER_SITES)].map((m) => m[0]);
/** a file of the repository as text */
const text = (file: string) => new TextDecoder().decode(readFileSync(file));
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** HoDoKu's Unfair 1398; sudokUI's engine rated it Hard 1348 */
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** the Washington Post puzzle of November 2026: HoDoKu's Extreme 3376; sudokUI's engine rated it Unfair 1322 */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
/** HoDoKu's Hard 1410 (sudokUI's engine: Unfair 1606); the priciest step of HoDoKu's path (an XYZ-Wing) is not the technique latest in its order (Unique Rectangle Type 3) */
const UR3 = '.8.5.6........817..3.9...8..71...2....9...5....3...84..6...5.1..926........3.4.9.';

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
  /** the files whose keys the page carries: the script, its words, Load's refusals it borrows, and how sudokUI's own rating is written */
  const PAGE_FILES = ['src/ratePage/ratePage.ts', 'src/ratePage/words.ts', 'src/content/importWords.ts', 'src/ui/ownRatingText.ts'];
  const used = [...source.uiKeys.entries()].filter(([, places]) => places.some((p) => PAGE_FILES.includes(p.file))).map(([key]) => key);

  it('are exactly the keys its files use, each once', () => {
    expect(new Set(PAGE_KEYS).size).toBe(PAGE_KEYS.length);
    expect([...used].sort()).toEqual([...PAGE_KEYS].sort());
  });

  it('are the app’s own, in every language', () => {
    for (const [lang, ui] of Object.entries({ nb: uiNb, es: uiEs, de: uiDe, fr: uiFr })) for (const key of PAGE_KEYS) expect(ui[key], `${lang} ${key}`).toBeTruthy();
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
      "A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a puzzle's link from another sudoku site that sudokUI can read."
    );
    const grid = Array.from({ length: 9 }, () => '1 2 3').join('\n');
    expect(readForPage(grid, HOST)).toEqual({ kind: 'refused', why: { unread: grid } });
    expect(unreadText(grid, t)).toContain('The pencil-mark grid could not be read');
    const variant = readForPage('https://sudokupad.app/abc123', HOST);
    expect(variant.kind).toBe('refused');
    // a short id: where to find a link that carries the puzzle, without the site's name
    if (variant.kind === 'refused' && 'link' in variant.why)
      expect(refusalText(variant.why.link, t)).toBe(
        "This short link only works on the site it came from. Copy a link that carries the puzzle itself from that site's share or export menu, or paste the puzzle as 81 characters."
      );
    // in Norwegian, the app's own words
    const nb = translatorOf(pageWords('nb', { ui: uiNb, levels: namesNb.levels, techNames: namesNb.techNames }));
    expect(faultReason(nb, { fault: 'several' })).toBe(uiNb['The puzzle has more than one solution.']);
  });
});

describe('a day’s address sent to the app', () => {
  it('stays on this site, whatever host or slashes the pasted address had', () => {
    const here = 'https://sudokui.app';
    const at = (text: string) => onThisSite(new URL(text), here);
    expect(at('https://sudokui.app/nb/daily/2026-12-08')).toBe('/nb/daily/2026-12-08');
    expect(at('https://sudokui.app/advent/2026/3?x=1#s=abc')).toBe('/advent/2026/3?x=1#s=abc');
    expect(at('https://sudokui.app/fr/advent/2026/03/?vs=123#s=abc')).toBe('/fr/advent/2026/3?vs=123#s=abc');
    expect(at('https://sudokui.app/es/#daily')).toBe('/es/#daily');
    expect(at('https://sudokui.app/nb/daily/2026-12-08?vs=120&note=a%26b#s=a%2Bb%3D')).toBe('/nb/daily/2026-12-08?vs=120&note=a%26b#s=a%2Bb%3D');
    expect(at('https://sudokui.app/de/#daily&s=ab%23cd')).toBe('/de/#daily&s=ab%23cd');
    expect(at('https://sudokui.app/de/daily/2026-02-30')).toBe('');
    expect(at('https://sudokui.app/advent/2026/25')).toBe('');
    expect(at('https://sudokui.app/unrelated')).toBe('');
    // a path that starts with "//" (or "/\\", which a browser reads the same) would name another site
    for (const crafted of ['https://sudokui.app//example.org/#daily', 'https://sudokui.app/\\\\example.org/#daily', 'https://sudokui.app///example.org/x#daily']) {
      const to = at(crafted);
      expect(new URL(to, here).origin, crafted).toBe(here);
      expect(to.startsWith('//'), crafted).toBe(false);
      expect(to, crafted).toBe('/#daily');
    }
  });
});

describe('the engine’s answer for the page', () => {
  it('is the rating Load gives the puzzle, HoDoKu’s, and its crux: the single most expensive step of HoDoKu’s path, the one the figure comes from', () => {
    /** the crux as the glossary defines it, worked out here rather than by the app's own helper: the first step of HoDoKu's path whose technique scores highest; none for a path of singles alone */
    const priciest = (puzzle: string) => {
      const steps = rateHodoku(puzzle)!.steps.map((s) => s.type as Tech);
      const top = Math.max(...steps.map((t) => TECHS[t].score));
      const tech = steps.find((t) => TECHS[t].score === top)!;
      return TECHS[tech].category === 'Singles' ? null : tech;
    };
    for (const puzzle of [EASY, HARD, WAPO]) {
      expect(explainRating(puzzle)).toEqual({ ...hodokuFigure(puzzle), crux: priciest(puzzle) });
    }
    expect(explainRating(HARD)).toEqual({ score: 1398, level: 'Unfair', crux: expect.any(String) });
    expect(explainRating(WAPO)).toMatchObject({ score: 3376, level: 'Extreme' });
    // a path of singles alone has no crux to reveal
    expect(explainRating(EASY)).toMatchObject({ level: 'Easy', crux: null });
    // where solver order and score disagree, the score decides: this
    // path's XYZ-Wing (180) comes before Unique Rectangle Types 1 and 3
    // (100 each), which HoDoKu tries later
    expect(explainRating(UR3)).toEqual({ score: 1410, level: 'Hard', crux: 'XYZ_WING' });
    // sudokUI's own path, which the Steps panel shows, has another: a WXYZ-Wing
    expect(ratePuzzle(UR3, SOLVE_ORDER)!.steps.some((s) => s.tech === 'WXYZ_WING')).toBe(true);
  });

  it('says why Load would refuse a puzzle, and nothing more', () => {
    expect(explainRating(EASY.replace(/[1-9]/g, '.'))).toEqual({ fault: { fault: 'few', givens: 0 } });
    expect(explainRating('11' + EASY.slice(2))).toMatchObject({ fault: { fault: 'clash' } });
    let several = EASY;
    for (let i = 0; i < 81 && !('fault' in explainRating(several)); i++) if (several[i] !== '.') several = several.slice(0, i) + '.' + several.slice(i + 1);
    expect(explainRating(several)).toEqual({ fault: { fault: 'several' } });
  });

  it('rates a grid already solved, HoDoKu’s Easy 0, though Load refuses it: nothing is played on the page', () => {
    const full = gridToString(solve(parseGrid(EASY)!)!);
    expect(puzzleFault(full)).toEqual({ fault: 'solved' });
    expect(explainRating(full)).toEqual({ score: 0, level: 'Easy', crux: null });
  });
});

describe('the page', () => {
  const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
  const page = (url: string) => pages.find((p) => p.url === url)!.html;

  it('rates on the page in every language: its box, its quiet region, its words, and its script imported only on Rate', () => {
    for (const [url, rate, label] of [
      ['/sudoku-difficulty-rating/', 'Rate this puzzle', 'Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine'],
      ['/nb/sudoku-difficulty-rating/', 'Vurder denne oppgaven', 'Lim inn en oppgave: 81 tegn'],
      ['/es/sudoku-difficulty-rating/', 'Calcular la dificultad', 'Pega un sudoku: 81 caracteres']
    ]) {
      const html = page(url);
      expect(html, url).toContain(`<button type="submit" class="cta">${rate}</button>`);
      expect(html, url).toContain(label);
      expect(html, url).toContain('<div id="rate-result" class="rated" hidden></div>');
      expect(html, url).toContain('<p id="rate-said" class="sr-only" aria-live="polite"></p>');
      expect(html, url).toContain('<p id="rate-error" role="alert"></p>');
      // the script is imported on the first press, never loaded with the page;
      // after a failed load, by an address of its own (a browser may keep the
      // one that failed failed until the page is reloaded)
      expect(html, url).toContain('var script = "/assets/ratePage-TEST.js";');
      expect(html, url).toContain("var url = failed.length ? script + '?r=' + failed.length : script;");
      expect(html, url).toContain('return import(url)');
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
    expect(buildLearnPages().find((p) => p.url === '/sudoku-difficulty-rating/')!.html).toContain(`var script = ${JSON.stringify(DEV_RATE_SCRIPT)};`);
  });

  it('says why it could not rate in the page\'s language: check the connection, or, where the site answered for the script and the load failed all the same twice while online, reload the page', () => {
    for (const [url, again, reload] of [
      [
        '/sudoku-difficulty-rating/',
        'The rating could not be worked out here. Check your connection and try again.',
        'The rating could not be worked out here. Reload the page and try again.'
      ],
      [
        '/nb/sudoku-difficulty-rating/',
        'Vanskelighetsgraden kunne ikke regnes ut her. Sjekk tilkoblingen og prøv igjen.',
        'Vanskelighetsgraden kunne ikke regnes ut her. Last inn siden på nytt og prøv igjen.'
      ],
      [
        '/es/sudoku-difficulty-rating/',
        'No se pudo calcular la dificultad aquí. Comprueba la conexión y vuelve a intentarlo.',
        'No se pudo calcular la dificultad aquí. Vuelve a cargar la página e inténtalo de nuevo.'
      ]
    ]) {
      const html = page(url);
      // as the script writes them: the long Norwegian word's soft hyphens, for
      // the eye on a narrow phone, as escapes, so the script carries none itself
      const shown = (words: string) => JSON.stringify(softHyphens(words)).replace(/\u00AD/g, '\\u00ad');
      expect(html, url).toContain(`? ${shown(reload)}`);
      expect(html, url).toContain(`: ${shown(again)};`);
      if (url.startsWith('/nb/')) expect(shown(reload)).toMatch(/^"Vanske\\u00adlig\\u00adhets\\u00adgraden kunne/);
      else expect(shown(reload)).toBe(JSON.stringify(reload));
      const scripts = scriptsOf(html);
      expect(scripts.length, url).toBeGreaterThan(0);
      for (const script of scripts) expect(script.whole, url).not.toContain('\u00AD');
      expect(html, url).toContain('failed.filter(came).length > 1 && navigator.onLine !== false');
      // the site answered: the browser's record of the script's fetch, a status or a body
      expect(html, url).toContain('performance.getEntriesByName(new URL(url, location.href).href)');
      expect(html, url).toContain('return t.responseStatus > 0 || t.decodedBodySize > 0;');
    }
  });

  it('names no other puzzle site in what it shows, nor in the words its script says: the box says what it takes without them (the owner: no competitor named on the pages)', () => {
    const labels = {
      '/sudoku-difficulty-rating/': "a puzzle's link from the other sites sudokUI can import from",
      '/nb/sudoku-difficulty-rating/': 'en oppgavelenke fra de andre sidene sudokUI kan importere fra',
      '/es/sudoku-difficulty-rating/': 'el enlace de un sudoku de las otras webs desde las que sudokUI puede importar'
    };
    for (const [url, label] of Object.entries(labels)) {
      const html = page(url);
      // what a reader and a search engine read: the page without its scripts
      const shown = withoutScripts(html);
      const text = withoutTags(/<details class="rate-formats">([\s\S]*?)<\/details>/.exec(shown)![1]);
      expect(text, url).toContain(label);
      for (const site of ['SudokuPad', 'f-puzzles', 'Sudoku Exchange', 'sudoku.coach', 'sudokuwiki']) expect(shown, `${url} ${site}`).not.toContain(site);
      // nor do Load's refusals, which the page carries for its script
      expect(namedSites(html), url).toEqual([]);
    }
  });

  it('says the puzzle is rated on the device and never sent, and what is counted, linking the privacy page', () => {
    expect(page('/sudoku-difficulty-rating/')).toContain('Your puzzle stays on this device. We count ratings shown and pictures saved or shared. See our <a href="/privacy/">privacy page</a>');
    expect(page('/nb/sudoku-difficulty-rating/')).toContain('Se <a href="/nb/privacy/">personvernsiden</a>');
    expect(page('/es/sudoku-difficulty-rating/')).toContain('Consulta la <a href="/es/privacy/">página de privacidad</a>');
    for (const [lang, path] of [['', 'New → Type it in'], ['nb/', 'Ny → Skriv den inn'], ['es/', 'Nuevo → Escribirlo'], ['de/', 'Neu → Eintippen'], ['fr/', 'Nouveau → Saisir']]) {
      const html = page('/' + lang + 'sudoku-difficulty-rating/');
      expect(html).toContain(path);
      expect(html).toMatch(/12[,.\s]472/);
      expect(page('/' + lang + 'sudoku-solver/')).toContain(path.split(' → ')[1]);
    }
    for (const html of pages.map((p) => p.html)) expect(html).not.toContain('The puzzle opens in sudokUI with its HoDoKu rating');
  });

  it('leads to the article about sudokUI’s own rating, in the page’s language, beside what the page itself says of it, called a preview', () => {
    for (const lang of ['', 'nb/', 'es/', 'de/', 'fr/']) {
      const html = page(`/${lang}sudoku-difficulty-rating/`);
      // (a link whose words get soft hyphens, for a narrow phone, is named by its plain words)
      const links = /<p class="method-links"><a href="#sudokui"(?: aria-label="[^"]*")?>([^<]*)<\/a> · <a href="([^"]*)"(?: aria-label="[^"]*")?>([^<]*)<\/a><\/p>/.exec(html)!;
      expect(links, lang).not.toBeNull();
      expect(links[1], lang).toContain('sudokUI');
      expect(links[1], lang).toContain(' · ');
      expect(links[2], lang).toBe(`/${lang}sudokui-rating/`);
      expect(links[3], lang).toContain('sudokUI');
      expect(html, lang).toContain('<h2 id="sudokui">');
    }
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

describe('what a player or a visitor reads names no other puzzle site', () => {
  it('in the app: every English string the source has translated, the hints’ sentences, and their Norwegian and Spanish', () => {
    const source = readSource();
    // the words the rating page's own script says among them: why it could not rate, a reload included
    for (const key of ['The rating could not be worked out here. Reload the page and try again.', 'The rating could not be worked out here. Check your connection and try again.'])
      expect([...source.uiKeys.keys()]).toContain(key);
    expect([...source.uiKeys.keys(), ...source.engineKeys.keys()].filter((key) => namedSites(key).length)).toEqual([]);
    for (const [lang, tables] of [
      ['nb', [uiNb, engineNb, namesNb.techNames, namesNb.levels, namesNb.categoryLabels]],
      ['es', [uiEs, engineEs, namesEs.techNames, namesEs.levels, namesEs.categoryLabels]]
    ] as const)
      for (const table of tables) expect(Object.values(table as Record<string, string>).filter((text) => namedSites(text).length), lang).toEqual([]);
  });

  it('in every page the build writes, in three languages: the Learn pages, the landing pages, the rating page, the privacy page, the calendar and the home pages', () => {
    const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
    expect(pages.length).toBeGreaterThan(200);
    for (const p of pages) expect(namedSites(p.html), p.url).toEqual([]);
    // the rating page's script with its words, Load's refusals and why it could not rate, among what is read
    const rating = pages.find((p) => p.url === '/nb/sudoku-difficulty-rating/')!.html;
    expect(rating).toContain('kunne ikke regnes ut her. Last inn siden på nytt og prøv igjen.');
    expect(rating).toContain(JSON.stringify(uiNb["A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a puzzle's link from another sudoku site that sudokUI can read."]));
    const template = text('index.html');
    for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) expect(namedSites(renderHome(template, lang)), lang).toEqual([]);
  });

  it('in the Why dialog and its YouTubers tab, which the app shows from the same copy as the pages, in three languages', () => {
    expect(JSON.stringify([WHY, YOUTUBERS, CREATORS])).toContain('Sudoku_Dude_YT');
    expect(namedSites(JSON.stringify([WHY, YOUTUBERS, CREATORS]))).toEqual([]);
  });

  it('in the share and calendar pages the Worker writes, and the 404 pages', () => {
    expect(namedSites(JSON.stringify([SHARE, ADVENT_PAGE]))).toEqual([]);
    for (const file of ['public/404.html', 'public/nb/404.html', 'public/es/404.html', 'public/de/404.html', 'public/fr/404.html']) expect(namedSites(text(file)), file).toEqual([]);
  });

  it('in the listing the owner pastes into Google Play, in three languages', () => {
    expect(namedSites(text('promo/play/listing.md'))).toEqual([]);
  });

  it('while Import still reads their links, and its notice says where one came from without a name', () => {
    expect(readImportText(`https://sudokuexchange.com/play/?s=${HARD.replace(/\./g, '0')}`, HOST)).toMatchObject({ kind: 'link', link: { ok: true, puzzle: HARD, source: 'sudokuexchange' } });
    expect(SOURCE_NAMES.sudokupad).toBe('another sudoku site');
    expect(uiNb['Imported from {site}, HoDoKu rating {score} ({level})'].replace('{site}', uiNb['another sudoku site'])).toMatch(/^Importert fra en annen sudokuside, /);
    expect(uiEs['Imported from {site}, HoDoKu rating {score} ({level})'].replace('{site}', uiEs['another sudoku site'])).toMatch(/^Importado de otra web de sudokus, /);
  });
});

// what a search engine reads of the page (docs/search.md): a free checker
// for any puzzle, said in its title, description and heading in each
// language, every promise of them true of the page; the checker described
// as a free web application, with nothing the page does not show; the
// box and its explanation in the HTML itself; and links to it, from every
// page and the home pages, in words that say what it is
describe('the page in a search result', () => {
  const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
  const DESCRIPTION = 'Free sudoku difficulty checker: paste any puzzle to see its sudokUI, SE and HoDoKu ratings and its level, and save each rating as a picture.';
  const COPY = [
    {
      lang: 'en',
      url: '/sudoku-difficulty-rating/',
      title: 'Sudoku difficulty rating checker: how hard is your puzzle?',
      description: DESCRIPTION,
      h1: 'Sudoku difficulty checker',
      nav: 'Check difficulty',
      home: 'Sudoku difficulty checker: rate any puzzle'
    },
    {
      lang: 'nb',
      url: '/nb/sudoku-difficulty-rating/',
      title: 'Vanskelighetsgrad i sudoku: sjekk hvor vanskelig din er',
      description: nb.strings[DESCRIPTION],
      h1: 'Sjekk vanskelighetsgraden til en sudoku',
      nav: 'Sjekk vanskelighetsgrad',
      home: 'Sjekk vanskelighetsgraden til en sudoku'
    },
    {
      lang: 'es',
      url: '/es/sudoku-difficulty-rating/',
      title: 'Dificultad del sudoku: comprueba qué nivel tiene el tuyo',
      description: es.strings[DESCRIPTION],
      h1: 'Calcula la dificultad de un sudoku',
      nav: 'Comprobar dificultad',
      home: 'Calcula la dificultad de un sudoku'
    }
  ] as const;
  const page = (url: string) => pages.find((p) => p.url === url)!.html;
  const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const meta = (html: string, key: string) => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)" />`).exec(html)?.[1];
  const ld = (html: string) =>
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as Record<string, any>);

  it('says it is a free difficulty checker for any puzzle, in its title, description and heading, in every language', () => {
    for (const c of COPY) {
      const html = page(c.url);
      expect(html, c.lang).toContain(`<title>${c.title}</title>`);
      expect(c.title.length, c.lang).toBeLessThanOrEqual(60);
      expect(meta(html, 'description'), c.lang).toBe(attr(c.description));
      expect(c.description.length, c.lang).toBeLessThanOrEqual(160);
      // the three ratings the page gives, by name
      for (const name of ['sudokUI', 'SE', 'HoDoKu']) expect(c.description, c.lang).toMatch(new RegExp(`\\b${name}\\b`));
      expect(html.match(/<h1>/g), c.lang).toHaveLength(1);
      expect(html, c.lang).toContain(`<h1>${headingHtml(c.h1)}</h1>`);
      // the same to a chat app or a social site, at the page's own address
      expect(meta(html, 'og:title'), c.lang).toBe(attr(c.title));
      expect(meta(html, 'og:description'), c.lang).toBe(attr(c.description));
      expect(meta(html, 'og:url'), c.lang).toBe(`https://sudokui.app${c.url}`);
      expect(meta(html, 'og:image'), c.lang).toMatch(/^https:\/\/sudokui\.app\/og-card(\.nb|\.es)?\.png$/);
      expect(meta(html, 'twitter:card'), c.lang).toBe('summary_large_image');
      expect(html, c.lang).toContain(`<link rel="canonical" href="https://sudokui.app${c.url}" />`);
    }
    // every promise of the description is on the page: a box for any
    // puzzle, the three ratings and the level, and the picture of each
    const en = page('/sudoku-difficulty-rating/');
    expect(en).toContain(
      '<p class="lead">See three ratings of one puzzle: sudokUI’s own, SE and HoDoKu’s, which also gives the level. Save each as a picture, copy them as text or play the puzzle.</p>'
    );
  });

  it('describes the checker as a free web application, and nothing the page does not show', () => {
    for (const c of COPY) {
      const html = page(c.url);
      const blocks = ld(html);
      expect(blocks.map((b) => b['@type']), c.lang).toEqual(['Article', 'WebApplication', 'BreadcrumbList']);
      const app = blocks[1];
      expect(app, c.lang).toMatchObject({
        '@context': 'https://schema.org',
        name: c.h1,
        description: c.description,
        url: `https://sudokui.app${c.url}`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        inLanguage: c.lang,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
      });
      expect(blocks[0].headline, c.lang).toBe(c.h1);
      // no stars, reviews or counts of users: the page shows none
      expect(JSON.stringify(blocks), c.lang).not.toMatch(/aggregateRating|"review|ratingValue|ratingCount|interactionStatistic|userInteractionCount/);
    }
  });

  it('has the box and the explanation in the HTML itself, in reading order, before any script runs', () => {
    for (const c of COPY) {
      const html = page(c.url);
      // the page as a crawler that runs no script reads it
      const text = withoutScripts(html);
      const order = ['<h1>', '<p class="lead">', '<h2 id="rate-your-puzzle">', '<form class="rate" id="rate">', '<label for="puzzle">', '<textarea id="puzzle"', '<button type="submit" class="cta">', '<h2 id="how-it-works">', 'docs/hodoku-rater.md', '<h2 id="bands">', '<h2 id="scores">', 'id="checker-privacy"', '/privacy/">'];
      const at = order.map((s) => text.indexOf(s));
      for (const [i, s] of order.entries()) expect(at[i], `${c.lang}: ${s}`).toBeGreaterThan(-1);
      expect([...at].sort((a, b) => a - b), c.lang).toEqual(at);
    }
  });

  it('is linked from every page’s heading and footer, and from the home pages, in words that say what it is', async () => {
    const { renderHome } = await import('../src/content/home');
    const template = new TextDecoder().decode(readFileSync('index.html'));
    for (const c of COPY) {
      // (a link whose words get soft hyphens, for a narrow phone, is named by its plain words)
      const link = (words: string) => `<a href="${c.url}"${nameIfBroken(words) ? ` aria-label="${words}"` : ''}>${softHyphens(words)}</a>`;
      for (const p of pages.filter((p) => p.lang === c.lang)) {
        expect(p.html, p.url).toContain(link(c.nav));
        expect(p.html, p.url).toContain(link(c.h1));
      }
      expect(renderHome(template, c.lang), c.lang).toContain(`<li><a href="${c.url}">${c.home}</a></li>`);
    }
  });
});
