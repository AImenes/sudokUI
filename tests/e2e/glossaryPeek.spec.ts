import { test, expect } from '@playwright/test';
import { GLOSSARY } from '../../src/content/glossary';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto('/#learn=term:cell');
  await expect(page.locator('#term-cell')).toBeVisible();
});

test('See links preview definitions, stay usable in the preview and navigate on click', async ({ page }) => {
  const link = page.locator('#term-cell .learn-see').getByRole('button', { name: 'given', exact: true });
  await link.hover();
  const preview = page.locator('.term-peek');
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('Glossary: given');
  await expect(preview).toContainText(GLOSSARY.find((entry) => entry.id === 'given')!.definition);

  const related = preview.locator('.learn-see button').first();
  await related.hover();
  await expect(related).toHaveAttribute('title', /Glossary: /);
  await expect(preview).toHaveCount(1);
  await expect(preview).toContainText('Glossary: given');
  await related.click();
  await expect(preview).toHaveCount(0);
  await expect(page.locator('.learn-glossary .focus')).toBeVisible();

  await link.click();
  await expect(page.locator('#term-given')).toHaveClass('focus');
});

test('See links preview definitions on keyboard focus', async ({ page }) => {
  const links = page.locator('#term-cell .learn-see button');
  await links.first().focus();
  await page.keyboard.press('Tab');
  await expect(links.nth(1)).toBeFocused();
  await expect(page.locator('.term-peek')).toContainText('Glossary: cell name');
});
