import { expect, test, type Page } from '@playwright/test';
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

/** the game as the device keeps it, which each change writes at once */
const kept = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state);
/** the middle of a cell of the board, on the page */
async function middleOf(page: Page, cell: number) {
  const box = (await page.locator('svg.board').boundingBox())!;
  const side = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * side, y: box.y + (Math.floor(cell / 9) + 0.5) * side };
}
/** the first cells of the puzzle with nothing in them */
const EMPTY = [...FIRST_PUZZLE.puzzle].flatMap((ch, i) => (ch === '.' ? [i] : []));

test('the mouse plays with its left button alone: a right or a middle click neither enters the armed digit nor selects', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  const status = page.locator('#board-status');
  const [a, b] = await Promise.all([middleOf(page, EMPTY[0]), middleOf(page, EMPTY[1])]);
  // (said a moment after the board is drawn, not with it)
  await expect(status).toHaveText('No cell selected.');
  for (const button of ['right', 'middle'] as const) {
    // held and drawn over the board, it selects nothing
    await page.mouse.move(a.x, a.y);
    await page.mouse.down({ button });
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up({ button });
    await expect(status).toHaveText('No cell selected.');
    await page.keyboard.press('4');
    await expect(page.locator('.num-btn.armed')).toHaveText('4');
    await page.mouse.click(a.x, a.y, { button });
    expect((await kept(page)).cells[EMPTY[0]].value).toBe(0);
    await expect(page.locator('.num-btn.armed')).toHaveText('4');
    await page.keyboard.press('4');
    await expect(page.locator('.num-btn.armed')).toHaveCount(0);
  }
  await page.keyboard.press('4');
  await page.mouse.click(a.x, a.y);
  expect((await kept(page)).cells[EMPTY[0]].value).toBe(4);
});

test('Shift with the number pad writes corner marks as Windows sends it, and without Shift the digit', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  const at = await middleOf(page, EMPTY[0]);
  await page.mouse.click(at.x, at.y);
  // NumLock on: Windows says that Shift is up, sends the key as End, and puts Shift down again
  await page.evaluate(() => {
    const send = (type: string, init: KeyboardEventInit) => document.activeElement!.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, modifierNumLock: true, ...init }));
    send('keydown', { key: 'Shift', code: 'ShiftLeft', shiftKey: true });
    send('keyup', { key: 'Shift', code: 'ShiftLeft' });
    send('keydown', { key: 'End', code: 'Numpad1' });
    send('keyup', { key: 'End', code: 'Numpad1' });
    send('keydown', { key: 'Shift', code: 'ShiftLeft', shiftKey: true });
    send('keyup', { key: 'Shift', code: 'ShiftLeft' });
  });
  expect((await kept(page)).cells[EMPTY[0]]).toMatchObject({ value: 0, corner: 1 });
  await expect(page.locator('.mode-btn[aria-pressed=true]')).toContainText('Digit');
  await page.evaluate(() => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, modifierNumLock: true, key: '2', code: 'Numpad2' }));
  });
  expect((await kept(page)).cells[EMPTY[0]].value).toBe(2);
});

test('a letter with Alt is the browser’s: it wipes, pauses, hints and opens nothing', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  const at = await middleOf(page, EMPTY[0]);
  await page.mouse.click(at.x, at.y);
  await page.keyboard.press('Shift+Digit1');
  // Alt and a digit is a centre mark still
  await page.keyboard.press('Alt+Digit2');
  const marks = { value: 0, corner: 1, center: 2 };
  expect((await kept(page)).cells[EMPTY[0]]).toMatchObject(marks);
  for (const key of ['w', 'h', 'p', 'l', 'n', 'd']) await page.keyboard.press(`Alt+${key}`);
  await expect(page.locator('.pause-card')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#board-status')).toContainText('corner marks 1');
  expect((await kept(page)).cells[EMPTY[0]]).toMatchObject(marks);
  await page.keyboard.press('w');
  expect((await kept(page)).cells[EMPTY[0]]).toMatchObject({ value: 0, corner: 0, center: 0 });
});

test('the line that says to press P goes as the game resumes, and the way back from Check is named as its button is', async ({ page }) => {
  await page.goto('/#p=' + FIRST_PUZZLE.puzzle);
  await gameOnBoard(page, FIRST_PUZZLE.puzzle);
  const toast = page.locator('.toast');
  await page.keyboard.press('p');
  await page.keyboard.press('5');
  await expect(toast).toContainText('Paused. Press P to resume.');
  await page.keyboard.press('p');
  await expect(page.locator('.pause-card')).toHaveCount(0);
  expect(await page.getByText('Paused. Press P to resume.').count()).toBe(0);
  // a wrong digit, Check, back, and Undo
  const at = await middleOf(page, EMPTY[0]);
  const { solution } = (await kept(page)).info;
  const wrong = (Number(solution[EMPTY[0]]) % 9) + 1;
  await page.mouse.click(at.x, at.y);
  await page.keyboard.press(String(wrong));
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  const ask = page.getByRole('dialog', { name: 'Use Check?' });
  await ask.getByRole('button', { name: 'Use Check', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Mistakes found' });
  await expect(panel).toContainText('Your later entries are removed. Undo brings them back.');
  await panel.getByRole('button', { name: 'Back to correct' }).click();
  await expect(toast).toContainText('Back to the last correct position (Undo restores your entries)');
  await page.keyboard.press('Control+z');
  expect((await kept(page)).cells[EMPTY[0]].value).toBe(wrong);
  expect(await page.getByText('Undo restores your entries').count()).toBe(0);
});
