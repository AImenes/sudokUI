/**
 * The rating page (/sudoku-difficulty-rating/, /nb/ and /es/; src/ratePage/
 * ratePage.ts, src/content/learnPages.ts ratingForm), in a real browser.
 * The owner: "when I click rate this puzzle it actually imports it instead
 * of showing the rating". Now Rate this puzzle rates it on the page: what
 * Import takes, refused in Import's words where Import refuses it; under
 * the button the gauge, its needle at the puzzle's place, "Hard · HoDoKu
 * 1148" as Import shows it, the picture Import saves, its sudokui.app tick
 * (the board picture's footer tick), Reveal the crux, and Play this puzzle
 * in sudokUI, which opens the app with the puzzle as the button once did.
 * Nothing of the crux before it is asked for, and a new puzzle hides it.
 * Nothing of the engine loads before the first press. A rating shown sends
 * one `rated` line, source `page`, once per puzzle; none from a device left
 * out of the counts, none offline, nothing kept; a save is one share of
 * kind `gauge`. The result is announced once; the keyboard reaches all of
 * it; at 320, 360, 412 and 1280 px nothing scrolls sideways and every word
 * stays whole, in English, Norwegian and Spanish, light and dark. Without
 * JavaScript the box still points to the app.
 */
import { test, expect, Page, Download, Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { rateHodoku } from '../../src/rater/rate';
import { TECHS } from '../../src/engine/ratings';
import type { Tech } from '../../src/engine/ratings';
import { techSlug } from '../../src/content/slugs';
import { dialAngle } from '../../src/ui/dial';
import { gaugeSvg, GAUGE_SCALE } from '../../src/ui/gaugeImage';
import { SETTLE_MS } from '../../src/ui/send';
import { svgSize } from '../../src/content/svgSize';
import { softHyphens } from '../../src/content/softHyphens';
import { parseGrid } from '../../src/engine/board';
import { countSolutions } from '../../src/engine/bruteForce';
import { compressToBase64 } from '../../src/content/lzString';
import { encodePosition } from '../../src/state/positionCode';
import { formatPencilGrid } from '../../src/content/textGrid';
import { unreadText, faultReason, positionRefusalText } from '../../src/content/importWords';
import uiNb from '../../src/content/locales/ui.nb';
import uiEs from '../../src/content/locales/ui.es';
import nbLearn from '../../src/content/locales/nb';
import esLearn from '../../src/content/locales/es';
import * as namesNb from '../../src/content/locales/names.nb';
import * as namesEs from '../../src/content/locales/names.es';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

const SHOTS = process.env.RATE_SHOTS;
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a Hard puzzle: HoDoKu's 1148 (until 19 December 2026 this was a puzzle sudokUI's engine rated Hard 1348, which HoDoKu rates Unfair 1398) */
const HARD = '1.2...6....5..1.7.6.4..7.51...3..1...6..9..3...3..6...38.2..7.5.2.5..4....6...2.8';
/** the Washington Post puzzle of November 2026: HoDoKu's Extreme 3376, as the page rates (sudokUI's engine rated it Unfair 1322) */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
/** AI Escargot: HoDoKu's Extreme 24894; the worker takes a few seconds over it */
const ESCARGOT = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';
/** givens taken away from EASY until a second solution appears */
const SEVERAL = (() => {
  let p = EASY;
  for (let i = 0; countSolutions(parseGrid(p)!, 2) < 2; i++) if (p[i] !== '.') p = p.slice(0, i) + '.' + p.slice(i + 1);
  return p;
})();

type Lang = 'en' | 'nb' | 'es';
const UI: Record<Lang, Record<string, string>> = { en: {}, nb: uiNb, es: uiEs };
/** a word of the app's in a language: the page says the app's own (src/ratePage/words.ts) */
const say = (lang: Lang, key: string, vars: Record<string, string | number> = {}) =>
  (UI[lang][key] ?? key).replace(/\{(\w+)\}/g, (w, k: string) => (k in vars ? String(vars[k]) : w));
const sayer = (lang: Lang) => (key: string, vars?: Record<string, string | number>) => say(lang, key, vars);
const levelName = (lang: Lang, level: string) => (lang === 'nb' ? namesNb.levels : lang === 'es' ? namesEs.levels : null)?.[level as 'Hard'] ?? level;
const techName = (lang: Lang, tech: Tech) => (lang === 'nb' ? namesNb.techNames : lang === 'es' ? namesEs.techNames : {})[tech] ?? TECHS[tech].name;
const line = (lang: Lang, level: string, score: number) => say(lang, '{level} · HoDoKu {score}', { level: levelName(lang, level), score });

const L = {
  en: { path: '/sudoku-difficulty-rating/', app: '/', learn: '/learn/', rate: 'Rate this puzzle' },
  nb: { path: '/nb/sudoku-difficulty-rating/', app: '/nb/', learn: '/nb/learn/', rate: nbLearn.strings['Rate this puzzle'] },
  es: { path: '/es/sudoku-difficulty-rating/', app: '/es/', learn: '/es/learn/', rate: esLearn.strings['Rate this puzzle'] }
} as const;

const box = (page: Page) => page.locator('#puzzle');
const rateButton = (page: Page, lang: Lang = 'en') => page.getByRole('button', { name: L[lang].rate, exact: true });
const result = (page: Page) => page.locator('#rate-result');
const figure = (page: Page) => page.locator('.rated-line');
const error = (page: Page) => page.locator('#rate-error');
const said = (page: Page) => page.locator('#rate-said');
const saveLink = (page: Page, lang: Lang = 'en') => result(page).getByRole('button', { name: say(lang, 'Save rating as PNG') });
const tick = (page: Page, lang: Lang = 'en') => result(page).getByRole('checkbox', { name: say(lang, 'Put sudokui.app on the picture') });
const revealCrux = (page: Page, lang: Lang = 'en') => result(page).getByRole('button', { name: say(lang, 'Reveal the crux') });
const playLink = (page: Page, lang: Lang = 'en') => result(page).locator('a.rated-play');
const crux = (page: Page) => page.locator('.rated-crux');
/**
 * the link once its picture is made. Waited for up to 15 s, as the Import
 * dialog's tests wait for theirs: Chromium encodes a canvas's PNG
 * (toBlob) in the page's idle time, and on a machine too busy to leave
 * any, finishes it only at its own deadline, some 6 to 7 s after the
 * picture was asked for (seen with four test workers on four cores)
 */
const ready = (page: Page) => page.locator('.rated-save:not([aria-disabled])');

/** every request to the API answered here, nothing reaching a server, the counted lines kept */
async function watchApi(page: Page) {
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

/** every script the page fetched from the build's assets */
function watchAssets(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith('/assets/')) seen.push(path);
  });
  return seen;
}

/** the page's line for a rating shown: the level, and that it was this page; nothing else */
const pageLine = (band: string) => ({ event: 'rated', band, bucket: 0, standalone: false, version: expect.any(String), source: 'page' });

async function open(page: Page, lang: Lang = 'en', settings?: Record<string, unknown>) {
  if (settings) await page.addInitScript((s) => localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: s, version: 2 })), settings);
  await page.goto(L[lang].path);
  await expect(rateButton(page, lang)).toBeVisible();
}

/** paste, press Rate, wait for the figure */
async function rate(page: Page, text: string, lang: Lang = 'en') {
  await box(page).fill(text);
  await rateButton(page, lang).click();
  await expect(figure(page)).toBeVisible({ timeout: 15_000 });
}

/** the needle's angle as the page drew it */
const needleAngle = (page: Page) =>
  page.locator('.rated-gauge line.needle').evaluate((l) => Number(/rotate\(([\d.]+)/.exec(l.getAttribute('transform') ?? '')![1]));

/** the PNG a download holds, decoded */
async function pixels(download: Download) {
  const png = PNG.sync.read(readFileSync((await download.path())!));
  return { width: png.width, height: png.height, data: png.data };
}
const sizeOf = (level: 'Hard' | 'Extreme', score: number, text: string, site: boolean) => {
  const { width, height } = svgSize(gaugeSvg({ level, score, line: text, site }));
  return { width: Math.round(width * GAUGE_SCALE), height: Math.round(height * GAUGE_SCALE) };
};

/**
 * the crux the page should reveal for a puzzle, as the glossary defines it
 * and worked out here, not by the app's helper: the first step of HoDoKu's
 * path, the one the figure comes from, whose technique scores highest
 * (src/content/glossary.ts, crux)
 */
const cruxOf = (puzzle: string): Tech => {
  const steps = rateHodoku(puzzle)!.steps.map((s) => s.type as Tech);
  const top = Math.max(...steps.map((t) => TECHS[t].score));
  return steps.find((t) => TECHS[t].score === top)!;
};
/** HoDoKu's Hard 1410: the XYZ-Wing (180) of HoDoKu's path costs the most, but Unique Rectangle Types 1 and 3 (100 each) come later in its order; sudokUI's full engine takes a WXYZ-Wing (200) instead, which Steps shows only with all of sudokUI's techniques */
const UR3 = '.8.5.6........817..3.9...8..71...2....9...5....3...84..6...5.1..926........3.4.9.';

for (const lang of ['en', 'nb', 'es'] as const) {
  test(`${lang}: Rate this puzzle rates it on the page: the gauge, the level and the rating, the actions; nothing of the engine before the first press`, async ({ page }) => {
    const { lines } = await watchApi(page);
    const assets = watchAssets(page);
    await open(page, lang);
    await page.waitForLoadState('networkidle');
    // the page alone: no script of the rating, no worker, nothing of the engine
    expect(assets.filter((a) => /ratePage|worker|gaugeImage/.test(a)), 'before Rate').toEqual([]);
    await expect(result(page)).toBeHidden();
    await rate(page, HARD, lang);
    // still the page, not the app
    expect(new URL(page.url()).pathname).toBe(L[lang].path);
    await expect(figure(page)).toHaveText(line(lang, 'Hard', 1148));
    expect(await needleAngle(page)).toBeCloseTo(dialAngle('Hard', 1148), 2);
    await expect(result(page).locator('.rated-gauge svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(ready(page)).toBeVisible({ timeout: 15_000 });
    await expect(saveLink(page, lang)).toBeVisible();
    await expect(tick(page, lang)).toBeChecked();
    await expect(result(page).locator('.rated-site')).toHaveText('sudokui.app');
    await expect(revealCrux(page, lang)).toBeVisible();
    await expect(revealCrux(page, lang)).toHaveClass(/ghost/);
    await expect(playLink(page, lang)).toHaveAttribute('href', `${L[lang].app}#p=${HARD}`);
    await expect(said(page)).toHaveText(line(lang, 'Hard', 1148));
    // fetched on the press: the page's script and the app's own worker
    expect(assets.some((a) => /\/assets\/ratePage-[\w-]+\.js$/.test(a))).toBe(true);
    expect(assets.some((a) => /\/assets\/worker-[\w-]+\.js$/.test(a))).toBe(true);
    await expect.poll(() => lines).toEqual([pageLine('Hard')]);
    if (SHOTS) await result(page).screenshot({ path: `${SHOTS}/result-${lang}.png` });
  });
}

test('reads every form Import takes: the 81 characters with dots or zeros, nine lines, spaces, a pencil-mark grid, sudokUI links, a position link, another site’s link', async ({ page }) => {
  await watchApi(page);
  await open(page);
  const lines9 = Array.from({ length: 9 }, (_, r) => HARD.slice(r * 9, r * 9 + 9)).join('\n');
  const grid = parseGrid(HARD)!;
  const cells = [...HARD].map((ch, i) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: ch === '.' ? grid.cands[i] : 0, excluded: 0, colors: [] as number[] }));
  const fpuzzles = `https://www.f-puzzles.com/?load=${compressToBase64(
    JSON.stringify({ size: 9, grid: Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => (HARD[r * 9 + c] === '.' ? {} : { value: Number(HARD[r * 9 + c]), given: true }))) })
  )}`;
  const texts = [
    HARD.replace(/\./g, '0'),
    lines9,
    HARD.replace(/(.{9})/g, '$1 '),
    formatPencilGrid(cells, false, 'exhaustive'),
    `https://sudokui.app/p/${HARD}`,
    // in a sentence: zeros for its empty cells, as a link in a sentence drops the full stops it ends with (importLinks.ts, findUrl)
    `Try this one, https://sudokui.app/nb/#p=${HARD.replace(/\./g, '0')} (a hard one)`,
    `https://sudokui.app/#s=${encodePosition(cells, false)}`,
    fpuzzles
  ];
  for (const text of texts) {
    await rate(page, text);
    await expect(figure(page), text).toHaveText('Hard · HoDoKu 1148');
    await expect(error(page)).toBeEmpty();
    await expect(playLink(page)).toHaveAttribute('href', `/#p=${HARD}`);
  }
});

test('refuses what Import refuses, in Import’s words, in every language; an edit clears the refusal', async ({ page }) => {
  const { lines } = await watchApi(page);
  for (const lang of ['en', 'nb', 'es'] as const) {
    const t = sayer(lang);
    await open(page, lang);
    const grid = Array.from({ length: 9 }, () => '1 2 3').join('\n');
    const position = encodePosition(
      [...EASY].map((ch) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: 0, excluded: 0, colors: [] })),
      false
    );
    const cases: [string, string][] = [
      ['the hardest one I could find', unreadText('the hardest one I could find', t)],
      [HARD.slice(1), unreadText(HARD.slice(1), t)],
      [grid, unreadText(grid, t)],
      [SEVERAL, faultReason(t, { fault: 'several' })],
      ['11' + EASY.slice(2), faultReason(t, { fault: 'clash', digit: '1' })],
      [EASY.replace(/[1-9]/g, '.').replace(/^\./, '5'), faultReason(t, { fault: 'few', givens: 1 })],
      [`https://sudokui.app/#s=${position.slice(0, 30)}`, positionRefusalText('cut', t)]
    ];
    for (const [text, words] of cases) {
      await box(page).fill(text);
      await rateButton(page, lang).click();
      await expect(error(page), `${lang}: ${text}`).toHaveText(words, { timeout: 15_000 });
      await expect(result(page)).toBeHidden();
    }
    // an edit clears it, as in Import
    await box(page).fill(EASY);
    await expect(error(page)).toBeEmpty();
  }
  await page.waitForTimeout(1200);
  expect(lines).toEqual([]);
});

test('the gauge and the line are the ones the app’s Import shows for the same puzzle, and so is the picture, pixel for pixel', async ({ page }) => {
  await watchApi(page);
  // the app: Import, Reveal rating, the figure and its picture
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/#p=${EASY}`);
  await gameOnBoard(page, EASY);
  await page.locator('.menu-row button', { hasText: 'Import' }).click();
  const modal = page.getByRole('dialog', { name: 'Import a puzzle' });
  await modal.locator('textarea').fill(WAPO);
  await modal.getByRole('button', { name: 'Reveal rating' }).click();
  await expect(modal.locator('.import-save-row:not(.waiting) .import-save')).toBeVisible({ timeout: 15_000 });
  // a press of its own, not the second half of a double click on Reveal
  await page.waitForTimeout(SETTLE_MS);
  const imported = (await modal.locator('.import-figure').textContent())!;
  const [fromImport] = await Promise.all([page.waitForEvent('download'), modal.getByRole('button', { name: 'Save rating as PNG' }).click()]);
  const a = await pixels(fromImport);
  // the page
  await open(page);
  await rate(page, WAPO);
  await expect(figure(page)).toHaveText(imported);
  expect(imported).toBe('Extreme · HoDoKu 3376');
  expect(await needleAngle(page)).toBeCloseTo(dialAngle('Extreme', 3376), 2);
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  const [fromPage] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(fromPage.suggestedFilename()).toBe(fromImport.suggestedFilename());
  const b = await pixels(fromPage);
  expect({ width: b.width, height: b.height }).toEqual({ width: a.width, height: a.height });
  expect(Buffer.compare(a.data, b.data)).toBe(0);
});

for (const lang of ['en', 'nb'] as const) {
  test(`${lang}: the crux: nothing of it before Reveal the crux, then its technique, level and score, linked to its Learn page; a new puzzle hides it`, async ({ page, request }) => {
    const { lines } = await watchApi(page);
    await open(page, lang);
    await rate(page, HARD, lang);
    const tech = cruxOf(HARD);
    const name = techName(lang, tech);
    // nothing of the techniques on the page's result, not even hidden
    await expect(crux(page)).toBeHidden();
    expect(await result(page).innerHTML()).not.toContain(name);
    expect(await result(page).innerHTML()).not.toContain(techSlug(tech));
    expect(await said(page).textContent()).not.toContain(name);
    await expect.poll(() => lines.length).toBe(1);
    await revealCrux(page, lang).click();
    const sentence = say(lang, 'The crux: {tech} ({level}, {score}), the single most expensive step of HoDoKu’s solving path.', {
      tech: name,
      level: levelName(lang, TECHS[tech].level),
      score: TECHS[tech].score
    });
    await expect(crux(page)).toHaveText(sentence);
    await expect(crux(page)).toBeFocused();
    await expect(revealCrux(page, lang)).toHaveCount(0);
    const link = crux(page).getByRole('link', { name });
    await expect(link).toHaveAttribute('href', `${L[lang].learn}${techSlug(tech)}/`);
    expect((await request.get(`${L[lang].learn}${techSlug(tech)}/`)).status()).toBe(200);
    // the crux revealed is not counted
    await page.waitForTimeout(1200);
    expect(lines).toHaveLength(1);
    // a new puzzle hides it again
    await rate(page, WAPO, lang);
    await expect(figure(page)).toHaveText(line(lang, 'Extreme', 3376));
    await expect(crux(page)).toBeHidden();
    await expect(revealCrux(page, lang)).toBeVisible();
    expect(await result(page).innerHTML()).not.toContain(techSlug(cruxOf(WAPO)));
    // and so does pressing Rate again, for the same puzzle
    await revealCrux(page, lang).click();
    await expect(crux(page)).toBeVisible();
    await rateButton(page, lang).click();
    await expect(revealCrux(page, lang)).toBeVisible({ timeout: 15_000 });
    await expect(crux(page)).toBeHidden();
    if (SHOTS) {
      await revealCrux(page, lang).click();
      await result(page).screenshot({ path: `${SHOTS}/crux-${lang}.png` });
    }
  });
}

test('the crux is the single most expensive step of HoDoKu’s path, not the technique HoDoKu tries last, the one the Steps panel marks with HoDoKu’s techniques first; a path of singles alone has none', async ({ page }) => {
  await watchApi(page);
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await open(page);
  await rate(page, UR3);
  await expect(figure(page)).toHaveText(line('en', 'Hard', 1410));
  expect(cruxOf(UR3)).toBe('XYZ_WING');
  await revealCrux(page).click();
  await expect(crux(page)).toHaveText('The crux: XYZ-Wing (Hard, 180), the single most expensive step of HoDoKu’s solving path.');
  // the app's Steps panel marks the same step: with HoDoKu's techniques
  // first, the default, its path is HoDoKu's kind (with all of sudokUI's it
  // would take a WXYZ-Wing; Play, once a double click on Reveal could no
  // longer reach it)
  await page.waitForTimeout(SETTLE_MS);
  await playLink(page).click();
  await expect(page.locator('svg.board')).toBeVisible();
  await page.getByRole('button', { name: /Steps/ }).first().click();
  // during play Steps warns that the time will no longer count (src/state/timing.ts)
  await page.getByRole('button', { name: 'View steps' }).click();
  const marked = page.getByRole('dialog', { name: 'Solution path' }).locator('.path-row.path-crux');
  await expect(marked).toHaveCount(1, { timeout: 20_000 });
  await expect(marked).toContainText('XYZ-Wing');
  await expect(marked).not.toContainText('WXYZ-Wing');
  await expect(marked.locator('.path-score')).toHaveText('+180');
  // a puzzle solved by singles alone: nothing to reveal
  await open(page);
  await rate(page, EASY);
  await expect(figure(page)).toHaveText(line('en', 'Easy', 196));
  await expect(revealCrux(page)).toHaveCount(0);
  await expect(playLink(page)).toBeVisible();
});

/** two presses at a control's centre, 150 ms apart, as a double click or a double tap gives them */
async function pressTwice(page: Page, at: { x: number; y: number; width: number; height: number }, how: 'click' | 'tap') {
  const x = at.x + at.width / 2;
  const y = at.y + at.height / 2;
  for (const n of [1, 2]) {
    if (how === 'tap') await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    if (n === 1) await page.waitForTimeout(150);
  }
}

for (const { name, use, how } of [
  { name: 'a desktop, a double click', use: { viewport: { width: 1280, height: 900 } }, how: 'click' as const },
  { name: 'a 412 px phone, a double tap', use: { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }, how: 'tap' as const },
  { name: 'a 320 px phone, a double tap', use: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }, how: 'tap' as const }
]) {
  test.describe(name, () => {
    test.use(use);

    test('on Reveal the crux shows the crux and stays on the page; Play still opens the app a moment later', async ({ page }) => {
      await watchApi(page);
      await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
      for (const lang of ['en', 'nb', 'es'] as const) {
        await open(page, lang);
        await rate(page, WAPO, lang);
        const button = revealCrux(page, lang);
        await button.scrollIntoViewIfNeeded();
        await pressTwice(page, (await button.boundingBox())!, how);
        await page.waitForTimeout(800);
        expect(new URL(page.url()).pathname, lang).toBe(L[lang].path);
        await expect(crux(page)).toBeVisible();
        await expect(figure(page)).toHaveText(line(lang, 'Extreme', 3376));
      }
      // and Play, pressed when meant, opens the app
      await playLink(page, 'es').click();
      await expect(page.locator('svg.board')).toBeVisible();
    });

    test('on the picture’s link saves one picture, counted once', async ({ page }) => {
      const { lines } = await watchApi(page);
      const downloads: string[] = [];
      page.on('download', (d) => downloads.push(d.suggestedFilename()));
      await open(page);
      await rate(page, HARD);
      await expect(ready(page)).toBeVisible({ timeout: 15_000 });
      await saveLink(page).scrollIntoViewIfNeeded();
      await pressTwice(page, (await saveLink(page).boundingBox())!, how);
      await expect(result(page).getByRole('button', { name: '✓ Saved' })).toBeVisible();
      await page.waitForTimeout(1000);
      expect(downloads).toEqual(['sudokui-rating-hard-1148.png']);
      expect(lines.filter((l) => l.event === 'shared')).toHaveLength(1);
      // once "✓ Saved" has gone, the link saves again
      await expect(saveLink(page)).toBeVisible({ timeout: 4_000 });
      await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
      await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(2);
    });
  });
}

/** every click the page takes: where (Reveal, Play's row or the crux, a link of the page's own, or elsewhere), when it was made (its timeStamp) and when the page got to it */
async function watchCruxClicks(page: Page) {
  await page.addInitScript(() => {
    const seen: { on: string; made: number; taken: number }[] = ((window as any).__clicks = []);
    addEventListener(
      'click',
      (e) => {
        const t = e.target instanceof Element ? e.target : null;
        const on = t?.closest('.rated-reveal') ? 'reveal' : t?.closest('.rated-more, .rated-crux') ? 'more' : t?.closest('a[href]') ? 'link' : 'other';
        seen.push({ on, made: e.timeStamp, taken: performance.now() });
      },
      true
    );
  });
}

/** Reveal the crux at the foot of the screen, its crux below it: pressed, the page scrolls itself to show the crux */
const toFoot = (button: Locator) => button.evaluate((b) => {
  // The compact form can now fit the entire result above the fold.
  // Expand its resizable field to exercise the same scroll hazard.
  const box = document.querySelector<HTMLTextAreaElement>('#puzzle')!;
  box.style.height = innerHeight + 'px';
  window.scrollBy(0, b.getBoundingClientRect().bottom - innerHeight + 4);
});

/**
 * Once the page has scrolled itself to show the crux: what is now at
 * (x, y), where it is a link of the page's own outside the result, as the
 * scroll puts one there in many a layout ('the page’s own'); else a link
 * put there for the test, over whatever is there, so that a press there
 * would leave the page ('put there'). Marked data-under either way.
 */
const linkUnder = (page: Page, x: number, y: number) =>
  page.evaluate(
    ([x, y]) => {
      const result = document.getElementById('rate-result')!;
      const a = document.elementFromPoint(x, y)?.closest('a[href]');
      if (a && !result.contains(a)) {
        a.setAttribute('data-under', '');
        return 'the page’s own';
      }
      const put = document.createElement('a');
      put.href = document.querySelector<HTMLAnchorElement>('a[href*="/learn/"]')?.href ?? '/learn/';
      put.textContent = 'Learn';
      put.setAttribute('data-under', '');
      Object.assign(put.style, { position: 'absolute', display: 'block', left: `${x + scrollX - 40}px`, top: `${y + scrollY - 14}px`, width: '80px', height: '28px', zIndex: '50' });
      document.body.append(put);
      return 'put there';
    },
    [x, y] as const
  );

test.describe('a 320 px phone, where the page scrolls as the crux shows', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test('Enter on Reveal the crux then a tap where it was, and a double tap whose second tap lands 18 px off the first, stay on the page', async ({ page }) => {
    await watchApi(page);
    await watchCruxClicks(page);
    const cdp = await page.context().newCDPSession(page);
    for (const lang of ['en', 'nb', 'es'] as const) {
      for (const how of ['Enter, then a tap', 'a tap 18 px off'] as const) {
        await open(page, lang);
        await rate(page, WAPO, lang);
        const button = revealCrux(page, lang);
        await toFoot(button);
        const r = (await button.boundingBox())!;
        // the first tap in Reveal's middle; the second where Reveal was, or 18 px across from the first
        const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
        const x2 = how === 'a tap 18 px off' ? x + 18 : x;
        await page.evaluate(() => (window as any).__clicks.splice(0));
        const from = await page.evaluate(() => scrollY);
        if (how === 'a tap 18 px off') await page.touchscreen.tap(x, y);
        else {
          await button.focus();
          await page.keyboard.press('Enter');
        }
        await crux(page).waitFor();
        expect(await page.evaluate(() => scrollY), `${lang}, ${how}: the page scrolled itself to show the crux`).toBeGreaterThan(from);
        await linkUnder(page, x2, y);
        // the second tap, made 150 ms after the first, carrying that time however late the page gets to it
        const made = await page.evaluate(() => performance.timeOrigin + (window as any).__clicks[0].made + 150);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x2, y }], timestamp: (made - 10) / 1000 });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: made / 1000 });
        await page.waitForTimeout(800);
        expect(new URL(page.url()).pathname, `${lang}, ${how}`).toBe(L[lang].path);
        await expect(crux(page), `${lang}, ${how}`).toBeVisible();
        // the case took hold: Reveal pressed, then the link tapped, within SETTLE_MS of it
        const [reveal, second] = await page.evaluate(() => (window as any).__clicks as { on: string; made: number }[]);
        expect([reveal.on, second.on], `${lang}, ${how}`).toEqual(['reveal', 'link']);
        expect(second.made - reveal.made).toBeLessThan(SETTLE_MS);
      }
    }
    // and the link, tapped when meant, leaves for its page
    const link = page.locator('[data-under]');
    const to = new URL((await link.getAttribute('href'))!, page.url()).pathname;
    await link.tap();
    await expect.poll(() => new URL(page.url()).pathname).toBe(to);
  });
});

test('a double click on Reveal the crux stays on the page: on a busy computer, judged by when each click was made; when the system counts a slow one as a double click; and where the page scrolled one of its links under the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await watchApi(page);
  await watchCruxClicks(page);
  const cdp = await page.context().newCDPSession(page);
  const centre = (r: { x: number; y: number; width: number; height: number }) => [r.x + r.width / 2, r.y + r.height / 2] as const;
  for (const how of ['scrolled', 'busy', 'slow'] as const) {
    await open(page);
    await rate(page, WAPO);
    const button = revealCrux(page);
    // for the scrolled case, at the foot of the screen, so that the page
    // scrolls itself to show the crux once Reveal is pressed
    if (how === 'scrolled') await toFoot(button);
    else await button.scrollIntoViewIfNeeded();
    const r = (await button.boundingBox())!;
    const [x, y] = centre(r);
    await page.evaluate(() => (window as any).__clicks.splice(0));
    const from = await page.evaluate(() => scrollY);
    await page.mouse.click(x, y);
    await crux(page).waitFor();
    // where the second click lands: on the neighbouring Play action or,
    // where the page scrolled itself as the crux showed, at the same spot,
    // on what the scroll slid under the pointer: a link of the page's own
    // there, or put there (linkUnder)
    if (how === 'scrolled') {
      expect(await page.evaluate(() => scrollY), 'the page scrolled itself to show the crux').toBeGreaterThan(from);
      await linkUnder(page, x, y);
    }
    const [px, py] = how === 'scrolled' ? [x, y] : centre((await playLink(page).boundingBox())!);
    if (how !== 'slow') {
      // the second click, made 150 ms after the first, carries that time,
      // as a person's does, however late the page gets to it; for the busy
      // case, the page's thread is held up for 700 ms, as a slow phone's
      // is, and takes it after SETTLE_MS
      const made = await page.evaluate(() => performance.timeOrigin + (window as any).__clicks[0].made + 150);
      const held =
        how === 'busy'
          ? page.evaluate((ms) => {
              const t = performance.now();
              while (performance.now() - t < ms);
            }, 700)
          : Promise.resolve();
      if (how === 'busy') await page.waitForTimeout(100);
      for (const type of ['mousePressed', 'mouseReleased'] as const)
        await Promise.race([cdp.send('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', clickCount: 1, timestamp: made / 1000 }), page.waitForTimeout(50)]);
      await held;
    } else {
      // made well after SETTLE_MS, where the visitor's system still counts it as a double click's second (its detail 2)
      await page.waitForTimeout(SETTLE_MS + 200);
      await page.mouse.move(px, py);
      await page.mouse.down({ clickCount: 2 });
      await page.mouse.up({ clickCount: 2 });
    }
    await page.waitForTimeout(800);
    expect(new URL(page.url()).pathname, how).toBe(L.en.path);
    await expect(crux(page), how).toBeVisible();
    // the case took hold: the second click where it was aimed, made within SETTLE_MS of Reveal's (for the slow one, after it), and for the busy page taken after it
    const [reveal, second] = await page.evaluate(() => (window as any).__clicks as { on: string; made: number; taken: number }[]);
    expect([reveal.on, second.on], how).toEqual(['reveal', how === 'scrolled' ? 'link' : 'more']);
    if (how === 'slow') expect(second.made - reveal.made).toBeGreaterThan(SETTLE_MS);
    else expect(second.made - reveal.made).toBeLessThan(SETTLE_MS);
    if (how === 'busy') expect(second.taken - reveal.made).toBeGreaterThan(SETTLE_MS);
  }
  // and Play, pressed when meant, opens the app
  await playLink(page).click();
  await expect(page.locator('svg.board')).toBeVisible();
});

test('the picture: saved as the gauge’s PNG; the sudokui.app tick is the board picture’s footer tick both ways and makes it again at once; ✓ Saved keeps its room; a save is one share of kind gauge', async ({ page }) => {
  const { lines } = await watchApi(page);
  // the board picture's other ticks, as the Share dialog left them
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('sudokui-image-v1', JSON.stringify({ candidates: false, colours: true, footer: true }));
    }
  });
  await open(page);
  await rate(page, HARD);
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  const room = (await saveLink(page).boundingBox())!;
  const [first] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(first.suggestedFilename()).toBe('sudokui-rating-hard-1148.png');
  const withSite = await pixels(first);
  expect({ width: withSite.width, height: withSite.height }).toEqual(sizeOf('Hard', 1148, 'Hard · HoDoKu 1148', true));
  const done = result(page).getByRole('button', { name: '✓ Saved' });
  await expect(done).toBeVisible();
  const kept = (await done.boundingBox())!;
  expect(kept.width).toBeGreaterThanOrEqual(room.width - 0.5);
  expect(kept.height).toBeGreaterThanOrEqual(room.height - 0.5);
  await expect(saveLink(page)).toBeVisible({ timeout: 4_000 });
  // untick: the same setting as the board picture's footer, the other ticks kept, and the picture made again without the line
  await tick(page).uncheck();
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('sudokui-image-v1')))!)).toEqual({ candidates: false, colours: true, footer: false });
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  const [second] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  const without = await pixels(second);
  expect({ width: without.width, height: without.height }).toEqual(sizeOf('Hard', 1148, 'Hard · HoDoKu 1148', false));
  expect(without.height).toBeLessThan(withSite.height);
  // two saves, two shares of kind gauge, with the level and nothing else
  await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(2);
  expect(lines.filter((l) => l.event === 'shared')).toEqual([
    { event: 'shared', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'tab', what: 'gauge', via: 'save' },
    { event: 'shared', band: 'Hard', bucket: 0, standalone: false, version: expect.any(String), source: 'tab', what: 'gauge', via: 'save' }
  ]);
  for (const what of [HARD, '1148', 'png', 'crux']) expect(JSON.stringify(lines)).not.toContain(what);
  // the next visit, and the Share dialog's footer, read it back: unticked
  await page.reload();
  await rate(page, EASY);
  await expect(tick(page)).not.toBeChecked();
  await page.evaluate(() => localStorage.setItem('sudokui-image-v1', JSON.stringify({ candidates: false, colours: true, footer: true })));
  await rate(page, WAPO);
  await expect(tick(page)).toBeChecked();
});

for (const lang of ['en', 'nb'] as const) {
  test(`${lang}: Play this puzzle in sudokUI opens the app with the puzzle, at the rating the page showed`, async ({ page }) => {
    await watchApi(page);
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await open(page, lang);
    await rate(page, HARD, lang);
    await playLink(page, lang).click();
    await expect(page.locator('svg.board')).toBeVisible();
    expect(new URL(page.url()).pathname.startsWith(L[lang].app)).toBe(true);
    await expect(page.locator('.game-meta .level-badge')).toHaveText(levelName(lang, 'Hard'));
    await expect(page.locator('.game-meta .score-btn strong')).toHaveText('1148');
  });
}

test('a rating shown sends one line from the page, once per puzzle; the crux and a refusal send none', async ({ page }) => {
  const { lines, calls } = await watchApi(page);
  await open(page);
  await rate(page, HARD);
  await expect.poll(() => lines).toEqual([pageLine('Hard')]);
  // the same puzzle again, pressed again or written another way: nothing more
  await rateButton(page).click();
  await expect(figure(page)).toBeVisible({ timeout: 15_000 });
  await rate(page, HARD.replace(/\./g, '0'));
  await revealCrux(page).click();
  await box(page).fill(SEVERAL);
  await rateButton(page).click();
  await expect(error(page)).not.toBeEmpty({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  expect(lines).toEqual([pageLine('Hard')]);
  // another puzzle: one more
  await rate(page, WAPO);
  await expect.poll(() => lines).toEqual([pageLine('Hard'), pageLine('Extreme')]);
  expect(calls.every((c) => c === '/api/t')).toBe(true);
  // a reload counts afresh, nothing being kept
  await page.reload();
  await rate(page, HARD);
  await expect.poll(() => lines.length).toBe(3);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sudokui-telemetry')))).toEqual([]);
});

test('a device the app leaves out of the counts sends nothing from the page', async ({ page }) => {
  const { calls } = await watchApi(page);
  await open(page, 'en', { dontCount: true });
  await rate(page, HARD);
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(download.suggestedFilename()).toBe('sudokui-rating-hard-1148.png');
  await rate(page, WAPO);
  await page.waitForTimeout(1500);
  expect(calls).toEqual([]);
});

test('offline: a rating shows and the picture saves, and nothing is sent or kept; before the first press, the page says it could not rate', async ({ page, context }) => {
  const { calls, lines } = await watchApi(page);
  await open(page);
  // offline before the engine came: the page says so, and rates once back online
  await context.setOffline(true);
  await box(page).fill(HARD);
  await rateButton(page).click();
  await expect(error(page)).toHaveText('The rating could not be worked out here. Check your connection and try again.', { timeout: 15_000 });
  await expect(result(page)).toBeHidden();
  await context.setOffline(false);
  await rate(page, HARD);
  await expect.poll(() => lines).toEqual([pageLine('Hard')]);
  // offline with the engine here: the rating and the picture, and no line
  await context.setOffline(true);
  await rate(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(download.suggestedFilename()).toBe('sudokui-rating-extreme-3376.png');
  await page.waitForTimeout(1500);
  await context.setOffline(false);
  await page.waitForTimeout(1500);
  expect(lines).toEqual([pageLine('Hard')]);
  expect(calls).toEqual(['/api/t']);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sudokui-telemetry')))).toEqual([]);
});

const AGAIN = 'The rating could not be worked out here. Check your connection and try again.';
const RELOAD = 'The rating could not be worked out here. Reload the page and try again.';

/**
 * A browser that keeps a script that failed to load as failed for as long
 * as the page is open, as Chromium 141 (the CI runner's) did and the HTML
 * standard of its time said: an import of an address that failed once,
 * or of a script whose own pieces did, fails again at once, without asking
 * the network. Emulated here for the build's scripts: once a request for
 * an address under /assets/ has failed, every later request for that same
 * address fails too, until the page is reloaded (`forget`). `asked` holds
 * every address under /assets/ the page asked for, in order.
 */
async function keepFailures(page: Page) {
  const failed = new Set<string>();
  const asked: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/assets/')) asked.push(r.url());
  });
  page.on('requestfailed', (r) => {
    if (new URL(r.url()).pathname.startsWith('/assets/')) failed.add(r.url());
  });
  await page.route('**/assets/**', (route) => (failed.has(route.request().url()) ? route.abort('failed') : route.fallback()));
  return { asked, forget: () => failed.clear() };
}

const entryOf = (asked: string[]) => asked.filter((u) => /\/assets\/ratePage-[\w-]+\.js/.test(u));

test('pressed offline, in a browser that keeps a failed script failed: back online, the next press asks for the script by an address of its own, and rates', async ({ page, context }) => {
  const { lines } = await watchApi(page);
  const { asked } = await keepFailures(page);
  await open(page);
  await context.setOffline(true);
  await box(page).fill(HARD);
  await rateButton(page).click();
  await expect(error(page)).toHaveText(AGAIN, { timeout: 15_000 });
  await expect(result(page)).toBeHidden();
  // pressed again while still offline: the same words, not a reload
  await rateButton(page).click();
  await expect(error(page)).toHaveText(AGAIN, { timeout: 15_000 });
  await context.setOffline(false);
  await rate(page, HARD);
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  await expect.poll(() => lines).toEqual([pageLine('Hard')]);
  // each press its own address for the script, the same file: never the one that failed asked for again
  const entries = entryOf(asked);
  expect(entries).toHaveLength(3);
  expect(new Set(entries).size).toBe(3);
  expect(new Set(entries.map((u) => new URL(u).pathname)).size).toBe(1);
  expect(entries.map((u) => new URL(u).search)).toEqual(['', '?r=1', '?r=2']);
});

test('where every request for the script fails while the device says it is online (a network with no way out), each press says to check the connection, never to reload; once the network answers, the next press rates', async ({ page }) => {
  const { lines } = await watchApi(page);
  // in a browser that keeps a failed script failed, as the CI runner's did
  const { asked } = await keepFailures(page);
  await open(page);
  let down = true;
  await page.route('**/assets/**', (route) => (down ? route.abort('failed') : route.fallback()));
  await box(page).fill(HARD);
  for (let n = 1; n <= 3; n++) {
    await rateButton(page).click();
    await expect.poll(() => entryOf(asked).length).toBe(n);
    await expect(error(page), `press ${n}`).toHaveText(AGAIN, { timeout: 15_000 });
    await expect(result(page)).toBeHidden();
  }
  expect(await page.evaluate(() => navigator.onLine)).toBe(true);
  expect(lines).toEqual([]);
  // the network answers again: the next press, by an address of its own, rates
  down = false;
  await rate(page, HARD);
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  await expect.poll(() => lines).toEqual([pageLine('Hard')]);
  expect(entryOf(asked).map((u) => new URL(u).search)).toEqual(['', '?r=1', '?r=2', '?r=3']);
});

test('where a piece the script shares with the app failed to load once: in a browser that asks for it again, the next press rates and the page never says to reload; in one that keeps it failed, the next press says to reload, and reloaded, it rates', async ({ page }) => {
  const { lines } = await watchApi(page);
  const asked: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/assets/')) asked.push(r.url());
  });
  let dropped = '';
  await page.route('**/assets/**', (route) => {
    const url = route.request().url();
    if (dropped || !entryOf(asked).length || /\/assets\/(ratePage|worker)-/.test(url)) return route.fallback();
    dropped = url;
    return route.abort('failed');
  });
  await open(page);
  await box(page).fill(HARD);
  await rateButton(page).click();
  await expect(error(page)).toHaveText(AGAIN, { timeout: 15_000 });
  expect(dropped).toMatch(/\/assets\/[\w-]+\.js$/);
  // the second press: settled once the figure shows or the page has said its words
  await rateButton(page).click();
  await expect
    .poll(async () => (await figure(page).isVisible()) || (await error(page).textContent())?.trim() === RELOAD, { timeout: 15_000 })
    .toBe(true);
  // Which browser this is shows in whether it asked the network for the
  // failed piece again. Chrome 158 does; Chromium 141, the CI runner's, kept
  // a failed module failed for the page's life, without asking, as the HTML
  // standard of its time said, so there only a reload can bring it back.
  const askedAgain = asked.filter((u) => u === dropped).length > 1;
  test.info().annotations.push({ type: 'browser', description: askedAgain ? 'asks for a failed piece again' : 'keeps a failed piece failed' });
  if (askedAgain) {
    await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
    await expect(error(page)).toBeEmpty();
    await expect.poll(() => lines).toEqual([pageLine('Hard')]);
    return;
  }
  await expect(error(page)).toHaveText(RELOAD);
  await expect(result(page)).toBeHidden();
  expect(entryOf(asked).map((u) => new URL(u).search)).toEqual(['', '?r=1']);
  expect(lines).toEqual([]);
  await page.reload();
  await rate(page, HARD);
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  await expect.poll(() => lines).toEqual([pageLine('Hard')]);
});

test('where a piece the script shares with the app failed to load, and the browser keeps it failed, the next press says to reload the page; reloaded, it rates', async ({ page }) => {
  const { lines } = await watchApi(page);
  const { asked, forget } = await keepFailures(page);
  // the first of the script's own pieces asked for fails, as on a connection that drops just then
  let dropped = '';
  await page.route('**/assets/**', (route) => {
    const url = route.request().url();
    const piece = !dropped && entryOf(asked).length > 0 && !/\/assets\/(ratePage|worker)-/.test(url);
    if (!piece) return route.fallback();
    dropped = url;
    return route.abort('failed');
  });
  await open(page);
  await box(page).fill(HARD);
  await rateButton(page).click();
  await expect(error(page)).toHaveText(AGAIN, { timeout: 15_000 });
  expect(dropped).toMatch(/\/assets\/[\w-]+\.js$/);
  // the script by an address of its own, its piece by the one that failed: a reload is the way
  await rateButton(page).click();
  await expect(error(page)).toHaveText(RELOAD, { timeout: 15_000 });
  await expect(result(page)).toBeHidden();
  expect(entryOf(asked).map((u) => new URL(u).search)).toEqual(['', '?r=1']);
  expect(lines).toEqual([]);
  // reloaded: a page of its own, which remembers no failure
  forget();
  await page.reload();
  await rate(page, HARD);
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  await expect.poll(() => lines).toEqual([pageLine('Hard')]);
});

test('a later press always ends on its own puzzle; an edit to another puzzle empties the result, and what was being rated is dropped, uncounted', async ({ page }) => {
  const { lines } = await watchApi(page);
  await open(page);
  // the first press loads the engine; then the slow one, then at once another
  await rate(page, EASY);
  await expect.poll(() => lines.length).toBe(1);
  await page.evaluate(() => {
    const seen: string[] = ((window as any).__seen = []);
    new MutationObserver(() => seen.push(document.querySelector('.rated-line')?.textContent ?? '')).observe(document.getElementById('rate-result')!, { subtree: true, childList: true, characterData: true });
  });
  await box(page).fill(ESCARGOT);
  await rateButton(page).click();
  await box(page).fill(HARD);
  await rateButton(page).click();
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148', { timeout: 15_000 });
  await page.waitForTimeout(2500);
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  const seen = (await page.evaluate(() => (window as any).__seen as string[])).filter(Boolean);
  expect(new Set(seen)).toEqual(new Set(['Hard · HoDoKu 1148']));
  // the slow one alone: "Rating…" while it is worked out; then an edit to another puzzle empties the place, and its rating never comes
  await box(page).fill(ESCARGOT);
  await rateButton(page).click();
  await expect(result(page).locator('.rated-wait')).toHaveText('Rating…');
  await expect(result(page)).toHaveAttribute('aria-busy', 'true');
  await box(page).fill(WAPO);
  await expect(result(page)).toBeHidden();
  await page.waitForTimeout(2500);
  await expect(result(page)).toBeHidden();
  // an edit that keeps the puzzle keeps the result
  await rate(page, HARD);
  await box(page).fill(HARD.replace(/\./g, '0'));
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  await box(page).fill('');
  await expect(result(page)).toBeHidden();
  await page.waitForTimeout(1200);
  expect(lines.map((l) => l.band)).toEqual(['Easy', 'Hard']);
});

test('a day’s address goes to the app, where its rating shows; nothing is counted', async ({ page }) => {
  const { lines } = await watchApi(page);
  await open(page, 'nb');
  await box(page).fill('https://sudokui.app/nb/daily/2026-12-08');
  await rateButton(page, 'nb').click();
  // for the eye, its long word with the soft hyphens a narrow phone breaks it at; said whole
  await expect(result(page).locator('.rated-day')).toHaveText(
    softHyphens(say('nb', 'This link is to a day’s puzzle rather than a puzzle itself. Open it in sudokUI to see its rating.')),
    { timeout: 15_000 }
  );
  await expect(playLink(page, 'nb')).toHaveAttribute('href', '/nb/daily/2026-12-08');
  await expect(said(page)).toHaveText(say('nb', 'This link is to a day’s puzzle rather than a puzzle itself. Open it in sudokUI to see its rating.'));
  expect(await said(page).textContent()).not.toContain('\u00AD');
  await box(page).fill('https://sudokui.app/fr/advent/2026/3?vs=123#s=abc');
  await rateButton(page, 'nb').click();
  await expect(playLink(page, 'nb')).toHaveAttribute('href', '/fr/advent/2026/3?vs=123#s=abc');
  // an address of the app's whose path starts with "//" still leads to this site, never to the one it names
  for (const pasted of ['https://sudokui.app//example.org/#daily', 'https://sudokui.app/\\\\example.org/#daily', 'sudokui.app///example.org/#daily']) {
    await box(page).fill(pasted);
    await rateButton(page, 'nb').click();
    await expect(result(page).locator('.rated-day')).toBeVisible({ timeout: 15_000 });
    const to = new URL(await playLink(page, 'nb').evaluate((a) => (a as HTMLAnchorElement).href));
    expect(to.origin, pasted).toBe(new URL(page.url()).origin);
    expect(to.pathname + to.hash, pasted).toBe('/#daily');
  }
  await page.waitForTimeout(1200);
  expect(lines).toEqual([]);
});

test('the keyboard reaches all of it in order, and the result is announced once', async ({ page }) => {
  await watchApi(page);
  await open(page);
  await page.evaluate(() => {
    const heard: string[] = ((window as any).__heard = []);
    const region = document.getElementById('rate-said')!;
    new MutationObserver(() => region.textContent && heard.push(region.textContent)).observe(region, { childList: true, characterData: true, subtree: true });
  });
  await box(page).focus();
  await page.keyboard.insertText(HARD);
  await page.keyboard.press('Tab');
  await expect(rateButton(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(figure(page)).toBeVisible({ timeout: 15_000 });
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  // the focus stays on Rate, never on the page
  await expect(rateButton(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(playLink(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(revealCrux(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(crux(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(crux(page).getByRole('link')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(saveLink(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(tick(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(tick(page)).not.toBeChecked();
  await page.keyboard.press('Space');
  await expect(tick(page)).toBeChecked();
  // a save from the keyboard, once the picture is made again for the tick
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  await saveLink(page).focus();
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(download.suggestedFilename()).toBe('sudokui-rating-hard-1148.png');
  // said once, from the page's quiet region, which stays in place
  expect(await page.evaluate(() => (window as any).__heard)).toEqual(['Hard · HoDoKu 1148']);
  await expect(said(page)).toHaveAttribute('aria-live', 'polite');
  await expect(error(page)).toHaveAttribute('role', 'alert');
});

/** what makes the result, or the page, misfit: anything past the page's column, a word broken across lines other than at one of its soft hyphens (src/content/softHyphens.ts), a target smaller than 24 px, the page scrolling sideways; and in the box's label, a word broken or past the column */
const fitOf = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main')!;
    const cs = getComputedStyle(main);
    const m = main.getBoundingClientRect();
    const left = m.left + parseFloat(cs.paddingLeft);
    const right = m.right - parseFloat(cs.paddingRight);
    const area = document.getElementById('rate-result')!;
    const outside = [...area.querySelectorAll<HTMLElement | SVGElement>('*')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.left < left - 0.5 || r.right > right + 0.5);
      })
      .map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''}`);
    let broken = 0;
    const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const w of (node.textContent ?? '').matchAll(/\S+/g)) {
        // a word with soft hyphens: below
        if (w[0].includes('\u00AD')) continue;
        const range = document.createRange();
        range.setStart(node, w.index!);
        range.setEnd(node, w.index! + w[0].length);
        if (new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size > 1) broken++;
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
      if ([...range.getClientRects()].some((r) => r.width > 0 && (r.left < left - 0.5 || r.right > right + 0.5))) broken++;
      const box = node.parentElement!;
      if (box.scrollWidth > box.clientWidth + 0.5) broken++;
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

test('after a slow rating the crux takes a fresh press where Rate was, but ignores a queued double click', async ({ page }) => {
  await watchApi(page);
  await watchCruxClicks(page);
  await page.setViewportSize({ width: 160, height: 900 });
  // Hold the first script until after the double-click window. Its load
  // and the calculation must both count towards the elapsed time.
  await page.route(/\/assets\/ratePage-[\w-]+\.js/, async route => {
    await new Promise(resolve => setTimeout(resolve, SETTLE_MS + 100));
    await route.continue();
  });
  await open(page, 'nb');
  await box(page).fill(WAPO);
  const submit = rateButton(page, 'nb');
  await submit.scrollIntoViewIfNeeded();
  const before = (await submit.boundingBox())!;
  const [made] = await Promise.all([
    page.evaluate(() => new Promise<number>(resolve => {
      addEventListener('submit', e => resolve(performance.timeOrigin + e.timeStamp), { once: true });
    })),
    submit.click()
  ]);
  const reveal = revealCrux(page, 'nb');
  await expect(reveal).toBeVisible({ timeout: 15_000 });
  const after = (await reveal.boundingBox())!;
  // The overlapping area survives changes to how the Norwegian labels
  // wrap. Neither button's centre is guaranteed to be in that area.
  const left = Math.max(before.x, after.x);
  const right = Math.min(before.x + before.width, after.x + after.width);
  const top = Math.max(before.y, after.y);
  const bottom = Math.min(before.y + before.height, after.y + after.height);
  expect(right - left).toBeGreaterThan(2);
  expect(bottom - top).toBeGreaterThan(2);
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  expect(await reveal.evaluate((el, point) => el.contains(document.elementFromPoint(point.x, point.y)), { x, y })).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  // Deliver both clicks after the answer, with their actual input times.
  const cdp = await page.context().newCDPSession(page);
  const clickAt = async (ms: number) => {
    const point = { x, y, button: 'left' as const, clickCount: 1 };
    await cdp.send('Input.dispatchMouseEvent', { ...point, type: 'mousePressed', timestamp: (made + ms - 10) / 1000 });
    await cdp.send('Input.dispatchMouseEvent', { ...point, type: 'mouseReleased', timestamp: (made + ms) / 1000 });
  };
  await clickAt(150);
  await expect(reveal).toBeVisible();
  await expect(crux(page)).toBeHidden();
  await clickAt(SETTLE_MS + 75);
  await expect(crux(page)).toBeVisible();
  expect(await page.evaluate(() => (window as any).__clicks.map((c: { on: string }) => c.on))).toEqual(['other', 'reveal', 'reveal']);
});

// (160 px: a 320 px phone at 200%, where Norwegian's "vanskelighetsgrad"
// is wider than the column and breaks at a syllable)
for (const lang of ['en', 'nb', 'es'] as const) {
  for (const width of [160, 320, 360, 412, 1280]) {
    test(`${lang} at ${width} px: the result fits the page's column, words whole, targets big enough, nothing sideways`, async ({ page }) => {
      await watchApi(page);
      await page.setViewportSize({ width, height: 900 });
      await open(page, lang);
      await rate(page, WAPO, lang);
      await expect(ready(page)).toBeVisible({ timeout: 15_000 });
      // At high zoom Reveal can land directly under the last press.
      // The layout check needs a distinct press. The test above covers the boundary.
      if (width === 160) await page.waitForTimeout(SETTLE_MS);
      // with Reveal the crux, and with the crux in its place
      for (const when of ['before the crux', 'with the crux']) {
        if (when === 'with the crux') {
          await revealCrux(page, lang).click();
          await expect(crux(page)).toBeVisible();
        }
        const fit = await fitOf(page);
        expect(fit.outside, `${when}: inside the column`).toEqual([]);
        expect(fit.broken, `${when}: words whole`).toBe(0);
        expect(fit.small, `${when}: targets of 24 px or more`).toEqual([]);
        expect(fit.sideways, `${when}: nothing sideways`).toBe(false);
        expect(fit.labelBroken, `${when}: the label's words whole`).toBe(0);
      }
      // The gauge and score share one line, except at very high zoom.
      const gauge = (await result(page).locator('.rated-gauge svg').boundingBox())!;
      const lineBox = (await figure(page).boundingBox())!;
      expect(gauge.width).toBeGreaterThanOrEqual(80);
      if (width >= 280) {
        expect(lineBox.x).toBeGreaterThan(gauge.x + gauge.width);
        expect(lineBox.y).toBeLessThan(gauge.y + gauge.height);
      } else expect(lineBox.y).toBeGreaterThanOrEqual(gauge.y + gauge.height - 0.5);
      // "✓ Saved" moves nothing beside it
      await saveLink(page, lang).scrollIntoViewIfNeeded();
      const tickAt = await tick(page, lang).boundingBox();
      const revealAt = await crux(page).boundingBox();
      await Promise.all([page.waitForEvent('download'), saveLink(page, lang).click()]);
      await expect(result(page).getByRole('button', { name: `✓ ${say(lang, 'Saved')}` })).toBeVisible();
      expect(await tick(page, lang).boundingBox()).toEqual(tickAt);
      expect(await crux(page).boundingBox()).toEqual(revealAt);
      if (SHOTS && (width === 320 || width === 1280)) await page.locator('#rate-your-puzzle').evaluate((h) => h.scrollIntoView());
      if (SHOTS && (width === 320 || width === 1280)) await page.screenshot({ path: `${SHOTS}/page-${lang}-${width}.png` });
    });
  }
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`in ${colorScheme}, the page's own colours: the result reads on its ground`, async ({ page }) => {
    await watchApi(page);
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 412, height: 900 });
    await open(page);
    await rate(page, HARD);
    await revealCrux(page).click();
    const colours = await page.evaluate(() => {
      const bg = getComputedStyle(document.body).backgroundColor;
      const of = (sel: string) => getComputedStyle(document.querySelector(sel)!).color;
      return { bg, line: of('.rated-line'), save: of('.rated-save'), site: of('.rated-site'), reveal: of('.rated-crux') };
    });
    const lum = (c: string) => {
      const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    for (const k of ['line', 'save', 'site', 'reveal'] as const) expect(contrast(colours[k], colours.bg), `${colorScheme} ${k}`).toBeGreaterThanOrEqual(4.5);
    expect(lum(colours.bg) > 0.5).toBe(colorScheme === 'light');
    if (SHOTS) await page.locator('#rate-your-puzzle').evaluate((h) => h.scrollIntoView());
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/page-en-412-${colorScheme}.png` });
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the box still points to the app', async ({ page }) => {
    for (const lang of ['en', 'nb', 'es'] as const) {
      await page.goto(L[lang].path);
      const note = page.locator('form#rate noscript, form#rate p').filter({ hasText: lang === 'en' ? 'This box needs JavaScript' : lang === 'nb' ? 'krever JavaScript' : 'necesita JavaScript' });
      await expect(note.first()).toBeVisible();
      await expect(note.first().getByRole('link')).toHaveAttribute('href', L[lang].app);
    }
  });
});

test('a new paste while the module loads must wait for its own Rate press', async ({ page }) => {
  const { lines } = await watchApi(page);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/assets\/ratePage-[\w-]+\.js/, async (route) => {
    await gate;
    await route.continue();
  });
  await open(page);
  await box(page).fill(HARD);
  await rateButton(page).click();
  await expect(result(page).locator('.rated-wait')).toBeVisible();
  await box(page).fill(EASY);
  const loaded = page.waitForResponse(/\/assets\/ratePage-[\w-]+\.js/);
  release();
  await loaded;
  await expect(result(page)).toBeHidden();
  await expect.poll(() => lines.length).toBe(0);
  await rateButton(page).click();
  await expect(figure(page)).toHaveText('Easy · HoDoKu 196', { timeout: 15_000 });
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  await box(page).fill(HARD);
  await expect(saveLink(page)).toHaveCount(0);
  await rateButton(page).click();
  await expect(ready(page)).toBeVisible({ timeout: 15_000 });
  const [file] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(file.suggestedFilename()).toBe('sudokui-rating-hard-1148.png');
});

test.describe('the compact public checker', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const lang of ['en', 'es', 'nb', 'de', 'fr']) {
    test(`a single tap brings the answer, play and export into view in ${lang}`, async ({ page }) => {
      await watchApi(page);
      for (const [width, height] of [[390, 844], [320, 568]]) {
        await page.setViewportSize({ width, height });
        const path = (lang === 'en' ? '' : '/' + lang) + '/sudoku-difficulty-rating/';
        await page.goto(path);
        await box(page).fill(HARD);
        const press = page.locator('#rate button[type=submit]');
        await expect(press).toBeInViewport({ ratio: 1 });
        const r = (await press.boundingBox())!;
        const tap = () => page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        await tap();
        await expect(figure(page)).toContainText('1148', { timeout: 15_000 });
        if (width === 390) expect(await page.evaluate(() => scrollY)).toBe(0);
        for (const target of ['.rated-line', '.rated-play', '.rated-reveal', '.rated-save']) {
          await expect(page.locator(target)).toBeInViewport({ ratio: 0.99 });
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        expect(new URL(page.url()).pathname).toBe(path);
      }
    });
  }
});

test('the dial turns once about its hub and stays still with reduced motion', async ({ page }) => {
  await watchApi(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  // Freeze at halfway so a busy test machine cannot miss the sweep.
  await page.addStyleTag({ content: '.rotor{animation-play-state:paused!important;animation-delay:-.29s!important}' });
  await rate(page, HARD);
  const rotor = page.locator('.rated-gauge .rotor');
  await expect(figure(page)).toHaveText('Hard · HoDoKu 1148');
  const half = await rotor.evaluate((r) => {
    const needle = r.querySelector('line')!;
    const pivot = r.parentElement!.querySelector<SVGCircleElement>('.hub')!;
    const a = new DOMPoint(needle.x1.baseVal.value, needle.y1.baseVal.value).matrixTransform(needle.getScreenCTM()!);
    const b = new DOMPoint(pivot.cx.baseVal.value, pivot.cy.baseVal.value).matrixTransform(pivot.getScreenCTM()!);
    return { centreError: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(needle.getCTM()!.b, needle.getCTM()!.a) * 180 / Math.PI };
  });
  expect(half.centreError).toBeLessThan(0.5);
  expect(half.angle).toBeGreaterThan(0);
  expect(half.angle).toBeLessThan(await needleAngle(page));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(rotor).toHaveCSS('animation-name', 'none');
  await expect(rotor).toHaveCSS('transform', 'none');
  await rate(page, EASY);
  await expect(figure(page)).toHaveText('Easy · HoDoKu 196');
  await expect(rotor).toHaveCSS('animation-name', 'none');
});
