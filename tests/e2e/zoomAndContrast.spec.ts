/**
 * What seven testers found in 2.2.2 that was drawn wrong or not at all
 * (28 December 2026), each held in a real browser:
 *
 * - on a phone zoomed to 200% (195 and 160 px) the level, the rating and
 *   Settings are in the top bar's sight, and every digit inside its key
 *   (docs/controls.md, "The top bar and the number keys on a zoomed phone");
 * - on a phone held sideways the title's badge is there whenever there is
 *   room for it (docs/you.md, "The shortcut in the top bar");
 * - with the system's own colours (a Windows contrast theme) the Colour
 *   keys have their colours, and what is chosen is seen to be
 *   (docs/controls.md, "Contrast themes");
 * - Learn's levels keep their names whole;
 * - Check's Show me, Scan's search and the questions with a line of
 *   explanation to each answer are drawn as their neighbours are;
 * - the rating card tells a screen reader its numbers by name, once.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { gameOnBoard } from './ready';
import { finished, WORKED, withPast, type Past } from './progress';

test.use({ serviceWorkers: 'block' });

const LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** HoDoKu's 1800, Unfair: the widest level name (Urettferdig) with a rating of four digits */
const UNFAIR = '..79..1..5...8..7..6.2.1...1..5.....7.4...5.3.....7..8...3.6.4..7..2...5..5..83..';

async function open(page: Page, puzzle: string, { settings, ...past }: Past = {}) {
  await page.route('**/api/**', (route) => route.fulfill({ status: 204 }));
  await withPast(page, { ...past, settings: { lang: 'en', langNewsSeen: true, dontCount: true, theme: 'light', themePicked: true, confirmAssist: false, ...settings } });
  await page.goto(`/#p=${puzzle}`);
  await gameOnBoard(page, puzzle);
}

const twoFrames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const css = (at: Locator, ...names: string[]) => at.evaluate((e, names) => names.map((n) => getComputedStyle(e).getPropertyValue(n)), names);
/** everything written in it is on one line */
const onOneLine = (at: Locator) =>
  at.evaluate((e) => {
    const range = document.createRange();
    range.selectNodeContents(e);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size === 1;
  });

test.describe('a phone zoomed to 200%', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 195, height: 422 } });

  for (const lang of LANGS)
    for (const [what, settings] of [
      ['HoDoKu’s rating', { ratingShown: 'hodoku' }],
      ['sudokUI’s rating', { ratingShown: 'sudokui' }],
      ['the developer’s numbers', { developerMode: true, showDevRating: true }]
    ] as const)
      test(`the level, the number and every button are in sight and under the finger, with ${what} (${lang})`, async ({ page }) => {
        await open(page, UNFAIR, { settings: { lang, ...settings }, lines: finished(Array(10).fill(1700)) });
        await expect(page.locator('.score-btn strong')).toHaveText(/^\d{4}$/, { timeout: 15_000 });
        for (const width of [195, 160, 240, 299]) {
          await page.setViewportSize({ width, height: 422 });
          await twoFrames(page);
          const at = `${lang}, ${what}, at ${width} px`;
          expect(await page.locator('.topbar').evaluate((e) => [e.scrollWidth - e.clientWidth, document.documentElement.scrollWidth - innerWidth]), at).toEqual([0, 0]);
          for (const part of ['.level-chip', '.score-btn', '.topbar-right .icon-btn:not(.theme-btn) >> nth=0', '.topbar-right .icon-btn:not(.theme-btn) >> nth=1', '.gear', ...('developerMode' in settings ? ['.dev-button'] : [])]) {
            const box = (await page.locator(`.topbar ${part}`).boundingBox())!;
            expect(box.x, `${at}: ${part}`).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width, `${at}: ${part}`).toBeLessThanOrEqual(width);
            expect(Math.min(box.width, box.height), `${at}: ${part}`).toBeGreaterThanOrEqual(24);
            // nothing lies over it
            expect(await page.locator(`.topbar ${part}`).evaluate((e, [x, y]) => e.contains(document.elementFromPoint(x, y)), [box.x + box.width / 2, box.y + box.height / 2]), `${at}: ${part}`).toBe(true);
          }
          // no digit of the number is cut off, and the level can be read (its last letters may give way in a wide font)
          expect(await page.locator('.score-btn strong').evaluate((e) => e.getBoundingClientRect().right <= e.closest('.game-meta')!.getBoundingClientRect().right + 0.5), at).toBe(true);
          expect((await page.locator('.topbar .level-badge').boundingBox())!.width, at).toBeGreaterThan(40);
        }
        await page.setViewportSize({ width: 160, height: 422 });
        await page.locator('.topbar .score-btn').tap();
        await expect(page.locator('.puzzle-ratings')).toBeVisible();
        await page.locator('.puzzle-ratings .close-btn').tap();
        await page.locator('.topbar .gear').tap();
        await expect(page.locator('.settings-dialog')).toBeVisible();
      });

  test('five hours on the clock take their room from the buttons, and none leaves the screen', async ({ page }) => {
    const start = new Date('2027-03-05T12:00:00Z');
    await page.clock.setFixedTime(start);
    await page.setViewportSize({ width: 160, height: 422 });
    await open(page, UNFAIR);
    await page.clock.setFixedTime(new Date(start.getTime() + 5 * 3600_000));
    await expect(page.locator('.timer')).toHaveText('300:00');
    const gear = (await page.locator('.topbar .gear').boundingBox())!;
    expect(gear.x + gear.width).toBeLessThanOrEqual(150);
    expect(gear.width).toBeGreaterThanOrEqual(24);
  });

  test('each digit is in the middle of its own key, at 160, 195 and 320 px', async ({ page }) => {
    await open(page, EASY);
    for (const width of [160, 195, 320]) {
      await page.setViewportSize({ width, height: 640 });
      await twoFrames(page);
      const off = await page.locator('.numpad .num-btn').evaluateAll((keys) =>
        keys.map((key) => {
          const range = document.createRange();
          range.selectNodeContents(key);
          const [k, d] = [key.getBoundingClientRect(), range.getBoundingClientRect()];
          return { middle: Math.abs((d.left + d.right - k.left - k.right) / 2), out: Math.max(k.left - d.left, d.right - k.right) };
        })
      );
      expect(off).toHaveLength(9);
      for (const [i, { middle, out }] of off.entries()) {
        expect(middle, `${i + 1} at ${width} px`).toBeLessThanOrEqual(1.5);
        expect(out, `${i + 1} at ${width} px`).toBeLessThanOrEqual(1);
      }
    }
  });
});

test.describe('a phone held sideways', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 667, height: 375 } });

  for (const lang of LANGS)
    test(`the title’s badge is there wherever it has room, and pushes nothing out (${lang})`, async ({ page }) => {
      await open(page, UNFAIR, { settings: { lang, ratingShown: 'hodoku', personalAlongside: true }, lines: finished(Array(10).fill(1700)) });
      const chip = page.locator('.topbar .you-chip');
      await expect(chip).toHaveCount(1);
      for (const width of [568, 600, 640, 667, 700, 740, 780, 844, 915]) {
        await page.setViewportSize({ width, height: 375 });
        await twoFrames(page);
        const seen = await page.evaluate(() => {
          const bar = document.querySelector<HTMLElement>('.topbar')!;
          const meta = bar.querySelector<HTMLElement>('.game-meta')!;
          const box = (sel: string) => bar.querySelector(sel)?.getBoundingClientRect();
          const last = [...meta.children].map((e) => e.getBoundingClientRect()).filter((r) => r.width).pop()!;
          const [chip, right] = [box('.you-chip'), box('.topbar-right')!];
          return {
            badge: !!chip?.width,
            free: right.left - last.right,
            words: !!box('.rating-word')?.width,
            over: [bar.scrollWidth - bar.clientWidth, meta.scrollWidth - meta.clientWidth, Math.max(0, right.right - innerWidth)],
            cut: [...meta.querySelectorAll<HTMLElement>('.level-badge')].filter((e) => e.scrollWidth > e.clientWidth).length
          };
        });
        const at = `${lang} at ${width} px`;
        expect(seen.over, at).toEqual([0, 0, 0]);
        expect(seen.cut, at).toBe(0);
        // the badge is 40 px, and the bar's spaces on each side of it are 26 at the most: with more than that free it is there
        if (!seen.badge) expect(seen.free, at).toBeLessThan(66);
      }
      // the words of the rating went at this width, and the badge has their room
      if (lang === 'nb' || lang === 'de' || lang === 'fr') {
        await page.setViewportSize({ width: 667, height: 375 });
        await twoFrames(page);
        await expect(chip.locator('.title-icon')).toBeVisible();
        await chip.tap();
        await expect(page.locator('.you-dialog')).toBeVisible();
      }
    });
});

test.describe('with the system’s own colours', () => {
  test.use({ contextOptions: { forcedColors: 'active' }, viewport: { width: 1280, height: 900 } });

  /** the look of what is chosen, and of the rest of its row: a ring round the one and none round the others */
  const ringed = async (row: Locator) => (await row.evaluateAll((all) => all.map((e) => getComputedStyle(e)).map((c) => c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 2))).map(Number);

  test('the nine Colour keys have nine colours, and the mode, the armed key and Hide are ringed when on', async ({ page }) => {
    await open(page, EASY);
    const modes = page.locator('.mode-row > .mode-btn');
    const keys = page.locator('.numpad .num-btn');
    expect(await ringed(modes)).toEqual([1, 0, 0, 0]);
    await page.keyboard.press('Digit5');
    expect(await ringed(keys)).toEqual([0, 0, 0, 0, 1, 0, 0, 0, 0]);
    await page.keyboard.press('Digit5');
    expect(await ringed(keys)).toEqual(Array(9).fill(0));
    await page.keyboard.press('KeyV');
    expect(await ringed(modes)).toEqual([0, 0, 0, 1]);
    const colours = await keys.evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundColor));
    expect(new Set(colours).size).toBe(9);
    const hide = page.locator('.hide-btn');
    expect(await ringed(hide)).toEqual([0]);
    await page.keyboard.press('KeyE');
    expect(await ringed(hide)).toEqual([1]);
  });

  test('Multi’s little switch is seen, and is filled when it is on', async ({ browser, baseURL }) => {
    // (for fingers alone: a mouse has Ctrl)
    const context = await browser.newContext({ baseURL, forcedColors: 'active', hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    await open(page, EASY);
    const [track, knob] = [page.locator('.multi-track'), page.locator('.multi-knob')];
    const look = async () => ({ edge: (await css(track, 'border-top-width'))[0], ground: (await css(track, 'background-color'))[0], knob: (await css(knob, 'background-color'))[0] });
    const paper = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const off = await look();
    expect(off.edge).toBe('1px');
    expect(off.knob).not.toBe(paper);
    await page.locator('.mode-btn.multi').tap();
    await expect.poll(async () => (await look()).ground).not.toBe(off.ground);
    const on = await look();
    expect(on.knob).not.toBe(on.ground);
    // the knob stays inside its track at both ends
    const [t, k] = [(await track.boundingBox())!, (await knob.boundingBox())!];
    expect(k.x + k.width).toBeLessThanOrEqual(t.x + t.width);
    await context.close();
  });

  test('a chosen button that has the focus wears a heavier ring than one that has not', async ({ page }) => {
    await open(page, EASY);
    await page.locator('.mode-row > .mode-btn').nth(1).focus();
    await page.keyboard.press('Shift+Tab');
    const digit = page.locator('.mode-row > .mode-btn').first();
    await expect(digit).toBeFocused();
    expect(await css(digit, 'outline-width')).toEqual(['4px']);
  });

  test('New game’s levels, Share’s ways, Learn’s tabs and Settings’ choices tell which is chosen', async ({ page }) => {
    await open(page, EASY);
    await page.locator('.topbar .level-chip').click();
    const levels = page.locator('.new-dialog .aim-chip-face');
    expect(await ringed(levels)).toEqual([1, 0, 0, 0, 0, 0]);
    await page.locator('.new-dialog .aim-chip').nth(2).click();
    expect(await ringed(levels)).toEqual([0, 0, 1, 0, 0, 0]);
    await page.keyboard.press('Escape');

    await page.locator('.menu-row button').nth(3).click();
    const ways = page.locator('.share-dialog .share-way .own-tile');
    expect((await ringed(ways)).filter(Boolean)).toHaveLength(1);
    expect((await ringed(page.locator('.share-dialog .share-half-face'))).filter(Boolean)).toHaveLength(1);
    await page.keyboard.press('Escape');

    await page.locator('.topbar .score-btn').click();
    await page.locator('.rating-reading button').click();
    await expect(page.locator('.hub-tabs button')).toHaveCount(2);
    expect(await ringed(page.locator('.hub-tabs button'))).toEqual([0, 1]);
    // Theory's pages: the line under the chosen one, and under no other
    const lines = await page.locator('.learn-tabs button').evaluateAll((all) => all.map((e) => getComputedStyle(e).borderBottomColor));
    expect(lines).toHaveLength(5);
    expect(new Set(lines.slice(0, 4))).toEqual(new Set(['rgba(0, 0, 0, 0)']));
    expect(lines[4]).not.toBe('rgba(0, 0, 0, 0)');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await page.locator('.topbar .gear').click();
    await page.locator('[data-section="appearance"]').click();
    const themes = page.locator('.theme-choice button');
    expect(await ringed(themes)).toEqual(await themes.evaluateAll((all) => all.map((e) => Number(e.getAttribute('aria-pressed') === 'true'))));
    expect((await ringed(themes)).filter(Boolean)).toHaveLength(1);
  });

  test('the two sets’ colours in Settings are seen, with the chosen one ringed, and so is the open tab of Why sudokUI?', async ({ page }) => {
    await open(page, EASY, { settings: { setTracker: true } });
    await page.locator('.topbar .gear').click();
    await page.locator('[data-section="playing"]').click();
    for (const [side, row] of (await page.locator('.swatch-row').all()).entries()) {
      const discs = row.getByRole('radio');
      expect(new Set(await discs.evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundColor))).size, `set ${side + 1}`).toBe(9);
      expect(await ringed(discs)).toEqual(await discs.evaluateAll((all) => all.map((e) => Number(e.getAttribute('aria-checked') === 'true'))));
    }
    await page.getByRole('link', { name: 'Why sudokUI?' }).click();
    const tabs = page.locator('.why-tabs button');
    expect(await ringed(tabs)).toEqual([1, 0]);
    await tabs.nth(1).click();
    expect(await ringed(tabs)).toEqual([0, 1]);
  });
});

test.describe('Learn on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  for (const lang of LANGS)
    test(`the rating guide keeps every level’s name on one line, and its table in the dialog (${lang})`, async ({ page }) => {
      await open(page, EASY, { settings: { lang } });
      await page.locator('.topbar .score-btn').tap();
      await page.locator('.rating-reading button').tap();
      const table = page.locator('.learn-dialog .band-table');
      await expect(table.locator('.level-badge')).toHaveCount(7);
      for (const width of [160, 195, 280, 290, 320, 360, 390, 560, 844]) {
        await page.setViewportSize({ width, height: 844 });
        const at = `${lang} at ${width} px`;
        for (const name of await table.locator('.level-badge').all()) expect(await onOneLine(name), `${at}: ${await name.textContent()}`).toBe(true);
        expect(await table.evaluate((e) => Math.round(e.getBoundingClientRect().right - e.parentElement!.getBoundingClientRect().right)), at).toBeLessThanOrEqual(0);
      }
    });
});

for (const [what, use] of [
  ['a phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['a desk', { viewport: { width: 1280, height: 900 } }]
] as const)
  test.describe(`on ${what}`, () => {
    test.use(use);

    test('Check’s Show me is drawn as Keep looking under it is', async ({ page }) => {
      await open(page, EASY);
      // r1c1 is 4; a 3 already sits in r1c3
      const board = (await page.locator('svg.board').boundingBox())!;
      await page.mouse.click(board.x + board.width / 18, board.y + board.height / 18);
      await page.keyboard.press('Digit3');
      await page.getByRole('button', { name: /Check$/ }).first().click();
      const panel = page.getByRole('region', { name: 'Mistakes found' });
      const [show, keep] = [panel.getByRole('button', { name: 'Show me' }), panel.getByRole('button', { name: 'Keep looking' })];
      const look = ['background-color', 'color', 'border', 'border-radius', 'padding', 'font-size', 'height'];
      await expect(show).toBeVisible();
      expect(await css(show, ...look)).toEqual(await css(keep, ...look));
    });

    test('Scan’s search has an edge and the dialog’s width, and each step’s number is in the middle of its chip', async ({ page }) => {
      await open(page, EASY);
      await page.getByRole('button', { name: /Scan$/ }).first().click();
      const dialog = page.getByRole('dialog', { name: 'What\'s in this position?' });
      const field = dialog.getByRole('searchbox');
      await expect(dialog.locator('.path-jump').first()).toBeVisible({ timeout: 15_000 });
      const [box, note] = [(await field.boundingBox())!, (await dialog.locator('.dialog-note').first().boundingBox())!];
      expect(Math.abs(box.x - note.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.width - note.width)).toBeLessThanOrEqual(1);
      expect(await css(field, 'border-top-width', 'border-top-style', 'border-top-left-radius', 'padding-left')).toEqual(['1px', 'solid', '12px', '12px']);
      const off = await dialog.locator('.path-jump').evaluateAll((all) =>
        all.map((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const [chip, n] = [e.getBoundingClientRect(), range.getBoundingClientRect()];
          return [(chip.left + chip.right - n.left - n.right) / 2, (chip.top + chip.bottom - n.top - n.bottom) / 2].map(Math.abs);
        })
      );
      for (const [x, y] of off) {
        expect(x).toBeLessThanOrEqual(1);
        expect(y).toBeLessThanOrEqual(1);
      }
    });

    test('an answer’s explanation starts where the answer does, also on its second line', async ({ page }) => {
      await open(page, EASY);
      const auto = page.getByRole('button', { name: /Auto candidates$/ });
      await auto.click();
      await auto.click();
      const answers = page.getByRole('dialog', { name: 'Keep your candidates?' }).locator('.level-btn');
      await expect(answers).toHaveCount(3);
      const starts = await answers.evaluateAll((all) =>
        all.map((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          return new Set([...range.getClientRects()].filter((r) => r.width).map((r) => Math.round(r.left))).size;
        })
      );
      expect(starts).toEqual([1, 1, 1]);
      await page.keyboard.press('Escape');
    });
  });

test('the rating card tells a screen reader both numbers by name, once, when both are there', async ({ page }) => {
  await open(page, WORKED, { settings: { ratingShown: 'hodoku' } });
  await page.evaluate(() => {
    const said: string[] = ((window as unknown as { said: string[] }).said = []);
    const live = '[aria-live]:not([aria-live=off]), [role=status], [role=alert]';
    const known = new Map<Element, string>();
    new MutationObserver(() => {
      for (const e of document.querySelectorAll(`.puzzle-ratings :is(${live})`)) {
        const words = e.textContent!.trim();
        if (words && words !== known.get(e)) said.push(words);
        known.set(e, words);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await page.locator('.topbar .score-btn').click();
  const card = page.locator('.puzzle-ratings');
  await expect(card.locator('.own-rating-value')).toHaveText('1730', { timeout: 15_000 });
  await expect(card.locator('.other-rating')).toHaveText('4.2', { timeout: 15_000 });
  await expect(card.getByRole('status').filter({ hasText: 'sudokUI' })).toHaveText('sudokUI 1730, Sudoku Explainer 4.2');
  // choosing the other rating for the board says nothing more here: the button tells that it is pressed
  await card.locator('[data-system=sudokui]').click();
  await expect(card.locator('[data-system=sudokui]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => (window as unknown as { said: string[] }).said)).toEqual(['sudokUI 1730, Sudoku Explainer 4.2']);
});
