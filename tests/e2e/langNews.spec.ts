/**
 * The one-time note that sudokUI now speaks German and French
 * (src/ui/LangNews.tsx, src/content/langNews.ts), in a real browser whose
 * language is German or French: a player who kept English from before is
 * told once, in their language, and switched with one tap or left alone;
 * a new player starts in the device's language and is never told.
 */
import { test, expect, Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** a player from before 1.1.0: settings stored with English, as the device's German or French then fell back to */
async function returning(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { lang: 'en', theme: 'dark', themePicked: true }, version: 2 }));
  });
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

test.describe('on a German device', () => {
  test.use({ locale: 'de-DE' });

  test('a player in English is told once, in German, and plays in German with one tap', async ({ page }) => {
    await returning(page);
    const note = page.getByRole('dialog', { name: 'sudokUI gibt es jetzt auf Deutsch' });
    await expect(note).toBeVisible();
    await expect(note).toContainText('Französisch');
    await note.getByRole('button', { name: 'Auf Deutsch spielen' }).click();
    await expect(note).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('button', { name: 'Hinweis', exact: true }).first()).toBeVisible();
    await page.reload();
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a no keeps English, and the note never comes again', async ({ page }) => {
    await returning(page);
    const note = page.getByRole('dialog', { name: 'sudokUI gibt es jetzt auf Deutsch' });
    await note.getByRole('button', { name: 'Nein, danke' }).click();
    await expect(note).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.reload();
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('a new player starts in German and is not told', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('dialog', { name: 'sudokUI gibt es jetzt auf Deutsch' })).toHaveCount(0);
  });
});

test.describe('on a French device', () => {
  test.use({ locale: 'fr-FR' });

  test('a player in English is told once, in French, and plays in French with one tap', async ({ page }) => {
    await returning(page);
    const note = page.getByRole('dialog', { name: 'sudokUI parle désormais français' });
    await expect(note).toBeVisible();
    await expect(note).toContainText('allemand');
    await note.getByRole('button', { name: 'Jouer en français' }).click();
    await expect(note).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.getByRole('button', { name: 'Indice', exact: true }).first()).toBeVisible();
  });
});

test.describe('on an English device', () => {
  test.use({ locale: 'en-GB' });

  test('nobody is told', async ({ page }) => {
    await returning(page);
    await page.waitForTimeout(500);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
