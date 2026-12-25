/**
 * What the browser tests of the rating page share (tests/e2e/ratePage.spec.ts
 * and threeRatings.spec.ts): its box and its result in every language, the
 * puzzles, each puzzle's three numbers worked out with the engines in src/
 * rather than read from the page, its pictures, and the two later ratings'
 * workers held back, so that a test can act while they are being worked out.
 */
import { expect, Page, Download } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { rateHodoku } from '../../src/rater/rate';
import { report } from '../../src/sudokuiRating';
import { seRating } from '../../src/state/seRatingWorker';
import { workShares } from '../../src/ui/ownRatingText';
import { TECHS } from '../../src/engine/ratings';
import type { Tech } from '../../src/engine/ratings';
import { solve } from '../../src/engine/bruteForce';
import { parseGrid, gridToString } from '../../src/engine/board';
import { softHyphens } from '../../src/content/softHyphens';
import { GAUGE_SCALE } from '../../src/ui/gaugeImage';
import { SETTLE_MS } from '../../src/ui/send';
import { svgSize } from '../../src/content/svgSize';
import uiNb from '../../src/content/locales/ui.nb';
import uiEs from '../../src/content/locales/ui.es';
import uiDe from '../../src/content/locales/ui.de';
import uiFr from '../../src/content/locales/ui.fr';
import nbLearn from '../../src/content/locales/nb';
import esLearn from '../../src/content/locales/es';
import deLearn from '../../src/content/locales/de';
import frLearn from '../../src/content/locales/fr';
import * as namesNb from '../../src/content/locales/names.nb';
import * as namesEs from '../../src/content/locales/names.es';
import * as namesDe from '../../src/content/locales/names.de';
import * as namesFr from '../../src/content/locales/names.fr';

export const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a Hard puzzle: HoDoKu's 1148 (until 19 December 2026 this was a puzzle sudokUI's engine rated Hard 1348, which HoDoKu rates Unfair 1398) */
export const HARD = '1.2...6....5..1.7.6.4..7.51...3..1...6..9..3...3..6...38.2..7.5.2.5..4....6...2.8';
/** the Washington Post puzzle of November 2026: HoDoKu's Extreme 3376, as the page rates (sudokUI's engine rated it Unfair 1322); our own rating of it is an estimate, ~2720 */
export const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
/** AI Escargot: HoDoKu's Extreme 24894; the worker takes a few seconds over it */
export const ESCARGOT = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';
/** Arto Inkala's of 2010: above 3000 in our own rating, and HoDoKu rates it in about a second */
export const INKALA = '..53.....8......2..7..1.5..4....53...1..7...6..32...8..6.5....9..4....3......97..';
/** probably Loki (mith, 2022): one solution, and beyond our own rating (docs/sudokui-rating-definition.md) */
export const LOKI = '57....9..........8.1.........168..4......28.9..2.9416.....2.....6.9.82.4...41.6..';
/** every cell filled */
export const FILLED = gridToString(solve(parseGrid(EASY)!)!);

export const LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;
export type Lang = (typeof LANGS)[number];
const UI: Record<Lang, Record<string, string>> = { en: {}, nb: uiNb, es: uiEs, de: uiDe, fr: uiFr };
const NAMES = { en: null, nb: namesNb, es: namesEs, de: namesDe, fr: namesFr };
/** a word of the app's in a language: the page says the app's own (src/ratePage/words.ts); a key's note after || is not said */
export const say = (lang: Lang, key: string, vars: Record<string, string | number> = {}) =>
  (UI[lang][key] ?? key.split('||')[0]).replace(/\{(\w+)\}/g, (w, k: string) => (k in vars ? String(vars[k]) : w));
export const sayer = (lang: Lang) => (key: string, vars?: Record<string, string | number>) => say(lang, key, vars);
export const levelName = (lang: Lang, level: string) => NAMES[lang]?.levels[level as 'Hard'] ?? level;
export const techName = (lang: Lang, tech: Tech) => (NAMES[lang]?.techNames as Partial<Record<Tech, string>> | undefined)?.[tech] ?? TECHS[tech].name;
/** HoDoKu's line: the level and the score */
export const line = (lang: Lang, level: string, score: number) => say(lang, '{level} · HoDoKu {score}', { level: levelName(lang, level), score });

const at = (lang: Lang, url: string) => (lang === 'en' ? url : `/${lang}${url}`);
const place = (lang: Lang, rate: string) => ({ path: at(lang, '/sudoku-difficulty-rating/'), app: at(lang, '/'), learn: at(lang, '/learn/'), article: at(lang, '/sudokui-rating/'), rate });
export const L = {
  en: place('en', 'Rate this puzzle'),
  nb: place('nb', nbLearn.strings['Rate this puzzle']),
  es: place('es', esLearn.strings['Rate this puzzle']),
  de: place('de', deLearn.strings['Rate this puzzle']),
  fr: place('fr', frLearn.strings['Rate this puzzle'])
};

// ---- the box and the result ------------------------------------------------------

/** the three ratings in the page's order: ours, the SE rating, HoDoKu's */
export const PARTS = ['own', 'se', 'hodoku'] as const;
export type Part = (typeof PARTS)[number];

export const box = (page: Page) => page.locator('#puzzle');
export const rateButton = (page: Page, lang: Lang = 'en') => page.getByRole('button', { name: L[lang].rate, exact: true });
export const result = (page: Page) => page.locator('#rate-result');
export const part = (page: Page, which: Part) => result(page).locator(`.rated-${which}`);
/** HoDoKu's line, which comes first */
export const figure = (page: Page) => page.locator('.rated-line');
/** the line one of the other two ratings has its number on */
export const number = (page: Page, which: 'own' | 'se') => part(page, which).locator('.rated-figure');
/** the number as it is seen, and as a screen reader hears it */
export const seen = (page: Page, which: 'own' | 'se') => number(page, which).locator('[aria-hidden=true]');
export const heard = (page: Page, which: 'own' | 'se') => number(page, which).locator('.sr-only');
export const error = (page: Page) => page.locator('#rate-error');
export const said = (page: Page) => page.locator('#rate-said');
export const saveLink = (page: Page, lang: Lang = 'en', which: Part = 'hodoku') => part(page, which).getByRole('button', { name: say(lang, 'Save rating as PNG') });
export const tick = (page: Page, lang: Lang = 'en') => result(page).getByRole('checkbox', { name: say(lang, 'Put sudokui.app on the picture') });
export const revealCrux = (page: Page, lang: Lang = 'en') => result(page).getByRole('button', { name: say(lang, 'Reveal the crux') });
export const copyText = (page: Page, lang: Lang = 'en') => result(page).getByRole('button', { name: say(lang, 'Copy the ratings as text') });
export const tryAgain = (page: Page, which: 'own' | 'se', lang: Lang = 'en') => part(page, which).getByRole('button', { name: say(lang, 'Try again') });
export const playLink = (page: Page) => result(page).locator('a.rated-play');
export const crux = (page: Page) => page.locator('.rated-crux');
/**
 * a rating's link once its picture is made. Waited for up to 15 s, as the
 * Import dialog's tests wait for theirs: Chromium encodes a canvas's PNG
 * (toBlob) in the page's idle time, and on a machine too busy to leave
 * any, finishes it only at its own deadline, some 6 to 7 s after the
 * picture was asked for (seen with four test workers on four cores)
 */
export const ready = (page: Page, which: Part = 'hodoku') => part(page, which).locator('.rated-save[id$="-save"]:not([aria-disabled])');
export const pictureMade = (page: Page, which: Part = 'hodoku') => expect(ready(page, which)).toBeVisible({ timeout: 15_000 });

export async function open(page: Page, lang: Lang = 'en', settings?: Record<string, unknown>) {
  if (settings) await page.addInitScript((s) => localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: s, version: 2 })), settings);
  await page.goto(L[lang].path);
  await expect(rateButton(page, lang)).toBeVisible();
}

/** paste, press Rate, wait for HoDoKu's figure: the other two may still be worked out */
export async function rateFirst(page: Page, text: string, lang: Lang = 'en') {
  await box(page).fill(text);
  await rateButton(page, lang).click();
  await expect(figure(page)).toBeVisible({ timeout: 15_000 });
}

/** the other two have come, or said that they did not: nothing on the page moves after this */
export const settled = (page: Page) => expect(result(page).locator('.waits')).toHaveCount(0, { timeout: 25_000 });

/**
 * paste, press Rate, wait for all three, and until a double click on Rate
 * would be over: a press where Rate was just now is taken for its second
 * half (src/ui/send.ts, secondHalf), and a rating can be done, and one of
 * its links stand there, sooner than that
 */
export async function rate(page: Page, text: string, lang: Lang = 'en') {
  await rateFirst(page, text, lang);
  const pressed = Date.now();
  await settled(page);
  await page.waitForTimeout(Math.max(0, SETTLE_MS - (Date.now() - pressed)));
}

// ---- what the page sends and fetches ---------------------------------------------

/** every request to the API answered here, nothing reaching a server, the counted lines kept */
export async function watchApi(page: Page) {
  const calls: string[] = [];
  const lines: Record<string, unknown>[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    calls.push(url.pathname);
    if (url.pathname === '/api/t') lines.push(...JSON.parse(route.request().postData() ?? '[]'));
    await route.fulfill({ status: 204 });
  });
  return { calls, lines };
}

/** the page's line for a rating shown: the level, and that it was this page; nothing else */
export const pageLine = (band: string) => ({ event: 'rated', band, bucket: 0, standalone: false, version: expect.any(String), source: 'page' });
/** the line for a picture saved: the level, that it was a rating's picture, and that it was saved; nothing else */
export const savedLine = (band: string) => ({ event: 'shared', band, bucket: 0, standalone: false, version: expect.any(String), source: 'tab', what: 'gauge', via: 'save' });

// ---- the numbers, from the engines -----------------------------------------------

/** a number with one decimal, as the language writes it */
export const num1 = (lang: Lang, n: number) => n.toFixed(1).replace('.', lang === 'en' ? '.' : ',');

/** what the page should show for a puzzle, worked out here: ours as docs/sudokui-rating-app.md writes it, the SE rating, HoDoKu's */
export function ratingsOf(puzzle: string) {
  const found = report(puzzle);
  const { answer } = found;
  if (answer.status !== 'rated' || !found.parts) throw new Error(`${puzzle} has no rating of ours`);
  const se = seRating(puzzle, Infinity);
  if (!se || se === 'out of time') throw new Error(`${puzzle} has no SE rating`);
  const n = answer.rating;
  const [sign, words] = n >= 3000 ? ['3000+', '{n} or more'] : answer.estimate ? [`~${n}`, 'about {n}'] : [`${n}`, '{n}'];
  const { digits, simple, hard } = workShares(found.parts);
  return {
    own: n,
    /** as it is seen: 2390, ~2720, 3000+ */
    short: sign,
    /** as it is said: "about 2720" */
    ear: (lang: Lang) => say(lang, words, { n: Math.min(n, 3000) }),
    shares: [digits, simple, hard],
    se: se.rating,
    hodoku: rateHodoku(puzzle)!.score
  };
}

// ---- the pictures ------------------------------------------------------------------

/** the PNG a download holds, decoded */
export async function pixels(download: Download) {
  const png = PNG.sync.read(readFileSync((await download.path())!));
  return { width: png.width, height: png.height, data: png.data };
}
export const sizeOf = (svg: string) => {
  const { width, height } = svgSize(svg);
  return { width: Math.round(width * GAUGE_SCALE), height: Math.round(height * GAUGE_SCALE) };
};
/** a press on a rating's link, and the file it gives */
export async function save(page: Page, which: Part = 'hodoku', lang: Lang = 'en') {
  await pictureMade(page, which);
  const [download] = await Promise.all([page.waitForEvent('download'), saveLink(page, lang, which).click()]);
  return download;
}
/** a picture drawn by the same browser from its SVG, to hold a saved one against */
export async function drawn(page: Page, svg: string) {
  const { width, height } = sizeOf(svg);
  const url = await page.evaluate(
    async ([svg, w, h]) => {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = URL.createObjectURL(new Blob([svg.replace(/^<svg /, `<svg width="${w}" height="${h}" `)], { type: 'image/svg+xml' }));
      });
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/png');
    },
    [svg, width, height] as const
  );
  const png = PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'));
  return { width: png.width, height: png.height, data: png.data };
}

/** the link's words with the soft hyphens a narrow phone breaks them at */
export const shown = (lang: Lang, key: string) => softHyphens(say(lang, key));

// ---- the fit -----------------------------------------------------------------------

/** what makes the three ratings, or the page, misfit: anything past the page's column, a word broken across lines other than at one of its soft hyphens (src/content/softHyphens.ts), a target smaller than 24 px, the page scrolling sideways; and in the box's label, a word broken or past the column */
export const fitOf = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main')!;
    const cs = getComputedStyle(main);
    const m = main.getBoundingClientRect();
    const left = m.left + parseFloat(cs.paddingLeft);
    const right = m.right - parseFloat(cs.paddingRight);
    const area = document.getElementById('rate-result')!;
    const outside = [...area.querySelectorAll<HTMLElement | SVGElement>('*')]
      .filter((e) => !e.closest('.sr-only'))
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.left < left - 0.5 || r.right > right + 0.5);
      })
      .map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''}`);
    const broken: string[] = [];
    const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const w of (node.textContent ?? '').matchAll(/\S+/g)) {
        // a word with soft hyphens: below
        if (w[0].includes('\u00AD')) continue;
        const range = document.createRange();
        range.setStart(node, w.index!);
        range.setEnd(node, w.index! + w[0].length);
        if (new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size > 1) broken.push(w[0]);
      }
    }
    // a word with soft hyphens may break at one of them, and nowhere else:
    // left only its spaces, hyphens and soft hyphens to break at, its words
    // stay inside their box and the column
    const was = area.style.overflowWrap;
    area.style.overflowWrap = 'normal';
    const shy = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    for (let node = shy.nextNode(); node; node = shy.nextNode()) {
      if (!(node.textContent ?? '').includes('\u00AD')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      if ([...range.getClientRects()].some((r) => r.width > 0 && (r.left < left - 0.5 || r.right > right + 0.5))) broken.push(`${node.textContent} past the column`);
      const box = node.parentElement!;
      if (getComputedStyle(box).display !== 'inline' && box.scrollWidth > box.clientWidth + 0.5) broken.push(`${node.textContent} past its box`);
    }
    area.style.overflowWrap = was;
    // the targets: every control but a link inside the crux's sentence, which a sentence may carry
    const small = [...area.querySelectorAll<HTMLElement>('button, a, label')]
      .filter((e) => !e.closest('.rated-crux'))
      .filter((e) => e.getBoundingClientRect().height < 24)
      .map((e) => e.textContent);
    // the box's label: its words whole too, and inside the column; on a
    // phone zoomed under 200 px a hyphenated word may break at its hyphen
    // (learnPages.ts, RATED_STYLE), and nowhere else
    const label = document.querySelector<HTMLElement>('.rate label')!;
    const atHyphen = window.innerWidth < 200;
    let labelBroken = 0;
    const words = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    for (let node = words.nextNode(); node; node = words.nextNode()) {
      for (const w of (node.textContent ?? '').matchAll(atHyphen ? /[^\s-]+-?/g : /\S+/g)) {
        const range = document.createRange();
        range.setStart(node, w.index!);
        range.setEnd(node, w.index! + w[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        if (new Set(rects.map((r) => Math.round(r.top))).size > 1) labelBroken++;
        if (rects.some((r) => r.left < left - 0.5 || r.right > right + 0.5)) labelBroken++;
      }
    }
    return { outside, broken, small, labelBroken, sideways: document.documentElement.scrollWidth > window.innerWidth };
  });

// ---- the inks ----------------------------------------------------------------------

/** how light the page's own ground is, and every word seen inside an element, but a control's that cannot be pressed yet, with its contrast to what lies behind it */
export const inksOf = (page: Page, area: string) =>
  page.evaluate(async (selector) => {
    // a change of colours under way first comes to its end
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    for (const change of document.getAnimations()) if (change instanceof CSSTransition) change.finish();
    const parse = (c: string) => c.match(/[\d.]+/g)!.map(Number);
    const lum = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: number[], b: number[]) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    /** what a colour is once it is laid on another at this strength */
    const over = (ink: number[], paper: number[], strength: number) => ink.map((v, i) => v * strength + paper[i] * (1 - strength));
    /** the nearest ground with a colour of its own */
    const behind = (e: Element | null): number[] => {
      for (; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c.length < 4 || c[3] === 1) return c.slice(0, 3);
      }
      return [255, 255, 255];
    };
    const words: { what: string; contrast: number }[] = [];
    const area = document.querySelector(selector)!;
    const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.parentElement!;
      if (!n.textContent!.trim() || e.closest('.sr-only, [hidden], [aria-disabled=true], script, style, noscript')) continue;
      const cs = getComputedStyle(e);
      const ink = parse(e instanceof SVGElement ? cs.fill : cs.color).slice(0, 3);
      let strength = 1;
      for (let up: Element | null = e; up && up !== area; up = up.parentElement) strength *= Number(getComputedStyle(up).opacity);
      const paper = behind(e);
      words.push({ what: `${e.tagName} "${n.textContent!.trim().slice(0, 24)}"`, contrast: contrast(over(ink, paper, strength), paper) });
    }
    return { ground: lum(behind(document.body)), words };
  }, area);

// ---- the other two ratings' workers, held --------------------------------------------

/** one of the two workers as a test sees it: which, the puzzle it was given, and whether the page has ended it */
export interface Held {
  which: 'own' | 'se';
  puzzle: string;
  ended: boolean;
  /** its answer has been given to the page */
  told: boolean;
}

/**
 * The two workers' answers held back in the page: `after` ms late, or, for
 * `never`, not at all. The work itself is the real worker's. An answer due
 * after the page has ended its worker is given all the same, as one that
 * was already on its way would be: the page must then take no notice.
 */
export async function holdWorkers(page: Page, after: { own?: number | 'never'; se?: number | 'never' }) {
  await page.addInitScript((after) => {
    const w = window as unknown as { __held: Held[]; __after: typeof after };
    type Held = { which: 'own' | 'se'; puzzle: string; ended: boolean; told: boolean };
    w.__held = [];
    w.__after = after;
    window.Worker = new Proxy(window.Worker, {
      construct(Real, args: [string | URL, WorkerOptions?]) {
        const real = new Real(...args);
        const which = /ownRatingWorker/.test(String(args[0])) ? 'own' : /seRatingWorker/.test(String(args[0])) ? 'se' : null;
        if (!which) return real;
        const held: Held = { which, puzzle: '', ended: false, told: false };
        w.__held.push(held);
        // what the page holds in the real one's place, which goes on once it is ended, so that its answer comes late
        const stand = {
          onmessage: null as ((e: MessageEvent) => void) | null,
          onerror: null as ((e: ErrorEvent) => void) | null,
          onmessageerror: null,
          postMessage(message: unknown) {
            held.puzzle = String(message);
            real.postMessage(message);
          },
          terminate() {
            held.ended = true;
          }
        };
        real.onmessage = (e) => {
          const wait = w.__after[which] ?? 0;
          if (wait === 'never') return;
          setTimeout(() => {
            held.told = true;
            stand.onmessage?.(e);
          }, wait);
        };
        real.onerror = (e) => stand.onerror?.(e);
        return stand;
      }
    });
  }, after);
  return {
    workers: () => page.evaluate(() => (window as unknown as { __held: Held[] }).__held),
    /** from now on the answers come this late */
    set: (next: typeof after) => page.evaluate((next) => void ((window as unknown as { __after: typeof next }).__after = next), next)
  };
}

/**
 * The workers of our own rating and of SE's get no script from now on, or
 * get theirs again: each new one fails as it starts, as where its file
 * cannot be had. Going offline does not do it everywhere: in Chromium 141
 * (the CI runner's) a page that is offline can still start a worker.
 */
export const withoutWorkers = (page: Page, without: boolean) =>
  page.evaluate((without) => {
    const w = window as unknown as { __Worker?: typeof Worker };
    const Real = (w.__Worker ??= window.Worker);
    window.Worker = !without ? Real : new Proxy(Real, {
      construct: (Real, [url, options]: [string | URL, WorkerOptions?]) =>
        new Real(/ownRatingWorker|seRatingWorker/.test(String(url)) ? 'data:text/javascript,throw 0' : url, options)
    });
  }, without);
