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

test('running text in Intuition previews a term', async ({ page }) => {
  await page.getByRole('tab', { name: 'Intuition', exact: true }).click();
  await page.locator('.learn-prose .term').first().hover();
  await expect(page.locator('.term-peek')).toBeVisible();
});

test('Escape closes the card first and preserves the Learn search and unfolded techniques', async ({ page }) => {
  await page.getByRole('tab', { name: 'Techniques', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Search techniques' });
  await search.fill('single');
  const technique = page.locator('.learn-tech').first();
  if (await technique.getAttribute('open') === null) await technique.locator('summary').click();
  await technique.locator('.term').first().hover();
  await expect(page.locator('.term-peek')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.term-peek')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Learn', exact: true })).toBeVisible();
  await expect(search).toHaveValue('single');
  await expect(technique).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Learn', exact: true })).toHaveCount(0);
});

test('switching terms waits and entering the card cancels the switch', async ({ page }) => {
  const now = new Date('2026-12-07T00:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now);
  const given = page.locator('#term-cell .learn-see').getByRole('button', { name: 'given', exact: true });
  const cellName = page.locator('#term-cell .learn-see').getByRole('button', { name: 'cell name', exact: true });
  const preview = page.locator('.term-peek');
  await given.hover();
  await page.clock.runFor(160);
  await expect(preview).toContainText('Glossary: given');
  await cellName.hover();
  await page.clock.runFor(100);
  await expect(preview).toContainText('Glossary: given');
  await preview.locator('.term-peek-head').hover();
  await page.clock.runFor(250);
  await expect(preview).toContainText('Glossary: given');
  await cellName.hover();
  await page.clock.runFor(160);
  await expect(preview).toContainText('Glossary: cell name');
  await expect(preview).toHaveCount(1);
});
