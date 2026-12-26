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

  const related = preview.locator('.learn-see').getByRole('button', { name: 'unique solution', exact: true });
  await related.hover();
  await expect(related).toHaveAttribute('title', /Glossary: /);
  await expect(preview).toHaveCount(1);
  await expect(preview).toContainText('Glossary: given');
  await related.click();
  await expect(preview).toHaveCount(0);
  await expect(page.locator('#term-unique-solution')).toHaveClass('focus');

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

test('running text in Intuition previews a term and describes only its anchor', async ({ page }) => {
  await page.getByRole('tab', { name: 'Intuition', exact: true }).click();
  const link = page.locator('.learn-prose .term').first();
  const title = await link.getAttribute('title');
  expect(title).toMatch(/^Glossary: /);
  await link.hover();
  const preview = page.locator('.term-peek');
  await expect(preview).toContainText(title!);
  await expect(link).toHaveAttribute('aria-describedby', await preview.getAttribute('id') as string);
  await expect(link).not.toHaveAttribute('title');
  await expect(preview).not.toHaveAttribute('role', 'tooltip');
  await expect(page.locator('.learn-prose .term').nth(1)).toHaveAttribute('title', /^Glossary: /);
  await page.keyboard.press('Escape');
  await expect(link).not.toHaveAttribute('aria-describedby');
  await expect(link).toHaveAttribute('title', title!);
});

test('Escape closes the card first and preserves the Learn search and unfolded techniques', async ({ page }) => {
  await page.getByRole('tab', { name: 'Techniques', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Search techniques' });
  await search.fill('single');
  const technique = page.locator('.learn-tech').first();
  // click the name, which holds no glossary term: with CI's fonts the summary
  // wraps and its centre lands on the term "cells", which opens the Glossary
  if (await technique.getAttribute('open') === null) await technique.locator('.learn-name').click();
  await expect(technique).toHaveAttribute('open', '');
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
  // The clock runs between install and pauseAt. Start a minute earlier
  // so a busy runner never has to rewind it to the moment it started.
  await page.clock.install({ time: new Date(now.getTime() - 60_000) });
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

test('unsupported :focus-visible does not throw or prevent navigation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.evaluate(() => {
    const matches = Element.prototype.matches;
    Element.prototype.matches = function (selector) {
      if (selector === ':focus-visible') throw new DOMException('Unsupported selector', 'SyntaxError');
      return matches.call(this, selector);
    };
  });
  const link = page.locator('#term-cell .learn-see').getByRole('button', { name: 'given', exact: true });
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#term-given')).toHaveClass('focus');
  expect(errors).toEqual([]);
});

test.describe('touch', () => {
  test.use({ hasTouch: true });

  test('a tap navigates directly without showing a preview', async ({ page }) => {
    await page.evaluate(() => {
      (window as any).peekWasShown = false;
      new MutationObserver((records) => {
        if (records.some((record) => [...record.addedNodes].some((node) =>
          node instanceof Element && (node.matches('.term-peek') || node.querySelector('.term-peek'))
        ))) (window as any).peekWasShown = true;
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.locator('#term-cell .learn-see').getByRole('button', { name: 'given', exact: true }).tap();
    await expect(page.locator('#term-given')).toHaveClass('focus');
    await page.waitForTimeout(400);
    await expect(page.locator('.term-peek')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).peekWasShown)).toBe(false);
  });
});

test('long previews remain inside a short window and can scroll', async ({ page }) => {
  const long = GLOSSARY.reduce((a, b) => a.definition.length > b.definition.length ? a : b);
  const source = GLOSSARY.find((entry) => entry.see.includes(long.id))!;
  await page.setViewportSize({ width: 390, height: 220 });
  await page.goto(`/#learn=term:${source.id}`);
  await page.locator(`#term-${source.id} .learn-see`).getByRole('button', { name: long.term, exact: true }).hover();
  const preview = page.locator('.term-peek');
  await expect(preview).toBeVisible();
  await expect.poll(async () => {
    const box = await preview.boundingBox();
    return box!.y + box!.height;
  }).toBeLessThanOrEqual(212);
  expect((await preview.boundingBox())!.y).toBeGreaterThanOrEqual(8);
  expect(await preview.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  })).toBeGreaterThan(0);
});

test.describe('on a phone', () => {
  test('a glossary term keeps the full stop or comma after it on its line, in every language', async ({ page }) => {
    // a term is a button, which a line may end after even before a full stop: Linked in src/ui/Learn.tsx keeps the two together
    for (const root of ['/', '/nb/', '/es/']) {
      await page.setViewportSize({ width: 432, height: 760 });
      await page.goto(`${root}#learn=X_WING`);
      await expect(page.locator('.modal .learn-link.term').first()).toBeVisible();
      for (const width of [432, 393, 360]) {
        await page.setViewportSize({ width, height: 760 });
        await page.waitForTimeout(100);
        const { split, checked } = await page.evaluate(() => {
          const split: string[] = [];
          let checked = 0;
          for (const term of document.querySelectorAll<HTMLElement>('.modal .learn-link.term')) {
            const after = term.nextSibling ?? (term.parentElement!.classList.contains('term-run') ? term.parentElement!.nextSibling : null);
            if (!after || after.nodeType !== Node.TEXT_NODE || !/^[.,;:!?)]/.test(after.textContent ?? '')) continue;
            checked++;
            const mark = document.createRange();
            mark.setStart(after, 0);
            mark.setEnd(after, 1);
            const lines = term.getClientRects();
            const last = lines[lines.length - 1];
            if (mark.getBoundingClientRect().top > last.top + last.height / 2) split.push(`${term.textContent}${after.textContent![0]}`);
          }
          return { split, checked };
        });
        expect(checked, `${root} at ${width}`).toBeGreaterThan(50);
        expect(split, `${root} at ${width}`).toEqual([]);
      }
    }
  });
});
