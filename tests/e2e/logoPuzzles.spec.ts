import { expect, test, type Page } from '@playwright/test';
import { gameOnBoard } from './ready';

const shared = '..9347.1..24......57........4627......75.46......6914........75......89..9.1254..';
const levels = ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'];
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info);
const drawn = (page: Page, level: string) => page.evaluate((l) => JSON.parse(localStorage.getItem('sudokui-logo-v1-' + l) ?? '[]'), level);

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
});

test('sudokUI puzzles work offline from the keyboard, with a separate draw at each level', async ({ page, context }) => {
  await page.goto('/');
  await gameOnBoard(page);
  const first = await saved(page);
  expect(first.level).toBe('Easy');
  expect(await drawn(page, 'Easy')).toHaveLength(1);
  await page.reload();
  await gameOnBoard(page, first.puzzle);
  expect(await drawn(page, 'Easy')).toHaveLength(1);
  await context.setOffline(true);
  for (const level of levels) {
    await page.locator('.menu-row button').first().click();
    const folder = page.getByRole('button', { name: 'sudokUI puzzles', exact: true });
    await expect(folder).toHaveAccessibleDescription(/^250 puzzles\s+50 per level$/);
    await expect(folder).toHaveAttribute('aria-expanded', 'false');
    await folder.press('Enter');
    await expect(folder).toHaveAttribute('aria-expanded', 'true');
    const rows = page.getByRole('region', { name: 'sudokUI puzzles' }).locator('.logo-level');
    await expect(rows.locator('.logo-name')).toHaveText(levels);
    await expect(rows.first()).toContainText('0/50 solved');
    for (let i = 0; i <= levels.indexOf(level); i++) await page.keyboard.press('Tab');
    await expect(rows.nth(levels.indexOf(level))).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator('.logo-cell')).toHaveCount(25);
    await page.locator('.logo-random').press('Enter');
    await expect(folder).toHaveCount(0);
    await expect(page.locator('.level-badge').first()).toHaveText(level);
    const info = await saved(page);
    expect(info.level).toBe(level);
    expect(info.puzzle).not.toBe(first.puzzle);
    expect(info.puzzle.replace(/[1-9]/g, '#')).toBe(shared.replace(/[1-9]/g, '#'));
    await expect(page).toHaveTitle('sudokUI | ' + info.score);
    expect(await drawn(page, level)).toHaveLength(level === 'Easy' ? 2 : 1);
  }
});

test('a shared board and the normal New game list leave the S collection alone', async ({ page }) => {
  await page.goto('/#p=' + shared);
  await gameOnBoard(page, shared);
  await page.locator('.menu-row button').first().click();
  const folder = page.locator('.logo-toggle');
  await folder.click();
  await folder.click();
  await expect(page.locator('.logo-level')).toHaveCount(0);
  await page.locator('.level-row[data-level="Easy"]').click();
  await expect.poll(async () => (await saved(page)).puzzle).not.toBe(shared);
  expect(await drawn(page, 'Easy')).toEqual([]);
});

for (const [width, height, lang, heading] of [
  [390, 844, 'en', 'sudokUI puzzles'], [320, 568, 'fr', 'Grilles sudokUI'], [568, 320, 'nb', 'sudokUI-oppgaver'],
  [320, 568, 'de', 'sudokUI-Rätsel'], [768, 1024, 'de', 'sudokUI-Rätsel'], [1366, 768, 'es', 'Sudokus de sudokUI']
] as const) {
  test(`sudokUI puzzles fit at ${width}×${height} in ${lang} and respect hidden difficulty`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((lang) => localStorage.setItem('sudokui-settings-v1', JSON.stringify({
      state: { lang, hideRating: true, langNewsSeen: true }, version: 3
    })), lang);
    await page.goto('/' + lang + '/');
    await gameOnBoard(page);
    await page.locator('.menu-row button').first().click();
    const toggle = page.getByRole('button', { name: heading, exact: true });
    await toggle.click();
    await expect(page.locator('.logo-level')).toHaveCount(5);
    const sizes = await page.locator('.logo-toggle, .logo-puzzles button').evaluateAll((buttons) => {
      const dialog = document.querySelector('.new-dialog')!.getBoundingClientRect();
      return buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return r.height >= 44 && r.left >= dialog.left && r.right <= dialog.right && b.scrollWidth <= b.clientWidth + 1;
      });
    });
    expect(sizes).toEqual(Array(6).fill(true));
    await page.locator('.logo-level[data-level="Extreme"]').click();
    await expect(page.locator('.logo-order span')).toHaveCount(0);
    if (width === 320) {
      const gap = await page.locator('.logo-level[aria-expanded="true"]').evaluate(row =>
        row.getBoundingClientRect().top - document.querySelector('.new-dialog .modal-head')!.getBoundingClientRect().bottom);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(8);
    }
    const cells = page.locator('.logo-cell');
    await expect(cells).toHaveCount(25);
    expect(await cells.evaluateAll((tiles) => tiles.every((tile) => {
      const rect = tile.getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44 && tile.scrollWidth <= tile.clientWidth + 1;
    }))).toBe(true);
    await page.locator('.logo-pages button').last().click();
    await expect(cells.last()).toHaveText('50');
    await cells.last().click();
    await expect(toggle).toHaveCount(0);
    expect((await saved(page)).puzzle).toBe('..2463.5..65......38........7312......18.63......7912........82......71..4.2186..');
    expect((await saved(page)).level).toBe('Extreme');
    await expect(page.locator('.topbar .score-btn strong')).toHaveCount(0);
    await expect(page).toHaveTitle('sudokUI');
  });
}

test('the collection resumes an open S and remembers each numbered result across a reload', async ({ page }) => {
  await page.goto('/#p=' + shared);
  await gameOnBoard(page, shared);
  const open = async () => {
    await page.locator('.menu-row button').first().click();
    await page.locator('.logo-toggle').click();
    await page.locator('.logo-level[data-level="Easy"]').click();
  };
  const board = (await page.locator('svg.board').boundingBox())!;
  await page.mouse.click(board.x + board.width / 18, board.y + board.height / 18);
  await page.keyboard.press('Digit1');
  const current = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state);
  expect(current.cells[0].value).toBe(1);
  await open();
  await page.locator('.logo-cell[aria-current]').click();
  await expect(page.locator('.new-dialog')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.cells)).toEqual(current.cells);
  expect(await drawn(page, 'Easy')).toEqual([]);

  await page.evaluate(() => {
    const logoRecords = Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['s1-Easy-' + (i + 1), i === 0 ? null : 19_800_000]));
    for (let n = 1; n <= 50; n++) logoRecords['s1-Hard-' + n] = 500000;
    localStorage.setItem('sudokui-stats-v1', JSON.stringify({ version: 0, state: { logoRecords } }));
  });
  await page.reload();
  await gameOnBoard(page, shared);
  await open();
  await expect(page.locator('.logo-level').first()).toContainText('25/50 solved · 24 unaided');
  await expect(page.locator('.logo-pages button').last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.logo-next')).toHaveText('Next unsolved · 26');
  await page.locator('.logo-pages button').first().click();
  await expect(page.locator('.logo-cell').first()).toContainText('Aided');
  await expect(page.locator('.logo-cell').nth(1)).toContainText('330:00');
  await page.locator('.logo-level').first().click();
  await expect(page.locator('.logo-grid')).toHaveCount(0);
  await page.locator('.logo-level[data-level="Hard"]').click();
  await expect(page.locator('.logo-actions')).toContainText('All solved!');
  await expect(page.locator('.logo-next')).toHaveCount(0);
  await expect(page.locator('.logo-cell')).toHaveCount(25);
  await page.locator('.logo-level').first().click();
  await page.locator('.logo-next').click();
  await gameOnBoard(page, '..5349.1..42......16........8613......32.84......9735........43......58..5.7139..');
  expect(await drawn(page, 'Easy')).toEqual([]);
});
