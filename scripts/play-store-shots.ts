/**
 * The pictures for sudokUI's Google Play listing (docs/play-store-plan.md,
 * "Graphics"), taken from the real app as it is built and served:
 *
 *   npx vite-node scripts/play-store-shots.ts             build, then shoot
 *   npx vite-node scripts/play-store-shots.ts --no-build  shoot the dist/ there is
 *
 * It runs `npm run build` (unless --no-build), serves dist/ with
 * `vite preview --bypass-lock` on the first free port from SHOT_PORT (5880
 * by default), and stops that server by its process when done, failed or
 * not. In each language, English, Norwegian and Spanish, it opens the app
 * in a phone's viewport and photographs six screens at exactly
 * 1080 x 1920 (9:16, as Play
 * asks for its phone screenshots), to promo/play/<lang>/:
 *
 *   phone-1-hint.png      a hint drawn on the board: an X-Chain, link by
 *                         link, with its explanation under it (dark)
 *   phone-2-walk.png      a hint walked through a step at a time: a
 *                         Skyscraper, its third step of four (daylight)
 *   phone-3-practice.png  Learn as its button opens it: the practice list,
 *                         pick a technique and get a puzzle that needs it (dark)
 *   phone-4-marks.png     a game under way, with centre and corner pencil
 *                         marks and a pair coloured (daylight)
 *   phone-5-daily.png     the daily puzzle solved without help, its win
 *                         screen before any time is sent (dark); made, but
 *                         not among those to upload (promo/play/README.md)
 *   phone-6-learn.png     Learn's guide at the X-Wing: what it is, why it
 *                         works, how to spot it, a worked example (daylight)
 *
 * and a feature graphic per language, 1024 x 500, feature-graphic.png: the
 * app's mark and name, the one sentence a player would repeat
 * (docs/reach-plan-2026-11.md), shortened, and the board of the English
 * phone-1-hint.png as the app drew it. promo/play/README.md lists every file.
 *
 * Nothing is staged that the app would not show a player: every screen is
 * the built app driven through its own buttons, keys and links (#p=, #daily,
 * #learn=, and position links, #s=, for a game under way). A position is a
 * real puzzle played the solver's way up to the move where the technique
 * is next, as Learn's practice takes a player there; the hint on it is the
 * app's own, checked to be that technique. What is pinned, so that the
 * pictures come out the same on every run:
 * - the device's date, 15 October 2026, outside the Christmas season, so
 *   the app shows its everyday look (the season's look comes by itself
 *   only in December, src/state/settings.ts, seasonTheme), and a theme
 *   chosen for each screen, as a player chooses one;
 * - Math.random in the page, seeded;
 * - the timer, which reads the pinned clock, moved on where a game has
 *   been played for a while;
 * - settings a player can set: this device left out of the counts (the
 *   pictures send nothing), no confirmation before the first hint, and no
 *   fireworks on the win screen (a still picture); and a player past
 *   their first eight hints, which explain r2c3 under them;
 * - service workers blocked, so no "ready to play offline" line.
 * The local server keeps no daily times, so the win screen says nobody has
 * sent one yet; the live site gives the day's count and median there.
 * No words are added to the screenshots: Play forbids ranking, price and
 * promotional text in them, and the app's own words are the only ones.
 *
 * Before each picture, no line of text may be cut by its edges
 * (cleanEdges): the page or the dialog is scrolled down a few pixels where
 * one would be, and the run stops where no such place is near. Every file
 * is checked as it is written: its size, and that it is an opaque PNG
 * (Play takes no transparency). The 512 x 512 icon for the
 * listing is not made here: scripts/make-icons.mjs draws it, as
 * promo/play/icon-512.png; this script says whether it is there.
 *
 * env: PW_CHROMIUM (a browser of your own, e.g. /opt/pw-browsers/chromium),
 * SHOT_PORT (the first port tried), LANGS (en,nb,es), SCENES (1-hint,...:
 * some of them only, by name, to check one again; the feature graphic
 * needs 1-hint).
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import dailies from '../src/content/dailies.json';
import type { Daily } from '../src/content/dailies';
import { parseGrid, gridFromValues, digitsOf, popcount, bit, UNITS, PEERS } from '../src/engine/board';
import type { Grid } from '../src/engine/board';
import { TECHS } from '../src/engine/ratings';
import type { Tech } from '../src/engine/ratings';
import { solve } from '../src/engine/bruteForce';
import { findNextStep, applyStep } from '../src/engine/humanSolver';
import { PRESETS } from '../src/state/settings';
import { encodePosition } from '../src/state/gameStore';
import type { CellState } from '../src/state/gameStore';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import { techNames as namesNb } from '../src/content/locales/names.nb';
import { techNames as namesEs } from '../src/content/locales/names.es';

type Lang = 'en' | 'nb' | 'es';
type Theme = 'dark' | 'light';

const OUT = resolve('promo/play');
const LANGS = (process.env.LANGS ?? 'en,nb,es').split(',') as Lang[];
/** where the app is in each language (src/content/home.ts) */
const ROOT: Record<Lang, string> = { en: '/', nb: '/nb/', es: '/es/' };
const LOCALE: Record<Lang, string> = { en: 'en-GB', nb: 'nb-NO', es: 'es-ES' };
/** the app's own words for a button, so the same steps work in every language (src/content/i18n.ts) */
const DICT: Record<Lang, Record<string, string>> = { en: {}, nb: uiNb, es: uiEs };
const tr = (lang: Lang, text: string) => DICT[lang][text] ?? text;
/** the techniques with a name of their own in a language; the rest keep the English */
const NAMES: Record<Lang, Partial<Record<Tech, string>>> = { en: {}, nb: namesNb, es: namesEs };

/** a phone: 432 x 768 CSS pixels at 2.5, which is 1080 x 1920 */
const PHONE = { width: 432, height: 768, scale: 2.5 };
// Fit eight complete Practice rows below the tabs in all three languages.
// A slight scroll here would tuck the switch behind Learn's sticky title.
const PRACTICE_PHONE = { width: 477, height: 848, scale: 1080 / 477 };
const SHOT = { width: 1080, height: 1920 };
const FEATURE = { width: 1024, height: 500 };

/** the device's date: a Thursday outside the Christmas season, with a published daily */
const DAY = '2026-10-15';
const T0 = new Date(`${DAY}T12:00:00`).getTime();

/** the daily of that day: the puzzle the app opens at #daily */
const DAILY = (dailies as Daily[]).find((d) => d.date === DAY)!;
if (!DAILY) throw new Error(`no published daily on ${DAY} (src/content/dailies.json)`);
/** an Unfair puzzle whose way through needs an X-Chain: the chain scene of the app's own demo (src/ui/demo.ts) */
const CHAIN_PUZZLE = '.7.2.61....3.95..898..1.7..59....3...6..3.........9.4.2......6.......8.......42..';
/** the Hard daily of 11 October 2026, whose way through needs a Skyscraper */
const SKYSCRAPER_PUZZLE = (dailies as Daily[]).find((d) => d.date === '2026-10-11')!.puzzle;

// ---------------------------------------------------------------- serving

async function freePort(from: number): Promise<number> {
  for (let port = from; port < from + 50; port++) {
    const free = await new Promise<boolean>((done) => {
      const s = createServer();
      s.once('error', () => done(false));
      s.listen(port, () => s.close(() => done(true)));
    });
    if (free) return port;
  }
  throw new Error(`no free port from ${from}`);
}

/** `vite preview` of dist/, by vite itself and not through npx, so stopping its process stops the server */
async function serve(port: number) {
  const server = spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort', '--bypass-lock'], {
    stdio: 'ignore'
  });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 150; i++) {
    try {
      if ((await fetch(`${base}/`)).ok) return { server, base };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  server.kill();
  throw new Error(`vite preview did not answer on ${base}`);
}

// ---------------------------------------------------------------- the files

/** a PNG's width, height and colour type, from its header */
function pngHeader(buf: Uint8Array) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (view.getUint32(0) !== 0x89504e47) throw new Error('not a PNG');
  return { width: view.getUint32(16), height: view.getUint32(20), depth: buf[24], colour: buf[25] };
}

/** Play's rules for a listing picture: its exact size, and no transparency (colour type 2 is RGB with no alpha) */
function checkPng(path: string, width: number, height: number) {
  const h = pngHeader(readFileSync(path));
  if (h.width !== width || h.height !== height) throw new Error(`${path} is ${h.width} x ${h.height}, not ${width} x ${height}`);
  if (h.colour !== 2 || h.depth !== 8) throw new Error(`${path} is not a 24-bit PNG with no alpha (colour type ${h.colour}, depth ${h.depth})`);
}

const written: string[] = [];
async function shoot(page: Page, lang: Lang, name: string) {
  const path = resolve(OUT, lang, `${name}.png`);
  await page.screenshot({ path });
  checkPng(path, SHOT.width, SHOT.height);
  written.push(path);
  console.log(`wrote promo/play/${lang}/${name}.png`);
}

// ---------------------------------------------------------------- the app

/**
 * A new phone with nothing stored but what a player could have set: the
 * welcome seen, a theme chosen, this device out of the counts, no "are
 * you sure?" before the first hint, no fireworks, and past the first
 * hints, which explain r2c3 under them. Math.random is seeded,
 * so what the page draws at random is drawn the same each run.
 */
async function phone(browser: Browser, lang: Lang, theme: Theme, size = PHONE) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.scale,
    isMobile: true,
    hasTouch: true,
    locale: LOCALE[lang],
    colorScheme: theme,
    serviceWorkers: 'block'
  });
  const preset = theme === 'dark' ? PRESETS.Charcoal : PRESETS.Paper;
  const settings = { ...preset, lang, themePicked: true, dontCount: true, confirmAssist: false, celebrate: false };
  await context.addInitScript((stored: string) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', stored);
    // a player past their first eight hints, whose hint no longer explains r2c3 under it (src/ui/HintPanel.tsx, KEY_VIEWS)
    localStorage.setItem('sudokui-cellkey-seen', '8');
    // mulberry32, from a fixed seed
    let s = 0x5d0c01;
    Math.random = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }, JSON.stringify({ state: settings, version: 3 }));
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error(`page error (${lang}): ${e.message}`));
  await page.clock.setFixedTime(T0);
  return { context, page };
}

/** the app at one of its addresses, in a language, its board drawn */
async function open(page: Page, base: string, lang: Lang, hash: string) {
  await page.goto(`${base}${ROOT[lang]}${hash}`);
  await page.locator('svg.board').waitFor();
  await page.waitForTimeout(800);
}

/** no toast in the picture: each goes by itself after a few seconds (src/ui/App.tsx) */
async function noToast(page: Page) {
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(300);
}

/**
 * The top of the page, where a phone opens it, once any scroll the app
 * began (a hint brought into view) has ended. Under the top bar the page
 * scrolls in .layout, its own scroller (src/ui/styles.css).
 */
async function top(page: Page) {
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => document.querySelector('.layout')?.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    if ((await page.evaluate(() => document.querySelector('.layout')?.scrollTop ?? 0)) === 0) break;
  }
}

/**
 * The picture's edges cut no word: scrolls what scrolls under the top bar
 * (`within`: the page's .layout, or a dialog), down by the least it takes,
 * at most `most` CSS pixels, so that no line of text is cut by the top or
 * the bottom of what is in view; in a dialog, whose rounded edge is drawn,
 * the last line also keeps 10 pixels from its bottom. The frame then ends
 * between two rows, as a player would leave it. A button's outline may
 * run off the page's edge, its label never. Stops the run when no such
 * place is near, rather than write a picture with half a word in it.
 */
async function cleanEdges(page: Page, name: string, within = '.layout', most = 60) {
  const gap = within === '.layout' ? 0 : 10;
  const { by: shift, cut } = await page.evaluate(
    ([sel, most, gap]) => {
      const box = document.querySelector<HTMLElement>(sel)!;
      const start = box.getBoundingClientRect().top + box.clientTop;
      const bottom = start + box.clientHeight;
      const head = box.querySelector<HTMLElement>(':scope > .modal-head');
      const sticky = head && getComputedStyle(head).position === 'sticky' ? head : null;
      const top = sticky?.getBoundingClientRect().bottom ?? start;
      const room = box.scrollHeight - box.clientHeight - box.scrollTop;
      // each line of text in view, as its top and bottom
      const lines: [number, number, string][] = [];
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent?.trim()) continue;
        // text an SVG mask or definition holds is never drawn, and one hidden is not seen
        const holder = n.parentElement;
        if (!holder || holder.closest('mask, defs, clipPath, symbol, pattern, marker, .sr-only') || getComputedStyle(holder).visibility === 'hidden') continue;
        // Ranges in a collapsed details body can return rectangles even
        // though only the summary is painted. The pinned title stays put.
        if (sticky?.contains(holder) || holder.closest('details:not([open]) > :not(summary)')) continue;
        const engines = holder.closest('.engine-chips');
        if (engines && getComputedStyle(engines).clipPath !== 'none') continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const where = n.parentElement?.closest('[class]')?.getAttribute('class') ?? '';
        for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) lines.push([r.top, r.bottom, `${n.textContent.trim().slice(0, 24)} in .${where}`]);
      }
      // a line's box starts a few pixels above its capitals (the font's ascent), and a cut there shows nothing of a letter
      const cuts = (by: number) => lines.filter(([t, b]) => (t + 3 - by < top && b - by > top) || (t + 3 - by < bottom && b - by > bottom - gap));
      for (let by = 0; by <= Math.min(most, room); by++) if (!cuts(by).length) return { by, cut: [] as string[] };
      return { by: -1, cut: cuts(0).map(([t, b, words]) => `"${words}" (${Math.round(t)} to ${Math.round(b)} of ${Math.round(top)} to ${Math.round(bottom)})`) };
    },
    [within, most, gap] as const
  );
  if (shift < 0) throw new Error(`${name}: no place within ${most} px where the picture's edges cut no word; cut as it is: ${cut.join(', ')}`);
  if (shift > 0) {
    await page.evaluate(([sel, by]) => document.querySelector(sel)!.scrollBy({ top: by, behavior: 'instant' }), [within, shift] as const);
    await page.waitForTimeout(300);
  }
  return shift;
}

/** the timer as if the game had been played for `seconds` (the clock is pinned; the timer reads it) */
async function played(page: Page, seconds: number) {
  await page.clock.setFixedTime(T0 + seconds * 1000);
  await page.waitForTimeout(1300);
}

/**
 * A puzzle played up to the move where a technique is next, as practice
 * takes a player there (Learn, Practice; the app's own fast-forward),
 * opened as a position link (#s=) so the board is the same on every run
 * (practice draws its puzzle at random); then the hint asked for and
 * shown, and checked to be that technique. The app finds the hint itself.
 */
async function hintAt(page: Page, base: string, lang: Lang, puzzle: string, tech: Tech) {
  await open(page, base, lang, `#s=${positionBefore(puzzle, tech)}`);
  await noToast(page);
  await played(page, 6 * 60 + 35);
  await page.getByRole('button', { name: new RegExp(`${tr(lang, 'Hint')}$`) }).first().click();
  await page.getByRole('button', { name: tr(lang, 'Show me'), exact: true }).click();
  await page.waitForTimeout(1200);
  const name = (NAMES[lang][tech] ?? TECHS[tech].name).toLowerCase();
  const shown = (await page.locator('.hint-panel').innerText()).toLowerCase();
  if (!shown.includes(name)) throw new Error(`the hint (${lang}) is not ${name}: ${shown.slice(0, 80)}`);
}

/** a cell of the board, tapped with a finger */
async function tapCell(page: Page, cell: number) {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  await page.touchscreen.tap(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
}

/** a digit key under the board, tapped with a finger */
async function tapKey(page: Page, digit: number) {
  const box = (await page.locator('.num-btn').nth(digit - 1).boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

// ---------------------------------------------------------------- positions

/** a cell as the game store keeps it (src/state/gameStore.ts), from a solving grid: auto candidates, with what the steps removed excluded */
function cellsOf(g: Grid): CellState[] {
  const basic = gridFromValues(g.values).cands;
  return [...g.values].map((value, i) => ({
    given: g.given[i] === 1,
    value,
    corner: 0,
    center: 0,
    excluded: value ? 0 : basic[i] & ~g.cands[i],
    colors: []
  }));
}

/** the puzzle solved step by step, the solver's way, up to the move where `tech` is next; as a position link's payload, auto candidates on */
function positionBefore(puzzle: string, tech: Tech): string {
  const g = parseGrid(puzzle)!;
  let step = findNextStep(g);
  while (step && step.tech !== tech) {
    applyStep(g, step);
    step = findNextStep(g);
  }
  if (!step) throw new Error(`no ${tech} on the way through ${puzzle}`);
  return encodePosition(cellsOf(g), true);
}

// ---------------------------------------------------------------- a game under way

/**
 * A position a player could have reached in the daily of another day: the
 * singles placed as far as they go, then a player's pencil marks, the way
 * many write them: the pairs in the middle of their cells, and in the
 * corners each digit that has just two places left in its box. Two cells
 * of a pair are coloured, as a player marks a pattern being looked at.
 */
function gameUnderWay(): string {
  const puzzle = (dailies as Daily[]).find((d) => d.level === 'Hard' && d.date > DAY)!.puzzle;
  const g = parseGrid(puzzle)!;
  for (let step = findNextStep(g); step && /SINGLE|FULL_HOUSE/.test(step.tech); step = findNextStep(g)) applyStep(g, step);
  const values = [...g.values];
  const basic = gridFromValues(values).cands;
  const cells: CellState[] = values.map((value, i) => ({
    given: puzzle[i] !== '.' && puzzle[i] !== '0',
    value,
    corner: 0,
    center: 0,
    excluded: 0,
    colors: []
  }));
  const open = (i: number) => values[i] === 0;
  for (let i = 0; i < 81; i++) if (open(i) && popcount(basic[i]) === 2) cells[i].center = basic[i];
  for (const unit of UNITS.slice(18)) {
    for (let d = 1; d <= 9; d++) {
      const places = unit.filter((i) => open(i) && basic[i] & bit(d));
      if (places.length === 2) for (const i of places) if (!cells[i].center) cells[i].corner |= bit(d);
    }
  }
  // the first two pair cells that see each other and hold the same pair: a naked pair, coloured
  const pairs = cells.map((c, i) => i).filter((i) => cells[i].center);
  const pair = pairs.flatMap((a) => pairs.filter((b) => b > a && cells[a].center === cells[b].center && PEERS[a].includes(b)).map((b) => [a, b]))[0];
  if (pair) for (const i of pair) cells[i].colors = [5];
  const empty = values.filter((v) => !v).length;
  console.log(`a game under way: ${81 - empty} of 81 placed, ${pairs.length} pairs marked${pair ? `, pair ${digitsOf(cells[pair[0]].center).join('')} coloured` : ''}`);
  return encodePosition(cells, false);
}

// ---------------------------------------------------------------- the screens

/** a screen to photograph; `within`, the dialog that scrolls on its own, whose bottom edge is the picture's (else the page's .layout) */
type Scene = { name: string; theme: Theme; within?: string; run: (page: Page, base: string, lang: Lang) => Promise<void> };

const SCENES: Scene[] = [
  {
    // the core: the technique drawn on the player's own grid, link by link
    name: 'phone-1-hint',
    theme: 'dark',
    run: async (page, base, lang) => {
      await hintAt(page, base, lang, CHAIN_PUZZLE, 'X_CHAIN');
      await top(page);
    }
  },
  {
    // a hint walked through, one step at a time: a Skyscraper, its third step of four
    name: 'phone-2-walk',
    theme: 'light',
    run: async (page, base, lang) => {
      await hintAt(page, base, lang, SKYSCRAPER_PUZZLE, 'SKYSCRAPER');
      await page.getByRole('button', { name: tr(lang, 'Walk through it'), exact: true }).click();
      for (let i = 0; i < 2; i++) await page.getByRole('button', { name: tr(lang, 'Next step of the explanation (right arrow)') }).click();
      await page.waitForTimeout(700);
      await top(page);
    }
  },
  {
    // Learn as the button opens it: the practice list, what it does, and its first techniques
    name: 'phone-3-practice',
    theme: 'dark',
    within: '.modal',
    run: async (page, base, lang) => {
      await open(page, base, lang, `#p=${DAILY.puzzle}`);
      await noToast(page);
      await played(page, 4 * 60 + 12);
      await page.getByRole('button', { name: new RegExp(`${tr(lang, 'Learn')}$`) }).first().click();
      await page.locator('.practice-section').first().waitFor();
      await page.waitForTimeout(800);
    }
  },
  {
    // a game under way: digits placed, pencil marks in the corners and the middle, a pair coloured
    name: 'phone-4-marks',
    theme: 'light',
    run: async (page, base, lang) => {
      await open(page, base, lang, `#s=${gameUnderWay()}`);
      await noToast(page);
      await played(page, 9 * 60 + 41);
      await top(page);
    }
  },
  {
    // the daily, solved without help: its win screen, before any time is sent
    name: 'phone-5-daily',
    theme: 'dark',
    within: '.modal',
    run: async (page, base, lang) => {
      await open(page, base, lang, '#daily');
      await noToast(page);
      const solution = solve(parseGrid(DAILY.puzzle)!)!.values;
      const empty = [...DAILY.puzzle].flatMap((c, i) => (c === '.' || c === '0' ? [i] : []));
      // each digit in, by a finger on the board and on the keys; the last after 11:23
      for (const [k, cell] of empty.entries()) {
        if (k === empty.length - 1) await page.clock.setFixedTime(T0 + (11 * 60 + 23) * 1000);
        await tapCell(page, cell);
        await tapKey(page, solution[cell]);
      }
      await page.waitForTimeout(1500);
    }
  },
  {
    // Learn's guide, at the X-Wing (#learn=, src/ui/App.tsx)
    name: 'phone-6-learn',
    theme: 'light',
    within: '.modal',
    run: async (page, base, lang) => {
      await open(page, base, lang, '#learn=X_WING');
      await noToast(page);
      await page.waitForTimeout(800);
    }
  }
];

// ---------------------------------------------------------------- the feature graphic

/** the sentence a player would repeat (docs/reach-plan-2026-11.md), shortened to fit; no price, ranking or "free" */
const FEATURE_WORDS: Record<Lang, { line: string; sub: string }> = {
  en: { line: 'When you’re stuck, sudokUI draws the technique on your own grid.', sub: 'And teaches you to spot it next time.' },
  nb: { line: 'Står du fast, tegner sudokUI teknikken på ditt eget brett.', sub: 'Og lærer deg å se den selv neste gang.' },
  es: { line: 'Si te atascas, sudokUI dibuja la técnica en tu propio tablero.', sub: 'Y te enseña a verla tú la próxima vez.' }
};

const dataUri = (buf: Uint8Array, type: string) => `data:${type};base64,${Buffer.from(buf).toString('base64')}`;

function featureHtml(lang: Lang, board: string): string {
  const w = FEATURE_WORDS[lang];
  const icon = dataUri(readFileSync(resolve('promo/brand/svg/horizontal-ivory.svg')), 'image/svg+xml');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:${FEATURE.width}px;height:${FEATURE.height}px;overflow:hidden}
@font-face{font-family:DM;src:url(${dataUri(readFileSync(resolve('src/ui/fonts/dm-sans.woff2')), 'font/woff2')});font-weight:100 1000}
body{font-family:DM,'Helvetica Neue',Arial,sans-serif;color:#e4e3dc;background:#222422;display:flex;align-items:center;gap:44px;padding:0 40px 0 64px}
.words{flex:1;display:flex;flex-direction:column;gap:22px}
.brand{display:block;width:246px;height:auto}
.line{text-wrap:balance;font-size:35px;font-weight:700;line-height:1.22;letter-spacing:-.01em}
.sub{text-wrap:balance;font-size:25px;line-height:1.3;color:#b7bbb3}
.site{font-size:24px;font-weight:700;color:#f2c776;margin-top:6px}
.board{width:420px;height:420px;border-radius:5px;overflow:hidden;flex:none}
.board img{width:100%;height:100%;display:block}
</style></head><body>
<div class="words">
  <img class="brand" src="${icon}" alt="sudokUI">
  <p class="line">${w.line}</p>
  <p class="sub">${w.sub}</p>
  <p class="site">sudokui.app</p>
</div>
<div class="board"><img src="${board}" alt=""></div>
</body></html>`;
}

/** the feature graphic: rendered at its size, checked that nothing spills out of it */
async function feature(browser: Browser, lang: Lang, board: Uint8Array) {
  const page = await browser.newPage({ viewport: FEATURE, deviceScaleFactor: 1 });
  await page.setContent(featureHtml(lang, dataUri(board, 'image/png')));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const spill = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || el.scrollWidth > el.clientWidth + 1;
      })
      .map((el) => el.className || el.tagName)
  );
  if (spill.length) throw new Error(`feature graphic (${lang}): ${spill.join(', ')} spill out`);
  const path = resolve(OUT, lang, 'feature-graphic.png');
  await page.screenshot({ path });
  checkPng(path, FEATURE.width, FEATURE.height);
  written.push(path);
  console.log(`wrote promo/play/${lang}/feature-graphic.png`);
  await page.close();
}

// ---------------------------------------------------------------- the run

if (!process.argv.includes('--no-build')) {
  const built = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
  if (built.status !== 0) throw new Error('npm run build failed');
}
if (!existsSync(resolve('dist/index.html'))) throw new Error('no dist/: run npm run build first');

const only = process.env.SCENES?.split(',');
const scenes = SCENES.filter((s) => !only || only.some((o) => s.name.endsWith(o)));
const port = await freePort(Number(process.env.SHOT_PORT ?? 5880));
const { server, base } = await serve(port);
console.log(`serving dist/ at ${base} (process ${server.pid})`);
try {
  // the privacy policy's address, as Play Console is given it, and its
  // Norwegian and Spanish pages (promo/play/console-answers.md)
  for (const path of ['/privacy/', '/nb/privacy/', '/es/privacy/']) {
    const page = await fetch(`${base}${path}`);
    const html = page.ok ? await page.text() : '';
    if (!html.includes('sudokUI') || !html.includes('feedback@sudokui.app')) throw new Error(`${path} answered ${page.status} without the app's name and contact`);
  }
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    let board: Uint8Array | null = null;
    for (const lang of LANGS) {
      mkdirSync(resolve(OUT, lang), { recursive: true });
      for (const scene of scenes) {
        const practice = scene.name === 'phone-3-practice';
        const { context, page } = await phone(browser, lang, scene.theme, practice ? PRACTICE_PHONE : PHONE);
        await scene.run(page, base, lang);
        const by = await cleanEdges(page, `${lang}/${scene.name}`, scene.within, practice ? 0 : 60);
        if (by) console.log(`${lang}/${scene.name}: scrolled ${by} px, so the edges cut no word`);
        await shoot(page, lang, scene.name);
        // the board of the first screen, as the app drew it, for the feature graphic (the same puzzle in every language)
        if (scene.name === 'phone-1-hint' && !board) board = await page.locator('svg.board').screenshot();
        await context.close();
      }
    }
    if (board) for (const lang of LANGS) await feature(browser, lang, board);
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}

// the listing's icon is scripts/make-icons.mjs's (promo/play/README.md)
const icon = resolve(OUT, 'icon-512.png');
if (existsSync(icon)) {
  const h = pngHeader(readFileSync(icon));
  console.log(`promo/play/icon-512.png: ${h.width} x ${h.height}, colour type ${h.colour} (made by scripts/make-icons.mjs, not here)`);
} else {
  console.log('promo/play/icon-512.png is not here: scripts/make-icons.mjs draws it (node scripts/make-icons.mjs)');
}
console.log(`${written.length} files in promo/play/`);
