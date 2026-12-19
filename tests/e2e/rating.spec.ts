/**
 * The rating is the puzzle's, the same for every player, in a real browser
 * (the owner's decision of 18 December 2026, docs/hodoku-comparison-2026-12.md;
 * docs/architecture.md, "The rating is the puzzle's; the uniqueness setting
 * changes the hints"): a player who turns uniqueness off is shown each
 * puzzle's rating as everyone is, switching the setting mid-game changes
 * nothing of it, and a daily shows its published rating, with no note. The
 * Washington Post puzzle of November 2026 rates Extreme 3376, HoDoKu's
 * figure (sudokUI's engine rated it Unfair 1322 until 19 December 2026);
 * the daily of 27 October 2026 Hard 1138 (1088 by sudokUI's engine).
 */

import { test, expect, Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';

const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';

const withoutUniqueness = () => {
  localStorage.setItem('sudokui-welcomed', '1');
  if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { useUniqueness: false }, version: 2 }));
};

const badge = (page: Page) => page.locator('.game-meta .level-badge');
const score = (page: Page) => page.locator('.game-meta .score-btn strong');

async function setUniqueness(page: Page, on: boolean) {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('[data-section="hints"]').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const toggle = settings.locator('label.setting-row', { hasText: 'Use uniqueness in hints' }).getByRole('switch');
  await expect(toggle).toHaveAttribute('aria-checked', String(!on));
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', String(on));
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
}

test("a player without uniqueness sees the puzzle's rating, and switching the setting mid-game changes nothing of it", async ({ page }) => {
  await page.addInitScript(withoutUniqueness);
  await page.goto(`/p/${WAPO}`);
  await expect(page.locator('svg.board')).toBeVisible();
  const same = async () => {
    await expect(badge(page)).toHaveText('Extreme');
    await expect(score(page)).toHaveText('3376');
    await expect(page.locator('.game-meta .score-btn')).toHaveAttribute('title', 'How this rating is calculated');
  };
  await same();
  await setUniqueness(page, true);
  await same();
  await setUniqueness(page, false);
  await same();
  // the address names the puzzle by its rating, whoever opened it
  await expect.poll(() => page.evaluate(() => location.search)).toBe('?b=extreme&s=3376');
});

test('a daily shows its published rating to a player without uniqueness, with no note', async ({ page }) => {
  await page.addInitScript(withoutUniqueness);
  await page.goto('/daily/2026-10-27');
  await expect(page.locator('svg.board')).toBeVisible();
  await expect(badge(page)).toHaveText('Hard');
  await expect(score(page)).toHaveText('1138');
  await expect(page.locator('.game-meta .score-btn')).toHaveAttribute('title', 'How this rating is calculated');
});

const empties = (puzzle: string) => [...puzzle].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);

/** every empty cell filled, a click on it and the key */
async function solveBoard(page: Page, puzzle: string) {
  const solution = gridToString(solve(parseGrid(puzzle)!)!);
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  for (const cell of empties(puzzle)) {
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
}

test("the record line after a win counts and names the puzzle's level, uniqueness off too", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(withoutUniqueness);
  const win = page.getByRole('dialog', { name: 'Puzzle solved' });
  // HoDoKu's Hard 1148 (sudokUI's engine: Hard 1218)
  const HARD = '1.2...6....5..1.7.6.4..7.51...3..1...6..9..3...3..6...38.2..7.5.2.5..4....6...2.8';
  await page.goto(`/p/${HARD}`);
  await expect(badge(page)).toHaveText('Hard');
  await expect(score(page)).toHaveText('1148');
  await solveBoard(page, HARD);
  await expect(win).toBeVisible();
  await expect(win).toContainText('Hard · HoDoKu rating 1148');
  // the Washington Post puzzle, Extreme 3376, then: its own level's first
  await page.goto(`/p/${WAPO}`);
  await expect(badge(page)).toHaveText('Extreme');
  await solveBoard(page, WAPO);
  await expect(win).toBeVisible();
  await expect(win).toContainText('Extreme · HoDoKu rating 3376');
  await expect(win.locator('.solve-record')).toHaveCount(0);
});

test("the New dialog tells a player without uniqueness what a Hard puzzle is, the same as everyone (the owner's decision of 19 December 2026)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(withoutUniqueness);
  await page.goto(`/p/${WAPO}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await page.getByRole('button', { name: /New/ }).first().click();
  const hard = page.getByRole('dialog', { name: 'New game' }).locator('.level-row[data-level="Hard"]');
  await expect(hard).toContainText('fish, wings, kites and unique rectangles');
});
