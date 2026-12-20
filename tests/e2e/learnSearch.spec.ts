import { expect, test, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

async function practice(page: Page, path = '/') {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`${path}#p=${EASY}`);
  await gameOnBoard(page, EASY);
  await page.locator('.menu-row button').nth(1).click();
  return page.getByRole('dialog');
}

test('opening a Practice result by keyboard lands on the unfolded Theory card', async ({ page }) => {
  const dialog = await practice(page);
  await dialog.locator('.practice-search').fill('xwing');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'X-Wing', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  const card = dialog.locator('#learn-X_WING[open]');
  await expect(card.locator('> summary')).toBeFocused();
  await expect(card.locator('.learn-name')).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(card.locator('.term').first()).toBeFocused();

  // A glossary round trip should restore the reader's position in the card.
  const scroll = () => dialog.evaluate((el) => el.scrollTop);
  const start = await scroll();
  const term = card.locator('.learn-body > p .term').last();
  await term.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const left = await scroll();
  expect(left).toBeGreaterThan(start);
  await term.click();
  await dialog.locator('.learn-back').click();
  await expect(card).toBeVisible();
  await expect.poll(async () => Math.abs((await scroll()) - left)).toBeLessThanOrEqual(2);
  await dialog.getByRole('tab', { name: 'Practice' }).click();
  await expect(dialog.locator('.practice-search')).toHaveValue('xwing');
});

test('Practice spellings work in Theory alongside translated names, aliases, families and related terms', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  const dialog = await practice(page, '/de/');
  await dialog.locator('.practice-search').fill('x wing');
  const names = dialog.locator('.practice-name button');
  await expect(names.first()).toHaveText('X-Wing');
  const results = await names.allTextContents();
  await dialog.getByRole('tab', { name: 'Theorie' }).click();
  const search = dialog.locator('.learn-search');
  for (const query of ['xwing', 'X-Wing', 'x wing']) {
    await search.fill(query);
    expect(await dialog.locator('.learn-name').allTextContents()).toEqual(expect.arrayContaining(results));
  }
  for (const query of ['nacktersingle', 'Naked Single']) {
    await search.fill(query);
    await expect(dialog.locator('#learn-NAKED_SINGLE .learn-name')).toHaveText('Nackter Single');
  }
  for (const query of ['Kreuzflugler', 'Basis-Fische', 'Naked Pair seen sideways']) {
    await search.fill(query);
    await expect(dialog.locator('#learn-X_WING')).toBeVisible();
  }
  await search.fill('zzzzz');
  await expect(dialog.locator('.learn-none')).toBeVisible();
  await expect(search).toBeFocused();
});
