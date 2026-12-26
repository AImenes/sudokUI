/**
 * The Share dialog as it is drawn, in a real browser (src/ui/Dialogs.tsx,
 * ShareDialog; src/ui/ShareImage.tsx; src/ui/send.ts; docs/share.md):
 *
 * - two steps on one page: What, a two-way switch, The puzzle or My
 *   position, with one line for the half chosen; How, three tiles, Link,
 *   Text and Picture; and what belongs to a way stands under its tile and
 *   only there: "Include techniques" with the link, what kind of text it is
 *   with the text, the preview and its ticks with the picture;
 * - each way of sharing under each choice. Where the device has a share
 *   sheet, Share stands first, the one filled button, and Copy link, Copy
 *   text or Save image beside it; where it has none, Copy alone, and for
 *   the picture Copy image and Save image. A link and a picture that go
 *   are counted by kind and way, the sheet's too; text is not, copied or
 *   handed to the sheet; a sheet the player closes counts nothing;
 * - "✓ Copied" is said in the button's own place and moves nothing, and
 *   the switch, the tiles and the dialog's top hold still as the way
 *   changes;
 * - the states kept: a solved board has no position to share; a hint's
 *   dialog opens on My position and Picture, the hint drawn; a daily or a
 *   door solved on this device offers its result line first;
 * - the whole is drawn by the New game menu's hand: one left and one right
 *   edge, its spaces, sizes, radius and edge, targets a finger high,
 *   nothing sideways, no last line of one word, on the phones people hold
 *   and a computer, in English, Norwegian and Spanish, light, dark and
 *   Rosé, and on a phone zoomed in.
 *
 * The mark question the position's text may ask, the picture's marks and
 * its PNG, and the links' addresses are tests/e2e/smoke.spec.ts.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { localDateKey } from '../../src/content/dailies';
import type { Daily } from '../../src/content/dailies';
import { adventNo } from '../../src/content/advent';
import { parsePencilGrid } from '../../src/content/textGrid';

type Lang = 'en' | 'nb' | 'es';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** the published dailies, read as a file: Playwright's loader takes no JSON import without an attribute */
const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));

const L = {
  en: {
    root: '/',
    menu: 'Share',
    title: 'Share this puzzle',
    what: 'What',
    how: 'How',
    puzzle: 'The puzzle',
    position: 'My position',
    fresh: 'A fresh copy, from the start',
    positionLink: 'Anyone with the link sees your entries, marks, colours, excluded candidates and Auto candidates setting.',
    stands: 'As it stands: your entries, marks and colours',
    ways: ['Link', 'Text', 'Picture'],
    needs: 'Include techniques',
    string: 'Puzzle string: 81 characters, a dot for each empty cell',
    grid: 'Position as text: a pencil-mark grid, the text solvers paste on the forums',
    share: 'Share',
    copyLink: 'Copy link',
    copyText: 'Copy text',
    copyImage: 'Copy image',
    saveImage: 'Save image',
    copied: '✓ Copied',
    footer: 'Footer'
  },
  nb: {
    root: '/nb/',
    menu: 'Del',
    title: 'Del denne oppgaven',
    what: 'Hva',
    how: 'Hvordan',
    puzzle: 'Oppgaven',
    position: 'Stillingen min',
    fresh: 'En ny kopi, fra starten',
    stands: 'Slik den står: tallene, notatene og fargene',
    ways: ['Lenke', 'Tekst', 'Bilde'],
    needs: 'Ta med teknikker',
    string: 'Tegnstreng: 81 tegn, med punktum for hver tom rute',
    grid: 'Stillingen som tekst: et rutenett med kandidater, teksten løsere limer inn på forumene',
    share: 'Del',
    copyLink: 'Kopier lenken',
    copyText: 'Kopier teksten',
    copyImage: 'Kopier bildet',
    saveImage: 'Lagre bildet',
    copied: '✓ Kopiert',
    footer: 'Bunntekst'
  },
  es: {
    root: '/es/',
    menu: 'Compartir',
    title: 'Compartir este sudoku',
    what: 'Qué',
    how: 'Cómo',
    puzzle: 'El sudoku',
    position: 'Mi posición',
    fresh: 'Una copia nueva, desde el principio',
    stands: 'Tal como está: números, anotaciones y colores',
    ways: ['Enlace', 'Texto', 'Imagen'],
    needs: 'Incluir técnicas',
    string: 'Sudoku en texto: 81 caracteres, con un punto por cada casilla vacía',
    grid: 'Posición en texto: una cuadrícula de candidatos, el texto que los solucionadores pegan en los foros',
    share: 'Compartir',
    copyLink: 'Copiar enlace',
    copyText: 'Copiar texto',
    copyImage: 'Copiar imagen',
    saveImage: 'Guardar imagen',
    copied: '✓ Copiado',
    footer: 'Pie de imagen'
  }
} as const;

const dialog = (page: Page, lang: Lang = 'en') => page.getByRole('dialog', { name: L[lang].title });
const radio = (page: Page, name: string, lang: Lang = 'en') => dialog(page, lang).getByRole('radio', { name, exact: true });
const button = (page: Page, name: string, lang: Lang = 'en') => dialog(page, lang).getByRole('button', { name, exact: true });
/** the picture the dialog would share, as its SVG */
const pictureOf = async (modal: Locator) => decodeURIComponent((await modal.locator('.share-image-preview').getAttribute('src'))!.replace(/^data:image\/svg\+xml;utf8,/, ''));

type Sheet = 'takes' | 'closes' | 'refuses' | 'links only' | 'none';

/**
 * The device as the dialog meets it: its share sheet (one that takes what
 * it is handed, one the player closes, one that refuses, one that takes no
 * files, or none), its clipboard, both kept where the test can read them,
 * and the welcome seen.
 */
const device = (page: Page, sheet: Sheet, settings?: Record<string, unknown>) =>
  page.addInitScript(
    ({ sheet, settings }) => {
      localStorage.setItem('sudokui-welcomed', '1');
      if (settings && !localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 2 }));
      const w = window as any;
      w.__shared = [];
      w.__copied = [];
      w.__pictures = [];
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (s: string) => (w.__copied.push(s), Promise.resolve()),
          write: (items: ClipboardItem[]) => (w.__pictures.push(items.map((i) => i.types.join(','))), Promise.resolve())
        }
      });
      if (sheet === 'none') {
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
        Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined });
        return;
      }
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: (d: ShareData) => {
          const said: Record<string, unknown> = {};
          if (d.url !== undefined) said.url = d.url;
          if (d.text !== undefined) said.text = d.text;
          if (d.files) said.files = d.files.map((f) => `${f.name} ${f.type} ${f.size > 0 ? 'made' : 'empty'}`);
          w.__shared.push(said);
          if (sheet === 'closes') return Promise.reject(new DOMException('closed', 'AbortError'));
          if (sheet === 'refuses') return Promise.reject(new DOMException('not here', 'NotAllowedError'));
          return Promise.resolve();
        }
      });
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d: ShareData) => sheet !== 'links only' || !d.files });
    },
    { sheet, settings: settings ?? null }
  );
const shared = (page: Page) => page.evaluate(() => (window as any).__shared as { url?: string; text?: string; files?: string[] }[]);
const copied = (page: Page) => page.evaluate(() => (window as any).__copied as string[]);
const pictures = (page: Page) => page.evaluate(() => (window as any).__pictures as string[][]);

/** the lines the app sends to count shares (src/state/telemetry.ts), as "what/via"; every other request to the API is answered with nothing */
async function counting(page: Page) {
  const lines: Record<string, unknown>[] = [];
  await page.route('**/api/**', async (route) => {
    if (new URL(route.request().url()).pathname === '/api/t') lines.push(...JSON.parse(route.request().postData() ?? '[]'));
    await route.fulfill({ status: 204 });
  });
  return {
    shares: () => lines.filter((l) => l.event === 'shared').map((l) => `${l.what}/${l.via}${l.door ? `/${l.door}` : ''}`),
    all: () => JSON.stringify(lines)
  };
}

/** the middle of a cell of the board */
const cellPoint = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};
const press = async (page: Page, cell: number, keys: string[]) => {
  const c = await cellPoint(page, cell);
  await page.mouse.click(c.x, c.y);
  for (const k of keys) await page.keyboard.press(k);
};

/** the page on an Easy game */
async function start(page: Page, lang: Lang = 'en', path = `#p=${EASY}`) {
  await page.goto(`${L[lang].root}${path}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
}
/** a digit entered in r1c1 (4), so the board has a position of its own */
const enter = (page: Page) => press(page, 0, ['Digit4']);
/** corner marks in r1c2 and a colour in r5c5: the picture then has all three of its ticks */
async function markAndColour(page: Page) {
  await press(page, 1, ['Shift+Digit5', 'Shift+Digit7']);
  await press(page, 40, ['KeyV', 'Digit3', 'KeyZ']);
}
async function openShare(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button', { hasText: L[lang].menu }).click();
  await expect(dialog(page, lang)).toBeVisible();
}

/** a word broken across lines, or a last line of one word where the words take more than one line: what the hand forbids */
const lines = (target: Locator) =>
  target.evaluate((el) => {
    const tops: number[] = [];
    let broken = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (getComputedStyle(node.parentElement!).visibility === 'hidden') continue;
      for (const m of (node.textContent ?? '').matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index!);
        range.setEnd(node, m.index! + m[0].length);
        const rows = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
        if (rows.size > 1) broken++;
        tops.push(Math.min(...rows));
      }
    }
    const last = Math.max(...tops);
    const rows = new Set(tops).size;
    return { broken, rows, orphan: rows > 1 && tops.filter((t) => t === last).length === 1 };
  });

test.describe('the two steps', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('What is a two-way switch with one line for the half chosen, How three tiles, and what belongs to a way stands under its tile and only there', async ({ page }) => {
    await device(page, 'none');
    await start(page);
    await enter(page);
    await openShare(page);
    const modal = dialog(page);
    // two groups of radio buttons, each named by its small heading
    const what = modal.getByRole('radiogroup', { name: 'What' });
    const how = modal.getByRole('radiogroup', { name: 'How' });
    await expect(what.getByRole('radio')).toHaveCount(2);
    await expect(how.getByRole('radio')).toHaveCount(3);
    await expect(modal.locator('.share-half-face')).toHaveText(['The puzzle', 'My position']);
    await expect(modal.locator('.share-way .own-tile strong')).toHaveText(['Link', 'Text', 'Picture']);
    // each tile is an icon and a name
    await expect(modal.locator('.share-way .own-tile svg')).toHaveCount(3);
    // it opens on the puzzle and its link
    await expect(radio(page, 'The puzzle')).toBeChecked();
    await expect(radio(page, 'Link')).toBeChecked();
    // one line for the half chosen; the other's is unseen, in the same place
    await expect(modal.getByText(L.en.fresh, { exact: true })).toBeVisible();
    await expect(modal.getByText(L.en.stands, { exact: true })).toBeHidden();
    await radio(page, 'My position').check();
    await expect(modal.getByText(L.en.positionLink, { exact: true })).toBeVisible();
    await expect(modal.getByText(L.en.stands, { exact: true })).toBeHidden();
    await expect(modal.getByText(L.en.fresh, { exact: true })).toBeHidden();
    // the switch is described by its line
    await expect(what).toHaveAccessibleDescription(L.en.positionLink);
    // the arrow keys move a choice, as in any group of radio buttons
    await radio(page, 'My position').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, 'The puzzle')).toBeChecked();
    await radio(page, 'Link').focus();
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Text')).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Picture')).toBeChecked();

    // what stands under each tile, for each half
    const needs = modal.getByRole('checkbox', { name: 'Include techniques' });
    const preview = modal.getByRole('img', { name: 'The picture as it will be shared' });
    const footer = modal.getByRole('checkbox', { name: 'Footer' });
    for (const half of ['The puzzle', 'My position'] as const) {
      await radio(page, half).check();
      await radio(page, 'Link').check();
      await expect(needs).toBeVisible();
      await expect(modal).toContainText('The preview may reveal techniques from HoDoKu’s solution. This can spoil the puzzle for the recipient.');
      await expect(modal.locator('.share-own .new-note')).toHaveCount(0);
      await expect(preview).toHaveCount(0);
      await expect(footer).toHaveCount(0);
      // a computer has no share sheet: Copy link alone, the one filled button
      await expect(modal.locator('.share-acts button')).toHaveText(['Copy link✓ Copied']);
      await expect(button(page, 'Copy link')).not.toHaveClass(/quiet/);

      await radio(page, 'Text').check();
      await expect(what).toHaveAccessibleDescription(half === 'My position' ? L.en.stands : L.en.fresh);
      await expect(needs).toHaveCount(0);
      await expect(modal.locator('.share-own .new-note')).toHaveText([half === 'The puzzle' ? L.en.string : L.en.grid]);
      await expect(preview).toHaveCount(0);
      await expect(modal.locator('.share-acts button')).toHaveText(['Copy text✓ Copied']);

      await radio(page, 'Picture').check();
      await expect(what).toHaveAccessibleDescription(half === 'My position' ? L.en.stands : L.en.fresh);
      await expect(needs).toHaveCount(0);
      await expect(modal.locator('.share-own .new-note')).toHaveCount(0);
      await expect(preview).toBeVisible();
      await expect(footer).toBeVisible();
      // copied or saved, as ever: Copy image the filled one, Save image the quiet one beside it
      await expect(modal.locator('.share-acts button')).toHaveText(['Copy image✓ Copied', 'Save image✓ Saved']);
      await expect(button(page, 'Copy image')).not.toHaveClass(/quiet/);
      await expect(button(page, 'Save image')).toHaveClass(/quiet/);
    }
  });

  test('difficulty stays hidden in the picture and both links, even when naming techniques explicitly', async ({ page }) => {
    const hard = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
    await device(page, 'none', { hideRating: true });
    await start(page, 'en', '#p=' + hard);
    await expect(page.locator('.level-hidden')).toBeVisible();
    await openShare(page);
    await button(page, 'Copy link').click();
    await expect.poll(async () => (await copied(page)).length).toBe(1);
    expect((await copied(page))[0]).toBe(new URL('/p/' + hard + '/', page.url()).href);
    await radio(page, 'My position').check();
    await dialog(page).getByRole('checkbox', { name: /Include techniques/ }).check();
    await button(page, 'Copy link').click();
    await expect.poll(async () => (await copied(page)).length).toBe(2);
    const named = new URL((await copied(page))[1]);
    expect([...named.searchParams.keys()]).toEqual(['t']);
    expect(named.hash).toMatch(/^#s=/);
    await radio(page, 'Picture').check();
    const picture = await pictureOf(dialog(page));
    expect(picture).toContain('sudokui.app');
    expect(picture).not.toMatch(/Hard|Unfair|HoDoKu/);
  });

  test('each way under each choice, on a computer: the link, the text and the picture of the puzzle, then of the position; a link and a picture counted by kind and way, text not', async ({ page }) => {
    const count = await counting(page);
    await device(page, 'none');
    await start(page);
    await enter(page);
    await openShare(page);
    const modal = dialog(page);

    // the puzzle
    await button(page, 'Copy link').click();
    await expect.poll(async () => (await copied(page)).length).toBe(1);
    const link = (await copied(page))[0];
    expect(link).toMatch(/^http:\/\/localhost:\d+\/p\/[0-9.]{81}\?b=easy&s=\d+$/);
    expect(new URL(link).pathname).toBe(`/p/${EASY}`);
    await radio(page, 'Text').check();
    await button(page, 'Copy text').click();
    await expect.poll(async () => (await copied(page))[1]).toBe(EASY);
    await radio(page, 'Picture').check();
    const fresh = await pictureOf(modal);
    expect(fresh.match(/class="giv"/g)?.length).toBe([...EASY].filter((ch) => ch !== '.').length);
    expect(fresh).not.toContain('class="ent"');
    await expect(button(page, 'Copy image')).toBeEnabled();
    await button(page, 'Copy image').click();
    await expect.poll(() => pictures(page)).toEqual([['image/png']]);
    await expect(button(page, '✓ Copied')).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save image').click()]);
    expect(download.suggestedFilename()).toBe('sudokui-board.png');
    await expect.poll(() => count.shares()).toEqual(['puzzle/copy', 'image/copy', 'image/save']);

    // the position: the same three ways, of the board as it stands
    await radio(page, 'My position').check();
    const entered = await pictureOf(modal);
    expect(entered.match(/class="ent"/g)?.length).toBe(1);
    const [again] = await Promise.all([page.waitForEvent('download'), button(page, 'Save image').click()]);
    expect(again.suggestedFilename()).toBe('sudokui-board.png');
    await radio(page, 'Link').check();
    await button(page, 'Copy link').click();
    await expect.poll(async () => (await copied(page)).length).toBe(3);
    expect((await copied(page))[2].startsWith(`${link}#s=`)).toBe(true);
    await radio(page, 'Text').check();
    await button(page, 'Copy text').click();
    await expect.poll(async () => (await copied(page)).length).toBe(4);
    const grid = parsePencilGrid((await copied(page))[3])!;
    // the entry and every given are in it (a cell with one candidate left reads as a digit too)
    expect(grid.values[0]).toBe(4);
    expect([...EASY].every((ch, i) => ch === '.' || grid.values[i] === Number(ch))).toBe(true);
    expect(grid.cands![1]).toBeGreaterThan(0);
    await expect.poll(() => count.shares()).toEqual(['puzzle/copy', 'image/copy', 'image/save', 'image/save', 'position/copy']);
    // text counted nothing, and nothing sent holds the puzzle or a picture
    await page.waitForTimeout(1500);
    expect(count.shares()).toHaveLength(5);
    expect(count.all()).not.toContain(EASY);
    expect(count.all()).not.toMatch(/png|base64|svg/i);
  });

  test('"✓ Copied" is said in the button’s own place and moves nothing; another choice ends it; and the switch, the tiles and the dialog’s top hold still as the way changes', async ({ page }) => {
    await device(page, 'none');
    await start(page);
    await enter(page);
    await markAndColour(page);
    await openShare(page);
    const modal = dialog(page);
    const boxes = async () => ({
      modal: await modal.boundingBox(),
      button: await modal.locator('.share-acts button').first().boundingBox()
    });
    const before = await boxes();
    await button(page, 'Copy link').click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    await expect(button(page, 'Copy link')).toHaveCount(0);
    expect(await boxes()).toEqual(before);
    // the tick goes by itself after a moment
    await expect(button(page, 'Copy link')).toBeVisible({ timeout: 4000 });
    expect(await boxes()).toEqual(before);
    // and at once when another choice is made
    await button(page, 'Copy link').click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    await radio(page, 'My position').check();
    await expect(button(page, 'Copy link')).toBeVisible();
    await expect(button(page, '✓ Copied')).toHaveCount(0);

    // what holds still as the half and the way change: the dialog's top, the switch and the tiles
    const still = () =>
      modal.evaluate((m) => {
        const top = (sel: string) => Math.round(m.querySelector(sel)!.getBoundingClientRect().top * 10) / 10;
        return { dialog: Math.round(m.getBoundingClientRect().top * 10) / 10, what: top('.share-what'), line: top('.share-line'), ways: top('.share-ways') };
      });
    const acts = () => modal.locator('.share-acts').evaluate((a) => Math.round(a.getBoundingClientRect().top * 10) / 10);
    await radio(page, 'The puzzle').check();
    const first = await still();
    for (const half of ['The puzzle', 'My position'] as const) {
      for (const way of L.en.ways) {
        await radio(page, half).check();
        await radio(page, way).check();
        expect(await still(), `${half}, ${way}`).toEqual(first);
      }
    }
    // the line's place is one height, so the half chosen moves nothing under it either: the buttons stay where they are
    await radio(page, 'Link').check();
    await radio(page, 'The puzzle').check();
    const linkActs = await acts();
    await radio(page, 'My position').check();
    expect(await acts()).toBe(linkActs);
    // nor does the footer's tick move what stands under the picture, though the picture is lower without its footer
    await radio(page, 'Picture').check();
    const pictureActs = await acts();
    const withFooter = (await modal.locator('.share-image-preview').boundingBox())!.height;
    await modal.getByRole('checkbox', { name: 'Footer' }).uncheck();
    await expect.poll(async () => (await modal.locator('.share-image-preview').boundingBox())!.height).toBeLessThan(withFooter);
    expect(await acts()).toBe(pictureActs);
    await modal.getByRole('checkbox', { name: 'Footer' }).check();
  });
});

test.describe('on a phone with a share sheet', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true });

  test('Share stands first under every way, the one filled button, with Copy or Save beside it: a link goes to the sheet as a link, text as text, the picture as a file; the link and the picture are counted as the sheet’s, text is not', async ({ page }) => {
    const count = await counting(page);
    await device(page, 'takes');
    await start(page);
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await enter(page);
    await openShare(page);
    const modal = dialog(page);
    const share = button(page, 'Share');

    // the puzzle's link
    await expect(modal.locator('.share-acts button')).toHaveText(['Share✓ Copied', 'Copy link✓ Copied']);
    await expect(share).not.toHaveClass(/quiet/);
    await expect(button(page, 'Copy link')).toHaveClass(/quiet/);
    await share.click();
    await expect.poll(async () => (await shared(page)).length).toBe(1);
    const link = (await shared(page))[0].url!;
    expect(await shared(page)).toEqual([{ url: link }]);
    expect(link).toContain(`/p/${EASY}`);
    expect(link).not.toContain('#s=');
    // the sheet was the answer: nothing copied, no tick
    expect(await copied(page)).toEqual([]);
    await expect(button(page, '✓ Copied')).toHaveCount(0);
    // Copy link beside it copies the same link, and says so
    await button(page, 'Copy link').click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    expect(await copied(page)).toEqual([link]);
    // the puzzle's text, to the sheet as text, and to the clipboard
    await radio(page, 'Text').check();
    await expect(modal.locator('.share-acts button')).toHaveText(['Share✓ Copied', 'Copy text✓ Copied']);
    await share.click();
    await expect.poll(async () => (await shared(page)).length).toBe(2);
    expect((await shared(page))[1]).toEqual({ text: EASY });
    await button(page, 'Copy text').click();
    await expect.poll(async () => (await copied(page))[1]).toBe(EASY);
    // the puzzle's picture, to the sheet as a file made on the device, and saved beside it
    await radio(page, 'Picture').check();
    await expect(modal.locator('.share-acts button')).toHaveText(['Share✓ Saved', 'Save image✓ Saved']);
    await expect(share).not.toHaveClass(/quiet/);
    await expect(button(page, 'Save image')).toHaveClass(/quiet/);
    await expect(share).toBeEnabled();
    await share.click();
    await expect.poll(async () => (await shared(page)).length).toBe(3);
    expect((await shared(page))[2]).toEqual({ files: ['sudokui-board.png image/png made'] });
    const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save image').click()]);
    expect(download.suggestedFilename()).toBe('sudokui-board.png');
    await expect(button(page, '✓ Saved')).toBeVisible();
    await expect.poll(() => count.shares()).toEqual(['puzzle/sheet', 'puzzle/copy', 'image/sheet', 'image/save']);

    // the position: its link, its text and its picture go the same ways
    await radio(page, 'My position').check();
    await expect(share).toBeEnabled();
    await share.click();
    await expect.poll(async () => (await shared(page)).length).toBe(4);
    expect((await shared(page))[3]).toEqual({ files: ['sudokui-board.png image/png made'] });
    await radio(page, 'Link').check();
    await share.click();
    await expect.poll(async () => (await shared(page)).length).toBe(5);
    expect((await shared(page))[4].url!.startsWith(`${link}#s=`)).toBe(true);
    await radio(page, 'Text').check();
    await share.click();
    await expect.poll(async () => (await shared(page)).length).toBe(6);
    expect(parsePencilGrid((await shared(page))[5].text!)!.values[0]).toBe(4);
    await expect.poll(() => count.shares()).toEqual(['puzzle/sheet', 'puzzle/copy', 'image/sheet', 'image/save', 'image/sheet', 'position/sheet']);
    // text counted nothing, through the sheet or copied; and nothing sent says what was shared
    await page.waitForTimeout(1500);
    expect(count.shares()).toHaveLength(6);
    expect(count.all()).not.toContain(EASY);
    expect(count.all()).not.toMatch(/png|base64|svg|#s=/i);
  });

  test('a sheet the player closes is the answer: nothing is copied behind their back, nothing counted, no tick', async ({ page }) => {
    const count = await counting(page);
    await device(page, 'closes');
    await start(page);
    await openShare(page);
    for (const way of L.en.ways) {
      await radio(page, way).check();
      await expect(button(page, 'Share')).toBeEnabled();
      await button(page, 'Share').click();
    }
    await expect.poll(async () => (await shared(page)).length).toBe(3);
    await page.waitForTimeout(1500);
    expect(await copied(page)).toEqual([]);
    expect(await pictures(page)).toEqual([]);
    expect(count.shares()).toEqual([]);
    await expect(button(page, '✓ Copied')).toHaveCount(0);
    await expect(button(page, '✓ Saved')).toHaveCount(0);
  });

  test('a sheet that refuses falls back on the clipboard: Share says Copied, and the link counts as copied', async ({ page }) => {
    const count = await counting(page);
    await device(page, 'refuses');
    await start(page);
    await openShare(page);
    const box = await button(page, 'Share').boundingBox();
    await button(page, 'Share').click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    // in Share's own place, and no wider or higher for it
    expect(await button(page, '✓ Copied').boundingBox()).toEqual(box);
    await expect(button(page, 'Copy link')).toBeVisible();
    expect(await copied(page)).toHaveLength(1);
    expect((await copied(page))[0]).toContain(`/p/${EASY}`);
    await expect.poll(() => count.shares()).toEqual(['puzzle/copy']);
  });
});

test.describe('on a phone whose share sheet takes no files', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('Share stands with the link and the text; the picture is copied or saved, as on a computer', async ({ page }) => {
    await device(page, 'links only');
    await start(page);
    await openShare(page);
    const modal = dialog(page);
    await expect(modal.locator('.share-acts button')).toHaveText(['Share✓ Copied', 'Copy link✓ Copied']);
    await radio(page, 'Text').check();
    await expect(modal.locator('.share-acts button')).toHaveText(['Share✓ Copied', 'Copy text✓ Copied']);
    await radio(page, 'Picture').check();
    await expect(modal.locator('.share-acts button')).toHaveText(['Copy image✓ Copied', 'Save image✓ Saved']);
    await expect(button(page, 'Copy image')).toBeEnabled();
    await button(page, 'Copy image').click();
    await expect.poll(() => pictures(page)).toEqual([['image/png']]);
    expect(await shared(page)).toEqual([]);
  });
});

test.describe('on a phone without a share sheet', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('there is no Share: Copy link and Copy text alone, each the one filled button from edge to edge, and the picture’s Copy image and Save image', async ({ page }) => {
    const count = await counting(page);
    await device(page, 'none');
    await start(page);
    await openShare(page);
    const modal = dialog(page);
    await expect(button(page, 'Share')).toHaveCount(0);
    await expect(modal.locator('.share-acts button')).toHaveText(['Copy link✓ Copied']);
    await expect(button(page, 'Copy link')).not.toHaveClass(/quiet/);
    const tiles = (await modal.locator('.share-ways').boundingBox())!;
    const only = (await button(page, 'Copy link').boundingBox())!;
    expect([only.x, only.width]).toEqual([tiles.x, tiles.width]);
    await button(page, 'Copy link').click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    expect((await copied(page))[0]).toContain(`/p/${EASY}`);
    await radio(page, 'Text').check();
    await expect(modal.locator('.share-acts button')).toHaveText(['Copy text✓ Copied']);
    await button(page, 'Copy text').click();
    await expect.poll(async () => (await copied(page))[1]).toBe(EASY);
    await radio(page, 'Picture').check();
    await expect(modal.locator('.share-acts button')).toHaveText(['Copy image✓ Copied', 'Save image✓ Saved']);
    await expect.poll(() => count.shares()).toEqual(['puzzle/copy']);
  });
});

test.describe('the states kept', () => {
  test.use({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });

  test('a solved board has no position to share: My position is there and cannot be chosen, the line says why, and every way shares the puzzle from its start', async ({ page }) => {
    await device(page, 'none');
    await start(page);
    const solution = gridToString(solve(parseGrid(EASY)!)!);
    const empties = [...EASY].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);
    for (const cell of empties) await press(page, cell, [`Digit${solution[cell]}`]);
    await page.getByRole('dialog', { name: 'Puzzle solved' }).getByRole('button', { name: 'Admire the grid' }).click();
    await openShare(page);
    const modal = dialog(page);
    await expect(radio(page, 'The puzzle')).toBeChecked();
    await expect(radio(page, 'My position')).toBeDisabled();
    await expect(modal.locator('.share-half-face')).toHaveText(['The puzzle', 'My position']);
    await expect(modal.locator('.share-line')).toHaveText('A fresh copy, from the start. A solved board has no position to share: it would give the solution away');
    // a press on the half that cannot be chosen chooses nothing
    await modal.locator('.share-half-face').nth(1).click({ force: true });
    await expect(radio(page, 'The puzzle')).toBeChecked();
    // the link is the puzzle's, the text its string, the picture its givens alone
    await button(page, 'Copy link').click();
    await expect.poll(async () => (await copied(page)).length).toBe(1);
    expect((await copied(page))[0]).toMatch(/\/p\/[0-9.]{81}\?b=easy&s=\d+$/);
    await radio(page, 'Text').check();
    await expect(modal.locator('.share-own .new-note')).toHaveText([L.en.string]);
    await button(page, 'Copy text').click();
    await expect.poll(async () => (await copied(page))[1]).toBe(EASY);
    await radio(page, 'Picture').check();
    const picture = await pictureOf(modal);
    expect(picture.match(/class="giv"/g)?.length).toBe([...EASY].filter((ch) => ch !== '.').length);
    expect(picture).not.toContain('class="ent"');
  });

  test('a hint’s dialog opens on My position and Picture, the hint drawn and what it leaves out said; the puzzle from its start has no hint on it; and the link and the text are there as ever', async ({ page }) => {
    await device(page, 'none');
    await start(page);
    await enter(page);
    await page.keyboard.press('KeyH');
    await page.getByRole('button', { name: 'Use Hint' }).click();
    await page.getByRole('button', { name: 'Show me' }).click();
    await page.getByRole('button', { name: 'Share this hint' }).click();
    const modal = page.getByRole('dialog', { name: 'Share this hint' });
    const pick = (name: string) => modal.getByRole('radio', { name, exact: true });
    const note = 'A picture of your board with the hint drawn as you see it, without the step numbers on its arrows or the name of the technique.';
    await expect(pick('My position')).toBeChecked();
    await expect(pick('Picture')).toBeChecked();
    await expect(modal.locator('.share-own .new-note')).toHaveText([note]);
    expect(await pictureOf(modal)).toMatch(/class="(mk|rm)"/);
    const [hinted] = await Promise.all([page.waitForEvent('download'), modal.getByRole('button', { name: 'Save image', exact: true }).click()]);
    expect(hinted.suggestedFilename()).toBe('sudokui-hint.png');
    // the puzzle from its start: no hint on it, its line gone, and the file named for the board
    await pick('The puzzle').check();
    await expect(modal.locator('.share-own .new-note')).toHaveCount(0);
    const fresh = await pictureOf(modal);
    expect(fresh).not.toMatch(/class="(mk|rm)"/);
    expect(fresh).not.toContain('class="ent"');
    const [plain] = await Promise.all([page.waitForEvent('download'), modal.getByRole('button', { name: /^(Save image|✓ Saved)$/ }).click()]);
    expect(plain.suggestedFilename()).toBe('sudokui-board.png');
    // the hint's line stands with its picture only
    await pick('My position').check();
    await expect(modal.locator('.share-own .new-note')).toHaveText([note]);
    await pick('Link').check();
    await expect(modal.locator('.share-own .new-note')).toHaveCount(0);
    await modal.getByRole('button', { name: 'Copy link', exact: true }).click();
    await expect.poll(async () => (await copied(page)).length).toBe(1);
    expect((await copied(page))[0]).toContain('#s=');
    await pick('Text').check();
    await expect(modal.locator('.share-own .new-note')).toHaveText([L.en.grid]);
  });

  /** today's daily solved on this device in 6:52, unassisted, as the app keeps it (src/state/dailyStats.ts) */
  const today = localDateKey();
  const daily = dailies.find((d) => d.date === today)!;
  const no = dailies.indexOf(daily) + 1;
  const played = (page: Page, kept: Record<string, unknown>) =>
    page.addInitScript((kept) => {
      if (!localStorage.getItem('sudokui-daily-v1')) localStorage.setItem('sudokui-daily-v1', JSON.stringify({ state: { tokens: {}, submitted: {}, pending: {}, stats: {}, played: kept }, version: 1 }));
    }, kept);

  test('a daily solved on this device offers its result line first, in one tile: pressed, the line is copied, said in the tile’s own place, and counted as the daily’s', async ({ page }) => {
    expect(daily, `a published daily for ${today}`).toBeTruthy();
    const count = await counting(page);
    await device(page, 'none');
    await played(page, { [no]: { date: today, level: daily.level, score: daily.score, seconds: 412, assisted: false } });
    await start(page);
    await openShare(page);
    const modal = dialog(page);
    const tile = button(page, `Your result in Daily #${no}`);
    await expect(tile).toBeVisible();
    // first of all, over both steps, from edge to edge
    expect(await modal.evaluate((m) => m.querySelector('.modal-head')!.nextElementSibling!.className)).toBe('own-tile share-result');
    const box = (await tile.boundingBox())!;
    const tiles = (await modal.locator('.share-ways').boundingBox())!;
    expect([box.x, box.width]).toEqual([tiles.x, tiles.width]);
    await tile.click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    expect(await button(page, '✓ Copied').boundingBox()).toEqual(box);
    const line = (await copied(page))[0];
    expect(line.startsWith(`sudokUI Daily #${no} · ${daily.level} (HoDoKu ${daily.score}) · 6:52 · unassisted · `)).toBe(true);
    expect(line.endsWith(`https://sudokui.app/daily/${today}?vs=412`)).toBe(true);
    await expect.poll(() => count.shares()).toEqual(['daily/copy']);
    // the two steps are there under it, as ever
    await expect(radio(page, 'The puzzle')).toBeChecked();
    await expect(button(page, 'Copy link')).toBeVisible();
  });

  test('a board with no result on this device has no such tile', async ({ page }) => {
    await device(page, 'none');
    await start(page);
    await openShare(page);
    await expect(dialog(page).locator('.share-result')).toHaveCount(0);
    expect(await dialog(page).evaluate((m) => m.querySelector('.modal-head')!.nextElementSibling!.className)).toBe('new-section');
  });

  test('a door of the advent calendar solved on this device offers its own line, counted as the door’s, with its door', async ({ page }) => {
    const count = await counting(page);
    await device(page, 'none');
    await played(page, { [adventNo(2026, 1)]: { date: '2026-12-01', level: 'Easy', score: 300, seconds: 412, assisted: false } });
    await page.clock.install({ time: new Date('2026-12-10T12:00:00') });
    await page.goto('/advent/2026/1');
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
    await openShare(page);
    const tile = button(page, 'Your result in door 1');
    await expect(tile).toBeVisible();
    await tile.click();
    await expect(button(page, '✓ Copied')).toBeVisible();
    expect((await copied(page))[0]).toContain('https://sudokui.app/advent/2026/1');
    await expect.poll(() => count.shares()).toEqual(['door/copy/1']);
  });
});

test.describe('a result on a phone with a share sheet', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('goes to the sheet as a line of text with its link inside, and is counted as the sheet’s', async ({ page }) => {
    const today = localDateKey();
    const daily = dailies.find((d) => d.date === today)!;
    const no = dailies.indexOf(daily) + 1;
    const count = await counting(page);
    await device(page, 'takes');
    await page.addInitScript(
      (kept) => {
        if (!localStorage.getItem('sudokui-daily-v1')) localStorage.setItem('sudokui-daily-v1', JSON.stringify({ state: { tokens: {}, submitted: {}, pending: {}, stats: {}, played: kept }, version: 1 }));
      },
      { [no]: { date: today, level: daily.level, score: daily.score, seconds: 412, assisted: false } }
    );
    await start(page);
    await openShare(page);
    await button(page, `Your result in Daily #${no}`).click();
    await expect.poll(async () => (await shared(page)).length).toBe(1);
    expect((await shared(page))[0].text).toContain(`sudokUI Daily #${no} · `);
    expect((await shared(page))[0].text).toContain(`https://sudokui.app/daily/${today}?vs=412`);
    expect(await copied(page)).toEqual([]);
    await expect(button(page, '✓ Copied')).toHaveCount(0);
    await expect.poll(() => count.shares()).toEqual(['daily/sheet']);
  });
});

// The hand (docs/new-game.md, "One hand"; docs/share.md): on the phones
// people hold and on a computer, in every language
const SCREENS = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 360, height: 800 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 393, height: 852 },
  { width: 412, height: 915 },
  { width: 430, height: 932 },
  { width: 1280, height: 800 }
];

/** how the dialog is drawn: its edges, its spaces, its sizes and its boxes, for the way chosen */
const measure = (modal: Locator) =>
  modal.evaluate((m) => {
    const q = (sel: string) => m.querySelector(sel) as HTMLElement | null;
    const r = (sel: string) => q(sel)!.getBoundingClientRect();
    const all = (sel: string) => [...m.querySelectorAll(sel)].map((el) => el.getBoundingClientRect());
    const round = (n: number) => Math.round(n * 10) / 10;
    const d = m.getBoundingClientRect();
    const heads = all('.new-heading');
    const what = r('.share-what');
    const line = r('.share-line');
    const ways = r('.share-ways');
    const acts = r('.share-acts');
    const parts = [heads[0], what, line, heads[1], ways, acts];
    const tiles = all('.share-way');
    const halves = all('.share-half-face');
    const buttons = all('.share-acts button');
    // what belongs to the way chosen, where it has something: the tick's words, the text's line, or the picture
    const own = q('.share-needs .setting-text') ?? q('.share-own .new-foot .new-note') ?? q('.share-image');
    const ownBox = q('.share-needs') ?? q('.share-own .new-foot') ?? q('.share-image');
    const sizes = new Set<number>();
    const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement!;
      if (!(node.textContent ?? '').trim() || el.closest('.modal-head, svg') || !el.getClientRects().length) continue;
      sizes.add(parseFloat(getComputedStyle(el).fontSize));
    }
    const boxed = [...m.querySelectorAll('.share-what, .share-half-face, .share-way .own-tile, .share-acts button')];
    const sameRow = buttons.length > 1 && Math.abs(buttons[0].top - buttons[1].top) < 1;
    /** the lines a half's name takes: one, or two where a narrow phone's wide typeface has no room for both words */
    const nameLines = Math.max(
      ...[...m.querySelectorAll('.share-half-face')].map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
      })
    );
    return {
      lefts: parts.map((p) => round(p.left - what.left)),
      rights: parts.map((p) => round(what.right - p.right)),
      /** from the dialog's own edge to its contents, each side */
      margins: [round(what.left - d.left), round(d.right - what.right)],
      spaces: {
        heading: [round(heads[0].height), round(heads[1].height)],
        underHeading: [round(what.top - heads[0].bottom), round(ways.top - heads[1].bottom)],
        switch: round(what.height),
        switchToLine: round(line.top - what.bottom),
        parts: round(heads[1].top - line.bottom),
        tilesToOwn: own ? round(own.getBoundingClientRect().top - ways.bottom) : null,
        toButtons: round(acts.top - (ownBox ? ownBox.getBoundingClientRect().bottom : ways.bottom))
      },
      /** the halves and the tiles on an even grid from edge to edge */
      halves: { widths: new Set(halves.map((h) => round(h.width))).size, rows: new Set(halves.map((h) => round(h.top))).size, left: round(halves[0].left - what.left), right: round(what.right - halves[1].right), heights: new Set(halves.map((h) => round(h.height))).size },
      nameLines,
      tiles: {
        widths: new Set(tiles.map((t) => round(t.width))).size,
        rows: new Set(tiles.map((t) => round(t.top))).size,
        gaps: [round(tiles[1].left - tiles[0].right), round(tiles[2].left - tiles[1].right)],
        left: round(tiles[0].left - what.left),
        right: round(what.right - tiles[2].right),
        heights: [...new Set(tiles.map((t) => round(t.height)))]
      },
      /** the buttons: from edge to edge, 8 px apart, side by side or one under the other */
      buttons: {
        left: round(buttons[0].left - what.left),
        right: round(what.right - buttons[buttons.length - 1].right),
        gap: buttons.length > 1 ? (sameRow ? round(buttons[1].left - buttons[0].right) : round(buttons[1].top - buttons[0].bottom)) : null,
        filledWider: !sameRow || buttons[0].width >= buttons[1].width * 0.6,
        height: Math.min(...buttons.map((b) => b.height)),
        highest: Math.max(...buttons.map((b) => b.height))
      },
      ticks: all('.tick-row').map((t) => round(t.height)),
      frame: q('.share-image-frame') ? [round(r('.share-image-frame').width), round(r('.share-image-frame').height)] : null,
      sizes: [...sizes].sort((a, b) => a - b),
      looks: [...new Set(boxed.map((el) => `${getComputedStyle(el).borderRadius} ${getComputedStyle(el).borderTopWidth} ${getComputedStyle(el).borderTopStyle}`))],
      sideways: document.documentElement.scrollWidth > window.innerWidth || m.scrollWidth > m.clientWidth,
      inside: d.left >= 0 && d.right <= window.innerWidth && d.top >= 0 && d.bottom <= window.innerHeight,
      scrolls: m.scrollHeight > m.clientHeight,
      top: round(d.top)
    };
  });

for (const { width, height } of SCREENS) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`drawn by the menu’s hand, ${width}x${height}, in ${lang}`, () => {
      const phone = width < 1000;
      test.use(phone ? { viewport: { width, height }, hasTouch: true, isMobile: true } : { viewport: { width, height } });

      test('one left and one right edge, the hand’s spaces, sizes, radius and edge, the halves and the tiles on an even grid, targets a finger high, words whole and no last line of one, nothing sideways, under every way', async ({ page }) => {
        // a phone with a share sheet, so each way has its two buttons; a computer has none
        await device(page, phone ? 'takes' : 'none');
        await start(page, lang);
        await enter(page);
        await markAndColour(page);
        await openShare(page, lang);
        const modal = dialog(page, lang);
        const t = L[lang];
        await expect(modal.locator('.new-heading')).toHaveText([t.what, t.how]);
        await expect(modal.locator('.share-half-face')).toHaveText([t.puzzle, t.position]);
        await expect(modal.locator('.share-way .own-tile strong')).toHaveText([...t.ways]);
        const frame = width >= 600 ? 200 : width < 360 ? 112 : 144;
        let top: number | null = null;
        for (const half of [t.puzzle, t.position]) {
          await radio(page, half, lang).check();
          for (const [i, way] of t.ways.entries()) {
            await radio(page, way, lang).check();
            const said = `${half}, ${way}`;
            if (i === 2) await expect(button(page, phone ? t.share : t.copyImage, lang)).toBeEnabled();
            const m = await measure(modal);
            // everything starts at one left edge and ends at one right edge, the dialog's two margins alike
            expect(m.lefts, `${said}: one left edge`).toEqual([0, 0, 0, 0, 0, 0]);
            expect(m.rights, `${said}: one right edge`).toEqual([0, 0, 0, 0, 0, 0]);
            expect(m.margins[0], said).toBe(m.margins[1]);
            // the hand's spaces: a heading's row of 32 and 8 under it, the switch as high as a tile (and no higher than its names need, where one takes two lines), 8 to its line, 24 between the two parts
            expect(m.spaces.heading, said).toEqual([32, 32]);
            expect(m.spaces.underHeading, said).toEqual([8, 8]);
            expect(m.nameLines, said).toBeLessThanOrEqual(2);
            expect(m.spaces.switch, said).toBe(m.nameLines === 1 ? 48 : 50);
            expect(m.spaces.switchToLine, said).toBe(8);
            expect(m.spaces.parts, said).toBe(24);
            // under the tiles: the tick's words 12 under them (its row begins at the tiles), the text's line and the picture 8; and the buttons 12 under that
            expect(m.spaces.tilesToOwn, said).toBe(i === 0 ? 12 : 8);
            expect(m.spaces.toButtons, said).toBe(12);
            // the halves and the tiles: equal, in one row, from edge to edge, the tiles 8 apart
            expect(m.halves, said).toEqual({ widths: 1, rows: 1, left: 0, right: 0, heights: 1 });
            expect({ ...m.tiles, heights: m.tiles.heights.length }, said).toEqual({ widths: 1, rows: 1, gaps: [8, 8], left: 0, right: 0, heights: 1 });
            expect(m.tiles.heights[0], said).toBeGreaterThanOrEqual(48);
            // the buttons from edge to edge, 8 apart where there are two, the filled one never the small one of a row
            expect([m.buttons.left, m.buttons.right], said).toEqual([0, 0]);
            if (m.buttons.gap !== null) expect(m.buttons.gap, said).toBe(8);
            expect(m.buttons.filledWider, said).toBe(true);
            expect(m.buttons.height, said).toBeGreaterThanOrEqual(44);
            // and a finger high and no higher: a button's name never breaks (two that do not fit side by side stand one under the other)
            expect(m.buttons.highest, said).toBe(44);
            await expect(modal.locator('.share-acts button').first(), said).not.toHaveClass(/quiet/);
            // the hand's three sizes, one radius and one edge
            for (const size of m.sizes) expect([11, 13, 15], `${said}: a text of ${size} px`).toContain(size);
            expect(m.looks, said).toEqual(['12px 1px solid']);
            // a tick is a row a finger high
            for (const tick of m.ticks) expect(tick, said).toBeGreaterThanOrEqual(44);
            // the picture's frame holds its room whatever the footer's tick says
            if (i === 2) expect(m.frame, said).toEqual([frame, Math.round(((frame * 610) / 570) * 10) / 10]);
            expect(m.sideways, said).toBe(false);
            expect(m.inside, said).toBe(true);
            // the dialog's top holds still as the way changes
            top ??= m.top;
            expect(m.top, said).toBe(top);
            // on a phone 800 px high and more, and on a computer, the whole dialog shows under every way; under Link, the way it opens on, on every phone from 360 px
            if (height >= 800 || (i === 0 && width >= 360)) expect(m.scrolls, said).toBe(false);
          }
        }
        // the picture of the position has its three ticks
        await expect(modal.getByRole('checkbox')).toHaveCount(3);
        // a finger's room: the way out, on a phone
        if (phone) {
          const close = (await modal.locator('.close-btn').boundingBox())!;
          expect(Math.min(close.width, close.height)).toBeGreaterThanOrEqual(44);
        }
        // words whole, under every way: a half's on two lines at most, a button's and a tile's on one
        for (const way of t.ways) {
          await radio(page, way, lang).check();
          for (const part of await modal.locator('.share-half-face, .setting-text span').all()) {
            const l = await lines(part);
            const said = `"${await part.textContent()}"`;
            expect(l.broken, `${said}: words whole`).toBe(0);
            expect(l.rows, `${said}: two lines at most`).toBeLessThanOrEqual(2);
          }
          for (const part of await modal.locator('.share-acts button').all()) {
            const l = await lines(part);
            expect([l.broken, l.rows], `"${await part.textContent()}": on one line, its name and what it says of the press`).toEqual([0, 1]);
          }
          for (const part of await modal.locator('.share-way .own-tile strong').all()) {
            const l = await lines(part);
            expect([l.broken, l.rows], `"${await part.textContent()}": one whole word`).toEqual([0, 1]);
            // and inside its tile
            const inside = await part.evaluate((el) => {
              const tile = el.closest('.own-tile')!.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el);
              const words = range.getBoundingClientRect();
              return words.left >= tile.left && words.right <= tile.right;
            });
            expect(inside, `"${await part.textContent()}": inside its tile`).toBe(true);
          }
          // where words run on, no last line of one word: the half's line, the tick's line, the text's line
          for (const part of await modal.locator('.share-line, .share-needs small, .share-own .new-note').all()) {
            const l = await lines(part);
            const said = `"${await part.textContent()}"`;
            expect(l.broken, `${said}: words whole`).toBe(0);
            expect(l.orphan, `${said}: no last line of one word`).toBe(false);
          }
        }
      });
    });
  }
}

// The buttons of a way, on the narrow and the short phones, with a share
// sheet and without one: a name never breaks, so a button is a finger high
// and no higher ("Copiar imagen" took two lines beside "Guardar imagen" on
// a 360 px phone without a sheet, and Share's unseen "✓ Guardada" two on a
// 340 px one). Two that fit stand side by side, Copy image and Save image
// in equal halves; two that do not, one under the other. And a short
// phone shows them without a scroll: under Link and Text on every phone
// here, under Picture from 360 px (on a 320x568 one the picture of a
// position, with its three ticks, is higher than its window in English
// and Spanish).
for (const { width, height } of [
  { width: 320, height: 568 },
  { width: 340, height: 600 },
  { width: 360, height: 560 },
  { width: 375, height: 548 }
]) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    for (const sheet of ['takes', 'none'] as const) {
      test.describe(`the buttons on a ${width}x${height} phone ${sheet === 'takes' ? 'with a share sheet' : 'without a share sheet'}, in ${lang}`, () => {
        test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

        test('each name on one line in a button a finger high, side by side or one under the other, from edge to edge; and in view without a scroll', async ({ page }) => {
          await device(page, sheet);
          await start(page, lang);
          await enter(page);
          await markAndColour(page);
          await openShare(page, lang);
          const modal = dialog(page, lang);
          const t = L[lang];
          const acts = () =>
            modal.evaluate((m) => {
              const area = m.querySelector('.share-what')!.getBoundingClientRect();
              const d = m.getBoundingClientRect();
              const foot = Math.min(d.top + m.clientTop + m.clientHeight, window.innerHeight);
              const round = (n: number) => Math.round(n * 10) / 10;
              const buttons = [...m.querySelectorAll('.share-acts button')].map((b) => {
                const r = b.getBoundingClientRect();
                // each of its two sayings (the name, and what it says of the press, unseen): the lines it takes, and whether it lies inside the button's edge
                const says = [...b.querySelectorAll('.share-said > span')].map((el) => {
                  const range = document.createRange();
                  range.selectNodeContents(el);
                  const rects = [...range.getClientRects()].filter((q) => q.width > 0);
                  return { lines: new Set(rects.map((q) => Math.round(q.top))).size, inside: rects.every((q) => q.left >= r.left + 4 && q.right <= r.right - 4) };
                });
                return { left: round(r.left - area.left), right: round(area.right - r.right), top: round(r.top), width: round(r.width), height: round(r.height), lines: Math.max(...says.map((x) => x.lines)), inside: says.every((x) => x.inside), cut: Math.max(0, Math.round(r.bottom - foot)) };
              });
              // the picture's part, its frame and its ticks: how high it stands
              const picture = m.querySelector('.share-image')?.getBoundingClientRect().height ?? 0;
              return { buttons, scrolled: m.scrollTop, picture: Math.round(picture) };
            });
          for (const half of [t.puzzle, t.position]) {
            await radio(page, half, lang).check();
            for (const [i, way] of t.ways.entries()) {
              await radio(page, way, lang).check();
              const said = `${half}, ${way}`;
              if (i === 2) await expect(button(page, sheet === 'takes' ? t.share : t.copyImage, lang)).toBeEnabled();
              const { buttons, scrolled, picture } = await acts();
              expect(buttons.length, said).toBe(sheet === 'takes' || i === 2 ? 2 : 1);
              for (const b of buttons) {
                expect(b.lines, `${said}: a name on one line`).toBe(1);
                expect(b.inside, `${said}: its words inside its edge`).toBe(true);
                expect(b.height, `${said}: a finger high and no higher`).toBe(44);
              }
              const [first, second] = buttons;
              expect(first.left, said).toBe(0);
              expect(buttons[buttons.length - 1].right, said).toBe(0);
              if (second) {
                if (second.top === first.top) {
                  // side by side: 8 apart; Copy image and Save image, of equal standing, in equal halves
                  expect(Math.round((first.right - second.width) * 10) / 10, said).toBe(8);
                  if (sheet === 'none') expect(Math.abs(first.width - second.width), `${said}: equal halves`).toBeLessThanOrEqual(0.5);
                } else {
                  // one under the other: each from edge to edge, 8 apart
                  expect([first.right, second.left, Math.round((second.top - first.top - first.height) * 10) / 10], said).toEqual([0, 0, 8]);
                }
                // the short names of English and Norwegian stand side by side from 360 px, in a wide typeface too
                if (lang !== 'es' && width >= 360) expect(second.top, said).toBe(first.top);
              }
              // in view as the way is chosen, nothing scrolled: under Link and under Text on every one of these phones; under
              // Picture from 360 px, where its part is no higher than the dialog was placed for (168 px: the frame, or three
              // ticks of two rows of 44 px and Footer's 80) and its buttons stand side by side, which in the phone's own
              // typeface is every language (a wide typeface wraps a tick's words and stacks the longest pair)
              expect(scrolled, said).toBe(0);
              const placedFor = width >= 360 && picture <= 168 && (!second || second.top === first.top);
              if (i < 2 || placedFor) for (const b of buttons) expect(b.cut, `${said}: in view`).toBe(0);
            }
          }
        });
      });
    }
  }
}

for (const theme of ['light', 'dark', 'rose'] as const) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('every word reads at 4.5:1 on what lies under it, the quiet ones too, and the half and the tile chosen wear an edge of 3:1', async ({ page }) => {
      await device(page, 'takes', { theme, themePicked: true });
      await start(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await enter(page);
      await openShare(page);
      const modal = dialog(page);
      const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
      const ratio = (x: number[], y: number[]) => {
        const lum = (c: number[]) => {
          const [r, g, b] = c.slice(0, 3).map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const [a, b] = [lum(x), lum(y)];
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      };
      /** an element's ink, its edge, and what lies behind it (its own fill, or the nearest one behind) */
      const inks = (target: Locator) =>
        target.evaluate((el) => {
          let behind = el as HTMLElement;
          while (getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement!;
          let outside = el.parentElement!;
          while (getComputedStyle(outside).backgroundColor === 'rgba(0, 0, 0, 0)') outside = outside.parentElement!;
          return { ink: getComputedStyle(el).color, edge: getComputedStyle(el).borderTopColor, behind: getComputedStyle(behind).backgroundColor, outside: getComputedStyle(outside).backgroundColor };
        });
      const words = async (part: Locator) => {
        const c = await inks(part);
        expect(ratio(rgb(c.ink), rgb(c.behind)), `${(await part.textContent()) ?? ''}: ${c.ink} on ${c.behind}`).toBeGreaterThanOrEqual(4.5);
      };
      for (const way of L.en.ways) {
        await radio(page, way).check();
        for (const part of await modal.locator('.new-heading, .share-half-face, .share-line > span:not(.unseen), .share-way .own-tile strong, .setting-text span, .setting-text small, .share-own .new-note, .share-acts button').all())
          await words(part);
      }
      // the chosen half and the chosen tile: an edge in the text's ink, 3:1 on the dialog
      for (const chosen of [modal.locator('.share-half input:checked + .share-half-face'), modal.locator('.share-way input:checked + .own-tile')]) {
        const c = await inks(chosen);
        expect(ratio(rgb(c.edge), rgb(c.outside)), `the chosen one's edge: ${c.edge} on ${c.outside}`).toBeGreaterThanOrEqual(3);
      }
    });
  });
}

// a phone zoomed to 200% and to 150% lays the page out this narrow: a half
// and a tile to a row, the picture over its ticks, words inside
for (const width of [160, 240]) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`a phone zoomed to ${width} px, in ${lang}`, () => {
      test.use({ viewport: { width, height: Math.round(width * 2.05) }, hasTouch: true, isMobile: true });

      test('a half and a tile to a row, the picture as wide as the dialog over its ticks, every word inside the dialog and nothing sideways', async ({ page }) => {
        await device(page, 'takes');
        await start(page, lang);
        await openShare(page, lang);
        const modal = dialog(page, lang);
        const inside = () =>
          modal.evaluate((m) => {
            const area = m.querySelector('.share-what')!.getBoundingClientRect();
            const out: string[] = [];
            const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              const el = node.parentElement!;
              if (!(node.textContent ?? '').trim() || el.closest('.modal-head') || !el.getClientRects().length) continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const r of range.getClientRects()) if (r.width > 0 && (r.left < area.left - 0.5 || r.right > area.right + 0.5)) out.push(node.textContent ?? '');
            }
            const columns = (sel: string) => new Set([...m.querySelectorAll(sel)].map((el) => Math.round(el.getBoundingClientRect().left))).size;
            return { out, halves: columns('.share-half'), tiles: columns('.share-way'), sideways: document.documentElement.scrollWidth > window.innerWidth || m.scrollWidth > m.clientWidth };
          });
        for (const way of L[lang].ways) {
          await radio(page, way, lang).check();
          expect(await inside(), way).toEqual({ out: [], halves: 1, tiles: 1, sideways: false });
        }
        // the picture over its ticks, from edge to edge
        const at = await modal.evaluate((m) => {
          const area = m.querySelector('.share-what')!.getBoundingClientRect();
          const f = m.querySelector('.share-image-preview')!.getBoundingClientRect();
          const tick = m.querySelector('.share-image-side .tick-row')!.getBoundingClientRect();
          const round = (n: number) => Math.round(n * 10) / 10;
          return { left: round(f.left - area.left), right: round(area.right - f.right), under: tick.top >= f.bottom };
        });
        expect(at).toEqual({ left: 0, right: 0, under: true });
      });
    });
  }
}
