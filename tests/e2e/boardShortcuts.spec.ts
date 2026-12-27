import { expect, test } from '@playwright/test';
import { FIRST_PUZZLE } from '../../src/content/firstPuzzle';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

test('N waits until the practice board is back in front', async ({ page }) => {
  // Keep both puzzles ready so an unguarded N would replace the board synchronously.
  const next = { puzzle: '..6..9..78........7..5..9...13.6..4...71.42...5..9.78...1..7..2........44..9..1..', score: 400, level: 'Easy' };
  await page.addInitScript(entries => {
    localStorage.setItem('sudokui-pools-v15', JSON.stringify({ 'tech:HIDDEN_SINGLE': entries }));
  }, [FIRST_PUZZLE, next]);
  await page.goto('/#practice=HIDDEN_SINGLE');
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await page.locator('.menu-row button').first().click();
  await expect(page.locator('.new-dialog')).toBeVisible();
  await page.keyboard.press('n');
  await expect(page.locator('.new-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await page.keyboard.press('n');
  await gameOnBoard(page, next.puzzle);
});

test('a digit armed on either side of Type it in stays on that board', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  const armed = page.locator('.num-btn.armed');
  const selectFirst = () => page.locator('svg.board').click({ position: { x: 20, y: 20 } });
  const firstValue = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.cells[0].value);
  await page.keyboard.press('7');
  await expect(armed).toHaveText('7');
  await page.locator('.menu-row button').first().click();
  await page.getByRole('button', { name: 'Type it in' }).click();
  await expect(armed).toHaveCount(0);
  await selectFirst();
  expect(await firstValue()).toBe(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('8');
  await expect(armed).toHaveText('8');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await expect(armed).toHaveCount(0);
  await selectFirst();
  expect(await firstValue()).toBe(0);
});

test('H offers help only once there is a game to play', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await page.locator('.menu-row button').first().click();
  await page.getByRole('button', { name: 'Type it in' }).click();
  await page.keyboard.press('h');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await page.keyboard.press('h');
  await expect(page.getByRole('dialog', { name: 'Use Hint?' })).toBeVisible();
});

test('Cancel returns to a paused game with its selection, mode and undo history', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await page.locator('svg.board').click({ position: { x: 20, y: 20 } });
  const marks = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.cells[0].corner);
  for (const key of ['x', '1', '2', 'Control+z', 'p']) await page.keyboard.press(key);
  await expect(page.locator('.pause-card')).toBeVisible();
  expect(await marks()).toBe(1);
  await page.locator('.menu-row button').first().click();
  await page.getByRole('button', { name: 'Type it in' }).click();
  await page.keyboard.press('v');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.pause-card')).toBeVisible();
  await page.keyboard.press('p');
  await expect(page.locator('.mode-btn[aria-pressed=true]')).toContainText('Corner');
  await page.keyboard.press('Control+y');
  expect(await marks()).toBe(3);
  await page.keyboard.press('Control+z');
  expect(await marks()).toBe(1);
  await page.keyboard.press('3');
  expect(await marks()).toBe(5);
});

test('a failed Check & play belongs to the givens checked, including after a replacement or Clear', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  await page.locator('.menu-row button').first().click();
  await page.getByRole('button', { name: 'Type it in' }).click();
  await page.locator('svg.board').click({ position: { x: 20, y: 20 } });
  const check = page.getByRole('button', { name: /Check & play/ });
  const error = page.locator('.hint-panel .dialog-error');
  await page.keyboard.press('4');
  await check.click();
  await expect(error).toContainText('Only 1 given');
  await page.keyboard.press('5');
  await expect(error).toHaveCount(0);
  await check.click();
  await expect(error).toContainText('Only 1 given');
  await page.locator('.menu-row button', { hasText: 'Restart' }).click();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('.hint-panel')).toContainText('(0 so far)');
  await expect(error).toHaveCount(0);
});
