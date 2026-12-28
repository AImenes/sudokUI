/**
 * Share links that preview (docs/online-goals.md, phase 1): the share
 * address of a puzzle and what it carries (src/content/share.ts), the
 * page a chat app or a crawler finds there, rendered from the app's
 * template in three languages, the Worker that renders it in production
 * (worker/index.ts), and the band cards the page points at (public/og/).
 * The position-link encoding (#s=) is tests/share.test.ts.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import template from '../index.html?raw';
import dailies from '../src/content/dailies.json';
import { Daily, dailyNumber, dayName } from '../src/content/dailies';
import {
  parseShareUrl,
  shareParamsOf,
  sharePath,
  shareUrl,
  techsWorthNaming,
  shareCopy,
  renderSharePage,
  ogShareCard,
  clockOf,
  joinNames,
  levelName,
  techName,
  SHARE,
  SHARE_PATH,
  SHARE_TECHS,
  ShareParams,
  ShareCopy
} from '../src/content/share';
import worker, { handleRequest, SHARE_TEMPLATE, Env, SECURITY_HEADERS, Context } from '../worker/index';
import { APP_NAVIGATION, HOME_LANGS, SITE, homePath, ogCard, renderHome } from '../src/content/home';
import { LANGS, langOfPath, langRoot } from '../src/content/i18n';
import { STATIC_ROUTES } from '../src/content/staticRoutes';
import { LEVELS, TECHS, Tech } from '../src/engine/ratings';
import { techSlug, techFromParam } from '../src/content/slugs';
import { ratePuzzle } from '../src/engine/humanSolver';
import * as namesNb from '../src/content/locales/names.nb';
import * as namesEs from '../src/content/locales/names.es';
import type { Lang } from '../src/state/settings';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a Hard puzzle (rated 1348 when written) whose path plays named techniques */
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
const OTHER: Lang[] = ['nb', 'es', 'de', 'fr'];
const TECH_KEYS = Object.keys(TECHS) as Tech[];

const url = (path: string) => new URL(path, SITE);
const parse = (path: string) => parseShareUrl(url(path));

/** the meta tags with this property or name */
const meta = (html: string, key: string) =>
  [...html.matchAll(new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]*)"`, 'g'))].map((m) => m[1]);
const one = (html: string, re: RegExp) => {
  const all = [...html.matchAll(new RegExp(re, 'g'))];
  expect(all.length, String(re)).toBe(1);
  return all[0][1];
};
/** the page with every attribute value and every text emptied: what is left is its structure */
const structure = (html: string) =>
  html
    .replace(/\r\n/g, '\n')
    .replace(/"[^"]*"/g, '""')
    .replace(/>[^<]*</g, '><');

/** the words of a text, placeholders left out, lower case; X-Wing is one word */
const words = (text: string) =>
  text
    .replace(/\{\w+\}/g, ' ')
    .toLowerCase()
    .match(/\p{L}[\p{L}\d'-]*/gu) ?? [];
/** words a translation may share with the English: the brand, and words the language writes the same way */
// names, and HoDoKu's: the program's name is the same in every language
const SHARED = new Set(['sudokui', 'sudoku', 'javascript', 'app', 'hint', 'for', 'a', 'en', 'hodoku']);
const englishLeft = (english: string[], translated: string[]) => {
  const vocabulary = new Set(english.flatMap(words));
  return [...new Set(translated.flatMap(words))].filter((w) => vocabulary.has(w) && !SHARED.has(w));
};
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe('the share address', () => {
  it('is /p/<puzzle> under the language root, with the hints as a query', () => {
    // with no query the address ends in a slash, so a bare link that ends
    // in an empty cell's dot keeps it (below)
    expect(sharePath({ lang: 'en', puzzle: EASY })).toBe(`/p/${EASY}/`);
    expect(sharePath({ lang: 'nb', puzzle: EASY })).toBe(`/nb/p/${EASY}/`);
    expect(sharePath({ lang: 'es', puzzle: EASY })).toBe(`/es/p/${EASY}/`);
    expect(sharePath({ lang: 'en', puzzle: EASY, level: 'Hard', score: 1420, techs: ['X_WING', 'SKYSCRAPER'], vs: 552 })).toBe(
      `/p/${EASY}?b=hard&s=1420&t=x-wing,skyscraper&vs=552`
    );
    expect(shareUrl({ lang: 'nb', puzzle: EASY, level: 'Easy' })).toBe(`${SITE}/nb/p/${EASY}?b=easy`);
    expect(shareUrl({ lang: 'en', puzzle: EASY }, 'http://localhost:5173')).toBe(`http://localhost:5173/p/${EASY}/`);
    for (const lang of HOME_LANGS) expect(sharePath({ lang, puzzle: EASY }).startsWith(homePath(lang))).toBe(true);
    for (const lang of HOME_LANGS) expect(homePath(lang)).toBe(langRoot(lang));
  });

  it('round-trips every hint, in every language and for every band', () => {
    for (const lang of HOME_LANGS) {
      for (const level of LEVELS) {
        const p: ShareParams = { lang, puzzle: EASY, level, score: 1420, techs: ['SKYSCRAPER', 'X_WING', 'HIDDEN_PAIR'], vs: 552 };
        expect(parseShareUrl(new URL(shareUrl(p)))).toEqual(p);
      }
      expect(parse(sharePath({ lang, puzzle: EASY }))).toEqual({ lang, puzzle: EASY });
    }
    // a trailing slash is the same address
    expect(parse(`/nb/p/${EASY}/`)).toEqual({ lang: 'nb', puzzle: EASY });
    // technique hints may be catalogue keys as well as slugs
    expect(parse(`/p/${EASY}?t=X_WING,skyscraper`)?.techs).toEqual(['X_WING', 'SKYSCRAPER']);
    for (const tech of TECH_KEYS) expect(parse(`/p/${EASY}?t=${techSlug(tech)}`)?.techs, tech).toEqual([tech]);
  });

  it('ends in a slash when it has no query, so a puzzle ending in a dot keeps its last cell in a bare link', () => {
    // Reddit, chat apps and Markdown leave a full stop out of a bare link;
    // most puzzles end in an empty cell's dot
    expect(EASY.endsWith('.')).toBe(true);
    const stripped = (link: string) => link.replace(/[.,;:!?]+$/, '');
    for (const lang of HOME_LANGS) {
      const link = shareUrl({ lang, puzzle: EASY });
      expect(link.endsWith(`${EASY}/`), link).toBe(true);
      expect(stripped(link)).toBe(link);
      expect(parseShareUrl(new URL(link))).toEqual({ lang, puzzle: EASY });
      // a query after the puzzle keeps the dot inside the link anyway
      const withQuery = shareUrl({ lang, puzzle: EASY, level: 'Easy' });
      expect(withQuery.endsWith(`${EASY}?b=easy`), withQuery).toBe(true);
      expect(parseShareUrl(new URL(withQuery))).toEqual({ lang, puzzle: EASY, level: 'Easy' });
    }
  });

  it('drops a hint that does not parse, and names at most three techniques', () => {
    expect(parse(`/p/${EASY}?b=nope&s=abc&t=unknown&vs=soon`)).toEqual({ lang: 'en', puzzle: EASY });
    expect(parse(`/p/${EASY}?b=HARD`)?.level).toBe('Hard');
    // the bands from before HoDoKu's five, in links already sent, read as their level
    expect(parse(`/p/${EASY}?b=tricky`)?.level).toBe('Hard');
    expect(parse(`/p/${EASY}?b=beginner`)?.level).toBe('Easy');
    expect(parse(`/p/${EASY}?b=nightmare&s=3200`)).toEqual({ lang: 'en', puzzle: EASY, level: 'Extreme', score: 3200 });
    // and a link written now names the level
    expect(shareUrl({ lang: 'en', puzzle: EASY, level: parse(`/p/${EASY}?b=tricky`)!.level })).toBe(`${SITE}/p/${EASY}?b=hard`);
    for (const bad of ['0', '-5', '1.5', '100000', '']) expect(parse(`/p/${EASY}?s=${bad}`)?.score, `s=${bad}`).toBeUndefined();
    for (const bad of ['0', '-1', '9.5', String(24 * 3600), '']) expect(parse(`/p/${EASY}?vs=${bad}`)?.vs, `vs=${bad}`).toBeUndefined();
    expect(parse(`/p/${EASY}?vs=${24 * 3600 - 1}`)?.vs).toBe(24 * 3600 - 1);
    expect(parse(`/p/${EASY}?t=x-wing,nothing,x-wing,skyscraper,swordfish,jellyfish`)?.techs).toEqual(['X_WING', 'SKYSCRAPER', 'SWORDFISH']);
    // the catalogue's own keys only: nothing inherited from Object counts
    for (const junk of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) expect(techFromParam(junk), junk).toBeUndefined();
    expect(parse(`/p/${EASY}?t=constructor,__proto__,x-wing,toString`)?.techs).toEqual(['X_WING']);
    expect(SHARE_TECHS).toBe(3);
    expect(sharePath({ lang: 'en', puzzle: EASY, techs: ['X_WING', 'SKYSCRAPER', 'SWORDFISH', 'JELLYFISH'] })).toBe(
      `/p/${EASY}?t=x-wing,skyscraper,swordfish`
    );
    // an unknown or empty level, score and time are not written
    expect(sharePath({ lang: 'en', puzzle: EASY, score: 0, vs: 0, techs: [] })).toBe(`/p/${EASY}/`);
  });

  it('is nothing else: the path must be a puzzle', () => {
    for (const path of [
      '/',
      '/nb/',
      '/p/',
      '/p',
      `/p/${EASY.slice(1)}`,
      `/p/${EASY}1`,
      `/p/${EASY.replace('.', 'x')}`,
      `/it/p/${EASY}`,
      `/learn/p/${EASY}`,
      `/nb/p/${EASY}/x`,
      `/P/${EASY}`,
      `/${EASY}`
    ])
      expect(parse(path), path).toBeNull();
  });

  it('agrees with the service worker, the language roots and the static pages', () => {
    for (const lang of HOME_LANGS) {
      // the address as written, with and without its query, and without its slash
      for (const path of [sharePath({ lang, puzzle: EASY }), sharePath({ lang, puzzle: EASY, level: 'Hard', score: 1, vs: 9 }), sharePath({ lang, puzzle: EASY }).slice(0, -1)]) {
        expect(APP_NAVIGATION.test(path), path).toBe(true);
        expect(STATIC_ROUTES.test(path), path).toBe(false);
        expect(langOfPath(path.split('?')[0]), path).toBe(lang === 'en' ? null : lang);
        expect(SHARE_PATH.test(path.split('?')[0]), path).toBe(true);
      }
    }
    for (const path of ['/p/', `/p/${EASY.slice(1)}`, `/nb/p/${EASY}/x`, `/it/p/${EASY}`]) {
      expect(APP_NAVIGATION.test(path), path).toBe(false);
      expect(SHARE_PATH.test(path), path).toBe(false);
      expect(langOfPath(path), path).toBeNull();
    }
    expect(HOME_LANGS).toEqual(LANGS.map((l) => l.value));
  });

  it('names the hardest techniques of a solve path, singles left out, three at most', () => {
    const rating = ratePuzzle(HARD)!;
    expect(rating.level).toBe('Hard');
    const named = techsWorthNaming(rating.steps.map((s) => s.tech));
    expect(named.length).toBeGreaterThan(0);
    expect(named.length).toBeLessThanOrEqual(SHARE_TECHS);
    for (const tech of named) {
      expect(rating.techniques[tech], tech).toBeGreaterThan(0);
      expect(TECHS[tech].level).not.toBe('Easy');
    }
    // hardest first, by the catalogue's order
    for (let i = 1; i < named.length; i++) expect(TECHS[named[i - 1]].index).toBeGreaterThan(TECHS[named[i]].index);
    expect(techsWorthNaming(['NAKED_SINGLE', 'HIDDEN_SINGLE', 'FULL_HOUSE'])).toEqual([]);
    // brute force is the rater's way of finishing a puzzle the catalogue cannot, not a technique it needs
    expect(techsWorthNaming(['BRUTE_FORCE', 'X_WING'])).toEqual(['X_WING']);
    expect(techsWorthNaming(['X_WING', 'X_WING', 'SKYSCRAPER'])).toEqual(['SKYSCRAPER', 'X_WING'].sort((a, b) => TECHS[b as Tech].index - TECHS[a as Tech].index));
    expect(techsWorthNaming(['LOCKED_CANDIDATES_1', 'X_WING', 'SKYSCRAPER', 'SWORDFISH', 'JELLYFISH'])).toHaveLength(3);
  });

  it('writes a time as the app does', () => {
    expect(clockOf(552)).toBe('9:12');
    expect(clockOf(5)).toBe('0:05');
    expect(clockOf(60)).toBe('1:00');
    expect(clockOf(3661)).toBe('61:01');
  });
});

describe('the words of a share page', () => {
  const full: ShareParams = { lang: 'en', puzzle: EASY, level: 'Hard', score: 1420, techs: ['X_WING', 'SKYSCRAPER'] };

  it('exist in every language, built alike', () => {
    expect(Object.keys(SHARE).sort()).toEqual([...HOME_LANGS].sort());
    const keys = Object.keys(SHARE.en) as (keyof ShareCopy)[];
    for (const lang of OTHER) {
      expect(Object.keys(SHARE[lang]).sort(), lang).toEqual([...keys].sort());
      for (const key of keys) {
        expect(SHARE[lang][key].trim(), `${lang} ${key}`).not.toBe('');
        expect(placeholders(SHARE[lang][key]), `${lang} ${key}`).toEqual(placeholders(SHARE.en[key]));
      }
      // The optional technique sentence starts after the puzzle details.
      expect(SHARE[lang].onPath, lang).toMatch(/^\. /);
    }
    expect(SHARE.en.onPath).toMatch(/^\. /);
  });

  it('leave no English in the Norwegian and Spanish copy beyond names', () => {
    const english = Object.values(SHARE.en);
    for (const lang of OTHER) expect(englishLeft(english, Object.values(SHARE[lang])), lang).toEqual([]);
  });

  it('say what is known about the puzzle, and no more', () => {
    const c = shareCopy(full);
    expect(c.title).toBe('Hard sudoku, HoDoKu rating 1420 | sudokUI');
    expect(c.ogTitle).toBe('Can you solve this Hard sudoku?');
    expect(c.h1).toBe(c.ogTitle);
    expect(c.description).toBe('A Hard sudoku with a HoDoKu rating of 1420. One solution uses X-Wing and Skyscraper. Play it free on sudokUI, with hints that explain every step.');
    expect(c.ogImage).toBe(`${SITE}/og/hard.png`);
    expect(c.ogImageAlt).toBe('A Hard sudoku on sudokUI');

    const noScore = shareCopy({ ...full, score: undefined, techs: ['X_WING'] });
    expect(noScore.title).toBe('Hard sudoku | sudokUI');
    expect(noScore.description).toBe('A Hard sudoku. One solution uses X-Wing. Play it free on sudokUI, with hints that explain every step.');

    const bare = shareCopy({ lang: 'en', puzzle: EASY });
    expect(bare.title).toBe('A sudoku to solve | sudokUI');
    expect(bare.ogTitle).toBe('Can you solve this sudoku?');
    expect(bare.description).toBe('A sudoku shared from sudokUI. Play it free, with hints that explain every step.');
    // A player hiding the difficulty can still explicitly name techniques.
    for (const lang of HOME_LANGS) {
      const named = shareCopy({ lang, puzzle: EASY, techs: ['X_WING'] });
      expect(named.title).toBe(shareCopy({ lang, puzzle: EASY }).title);
      expect(named.description).toContain(techName('X_WING', lang));
      expect(named.description).not.toMatch(/HoDoKu|\{techs\}/);
    }
    expect(bare.ogImage).toBe(ogCard('en'));
    expect(bare.ogImageAlt).toBe('A sudoku on sudokUI');
    // a score alone, with no band, is not quoted: the band gives it its meaning
    expect(shareCopy({ lang: 'en', puzzle: EASY, score: 1420 }).title).toBe(bare.title);
  });

  it('agrees the English article with the band: an Easy, an Unfair, an Extreme sudoku', () => {
    expect(shareCopy({ lang: 'en', puzzle: EASY, level: 'Easy', score: 600 }).description).toBe(
      'An Easy sudoku with a HoDoKu rating of 600. Play it free on sudokUI, with hints that explain every step.'
    );
    expect(shareCopy({ lang: 'en', puzzle: EASY, level: 'Unfair', techs: ['X_WING'] }).description).toBe(
      'An Unfair sudoku. One solution uses X-Wing. Play it free on sudokUI, with hints that explain every step.'
    );
    expect(shareCopy({ lang: 'en', puzzle: EASY, level: 'Extreme' }).ogImageAlt).toBe('An Extreme sudoku on sudokUI');
    expect(shareCopy({ lang: 'en', puzzle: EASY, level: 'Hard' }).ogImageAlt).toBe('A Hard sudoku on sudokUI');
    for (const level of LEVELS) {
      for (const lang of HOME_LANGS) {
        const c = shareCopy({ lang, puzzle: EASY, level, score: 1000, techs: ['X_WING'], vs: 61 });
        for (const text of [c.description, c.ogImageAlt]) {
          expect(text, `${lang} ${level}`).not.toMatch(/\bA [AEIOUaeiou]/);
          expect(text, `${lang} ${level}`).not.toMatch(/\bAn [^AEIOUaeiou]/);
          expect(text, `${lang} ${level}`).not.toContain('{');
        }
      }
    }
    expect(shareCopy({ lang: 'nb', puzzle: EASY, level: 'Easy', score: 600 }).description.startsWith('En sudoku på nivået Lett med HoDoKu-vanskelighetsgrad 600.')).toBe(true);
    expect(shareCopy({ lang: 'es', puzzle: EASY, level: 'Easy', score: 600 }).description.startsWith('Un sudoku de nivel Fácil con dificultad HoDoKu 600.')).toBe(true);
  });

  it('put the challenge first when a time is set', () => {
    const c = shareCopy({ ...full, vs: 552 });
    expect(c.ogTitle).toBe('Solved in 9:12. Can you beat it?');
    expect(c.description).toBe(
      'Solved in 9:12 on sudokUI: can you beat it? A Hard sudoku with a HoDoKu rating of 1420. One solution uses X-Wing and Skyscraper. Play it free on sudokUI, with hints that explain every step.'
    );
    // the tab and the image stay the puzzle's
    expect(c.title).toBe('Hard sudoku, HoDoKu rating 1420 | sudokUI');
    expect(c.h1).toBe('Can you solve this Hard sudoku?');
    expect(c.ogImage).toBe(`${SITE}/og/hard.png`);
    expect(shareCopy({ lang: 'nb', puzzle: EASY, vs: 61 }).ogTitle).toBe('Løst på 1:01. Klarer du å slå det?');
    expect(shareCopy({ lang: 'es', puzzle: EASY, vs: 61 }).ogTitle).toBe('Resuelto en 1:01. ¿Puedes superarlo?');
  });

  it('name bands and techniques in the language, as the app does', () => {
    for (const level of LEVELS) {
      expect(levelName(level, 'en')).toBe(level);
      expect(levelName(level, 'nb')).toBe(namesNb.levels[level]);
      expect(levelName(level, 'es')).toBe(namesEs.levels[level]);
    }
    expect(techName('HIDDEN_SINGLE', 'nb')).toBe('Skjult singel');
    expect(techName('X_WING', 'nb')).toBe('X-Wing');
    expect(techName('X_WING', 'en')).toBe('X-Wing');
    for (const tech of TECH_KEYS) {
      expect(techName(tech, 'nb')).toBe(namesNb.techNames[tech] ?? TECHS[tech].name);
      expect(techName(tech, 'es')).toBe(namesEs.techNames[tech] ?? TECHS[tech].name);
    }
    const nb = shareCopy({ ...full, lang: 'nb' });
    expect(nb.title).toBe('Sudoku på nivået Vanskelig, HoDoKu-vanskelighetsgrad 1420 | sudokUI');
    expect(nb.description).toContain('. Én løsning bruker X-Wing og Skyscraper.');
    const es = shareCopy({ ...full, lang: 'es', techs: ['HIDDEN_PAIR', 'X_WING', 'SKYSCRAPER'] });
    expect(es.title).toBe('Sudoku de nivel Difícil, dificultad HoDoKu 1420 | sudokUI');
    expect(es.description).toContain(`. Una solución usa ${techName('HIDDEN_PAIR', 'es')}, X-Wing y Skyscraper.`);
    expect(joinNames([], 'and')).toBe('');
    expect(joinNames(['A'], 'and')).toBe('A');
    expect(joinNames(['A', 'B'], 'og')).toBe('A og B');
    expect(joinNames(['A', 'B', 'C'], 'y')).toBe('A, B y C');
  });

  it('stay within what a tab and a preview show, at their longest', () => {
    for (const lang of HOME_LANGS) {
      const longest = [...TECH_KEYS].sort((a, b) => techName(b, lang).length - techName(a, lang).length).slice(0, SHARE_TECHS);
      for (const level of LEVELS) {
        const c = shareCopy({ lang, puzzle: EASY, level, score: 99999, techs: longest, vs: 24 * 3600 - 1 });
        expect(c.title.length, c.title).toBeLessThanOrEqual(70);
        expect(c.ogTitle.length, c.ogTitle).toBeLessThanOrEqual(90);
        expect(c.description.length, c.description).toBeLessThanOrEqual(300);
      }
    }
  });
});

describe('the share page', () => {
  const full: ShareParams = { lang: 'en', puzzle: EASY, level: 'Hard', score: 1420, techs: ['X_WING', 'SKYSCRAPER'], vs: 552 };
  const page = (p: ShareParams) => renderSharePage(template, p);

  it('fills every placeholder of the app template, in every language', () => {
    for (const lang of HOME_LANGS) {
      const html = page({ ...full, lang });
      expect(html).not.toContain('<!--home:');
      expect(one(html, /<html lang="([^"]*)">/)).toBe(lang);
    }
    expect(() => renderSharePage(template.replace('<!--home:boot-->', ''), full)).toThrow(/home:boot/);
  });

  it('describes the puzzle to a chat app, and asks search engines to leave', () => {
    const html = page(full);
    const c = shareCopy(full);
    expect(one(html, /<title>([^<]*)<\/title>/)).toBe(c.title);
    expect(meta(html, 'description')).toEqual([c.description]);
    expect(meta(html, 'og:title')).toEqual([c.ogTitle]);
    expect(meta(html, 'og:description')).toEqual([c.description]);
    expect(meta(html, 'og:url')).toEqual([(SITE + sharePath(full)).replace(/&/g, '&amp;')]);
    expect(meta(html, 'og:image')).toEqual([`${SITE}/og/hard.png`]);
    expect(meta(html, 'twitter:image')).toEqual([`${SITE}/og/hard.png`]);
    expect(meta(html, 'og:image:alt')).toEqual([c.ogImageAlt]);
    expect(meta(html, 'og:locale')).toEqual(['en_GB']);
    expect(meta(html, 'og:locale:alternate')).toEqual([]);
    expect(meta(html, 'og:image:width')).toEqual(['1200']);
    expect(meta(html, 'og:image:height')).toEqual(['630']);
    expect(meta(html, 'twitter:card')).toEqual(['summary_large_image']);
    expect(meta(html, 'robots')).toEqual(['noindex']);
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('hreflang');
    expect(one(html, /<script type="application\/ld\+json">\s*([^<]*?)\s*<\/script>/)).toBe('{}');
    const boot = one(html, /<div class="boot">([\s\S]*?)<\/div>/);
    expect(boot).toContain(`<h1>${c.h1}</h1>`);
    expect(boot).toContain(`<p>${c.description}</p>`);
    expect(boot).toContain('Loading the puzzle&hellip;');
    expect(boot).toContain('<a href="https://github.com/AImenes/sudokUI">github.com/AImenes/sudokUI</a>');
    expect(boot).not.toContain('<ul>');
  });

  it('is built the same way in every language and for every puzzle', () => {
    const en = structure(page(full));
    for (const lang of OTHER) expect(structure(page({ ...full, lang })), lang).toBe(en);
    expect(structure(page({ lang: 'en', puzzle: EASY }))).toBe(en);
    for (const lang of HOME_LANGS) {
      expect(meta(page({ ...full, lang }), 'og:locale')).toEqual([{ en: 'en_GB', nb: 'nb_NO', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' }[lang]]);
      expect(meta(page({ ...full, lang }), 'og:url')).toEqual([(SITE + sharePath({ ...full, lang })).replace(/&/g, '&amp;')]);
    }
    // the home page and the share page share the template, not the structure: no links block, no list
    expect(structure(renderHome(template, 'en'))).not.toBe(en);
  });

  it('escapes what it writes into the page', () => {
    const html = page({ lang: 'es', puzzle: EASY, level: 'Hard', vs: 61 });
    expect(html).toContain('¿Puedes superarlo?');
    expect(html).toContain('Cargando el sudoku&hellip;');
    expect(html).not.toMatch(/content="[^"]*[<>]/);
  });
});

describe('a daily’s share page', () => {
  const list = dailies as Daily[];
  const d = list[3];
  const no = dailyNumber(d.date)!;
  const url = (path: string) => new URL(path, SITE);

  it('comes from the published list, not from the address', () => {
    const p = shareParamsOf(url(`/nb/daily/${d.date}?vs=552&b=nightmare&s=9999`), list)!;
    // never the techniques: the published list has them, the preview does not
    expect(d.techs.length).toBeGreaterThan(0);
    expect(p).toEqual({ lang: 'nb', puzzle: d.puzzle, level: d.level, score: d.score, vs: 552, daily: { no, date: d.date } });
    expect(shareParamsOf(url('/daily/2020-01-01'), list)).toBeNull();
    expect(shareParamsOf(url(`/p/${EASY}?b=hard`), list)).toEqual({ lang: 'en', puzzle: EASY, level: 'Hard' });
    // the address of a daily is its day, with the challenge if any
    expect(sharePath(p)).toBe(`/nb/daily/${d.date}?vs=552`);
    expect(sharePath({ ...p, vs: undefined })).toBe(`/nb/daily/${d.date}`);
  });

  it('names no technique in any language, whatever the address carries, and promises no crowd', () => {
    for (const daily of list.slice(0, 60)) {
      for (const lang of HOME_LANGS) {
        const p = shareParamsOf(url(`${lang === 'en' ? '' : `/${lang}`}/daily/${daily.date}?t=x-wing,skyscraper`), list)!;
        expect(p.techs).toBeUndefined();
        // even a daily built with techniques by hand says none of them
        for (const params of [p, { ...p, techs: [...daily.techs, 'X_WING', 'SKYSCRAPER'] as Tech[] }, { ...p, vs: 600 }]) {
          const c = shareCopy(params);
          const page = renderSharePage(template, params);
          for (const tech of TECH_KEYS) {
            const name = techName(tech, lang);
            for (const text of [c.title, c.description, c.ogTitle, c.ogImageAlt, c.h1]) expect(text, `${lang} ${name}`).not.toContain(name);
            expect(page, `${lang} ${name}`).not.toContain(`${name},`);
            expect(page, `${lang} ${name}`).not.toContain(`${name}.`);
          }
        }
      }
    }
    // the description is true however few have played: no "everyone's times"
    expect(SHARE.en.descriptionDaily).toContain('One board for everyone, the same day.');
    for (const lang of HOME_LANGS) expect(SHARE[lang].descriptionDaily).not.toContain('{techs}');
  });

  it('says which daily it is, in every language', () => {
    const p = shareParamsOf(url(`/daily/${d.date}`), list)!;
    const en = shareCopy(p);
    expect(en.title).toBe(`Daily #${no}: ${d.level} sudoku, HoDoKu rating ${d.score} | sudokUI`);
    expect(en.ogTitle).toBe(`sudokUI Daily #${no}, ${dayName(d.date, 'en-GB', '')}: can you solve it?`);
    expect(en.description.startsWith(`The daily for ${dayName(d.date, 'en-GB', '')}: `)).toBe(true);
    expect(en.description).toContain(`${d.level} sudoku with a HoDoKu rating of ${d.score}`);
    expect(en.ogImage).toBe(ogShareCard(d.level, 'en'));
    // a challenge on a daily is still that daily
    const vs = shareCopy({ ...p, vs: 61 });
    expect(vs.ogTitle).toBe(`Daily #${no}: solved in 1:01. Can you beat it?`);
    expect(vs.h1).toBe(en.ogTitle);
    for (const lang of OTHER) {
      const c = shareCopy({ ...p, lang, vs: 61 });
      expect(c.ogTitle).toMatch(new RegExp(`(#|n\\.º |Nr\\. |n°\u00a0)${no}\\b`));
      expect(c.ogTitle).toContain('1:01');
    }
    for (const lang of OTHER) {
      const c = shareCopy({ ...p, lang });
      expect(c.title).toContain(String(no));
      expect(c.title.length, c.title).toBeLessThanOrEqual(75);
      expect(c.ogTitle).toContain(dayName(d.date, { nb: 'nb-NO', es: 'es-ES', de: 'de-DE', fr: 'fr-FR' }[lang as string]!, ''));
      expect(`${c.title} ${c.ogTitle} ${c.description}`).not.toContain(d.date);
      expect(c.description.length, c.description).toBeLessThanOrEqual(300);
      expect(c.description).not.toContain('{');
    }
    const html = renderSharePage(template, p);
    expect(meta(html, 'og:url')).toEqual([`${SITE}/daily/${d.date}`]);
    expect(meta(html, 'robots')).toEqual(['noindex']);
    expect(structure(html)).toBe(structure(renderSharePage(template, { lang: 'en', puzzle: EASY, level: 'Hard', score: 1420 })));
  });
});

describe('the Worker', () => {
  /** the static assets as the Worker sees them: share.tpl and a 404 for everything else */
  function assets(tpl: string | null = template) {
    const calls: string[] = [];
    const env: Env = {
      ASSETS: {
        fetch: async (request: Request) => {
          const u = new URL(request.url);
          calls.push(`${request.method} ${u.pathname}`);
          if (u.pathname === SHARE_TEMPLATE && tpl !== null) return new Response(tpl, { status: 200 });
          return new Response('not found', { status: 404, headers: { 'x-answered-by': 'assets' } });
        }
      }
    };
    return { env, calls };
  }
  const request = (path: string, method = 'GET') => new Request(SITE + path, { method });

  it('sends the security headers on every answer, its own pages and the files it passes on, and keeps what a file already says', async () => {
    const { env } = assets();
    const ctx: Context = { waitUntil: () => {} };
    const page = await worker.fetch(request(sharePath({ lang: 'en', puzzle: EASY, level: 'Hard' })), env, ctx);
    const missing = await worker.fetch(request('/no-such-file'), env, ctx);
    for (const res of [page, missing]) for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(res.headers.get(name), name).toBe(value);
    expect(page.status).toBe(200);
    expect(page.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');
    expect(missing.status).toBe(404);
    expect(missing.headers.get('x-answered-by')).toBe('assets');
    expect(SECURITY_HEADERS['content-security-policy']).toContain("frame-ancestors 'none'");
    // the same, word for word, on the files the asset hosting serves alone
    const file = new TextDecoder().decode(readFileSync('public/_headers'));
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(file.toLowerCase()).toContain(`${name}: ${value}`.toLowerCase());
    const framed = { ...env, ASSETS: { fetch: async () => new Response('x', { headers: { 'x-frame-options': 'SAMEORIGIN' } }) } };
    expect((await worker.fetch(request('/robots.txt'), framed, ctx)).headers.get('x-frame-options')).toBe('SAMEORIGIN');
  });

  it('renders a share address from the template, once per request, and says what it is', async () => {
    const { env, calls } = assets();
    const path = sharePath({ lang: 'nb', puzzle: EASY, level: 'Hard', score: 1420, techs: ['X_WING'], vs: 552 });
    const res = await handleRequest(request(path), env);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8');
    // the page names the build's hashed scripts, so a browser asks again each time
    expect(res.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    expect(await res.text()).toBe(renderSharePage(template, parse(path)!));
    expect(calls).toEqual([`GET ${SHARE_TEMPLATE}`]);
  });

  it('answers HEAD with the headers alone', async () => {
    const { env, calls } = assets();
    const res = await handleRequest(request(`/p/${EASY}`, 'HEAD'), env);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    expect(await res.text()).toBe('');
    expect(calls).toEqual([`GET ${SHARE_TEMPLATE}`]);
  });

  it('hands everything else to the assets, untouched', async () => {
    for (const [path, method] of [
      ['/learn/', 'GET'],
      ['/nb/', 'GET'],
      ['/p/', 'GET'],
      [`/p/${EASY.slice(1)}`, 'GET'],
      [`/it/p/${EASY}`, 'GET'],
      ['/assets/app.js', 'GET'],
      [`/p/${EASY}`, 'POST'],
      [`/p/${EASY}`, 'OPTIONS']
    ]) {
      const { env, calls } = assets();
      const res = await handleRequest(request(path, method), env);
      expect(res.status, `${method} ${path}`).toBe(404);
      expect(res.headers.get('x-answered-by'), `${method} ${path}`).toBe('assets');
      expect(calls, `${method} ${path}`).toEqual([`${method} ${path}`]);
    }
  });

  it('falls back to the assets when the template is missing', async () => {
    const { env, calls } = assets(null);
    const res = await handleRequest(request(`/p/${EASY}`), env);
    expect(res.status).toBe(404);
    expect(res.headers.get('x-answered-by')).toBe('assets');
    expect(calls).toEqual([`GET ${SHARE_TEMPLATE}`, `GET /p/${EASY}`]);
  });

  it('accepts a trailing slash and the dev server’s origin alike', async () => {
    const { env } = assets();
    const res = await handleRequest(new Request(`http://localhost:8787/es/p/${EASY}/?b=easy`), env);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(one(html, /<html lang="([^"]*)">/)).toBe('es');
    // the page names the site, whatever host served it
    expect(meta(html, 'og:url')).toEqual([`${SITE}/es/p/${EASY}?b=easy`]);
  });
});

describe('the band cards', () => {
  const CARDS = readdirSync('public/og');
  const bytes = (file: string): Uint8Array | null => (CARDS.includes(file) ? readFileSync(`public/og/${file}`) : null);
  const pngSize = (b: Uint8Array): [number, number] => {
    expect(String.fromCharCode(...b.slice(1, 4))).toBe('PNG');
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return [view.getUint32(16), view.getUint32(20)];
  };

  it('exist for every band in every language, 1200 x 630, where share.ts points', () => {
    for (const level of LEVELS) {
      for (const lang of HOME_LANGS) {
        const address = ogShareCard(level, lang);
        expect(address).toBe(`${SITE}/og/${level.toLowerCase()}${lang === 'en' ? '' : `.${lang}`}.png`);
        const file = address.split('/og/')[1];
        const b = bytes(file);
        expect(b, `public/og/${file}`).not.toBeNull();
        expect(pngSize(b!), file).toEqual([1200, 630]);
        // a chat app fetches the card for every link: keep it light
        expect(b!.length, file).toBeLessThan(250_000);
      }
    }
    // and nothing else lies there but the cards of the three bands from
    // before the five, kept for the previews chat apps may still hold
    const legacy = ['beginner', 'tricky', 'nightmare'].flatMap((b) => [`${b}.png`, `${b}.nb.png`, `${b}.es.png`]);
    // (and one folder, advent/: the pictures of the advent calendar's doors, tests/adventDoorPictures.test.ts)
    expect(CARDS.filter((c) => !legacy.includes(c) && c !== 'advent')).toHaveLength(LEVELS.length * HOME_LANGS.length);
    for (const c of legacy) expect(CARDS, c).toContain(c);
  });

  it('are the image of every share page that knows its band, and the home card of one that does not', () => {
    for (const level of LEVELS) for (const lang of HOME_LANGS) expect(shareCopy({ lang, puzzle: EASY, level }).ogImage).toBe(ogShareCard(level, lang));
    for (const lang of HOME_LANGS) expect(shareCopy({ lang, puzzle: EASY }).ogImage).toBe(ogCard(lang));
  });
});
