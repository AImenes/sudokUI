/**
 * The article about sudokUI's own rating (/sudokui-rating/; its copy,
 * src/content/landing.ts, its table and its look, src/content/learnPages.ts):
 * every link in it leads to something that exists, its figures are those of
 * docs/sudokui-rating-evidence.md rounded, the numbers it gives of the
 * rating and of the personal rating are the code's own, and every language
 * has the whole of it.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { LANDING_PAGES, OUR_RATING_LINKS, OUR_RATING_URL, PAIRS_IN_ORDER, RATING_URL } from '../src/content/landing';
import { buildLearnPages } from '../src/content/learnPages';
import { ESTIMATE_FROM, POINTS_PER_DOUBLING, SHOWN_UP_TO, SOLVERS, VERSION } from '../src/sudokuiRating/parameters';
import { FINDING, MANAGED, MOST_UP, SHARE, TOLD_FROM } from '../src/personalRating/number';
import { AMONG, CHALLENGE, TAKES, TITLE_FROM } from '../src/personalRating/titles';
import { ownRatingText } from '../src/ui/ownRatingText';
import { report } from '../src/sudokuiRating';
import { makeTranslator } from '../src/content/i18n';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import uiDe from '../src/content/locales/ui.de';
import uiFr from '../src/content/locales/ui.fr';
import { elementsOf, named, withoutTags } from './htmlText';

const article = LANDING_PAGES.find((p) => p.url === OUR_RATING_URL)!;
const LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;
const at = (lang: string, url: string) => (lang === 'en' ? url : `/${lang}${url}`);
const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
const html = (lang: string) => pages.find((p) => p.url === at(lang, OUR_RATING_URL))!.html;
/** the article itself, without the page's heading, menus and footer */
const body = (lang: string) => /<main[^>]*>([\s\S]*)<\/main>/.exec(html(lang))![1];

/** every text of a section, its points and its table's among them */
const textsOf = (s: (typeof article.sections)[number]) => [...s.paragraphs, ...(s.points ?? []), ...(s.table ? [s.table.coin, ...s.table.after] : [])];
const texts = article.sections.flatMap(textsOf);
/** the paragraph or point that says this */
const saying = (part: string) => {
  const found = texts.filter((t) => t.includes(part));
  expect(found, part).toHaveLength(1);
  return found[0];
};
const percents = (text: string) => [...text.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));

describe('the links of the article about our rating', () => {
  it('lead to files and folders that exist in this repository, each by its own name', () => {
    const repo = 'https://github.com/AImenes/sudokUI';
    const files = Object.entries(OUR_RATING_LINKS).filter(([key]) => key !== 'issues');
    expect(files.length).toBeGreaterThan(4);
    for (const [key, { label, href }] of files) {
      const [, kind, path] = /^https:\/\/github\.com\/AImenes\/sudokUI\/(tree|blob)\/main\/([\w./-]+)$/.exec(href) ?? [];
      expect(path, `${key}: ${href}`).toBeTruthy();
      expect(existsSync(path), `${key}: ${path}`).toBe(true);
      // GitHub's address for a folder is a tree's, and a file's a blob's
      expect(statSync(path).isDirectory() ? 'tree' : 'blob', `${key}: ${path}`).toBe(kind);
      expect(path === label || path.endsWith(`/${label}`), `${key}: ${label}`).toBe(true);
    }
    expect(OUR_RATING_LINKS.issues).toEqual({ label: 'GitHub', href: `${repo}/issues` });
  });

  it('are all named in the copy, and every name in the copy is one of them', () => {
    const used = texts.flatMap((t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
    expect(used.sort()).toEqual(Object.keys(OUR_RATING_LINKS).sort());
  });

  it('go on to the checker, HoDoKu’s part of it, the page about HoDoKu and the techniques, all pages of this site', () => {
    expect(article.cta.href).toBe(RATING_URL);
    const urls = new Set(pages.map((p) => p.url));
    for (const { href } of [article.cta, ...article.related]) {
      const [path, anchor] = href.split('#');
      expect(urls.has(path), href).toBe(true);
      if (anchor) for (const lang of LANGS) expect(pages.find((p) => p.url === at(lang, path))!.html, `${lang} ${href}`).toContain(` id="${anchor}"`);
    }
  });
});

describe('the way to the article about our rating', () => {
  // (from the app: the number in the top bar, tests/e2e/ratingGuide.spec.ts)
  it.each(['/learn/', '/hodoku/', RATING_URL])('stands in %s itself, in every language, and says what it leads to', (url) => {
    for (const lang of LANGS) {
      const page = pages.find((p) => p.url === at(lang, url))!.html;
      const main = /<main[^>]*>([\s\S]*)<\/main>/.exec(page)![1];
      const links = [...main.matchAll(/<a [^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/g)].filter(([, href]) => href === at(lang, OUR_RATING_URL));
      expect(links.length, `${lang} ${url}`).toBeGreaterThan(0);
      for (const [, , words] of links) expect(withoutTags(words), `${lang} ${url}`).toContain('sudokUI');
    }
  });
});

describe('the figures of the article', () => {
  const evidence = readFileSync('docs/sudokui-rating-evidence.md', 'utf8');
  const section = (heading: RegExp, end: RegExp) => {
    const from = evidence.search(heading);
    expect(from, String(heading)).toBeGreaterThan(-1);
    const rest = evidence.slice(from + 4);
    return rest.slice(0, rest.search(end));
  };
  /** a table's rows by their first cell, bold and all taken off: the figures of the cells after it, their intervals left out */
  const rowsOf = (text: string) =>
    new Map(
      [...text.matchAll(/^\|(.+)\|$/gm)]
        .map((m) => m[1].split('|').map((c) => c.replace(/\*\*/g, '').trim()))
        .map(([name, ...cells]) => [name, cells.map((c) => Number(/^(\d+(?:\.\d+)?)%/.exec(c)?.[1]))] as const)
    );
  const second = section(/^## 2\. /m, /^### /m);
  const pairs = rowsOf(second);
  const row = (name: string) => {
    const found = [...pairs].filter(([k]) => k.startsWith(name));
    expect(found, name).toHaveLength(1);
    const [, figures] = found[0];
    expect(figures.every((n) => n > 40 && n < 100), `${name}: ${figures}`).toBe(true);
    return figures.map(Math.round);
  };

  it('in the table are section 2’s, rounded: ours from the careful row, whose numbers were learned from the other site alone', () => {
    expect(PAIRS_IN_ORDER.map((r) => r.name)).toEqual(['sudokUI', 'SE', 'HoDoKu']);
    expect(PAIRS_IN_ORDER.map((r) => [...r.shares])).toEqual([row('This rating, its numbers learned from the Chinese app only'), row("Sudoku Explainer's rating"), row("HoDoKu's score")]);
  });

  it('of the test’s size, and of the two others against each other, are section 2’s: one point and eleven', () => {
    const size = /^\| Pairs \| ([\d,]+) \| ([\d,]+) \|$/m.exec(second)!.slice(1).map((n) => n.replace(',', ''));
    const said = saying('There were ');
    expect(said).toContain(`There were ${size[0]} pairs, and in ${size[1]} of them`);
    const [se, hodoku] = [row("Sudoku Explainer's rating"), row("HoDoKu's score")];
    expect([se[0] - hodoku[0], hodoku[1] - se[1]]).toEqual([1, 11]);
    expect(said).toMatch(/The one point between SE and HoDoKu .*too close to call.*rounded figures put HoDoKu eleven points ahead/);
    expect(said).toContain('Ties in time or rating counted half.');
  });

  it('of a small gap are section 5’s: under 100 points the order is right a little more often than a coin would be', () => {
    const gaps = section(/^## 5\. /m, /^## /m);
    expect(gaps).toMatch(/^\| Gap in points \| under 50 \| 50 to 99 \|/m);
    const shares = /^\| Right order \| (\d+)% \| (\d+)% \|/m.exec(gaps)!.slice(1).map(Number);
    for (const share of shares) expect(share).toBeGreaterThan(50);
    for (const share of shares) expect(share).toBeLessThan(65);
    expect(saying('A gap under 100 points')).toContain('only a little more often than a coin');
  });

  it('under it are section 2’s too: the numbers it uses in sudokUI, and the other open rating', () => {
    const plain = [...pairs].find(([name]) => name === 'This rating')![1].map(Math.round);
    expect(percents(saying('The version in sudokUI gets'))).toEqual(plain);
    expect(percents(saying('Another open rating that was adjusted to times'))).toEqual(row('pencilmark 1.4.0'));
    // what a coin gets, in the words and at the bars' line
    expect(second).toContain('A coin gets 50%');
    expect(percents(article.sections.find((s) => s.table)!.table!.coin)).toEqual([50]);
  });

  it('of the puzzles with the same hardest step are section 2’s own table’s: HoDoKu’s score tells them apart in 62%', () => {
    const same = rowsOf(section(/^### Two puzzles with the same hardest step/m, /^##+ /m));
    const [all] = [...same].find(([name]) => name === "HoDoKu's score")![1];
    expect(percents(saying('whose hardest step has the same SE rating'))).toEqual([Math.round(all), 50]);
  });

  it('of the rating and of a rating of your own are the code’s', () => {
    expect(saying('imaginary solvers')).toContain(`as ${SOLVERS} imaginary solvers`);
    expect(saying('imaginary solvers')).toContain('500 points more means about two to two and a half times the work.');
    // (500 x log2(1 + work / 100): the work itself, not the work and its hundred, so somewhat more than doubles)
    const workAt = (rating: number) => 2 ** (rating / POINTS_PER_DOUBLING) - 1;
    // (730 is the lowest rating of any puzzle in the app)
    for (const rating of [730, 1000, 1500, 2000, 2500]) {
      expect(workAt(rating + 500) / workAt(rating)).toBeGreaterThan(2);
      expect(workAt(rating + 500) / workAt(rating)).toBeLessThan(2.6);
    }
    // the way it writes a number it is less sure of, as the app does: the Washington Post puzzle of November 2026, and AI Escargot
    const short = (puzzle: string) => ownRatingText({ state: 'answered', report: report(puzzle) }, makeTranslator('en')).short;
    const unsure = saying(`From ${ESTIMATE_FROM} up`);
    expect(unsure).toContain(`as ${short('.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7')}, `);
    expect(unsure).toContain(`as ${short('1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..')}.`);
    expect(unsure).toContain(`${SHOWN_UP_TO}+`);
    expect(saying('which version your numbers come from')).toContain(`This one is ${VERSION}.`);
    const words: Record<number, string> = { 5: 'five', 9: 'Nine', 10: 'ten', 20: 'twenty' };
    const moving = saying('Your rating reflects what you have achieved');
    expect([FINDING, MANAGED]).toEqual([20, 5]);
    expect(moving).toContain(`It appears after ${words[TOLD_FROM]} qualifying solves. Until the twentieth it is your fifth highest credit.`);
    expect(SHARE).toBe(10);
    expect(moving).toContain(`by a tenth of the gap, ${MOST_UP} points at most`);
    expect(moving).toContain(`up to ${SHOWN_UP_TO} points`);
    const titles = saying('does not make you a 2200 player');
    expect(titles).toContain(`${words[TITLE_FROM.length]} titles mark the way, from Novice to Grandmaster. The first comes with your rating.`);
    expect(titles).toContain(`other targets range from ${TITLE_FROM[1]} to ${TITLE_FROM.at(-1)}`);
    const window = saying('We look at your last');
    expect(window).toContain(`last ${AMONG} qualifying solves`);
    expect(window).toContain(`more than ${CHALLENGE} points below`);
    expect(window).toContain(`For Expert, puzzles rated ${TITLE_FROM[6] - CHALLENGE} or higher`);
    expect(window.toLowerCase()).toContain(`${words[TAKES]} must earn at least ${TITLE_FROM[6]} points each after help`);
  });
});

describe('the article in every language', () => {
  const count = (text: string, tag: string) => elementsOf(text, named(tag)).length;

  it.each(LANGS)('%s: names the two rating choices and the personal challenge as the app does', (lang) => {
    const table = { en: undefined, nb: uiNb, es: uiEs, de: uiDe, fr: uiFr }[lang];
    const word = (key: string) => table?.[key] ?? key;
    const text = withoutTags(body(lang)).replace(/\u00AD/g, '');
    expect(text).toContain(word('Show on board'));
    expect(text).toContain([word('Settings'), word('Ratings')].join(' › '));
    expect(text).toContain(word('Personal rating'));
    expect(text).toContain([word('New'), word('Challenge me')].join(' › '));
  });

  it.each(LANGS)('%s: is all there: its parts, its points, its table and its links', (lang) => {
    const page = body(lang);
    const heads = article.sections.length;
    expect(count(page, 'h1')).toBe(1);
    expect(count(page, 'fieldset')).toBe(1);
    expect(page).toContain('sudokUI 1730');
    expect(page).toContain('sudokUI 780');
    // every section, and what is after them as in the English page
    expect(count(page, 'h2')).toBeGreaterThanOrEqual(heads);
    expect(count(page, 'h2')).toBe(count(body('en'), 'h2'));
    for (const tag of ['p', 'li', 'ul', 'a', 'table', 'tr', 'td', 'th', 'caption']) expect(count(page, tag), tag).toBe(count(body('en'), tag));
    expect(count(page, 'li')).toBeGreaterThanOrEqual(article.sections.reduce((n, s) => n + (s.points?.length ?? 0), 0));
    // the names in the copy have become links, the same in every language
    expect(page).not.toMatch(/\{\w+\}/);
    for (const { label, href } of Object.values(OUR_RATING_LINKS)) expect(page).toContain(`<a href="${href}" rel="noopener">${label}</a>`);
    // the way on, in the page's own language
    expect(page).toContain(`href="${at(lang, RATING_URL)}"`);
    expect(page).toContain(`href="${at(lang, RATING_URL)}#how-it-works"`);
    expect(page).toContain(`href="${at(lang, '/hodoku/')}"`);
  });

  it.each(LANGS)('%s: writes every figure of the table out, its bar for the eye alone and as long as the figure', (lang) => {
    const table = elementsOf(html(lang), named('table'));
    expect(table).toHaveLength(1);
    // each language's own way to write a share: "80 %" in Norwegian
    const percent = { en: '{p}%', nb: uiNb['{p}%'], es: uiEs['{p}%'], de: uiDe['{p}%'], fr: uiFr['{p}%'] }[lang];
    expect(percent).toMatch(/^\{p\}\s?%$/);
    const rows = elementsOf(table[0].body, named('tr')).slice(1);
    expect(rows).toHaveLength(PAIRS_IN_ORDER.length);
    rows.forEach((row, i) => {
      const { name, shares } = PAIRS_IN_ORDER[i];
      expect(row.body).toContain(`<th scope="row">${name}</th>`);
      const cells = elementsOf(row.body, named('td'));
      expect(cells.map((c) => withoutTags(c.body).trim())).toEqual(shares.map((n) => percent.replace('{p}', String(n))));
      cells.forEach((c, j) => expect(c.body).toContain(`<span class="bar" aria-hidden="true"><i style="width:${shares[j]}%"></i></span>`));
    });
    expect(table[0].body.match(/<th scope="col">/g)).toHaveLength(2);
  });

  it('says of the rating that it is a preview, and names no other program than those it may', () => {
    expect(saying('The rating is a preview')).toContain('HoDoKu’s is the one sudokUI shows until you choose ours');
    for (const lang of LANGS) expect(body(lang), lang).not.toMatch(/sudoku ?explainer|pencilmark\b|Astra/i);
  });
});

describe('the checker’s way to the setting', () => {
  it.each(LANGS)('%s: names each step as the app does', (lang) => {
    const table = { en: undefined, nb: uiNb, es: uiEs, de: uiDe, fr: uiFr }[lang];
    const keys = ['Settings', 'Ratings', 'Puzzle rating||the setting: whose number is shown', 'sudokUI (preview)'];
    // the setting's own code asks for that name (src/ui), so a new name there must come here too
    expect(readFileSync('src/ui/RatingChoice.tsx', 'utf8')).toContain(`'${keys[2]}'`);
    if (table) for (const key of keys) expect(Object.keys(table), key).toContain(key);
    const said = (key: string) => (table?.[key] ?? key).split('||')[0];
    const page = pages.find((p) => p.url === at(lang, RATING_URL))!.html;
    const [path] = elementsOf(page, (_, start) => start.includes('class="example-settings"'));
    expect(withoutTags(path.body).replace(/\u00AD/g, '').trim()).toBe(keys.map(said).join(' › '));
  });
});
