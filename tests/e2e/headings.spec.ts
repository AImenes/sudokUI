/**
 * A heading on a zoomed phone. A 320 px phone at 200% is 160 px across, and
 * a big heading there cut its words wherever the line ended ("Rectan" /
 * "gle", "Innstilli" / "nger"): a page's 32 px h1 every word of seven
 * letters or more. Now a heading's size steps down under 360 px (the
 * pages' STYLE in src/content/learnPages.ts; a dialog's title in
 * src/ui/styles.css), and a word still wider than its line carries soft
 * hyphens, in a heading only, in a box of its own (src/content/
 * softHyphens.ts, HEADING_WORDS; src/ui/headingWords.tsx), so it breaks at
 * a syllable, with a hyphen, and only where it is wider than the whole
 * line.
 *
 * Here, in a real browser, in all five languages: at 160 px no
 * heading of any page in the sitemap, nor of the app's dialogs, breaks a
 * word anywhere but at a hyphen; a word that fits a line of its own is
 * whole, there and on a 320 px phone; a wider screen never splits one; and
 * what a screen reader is told (a page's title, an aria-label, the words a
 * part is named by) has no soft hyphen in it.
 *
 * A heading that fails here with a new word: give the word its syllables
 * in HEADING_WORDS, as it is written in the heading.
 */
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

/** a 320 px phone zoomed to 200% */
const ZOOMED = { width: 160, height: 640 };
const LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;
type Lang = (typeof LANGS)[number];

/** a page's headings, and what the app's dialogs head their parts with */
const PAGE_HEADINGS = 'h1, h2, h3, h4';
const APP_HEADINGS = '.modal h1, .modal h2, .modal h3, .modal h4, .modal h5, .modal legend';

interface Seen {
  /** a word cut inside itself: a piece between two places a line may break (a space, a hyphen, a soft hyphen) that lies on two lines */
  cut: string[];
  /** a word broken at a soft hyphen that would have fitted a line of its own */
  needless: string[];
  /** a word with soft hyphens outside a box of its own, which a line may break whenever it runs out */
  loose: string[];
  /** the words broken at a hyphen, each wider than its line */
  broken: string[];
  /** what a screen reader is told with a soft hyphen in it */
  named: string[];
  headings: number;
}

/** what the headings on the page look like, and what the page tells a screen reader */
const look = (page: Page, headings: string): Promise<Seen> =>
  page.evaluate((headings) => {
    const SHY = '­';
    const seen: Seen = { cut: [], needless: [], loose: [], broken: [], named: [], headings: 0 };
    const linesOf = (r: Range | Element) => new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size;
    const say = (h: Element, word: string) => `${h.tagName.toLowerCase()} ${getComputedStyle(h).fontSize} "${(h.textContent ?? '').split(SHY).join('').trim().slice(0, 40)}": ${word.split(SHY).join('·')}`;
    for (const h of document.querySelectorAll<HTMLElement>(headings)) {
      if (!h.getClientRects().length) continue;
      seen.headings++;
      const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const text = n.textContent ?? '';
        for (const m of text.matchAll(/[^\s­\-/–]+[-/–]?/g)) {
          const r = document.createRange();
          // (the hyphen a broken line ends in is drawn as part of the letter after the soft hyphen: a piece that follows one is read from its second letter)
          r.setStart(n, m.index! + (text[m.index! - 1] === SHY && m[0].length > 1 ? 1 : 0));
          r.setEnd(n, m.index! + m[0].length);
          if (linesOf(r) > 1) seen.cut.push(say(h, m[0]));
        }
        if (text.includes(SHY) && !n.parentElement!.closest('.lw')) seen.loose.push(say(h, text));
      }
      for (const box of h.querySelectorAll<HTMLElement>('.lw')) {
        const inside = document.createRange();
        inside.selectNodeContents(box);
        if (linesOf(inside) < 2) continue;
        // the word unbroken, measured where it stands, against the line it has: the box's own block
        const whole = box.cloneNode(true) as HTMLElement;
        whole.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;max-width:none';
        box.after(whole);
        const width = whole.getBoundingClientRect().width;
        whole.remove();
        let block: HTMLElement = box.parentElement!;
        while (getComputedStyle(block).display.startsWith('inline') && block !== h) block = block.parentElement!;
        const cs = getComputedStyle(block);
        const room = block.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        (width <= room ? seen.needless : seen.broken).push(`${say(h, box.textContent ?? '')} (${Math.round(width)} px in ${Math.round(room)})`);
      }
    }
    if (document.title.includes(SHY)) seen.named.push(`title: ${document.title}`);
    for (const el of document.querySelectorAll('[aria-label], [alt], [title]'))
      for (const a of ['aria-label', 'alt', 'title']) if ((el.getAttribute(a) ?? '').includes(SHY)) seen.named.push(`${a}: ${el.getAttribute(a)}`);
    // what an element is named by, where that is another element's words
    for (const el of document.querySelectorAll('[aria-labelledby]'))
      for (const id of (el.getAttribute('aria-labelledby') ?? '').split(/\s+/)) {
        // (an element with a name of its own lends that, not its shown words: Learn's tab with the long word)
        const by = document.getElementById(id);
        const words = by?.getAttribute('aria-label') ?? by?.textContent ?? '';
        if (words.includes(SHY)) seen.named.push(`named by #${id}: ${words}`);
      }
    return seen;
  }, headings);

/** every finding of a look, for one assertion that says where */
const wrong = (s: Seen, where: string) => [...s.cut.map((w) => `cut mid-word, ${w}`), ...s.needless.map((w) => `broken though it fits a line, ${w}`), ...s.loose.map((w) => `soft hyphens outside a box, ${w}`), ...s.named.map((w) => `a soft hyphen read out, ${w}`)].map((w) => `${where}: ${w}`);

const pagesOf = async (page: Page, lang: Lang) => {
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>https:\/\/sudokui\.app([^<]*)<\/loc>/g)].map((m) => m[1]);
  return urls.filter((u) => (lang === 'en' ? !/^\/(nb|es|de|fr)\//.test(u) : u.startsWith(`/${lang}/`)));
};

test.describe('the pages, at 160 px', () => {
  test.use({ viewport: ZOOMED, isMobile: true, hasTouch: true });

  for (const lang of LANGS) {
    test(`${lang}: no heading of any page breaks a word but at a hyphen, and only a word wider than its line`, async ({ page }) => {
      test.setTimeout(240_000);
      const urls = await pagesOf(page, lang);
      expect(urls.length).toBeGreaterThan(80);
      const found: string[] = [];
      let headings = 0;
      const broken = new Set<string>();
      for (const url of urls) {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        // (the app's own address draws the app: its headings are its dialogs', below)
        const seen = await look(page, PAGE_HEADINGS);
        found.push(...wrong(seen, url));
        headings += seen.headings;
        for (const b of seen.broken) broken.add(b.replace(/^.*: /, '').replace(/ \(.*$/, ''));
      }
      expect(found).toEqual([]);
      expect(headings).toBeGreaterThan(400);
      // the long ones do break, at a syllable: the test has not lost its words
      expect(broken).toContain({
        en: 'mis·cel·la·neous',
        nb: 'Søke·rekke·følgen',
        es: 'In·ter·sec·cio·nes',
        de: 'In·ter·net·ver·bin·dung',
        fr: 'In·ter·sec·tions'
      }[lang]);
    });
  }

  test('heading sizes step down from a 360 px phone to 320 px and again at double zoom', async ({ page }) => {
    await page.goto('/learn/intuition/', { waitUntil: 'domcontentloaded' });
    const sizes = () => page.evaluate(() => ['h1', 'h2', 'h3'].map((h) => parseFloat(getComputedStyle(document.querySelector(h)!).fontSize)));
    expect(await sizes()).toEqual([20, 18, 17]);
    await page.setViewportSize({ width: 320, height: 640 });
    const at320 = await sizes();
    expect(at320[0]).toBeCloseTo(25.6, 1);
    expect(at320[1]).toBeCloseTo(20.8, 1);
    expect(at320[2]).toBeCloseTo(17.92, 1);
    await page.setViewportSize({ width: 360, height: 640 });
    expect(await sizes()).toEqual([29, 22, 18]);
  });
});

test.describe('the pages, between 160 and 320 px and on a phone', () => {
  test.use({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });

  // the pages whose headings hold the longest words of each language
  const LONG = ['/learn/', '/learn/sue-de-coq/', '/learn/alternating-inference-chain/', '/hodoku/', '/nb/sudoku-solver/', '/nb/how-the-best-solve/', '/nb/privacy/', '/nb/hodoku/', '/nb/learn/', '/es/sudoku-solver/', '/es/how-the-best-solve/', '/es/learn/', '/es/learn/locked-candidates-claiming/', '/sudokui-rating/', '/nb/sudokui-rating/', '/es/sudokui-rating/', '/de/sudokui-rating/', '/fr/sudokui-rating/'];

  test('at 200, 240, 280 and 320 px a heading’s long word is whole where it fits a line and breaks at a hyphen where it does not', async ({ page }) => {
    test.setTimeout(120_000);
    const found: string[] = [];
    for (const url of LONG) {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      for (const width of [200, 240, 280, 320]) {
        await page.setViewportSize({ width, height: 640 });
        found.push(...wrong(await look(page, PAGE_HEADINGS), `${url} at ${width}`));
      }
    }
    expect(found).toEqual([]);
  });

  test('from 360 px no word of a heading is split, whatever its length: the soft hyphens are off (h1 from 480 px)', async ({ page }) => {
    const found: string[] = [];
    for (const url of LONG) {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      for (const width of [360, 480, 768]) {
        await page.setViewportSize({ width, height: 640 });
        const seen = await look(page, PAGE_HEADINGS);
        found.push(...wrong(seen, `${url} at ${width}`));
        // below 480 px a page's h1 may still break the one word wider than a phone's line
        found.push(...seen.broken.filter((b) => !(width < 480 && b.startsWith('h1 '))).map((b) => `${url} at ${width}: split, ${b}`));
      }
    }
    expect(found).toEqual([]);
  });
});

/** an Easy puzzle, no door of the advent calendar */
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** a game on the board, in a language, on a day outside the Christmas look's season */
async function game(page: Page, lang: Lang, hash = `#p=${EASY}`) {
  await page.addInitScript((state) => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
  }, { lang, theme: 'light', themePicked: true });
  await page.clock.install({ time: new Date(2026, 9, 6, 12) });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}${hash}`);
  await gameOnBoard(page);
}

/** the dialogs, each opened from the game screen: the menu row's five, then the top bar's help and settings */
const DIALOGS: [name: string, open: (page: Page) => Promise<void>][] = [
  ['New game', (p) => p.locator('.menu-row button').nth(0).click()],
  ['Learn', (p) => p.locator('.menu-row button').nth(1).click()],
  ['Import', (p) => p.locator('.menu-row button').nth(2).click()],
  ['Share', (p) => p.locator('.menu-row button').nth(3).click()],
  ['Restart', (p) => p.locator('.menu-row button').nth(4).click()],
  [
    'the help',
    async (p) => {
      await p.locator('.topbar-right .icon-btn:not(.theme-btn)').nth(1).click();
      await expect(p.locator('.help-part-title').first()).toBeVisible();
    }
  ],
  ['Settings', (p) => p.locator('.topbar-right .icon-btn:not(.theme-btn)').nth(2).click()]
];

for (const width of [160, 180, 200]) {
  test.describe(`the app’s dialogs, at ${width} px`, () => {
    test.use({ viewport: { width, height: 640 }, isMobile: true, hasTouch: true });

    for (const lang of LANGS) {
      test(`${lang}: no title and no heading of a dialog breaks a word but at a hyphen, and only a word wider than its line`, async ({ page }) => {
        test.setTimeout(120_000);
        await game(page, lang);
        const found: string[] = [];
        let headings = 0;
        for (const [name, open] of DIALOGS) {
          await open(page);
          const dialog = page.getByRole('dialog');
          await expect(dialog).toBeVisible();
          const seen = await look(page, APP_HEADINGS);
          found.push(...wrong(seen, name));
          headings += seen.headings;
          // the dialog is named by its title's plain words
          // (French sets off its ? with a no-break space, the same space either way)
          expect((await dialog.getAttribute('aria-label'))!.replace(/\s+/g, ' '), name).toBe((await dialog.locator('.modal-head h3').innerText()).split('­').join('').replace(/\s+/g, ' '));
          await dialog.locator('.modal-head .close-btn').click();
          await expect(dialog).toBeHidden();
        }
        // You, over Settings: its first page, and the two there are before anything is solved (the others are in you.spec.ts)
        await page.locator('.topbar-right .icon-btn:not(.theme-btn)').nth(2).click();
        await page.locator('.pref-index > .pref-you').click();
        const you = page.getByRole('dialog');
        const its = (await you.getAttribute('aria-label'))!;
        for (const to of ['', 'options', 'copy']) {
          if (to) await you.locator(`[data-to=${to}]`).click();
          const seen = await look(page, '.you-dialog h3, .you-dialog h4');
          found.push(...wrong(seen, `You ${to}`));
          headings += seen.headings;
          // the dialog keeps its name, and each page has its own (its title is said as the page's name)
          expect(await you.getAttribute('aria-label')).toBe(its);
          expect(await you.locator('.you-panel').getAttribute('aria-label')).toBe((await you.locator('.modal-head h3').textContent())!.split('­').join(''));
          if (to) await page.keyboard.press('Escape');
        }
        await you.locator('.close-btn').click();
        await page.getByRole('dialog').locator('.close-btn').click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        // the guide, on each of its tabs
        await page.locator('.menu-row button').nth(1).click();
        await page.locator('.hub-tabs [role=tab]').nth(1).click();
        const tabs = page.locator('.learn-tabs [role=tab]');
        await expect(tabs.first()).toBeVisible();
        for (let k = 0; k < (await tabs.count()); k++) {
          await tabs.nth(k).click();
          await expect(tabs.nth(k)).toHaveAttribute('aria-selected', 'true');
          const seen = await look(page, APP_HEADINGS);
          found.push(...wrong(seen, `the guide, tab ${k + 1}`));
          headings += seen.headings;
        }
        expect(found).toEqual([]);
        expect(headings).toBeGreaterThan(40);
      });
    }
  });
}

test.describe('the app’s dialogs on a zoomed phone, drawn', () => {
  test.use({ viewport: ZOOMED, isMobile: true, hasTouch: true });

  /** the lines a heading's boxed word stands on, and the letters about each place it goes to a new line */
  const breaksOf = (page: Page, heading: string) =>
    page.locator(heading).evaluate((h) => {
      const text = h.querySelector('.lw')!.firstChild!;
      const at = (k: number) => {
        const r = document.createRange();
        r.setStart(text, k);
        r.setEnd(text, k + 1);
        // (the letter after a soft hyphen the line broke at has two boxes: the hyphen's, on the line above, and its own)
        return [...r.getClientRects()].filter((b) => b.width > 0).pop();
      };
      const word = text.textContent!;
      const starts: string[] = [];
      let last: DOMRect | undefined;
      for (let k = 0; k < word.length; k++) {
        const box = at(k);
        if (!box) continue;
        if (last && Math.round(box.top) > Math.round(last.top)) starts.push(word.slice(k - 1, k + 1));
        last = box;
      }
      return { lines: starts.length + 1, starts };
    }, undefined);

  test('the help in Norwegian: "grunnleggende", wider than its card, goes to a line of its own and breaks there after a soft hyphen; the button is named by the plain words', async ({ page }) => {
    await game(page, 'nb');
    await page.locator('.topbar-right .icon-btn:not(.theme-btn)').nth(1).click();
    const title = page.getByRole('dialog').locator('.help-part-title').first();
    await expect(title).toBeVisible();
    expect(await title.locator('button').evaluate((b) => b.innerHTML)).toBe('Det <span class="lw">grunn\u00ADleg\u00ADgende</span>');
    await expect(title.locator('button')).toHaveAttribute('aria-label', 'Det grunnleggende');
    await expect(title.getByRole('button', { name: 'Det grunnleggende', exact: true })).toBeVisible();
    const drawn = await breaksOf(page, '.modal .help-part-title >> nth=0');
    expect(drawn.lines).toBe(2);
    // the one new line starts after a soft hyphen, where the browser draws the hyphen
    expect(drawn.starts).toHaveLength(1);
    expect(drawn.starts[0]).toMatch(/^\u00AD/);
    // "Det" above it, the word in its box under it: three lines
    expect(await title.evaluate((h) => Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)))).toBe(3);
  });

  test('Settings in Norwegian keeps the title above Language and Done, with its plain accessible name', async ({ page }) => {
    await game(page, 'nb');
    await page.locator('.topbar-right .icon-btn:not(.theme-btn)').nth(2).click();
    const dialog = page.getByRole('dialog', { name: 'Innstillinger', exact: true });
    await expect(dialog).toBeVisible();
    const title = dialog.locator('.modal-head h3');
    expect(await title.evaluate((h) => h.innerHTML)).toBe('<span class="lw">Inn\u00ADstil\u00ADlin\u00ADger</span>');
    const drawn = await breaksOf(page, '.modal .modal-head h3');
    expect(drawn.lines).toBe(1);
    const edges = await title.evaluate((h) => {
      const head = h.parentElement!;
      const language = head.querySelector('.pref-language select')!.getBoundingClientRect();
      const done = head.querySelector('.pref-done')!.getBoundingClientRect();
      return { bottom: h.getBoundingClientRect().bottom, language: language.toJSON(), done: done.toJSON() };
    });
    expect(edges.bottom).toBeLessThanOrEqual(Math.min(edges.language.top, edges.done.top));
    expect(edges.language.right).toBeLessThanOrEqual(edges.done.left);
    expect(edges.done.top).toBeCloseTo(edges.language.top, 0);
    expect(edges.done.right).toBeLessThanOrEqual(ZOOMED.width);
    expect(Math.min(edges.language.height, edges.done.height)).toBeGreaterThanOrEqual(44);
    const seen = await look(page, APP_HEADINGS);
    expect(wrong(seen, 'Settings')).toEqual([]);
  });

  test('Share in Norwegian and Spanish: the title at the New game menu’s 14 px, its longest word whole', async ({ page }) => {
    for (const [lang, word] of [['nb', 'oppgaven'], ['es', 'Compartir']] as const) {
      await game(page, lang);
      await page.locator('.menu-row button').nth(3).click();
      const title = page.getByRole('dialog').locator('.modal-head h3');
      await expect(title).toContainText(word);
      expect(await title.evaluate((h) => getComputedStyle(h).fontSize)).toBe('14px');
      expect((await look(page, APP_HEADINGS)).cut).toEqual([]);
    }
  });

  test('the help’s parts: the heading and its teaser have the card to themselves beside the chevron, so "HoDoKu" and "Keyboard" stand whole; from 180 px the part’s picture is back', async ({ page }) => {
    await game(page, 'en');
    await page.locator('.topbar-right .icon-btn:not(.theme-btn)').nth(1).click();
    const dialog = page.getByRole('dialog');
    const part = dialog.locator('.help-part').nth(3);
    await expect(part.locator('.help-part-title')).toHaveText('HoDoKu rating');
    const drawn = () =>
      part.evaluate((p) => {
        const box = (sel: string) => p.querySelector(sel)!.getBoundingClientRect();
        const row = p.querySelector('.help-part-row')!;
        const pad = parseFloat(getComputedStyle(row).paddingLeft);
        return { icon: box('.help-part-icon').width, left: box('.help-part-title').left - row.getBoundingClientRect().left - pad, room: box('.help-part-title').width, gap: box('.help-chevron').left - box('.help-part-title').right, teaser: box('.help-part-teaser').left - box('.help-part-title').left };
      });
    const zoomed = await drawn();
    await expect(part.locator('.help-part-icon')).toBeHidden();
    // from the card's padding to 5 px short of the chevron, the teaser under the heading
    expect(zoomed.left).toBeCloseTo(0, 0);
    expect(zoomed.gap).toBeCloseTo(5, 0);
    expect(zoomed.teaser).toBeCloseTo(0, 0);
    expect(zoomed.room).toBeGreaterThanOrEqual(86);
    for (const k of [3, 6]) expect(await dialog.locator('.help-part-title').nth(k).evaluate((h) => Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)))).toBeLessThanOrEqual(k === 3 ? 2 : 1);
    // every row that opens is still a finger tall
    expect(Math.min(...(await dialog.locator('.help-part-row').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height))))).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 180, height: 640 });
    await expect(part.locator('.help-part-icon')).toBeVisible();
    const wider = await drawn();
    expect(wider.icon).toBe(20);
    expect(wider.left).toBeCloseTo(25, 0);
  });
});
