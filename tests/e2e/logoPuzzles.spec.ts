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
    await expect(folder).toHaveAccessibleDescription('Five levels · 50 puzzles each');
    await expect(folder).toHaveAttribute('aria-expanded', 'false');
    await folder.press('Enter');
    await expect(folder).toHaveAttribute('aria-expanded', 'true');
    const rows = page.getByRole('region', { name: 'sudokUI puzzles' }).locator('.logo-level');
    await expect(rows).toHaveText(levels);
    for (let i = 0; i <= levels.indexOf(level); i++) await page.keyboard.press('Tab');
    await expect(rows.nth(levels.indexOf(level))).toBeFocused();
    await page.keyboard.press('Space');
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
  [320, 568, 'fr', 'Grilles sudokUI'], [568, 320, 'nb', 'sudokUI-oppgaver'],
  [768, 1024, 'de', 'sudokUI-Rätsel'], [1366, 768, 'es', 'Sudokus de sudokUI']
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
    const sizes = await page.locator('.logo-puzzles button').evaluateAll((buttons) => {
      const dialog = document.querySelector('.new-dialog')!.getBoundingClientRect();
      return buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return r.height >= 44 && r.top >= dialog.top - 1 && r.bottom <= dialog.bottom + 1 && b.scrollWidth <= b.clientWidth + 1;
      });
    });
    expect(sizes).toEqual(Array(6).fill(true));
    await page.locator('.logo-level[data-level="Extreme"]').click();
    await expect(toggle).toHaveCount(0);
    expect((await saved(page)).level).toBe('Extreme');
    await expect(page.locator('.topbar .score-btn strong')).toHaveCount(0);
    await expect(page).toHaveTitle('sudokUI');
  });
}
