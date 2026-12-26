/**
 * The Norwegian name of a puzzle's HoDoKu rating, "vanskelighetsgrad"
 * (since 9 December 2026), is wider than a 160 px column: a 320 px phone
 * at 200%. Where a reader sees it, it carries soft hyphens at its
 * syllables (src/content/softHyphens.ts), which break it there on a screen
 * narrower than 360 px (in a page's 32 px heading and Learn's tab row,
 * narrower than 480 px) and never on a tablet or a desktop. Here, in a
 * real browser: on the static pages, the win screen and the app's Learn
 * and Info dialogs at 160 px, the rating page's words its script shows
 * (why it could not rate, a day's note, the rating's link to its picture,
 * beside the level and Reveal the crux), and in a page's heading on a
 * phone, the word stays inside its box, broken only at a hyphen; on a
 * tablet or a desktop it is whole; and a link, a tab, a switch, the win
 * screen's words or a day's note for a screen reader carry the plain word.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

/** a 320 px phone zoomed to 200% */
const NARROW = { width: 160, height: 320 };

/**
 * whether a word in the block would have to be cut inside itself to fit:
 * left only its spaces, hyphens and soft hyphens to break at, it overflows
 */
const cutMidWord = (block: Locator) =>
  block.evaluate((e) => {
    const was = e.style.overflowWrap;
    e.style.overflowWrap = 'normal';
    const over = e.scrollWidth > e.clientWidth + 0.5;
    e.style.overflowWrap = was;
    return over;
  });

/** the right edge of every word of the element's text that ends past `limit` */
const pastEdge = (el: Locator, limit: number) =>
  el.evaluate((e, limit) => {
    const out: string[] = [];
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      for (const m of (n.textContent ?? '').matchAll(/\S+/g)) {
        const r = document.createRange();
        r.setStart(n, m.index!);
        r.setEnd(n, m.index! + m[0].length);
        const right = Math.max(...[...r.getClientRects()].map((b) => b.right));
        if (right > limit + 0.5) out.push(`${m[0].replace(/\u00AD/g, '')} ends at ${Math.round(right)}`);
      }
    }
    return out;
  }, limit);

/** every long word on the page (a word with soft hyphens, from the letter after a hard hyphen) that the browser split over two lines */
const splitWords = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      for (const m of (n.textContent ?? '').matchAll(/[a-zæøå\u00AD]*\u00AD[a-zæøå\u00AD]*/gi)) {
        const r = document.createRange();
        r.setStart(n, m.index!);
        r.setEnd(n, m.index! + m[0].length);
        const tops = new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top)));
        if (tops.size > 1) out.push(m[0].replace(/\u00AD/g, '~'));
      }
    }
    return out;
  });

test.describe('the static pages', () => {
  test.use({ viewport: NARROW, isMobile: true, hasTouch: true });

  test('at 160 px the technique index’s link to the rating explained stays on the screen, named by its plain words', async ({ page }) => {
    await page.goto('/nb/learn/');
    const cta = page.locator('a.cta.ghost', { hasText: 'Slik regnes HoDoKu-' });
    const box = await cta.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(NARROW.width);
    await expect(cta).toHaveAttribute('aria-label', 'Slik regnes HoDoKu-vanskelighetsgraden ut');
  });

  test('at 160 px a technique page’s heading and link to the rating break only at a hyphen', async ({ page }) => {
    await page.goto('/nb/learn/x-wing/');
    const heading = page.locator('h2', { hasText: 'Når HoDoKu beregner' });
    expect((await heading.innerText()).replace(/\u00ad/g, '')).toBe('Når HoDoKu beregner poengsummen');
    expect(await cutMidWord(heading)).toBe(false);
    expect(await cutMidWord(page.locator('p', { has: page.locator('a', { hasText: 'Slik regnes HoDoKu-' }) }))).toBe(false);
  });

  test('the rating page’s levels table names its column by the HoDoKu figure, and on a phone scrolls in its own box, never the page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/nb/sudoku-difficulty-rating/');
    const header = page.locator('h2#bands + .table-scroll th').nth(1);
    expect(await header.evaluate((e) => e.textContent!.replace(/\u00AD/g, ''))).toBe('HoDoKu-vanskelighetsgrad');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('on a phone of 360 to 412 px a page’s 32 px heading breaks the word at a syllable, never anywhere', async ({ page }) => {
    for (const width of [360, 390, 412])
      for (const url of ['/nb/sudoku-difficulty-rating/', '/nb/hodoku/']) {
        await page.setViewportSize({ width, height: 740 });
        await page.goto(url);
        expect(await cutMidWord(page.locator('h1')), `${url} at ${width} px`).toBe(false);
      }
  });

  test('on a desktop the word is never split, its soft hyphens off', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const url of ['/nb/sudoku-difficulty-rating/', '/nb/hodoku/', '/nb/learn/glossary/', '/nb/privacy/']) {
      await page.goto(url);
      expect(await splitWords(page), url).toEqual([]);
    }
  });
});

test.describe('the rating page’s words from its script, in Norwegian', () => {
  test.use({ viewport: NARROW, isMobile: true, hasTouch: true });
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  });
  const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
  const rightOf = (el: Locator) => el.evaluate((e) => e.getBoundingClientRect().right);

  test('at 160 px why it could not rate, check the connection or reload the page, breaks the word only at a hyphen', async ({ page }) => {
    // a browser that keeps what failed to load failed, and the first piece
    // the page's script asks for fails: the first press says to check the
    // connection, the second to reload (learnPages.ts, ratingForm)
    const failed = new Set<string>();
    let entry = false;
    let dropped = '';
    page.on('requestfailed', (r) => {
      if (new URL(r.url()).pathname.startsWith('/assets/')) failed.add(r.url());
    });
    await page.route('**/assets/**', (route) => {
      const url = route.request().url();
      if (failed.has(url)) return route.abort('failed');
      if (/\/assets\/ratePage-/.test(url)) entry = true;
      else if (entry && !dropped && !/\/assets\/worker-/.test(url)) {
        dropped = url;
        return route.abort('failed');
      }
      return route.fallback();
    });
    await page.goto('/nb/sudoku-difficulty-rating/');
    const error = page.locator('#rate-error');
    await page.locator('#puzzle').fill(HARD);
    for (const words of [/^Vanske\u00ADlig\u00ADhets\u00ADgraden kunne ikke regnes ut her\. Sjekk tilkoblingen/, /^Vanske\u00ADlig\u00ADhets\u00ADgraden kunne ikke regnes ut her\. Last inn siden på nytt/]) {
      await page.locator('#rate button[type=submit]').click();
      await expect.poll(() => error.textContent(), { timeout: 15_000 }).toMatch(words);
      expect(await cutMidWord(error), String(words)).toBe(false);
      expect(await pastEdge(error, await rightOf(error)), String(words)).toEqual([]);
    }
    expect(dropped).not.toBe('');
  });

  test('at 160 px a short link’s refusal breaks its long words only at a hyphen', async ({ page }) => {
    await page.goto('/nb/sudoku-difficulty-rating/');
    await page.locator('#puzzle').fill('https://sudokupad.app/abc123xyz');
    await page.locator('#rate button[type=submit]').click();
    const error = page.locator('#rate-error');
    await expect(error).toHaveText(/^Denne korte lenken/, { timeout: 15_000 });
    expect(await cutMidWord(error), 'a word cut inside itself').toBe(false);
    expect(await pastEdge(error, await rightOf(error))).toEqual([]);
    // "eksportmenyen" breaks at its syllable
    expect(await error.textContent()).toContain('eksport\u00ADmenyen');
  });

  test('at 160 px the rating keeps inside the page’s column: each picture’s link breaks the word only at a hyphen and is named by its plain words, the level, Reveal the crux and every other word whole', async ({ page }) => {
    // an Unfair puzzle: Urettferdig, the longest level
    await page.goto('/nb/sudoku-difficulty-rating/');
    await page.locator('#puzzle').fill('..79..1..5...8..7..6.2.1...1..5.....7.4...5.3.....7..8...3.6.4..7..2...5..5..83..');
    await page.locator('#rate button[type=submit]').click();
    // the three ratings, each with its picture made (src/ratePage/ratePage.ts)
    const saves = page.locator('#rate-result .rated-part .rated-save');
    await expect(page.locator('#rate-result .rated-part .rated-save:not([aria-disabled])')).toHaveCount(3, { timeout: 20_000 });
    const own = saves.nth(0);
    const se = saves.nth(1);
    const save = page.locator('#rate-result .rated-hodoku .rated-save');
    const column = await page.evaluate(() => {
      const main = document.querySelector('main')!;
      const cs = getComputedStyle(main);
      return main.getBoundingClientRect().right - parseFloat(cs.paddingRight);
    });
    const line = page.locator('#rate-result .rated-line');
    await expect(line).toHaveText('Urettferdig · HoDoKu 1800');
    for (const [what, el] of [
      ['the link', save],
      ['the link of ours', own],
      ['the SE rating’s link', se],
      ['Copy the ratings as text', page.locator('#rate-result .rated-more button')],
      ['Play this puzzle', page.locator('#rate-result .rated-play')],
      ['the tick', page.locator('#rate-result .rated-site')],
      ['the level', line],
      ['Reveal the crux', page.locator('#rate-result .rated-reveal')]
    ] as const) {
      const box = (await el.boundingBox())!;
      expect(box.x + box.width, `${what} inside the column`).toBeLessThanOrEqual(column + 0.5);
      expect(await pastEdge(el, column), what).toEqual([]);
      expect(await cutMidWord(el), what).toBe(false);
    }
    // and all that is written of ours and the SE rating: what the work is made of, and what each number is
    for (const el of await page.locator('#rate-result').locator('.rated-name, .rated-figure strong, .rated-note, .rated-work dt, .rated-work dd').all()) {
      const words = (await el.textContent())!;
      expect(await pastEdge(el, column), words).toEqual([]);
      expect(await cutMidWord(el), words).toBe(false);
    }
    // the links' words with soft hyphens at the syllables, named by them plain
    for (const link of [own, se, save]) {
      expect(await link.textContent()).toBe('Lagre vanske\u00ADlig\u00ADhets\u00ADgrad som PNG');
      await expect(link).toHaveAttribute('aria-label', 'Lagre vanskelighetsgrad som PNG');
    }
    // saved, the link says so, and is named as it reads; then as it was
    await Promise.all([page.waitForEvent('download'), save.click()]);
    await expect(save).toHaveText('✓ Lagret');
    expect(await save.getAttribute('aria-label')).toBeNull();
    await expect(save).toHaveAttribute('aria-label', 'Lagre vanskelighetsgrad som PNG', { timeout: 5_000 });
    expect(await save.textContent()).toBe('Lagre vanske\u00ADlig\u00ADhets\u00ADgrad som PNG');
  });

  test('at 160 px a day’s note breaks the word only at a hyphen, and is said with it whole', async ({ page }) => {
    await page.goto('/nb/sudoku-difficulty-rating/');
    await page.locator('#puzzle').fill('https://sudokui.app/nb/daily/2026-12-08');
    await page.locator('#rate button[type=submit]').click();
    const note = page.locator('#rate-result .rated-day');
    await expect(note).toBeVisible({ timeout: 15_000 });
    expect(await note.textContent()).toContain('vanske\u00ADlig\u00ADhets\u00ADgraden');
    expect(await cutMidWord(note)).toBe(false);
    expect(await pastEdge(note, await rightOf(note))).toEqual([]);
    expect(await page.locator('#rate-said').textContent()).toMatch(/for å se vanskelighetsgraden\.$/);
  });
});

test.describe('the app, in Norwegian', () => {
  test.use({ viewport: NARROW, isMobile: true, hasTouch: true });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  });

  test('at 160 px, Learn’s rating tab keeps every word inside the dialog, and its tab is named by the plain word', async ({ page }) => {
    await page.goto('/nb/#learn=rating');
    const dialog = page.getByRole('dialog', { name: 'Lær' });
    await expect(dialog.locator('.learn-lead')).toBeVisible();
    const edge = await dialog.evaluate((e) => e.getBoundingClientRect().right);
    for (const sel of ['.learn-lead', '.learn-points dt', '.learn-points dd'])
      for (const el of await dialog.locator(sel).all()) expect(await pastEdge(el, edge), sel).toEqual([]);
    const tab = dialog.getByRole('tab', { name: 'HoDoKu-vanskelighetsgrad', exact: true });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(tab).toHaveAttribute('aria-label', 'HoDoKu-vanskelighetsgrad');
  });

  test('at 160 px, Info’s link to the rating explained keeps inside the dialog’s padding, named by its plain words', async ({ page }) => {
    await page.goto('/nb/');
    await page.getByRole('button', { name: 'Slik spiller du, moduser og hurtigtaster' }).first().click();
    const dialog = page.getByRole('dialog');
    const link = dialog.getByRole('button', { name: 'Slik regnes HoDoKu-vanskelighetsgraden ut, i detalj', exact: true });
    // the link is in the rating's part of the help, closed until its heading's button is pressed (docs/help.md);
    // the heading too is named by its plain words, and a chip under the title has the same name
    await expect(link).toBeHidden();
    await dialog.getByRole('heading', { name: 'HoDoKu-vanskelighetsgrad', exact: true }).getByRole('button', { name: 'HoDoKu-vanskelighetsgrad', exact: true }).click();
    await link.scrollIntoViewIfNeeded();
    // inside its point of the part, which is inside the dialog's padding
    const inner = await dialog.locator('.help-points li', { has: page.getByRole('button', { name: 'Slik regnes HoDoKu-vanskelighetsgraden ut, i detalj', exact: true }) }).evaluate((e) => {
      const r = e.getBoundingClientRect();
      const d = e.closest('.modal')!;
      const pad = getComputedStyle(d);
      return { left: r.left, right: r.right, dialog: { left: d.getBoundingClientRect().left + parseFloat(pad.paddingLeft), right: d.getBoundingClientRect().right - parseFloat(pad.paddingRight) } };
    });
    const box = (await link.boundingBox())!;
    expect(box.width).toBeGreaterThan(20);
    expect(box.x).toBeGreaterThanOrEqual(inner.left - 0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(inner.right + 0.5);
    expect(inner.left).toBeGreaterThanOrEqual(inner.dialog.left - 0.5);
    expect(inner.right).toBeLessThanOrEqual(inner.dialog.right + 0.5);
  });

  test('on a tablet or a desktop, Learn’s tab shows the word whole, and every tab fits in the row', async ({ page }) => {
    for (const width of [1280, 768, 600]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/nb/#learn=rating');
      const dialog = page.getByRole('dialog', { name: 'Lær' });
      await expect(dialog.locator('.learn-lead')).toBeVisible();
      expect(await splitWords(page), `${width} px`).toEqual([]);
      const row = dialog.locator('.learn-tabs');
      expect(await row.evaluate((e) => e.scrollWidth - e.clientWidth), `${width} px`).toBeLessThanOrEqual(0);
    }
  });

  test('at 160 px the win screen’s line keeps inside the dialog, and a screen reader hears it with the word whole', async ({ page }) => {
    const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
    const solution = gridToString(solve(parseGrid(EASY)!)!);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/nb/#p=${EASY}`);
    await gameOnBoard(page, EASY);
    const box = (await page.locator('svg.board').boundingBox())!;
    const size = box.width / 9;
    for (let cell = 0; cell < 81; cell++) {
      if (EASY[cell] !== '.') continue;
      await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
      await page.keyboard.press(`Digit${solution[cell]}`);
    }
    const won = page.getByRole('dialog', { name: 'Oppgaven er løst' });
    await expect(won).toBeVisible();
    // (Playwright's own reading drops soft hyphens, the browser's does not:
    // the words the dialog is described by are read from the page itself)
    const described = page.locator(`[id="${await won.getAttribute('aria-describedby')}"]`);
    expect(await described.evaluate((e) => e.textContent)).toMatch(/^Lett · HoDoKu-vanskelighetsgrad \d+ · \d+:\d\d$/);
    await page.setViewportSize(NARROW);
    const line = won.locator('p', { hasText: 'HoDoKu-' }).first();
    expect(await pastEdge(line, await won.evaluate((e) => e.getBoundingClientRect().right))).toEqual([]);
    expect(await cutMidWord(line)).toBe(false);
  });

  test('a switch whose words may break is named by its plain words', async ({ page }) => {
    await page.goto('/nb/');
    await page.getByRole('button', { name: 'Innstillinger' }).first().click();
    await page.locator('[data-section="ratings"]').click();
    const row = page.getByRole('dialog', { name: 'Innstillinger' }).locator('label.setting-row', { hasText: 'Skjul vanskelig' });
    const name = await row.getByRole('switch').getAttribute('aria-label');
    expect(name).toBe('Skjul vanskelighetsgraden under spillet Se nivå og vanskelighetsgrad når du er ferdig. Velg «Overrask meg» i Nytt spill for ett spill.');
    expect(name).not.toContain('\u00AD');
  });
});
