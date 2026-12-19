/**
 * The main screen in one column, on the phones most players hold, in a
 * real browser (src/ui/styles.css, the block for 860 px and under;
 * docs/controls.md, "The column on a phone"). A fresh game, at the top of
 * the page, nothing scrolled.
 *
 * The edit row grew by 13 px when its buttons took a word under each icon,
 * and the Assist box's foot went 13 px under the fold of a Pixel 7's
 * browser window (412 by 839). The spaces between the play controls were
 * 10 and 14 px; they are the New game menu's now, 8 px between two rows
 * and 16 to the menu row and the footer, and the Assist box is 8 px
 * shorter inside. So:
 *
 * - on every phone where the play controls (the modes, the number keys,
 *   the edit row and the Assist box) fitted over the fold before the edit
 *   row grew, they fit again, in English, Norwegian and Spanish;
 * - on the two tallest the menu row fits under them, whole, as it did;
 * - on the two short ones, where the Assist box cannot fit, the fold goes
 *   through no line of words: it falls under the caption "Reveals logic"
 *   and over the words of the row that caption names;
 * - and none of it by a smaller board, a smaller key or smaller words:
 *   the board is as wide as it was, and every key and button as tall.
 */
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const LANGS = ['/', '/nb/', '/es/'] as const;

/** a phone's screen in CSS pixels, and what fits over its fold: 'assist' the play controls down to the Assist box's foot, 'menu' the menu row under them too, 'short' not the Assist box */
const PHONES = [
  [360, 640, 'short'],
  [360, 800, 'assist'],
  [375, 667, 'short'],
  [390, 844, 'assist'],
  [393, 852, 'assist'],
  // a Pixel 7's browser window, its address bar shown, and its whole screen
  [412, 839, 'assist'],
  [412, 915, 'menu'],
  [430, 932, 'menu']
] as const;

async function open(page: Page, path: string) {
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'light' }, version: 0 }));
  });
  await page.goto(`${path}#p=${EASY}`);
  await gameOnBoard(page, EASY);
  await expect(page.locator('.assist-zone .action-row button').first()).toBeVisible();
}

/** where each part of the screen starts and ends, the lines of words of the controls, and how far anything is scrolled */
const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
    };
    const one = (sel: string) => box(document.querySelector(sel)!);
    const all = (sel: string) => [...document.querySelectorAll(sel)].map(box);
    const subs = all('.assist-zone .row-sub');
    const rows = [...document.querySelectorAll('.assist-zone .action-row')];
    return {
      top: one('.topbar'),
      board: one('svg.board'),
      mode: one('.mode-row'),
      keys: one('.numpad'),
      edit: one('.edit-row'),
      assist: one('.assist-zone'),
      menu: one('.menu-row'),
      footer: one('.app-footer'),
      head: one('.assist-zone .zone-head'),
      subs,
      assistRows: rows.map(box),
      /** the words under the icons of the Assist box's first row */
      firstWords: [...rows[0].querySelectorAll('button > span:not(.btn-icon)')].map(box),
      /** every line of words of the play controls */
      words: all('.mode-btn, .num-btn, .edit-word, .zone-title, .assist-zone .row-sub, .assist-zone .action-row button > span:not(.btn-icon)'),
      targets: {
        modes: all('.mode-btn'),
        keys: all('.num-btn'),
        edit: all('.edit-row button'),
        assist: all('.assist-zone .action-row button'),
        menu: all('.menu-row button')
      },
      scrolled: Math.max(window.scrollY, ...[...document.querySelectorAll('*')].map((el) => el.scrollTop)),
      sideways: document.documentElement.scrollWidth - window.innerWidth
    };
  });

for (const [width, height, fits] of PHONES) {
  test.describe(`a phone of ${width} by ${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    for (const path of LANGS) {
      test(`${path}: the column's spaces are the hand's, nothing is smaller than it was, and the fold falls where it should`, async ({ page }) => {
        await open(page, path);
        const m = await measure(page);
        // the top of the page, as it is first drawn
        expect(m.scrolled).toBe(0);
        expect(m.sideways).toBe(0);

        // the spaces: 8 px under the top bar and between two rows of the
        // play controls, 14 under the board ("Marks hidden" stands there),
        // 16 to the menu row and from it to the footer
        const gaps = {
          'top bar to board': m.board.top - m.top.bottom,
          'board to modes': m.mode.top - m.board.bottom,
          'modes to keys': m.keys.top - m.mode.bottom,
          'keys to edit row': m.edit.top - m.keys.bottom,
          'edit row to Assist': m.assist.top - m.edit.bottom,
          'Assist to menu': m.menu.top - m.assist.bottom,
          'menu to footer': m.footer.top - m.menu.bottom
        };
        const round = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 2) / 2]));
        expect(round(gaps)).toEqual({
          'top bar to board': 8,
          'board to modes': 14,
          'modes to keys': 8,
          'keys to edit row': 8,
          'edit row to Assist': 8,
          'Assist to menu': 16,
          'menu to footer': 16
        });
        // inside the Assist box: 8 px round what it holds (its border is
        // 1), 8 over each caption and 4 from a caption to its row
        const inside = {
          'edge to head': m.head.top - m.assist.top - 1,
          'head to caption': m.subs[0].top - m.head.bottom,
          'caption to row': m.assistRows[0].top - m.subs[0].bottom,
          'row to caption': m.subs[1].top - m.assistRows[0].bottom,
          'caption to second row': m.assistRows[1].top - m.subs[1].bottom,
          'last row to edge': m.assist.bottom - 1 - m.assistRows[1].bottom
        };
        expect(round(inside)).toEqual({
          'edge to head': 8,
          'head to caption': 8,
          'caption to row': 4,
          'row to caption': 8,
          'caption to second row': 4,
          'last row to edge': 8
        });

        // nothing gave for it: the board is the screen's width less its 10
        // px on each side, and every key and button is as tall as it was
        // (a finger's 44 px or more; a mode, 40, as before)
        expect(m.board.width).toBeCloseTo(width - 20, 0);
        expect(m.board.height).toBeCloseTo(width - 20, 0);
        for (const b of m.targets.modes) expect(b.height).toBeGreaterThanOrEqual(40);
        for (const [name, boxes] of Object.entries({ keys: m.targets.keys, edit: m.targets.edit, assist: m.targets.assist, menu: m.targets.menu }))
          for (const b of boxes) expect(b.height, name).toBeGreaterThanOrEqual(44);
        expect(m.targets.keys).toHaveLength(9);
        expect(m.targets.edit).toHaveLength(5);

        // the fold
        if (fits === 'short') {
          // the Assist box cannot fit: the fold goes through no line of
          // words. It falls under "Reveals logic" and over the words of
          // the row that caption names
          expect(m.assist.top).toBeLessThan(height);
          expect(m.subs[0].bottom).toBeLessThanOrEqual(height);
          for (const w of m.firstWords) expect(w.top).toBeGreaterThanOrEqual(height);
          expect(m.firstWords).toHaveLength(5);
          for (const w of m.words) expect(w.top >= height || w.bottom <= height, `a line of words from ${w.top} to ${w.bottom} is cut at ${height}`).toBe(true);
        } else {
          // the play controls, whole, over the fold
          expect(m.assist.bottom).toBeLessThanOrEqual(height);
          if (fits === 'menu') expect(m.menu.bottom).toBeLessThanOrEqual(height);
        }
      });
    }
  });
}
