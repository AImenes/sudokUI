/**
 * The controls beside the board with a scrollbar that takes room, as in
 * Chrome and Edge on Windows, or on a Mac set to always show scroll bars
 * (headless Chromium hides its scrollbars unless told not to). The layout
 * keeps that room whether it scrolls or not (styles.css, scrollbar-gutter
 * on .layout), and the column's reach leaves it out (keysGive.ts,
 * --gutter): where the window's width sets the board, a scrollbar that
 * came with the footer narrowed the board by 15 px under a column that
 * still reached as far down as before, and the Assist box ended 15 px
 * below the board's foot (980 x 800, 2 December 2026). Nor does the board
 * move sideways as a hint panel makes the layout scroll.
 */
import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { env } from 'node:process';
import type { Daily } from '../../src/content/dailies';

// the launch options replace the config's, so its Chromium of your own (PW_CHROMIUM) is named again
test.use({
  launchOptions: {
    ...(env.PW_CHROMIUM ? { executablePath: env.PW_CHROMIUM } : {}),
    ignoreDefaultArgs: ['--hide-scrollbars']
  }
});

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));
const OLD = dailies.find((d) => d.date === '2026-10-30')!;

const welcomed = () => localStorage.setItem('sudokui-welcomed', '1');

/** the board's and the column's edges, and the scrollbar's room beside the layout, two frames after the last change */
const edges = async (page: Page) => {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  return page.evaluate(() => {
    const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const [board, menu, assist] = ['svg.board', '.menu-row', '.assist-zone'].map(box);
    const layout = document.querySelector<HTMLElement>('.layout')!;
    return {
      bar: layout.offsetWidth - layout.clientWidth,
      scrolls: layout.scrollHeight > layout.clientHeight,
      boardX: board.x,
      top: menu.top - board.top,
      foot: assist.bottom - board.bottom
    };
  });
};

test.describe('a scrollbar that takes room, beside the board', () => {
  test.use({ viewport: { width: 980, height: 800 } });

  test('where the window’s width sets the board, the Assist box still ends on its foot, scrolling or not', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    for (const [width, height] of [
      [980, 800],
      [1000, 800],
      [960, 780],
      [1000, 1000]
    ] as const) {
      await page.setViewportSize({ width, height });
      const e = await edges(page);
      // the test means something only where the scrollbar takes room
      expect(e.bar, `${width} x ${height}`).toBeGreaterThan(0);
      // The shorter footer can now fit at all four sizes. Make room
      // for a long note below the controls to exercise both states.
      expect(e.scrolls, JSON.stringify(e)).toBe(false);
      const extra = await page.addStyleTag({ content: '.side::after { content: ""; flex: 0 0 450px }' });
      const scrolled = await edges(page);
      expect(scrolled.scrolls).toBe(true);
      expect(Math.abs(scrolled.boardX - e.boardX)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(scrolled.foot), JSON.stringify(scrolled)).toBeLessThanOrEqual(1);
      await extra.evaluate(node => { node.parentNode!.removeChild(node); });
      expect(Math.abs(e.top), `${width} x ${height}: ${JSON.stringify(e)}`).toBeLessThanOrEqual(1);
      expect(Math.abs(e.foot), `${width} x ${height}: ${JSON.stringify(e)}`).toBeLessThanOrEqual(1);
    }
  });

  test('in Norwegian, with another day’s daily’s note under the Assist box', async ({ page }) => {
    await page.setViewportSize({ width: 980, height: 880 });
    await page.addInitScript(welcomed);
    await page.goto(`/nb/daily/${OLD.date}`);
    await expect(page.locator('.side > .past-daily')).toBeVisible();
    const e = await edges(page);
    expect(e.bar).toBeGreaterThan(0);
    expect(Math.abs(e.top), JSON.stringify(e)).toBeLessThanOrEqual(1);
    expect(Math.abs(e.foot), JSON.stringify(e)).toBeLessThanOrEqual(1);
  });

  test('the board stays where it is as a hint opens and the layout starts to scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 945 });
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    const before = await edges(page);
    await page.locator('.assist-zone').getByRole('button', { name: 'Hint', exact: true }).click();
    await page.getByRole('dialog', { name: 'Use Hint?' }).getByRole('button', { name: 'Use Hint' }).click();
    await expect(page.locator('.side > .hint-panel')).toBeVisible();
    const hinted = await edges(page);
    expect(hinted.scrolls).toBe(true);
    expect(Math.abs(hinted.boardX - before.boardX), `${before.boardX} then ${hinted.boardX}`).toBeLessThanOrEqual(0.5);
  });
});
