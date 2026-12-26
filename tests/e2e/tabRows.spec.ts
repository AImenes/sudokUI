/**
 * The keyboard of the app's three tab rows (src/ui/tabRow.ts): Learn's
 * tabs, the switch between Practice and Theory over both of Learn's
 * dialogs (src/ui/HubTabs.tsx), and the two tabs of "Why sudokUI?"
 * (src/ui/SettingsInfo.tsx). They answered to Tab and a press only, every
 * tab a stop of its own.
 *
 * Here, in a real browser: a row is one stop in the Tab order, the chosen
 * tab; Left and Right go to the neighbour and choose it, around the ends;
 * Home and End go to the first and the last; the focus stays on the tab a
 * key chose, also where choosing opens another dialog (Practice and
 * Theory); each tab names the panel it controls and the panel the tab that
 * names it, the row never inside its own panel; and a press chooses as
 * before.
 *
 * And a key the row answers to is the row's alone. Choosing Theory closes
 * Practice's dialog before the guide's has arrived (its code is fetched at
 * its first opening), and in that moment no dialog is on the page: the
 * first Right in a page load went on to the board behind and moved the
 * selection, or a walked hint, a step. The focus, too, is on Theory's tab
 * however long the guide takes: it was handed over only within a second.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gameOnBoard } from './ready';
import { formatPencilGrid } from '../../src/content/textGrid';

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto('/');
  await gameOnBoard(page);
});

/** the row as a keyboard and a screen reader meet it: each tab's name, whether it is chosen, its place in the Tab order, and whether it has the focus */
const rowOf = (row: Locator) =>
  row.evaluate((r) =>
    [...r.querySelectorAll<HTMLElement>('[role="tab"]')].map((t) => ({
      name: (t.getAttribute('aria-label') ?? t.textContent ?? '').replace(/[^\p{L} ?&]/gu, '').trim(),
      chosen: t.getAttribute('aria-selected') === 'true',
      stop: t.tabIndex,
      focused: document.activeElement === t
    }))
  );

/** what the row should be with the tab of this name chosen: it alone chosen, a stop and focused (a dialog that opens takes the focus for itself first, and hands it to the tab a moment later) */
const chosenIs = async (row: Locator, names: string[], name: string) =>
  expect.poll(() => rowOf(row)).toEqual(names.map((n) => ({ name: n, chosen: n === name, stop: n === name ? 0 : -1, focused: n === name })));

/** the row's panel: every tab controls it, the chosen tab names it, it is in the dialog and the row is not inside it */
async function panelOf(row: Locator) {
  const seen = await row.evaluate((r) => {
    const tabs = [...r.querySelectorAll<HTMLElement>('[role="tab"]')];
    const ids = [...new Set(tabs.map((t) => t.getAttribute('aria-controls')))];
    const panel = ids.length === 1 && ids[0] ? document.getElementById(ids[0]) : null;
    const chosen = tabs.filter((t) => t.getAttribute('aria-selected') === 'true');
    return {
      panels: ids.length,
      role: panel?.getAttribute('role'),
      namedBy: panel?.getAttribute('aria-labelledby'),
      chosen: chosen.map((t) => t.id),
      ids: new Set(tabs.map((t) => t.id)).size === tabs.length && tabs.every((t) => t.id),
      holdsRow: !!panel?.contains(r),
      follows: !!panel && !!(r.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING),
      inDialog: !!panel?.closest('.modal[role="dialog"]') && panel?.closest('.modal') === r.closest('.modal'),
      id: panel?.id ?? ''
    };
  });
  expect(seen.panels).toBe(1);
  expect(seen.role).toBe('tabpanel');
  expect(seen.chosen).toHaveLength(1);
  expect(seen.namedBy).toBe(seen.chosen[0]);
  expect(seen.ids).toBe(true);
  expect(seen.holdsRow).toBe(false);
  expect(seen.follows).toBe(true);
  expect(seen.inDialog).toBe(true);
  return row.page().locator(`[id="${seen.id}"]`);
}

/** the keys of a row, from its first tab: Right through every tab and around, Left back around, End and Home */
async function walk(page: Page, row: Locator, names: string[], shows: (name: string) => Promise<void>) {
  const last = names.length - 1;
  await row.getByRole('tab').first().focus();
  await chosenIs(row, names, names[0]);
  for (let k = 1; k <= last; k++) {
    await page.keyboard.press('ArrowRight');
    await chosenIs(row, names, names[k]);
    await shows(names[k]);
    await panelOf(row);
  }
  // around the end, and back around
  await page.keyboard.press('ArrowRight');
  await chosenIs(row, names, names[0]);
  await shows(names[0]);
  await page.keyboard.press('ArrowLeft');
  await chosenIs(row, names, names[last]);
  await shows(names[last]);
  for (let k = last - 1; k >= 0; k--) {
    await page.keyboard.press('ArrowLeft');
    await chosenIs(row, names, names[k]);
  }
  await page.keyboard.press('End');
  await chosenIs(row, names, names[last]);
  await page.keyboard.press('Home');
  await chosenIs(row, names, names[0]);
  await shows(names[0]);
  // at an end its own key changes nothing, and a key held with Ctrl or Shift is not the row's
  await page.keyboard.press('Home');
  await page.keyboard.press('Control+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await chosenIs(row, names, names[0]);
}

/** the row is one stop: Tab leaves it at once, and Shift+Tab comes back to the chosen tab */
async function oneStop(page: Page, row: Locator, names: string[], chosen: string) {
  await row.getByRole('tab', { name: chosen }).focus();
  await page.keyboard.press('Tab');
  expect((await rowOf(row)).filter((t) => t.focused)).toEqual([]);
  await page.keyboard.press('Shift+Tab');
  await chosenIs(row, names, chosen);
  await page.keyboard.press('Shift+Tab');
  expect((await rowOf(row)).filter((t) => t.focused)).toEqual([]);
  await page.keyboard.press('Tab');
  await chosenIs(row, names, chosen);
}

test('Learn’s tabs: Left and Right choose the neighbour, around the ends, Home and End the first and the last; one stop in the Tab order; each tab controls the panel the chosen one names', async ({ page }) => {
  await page.locator('.menu-row button', { hasText: 'Learn' }).click();
  const dialog = page.getByRole('dialog', { name: 'Learn' });
  await dialog.getByRole('tab', { name: /Theory/ }).click();
  const row = dialog.locator('.learn-tabs');
  const names = ['Techniques', 'Intuition', 'How to solve', 'Glossary', 'HoDoKu rating'];
  await expect(row.getByRole('tab')).toHaveText(names);
  const panel = await panelOf(row);
  // what each tab shows, in the panel
  const first: Record<string, string> = { Techniques: '.learn-search', Intuition: 'h4', 'How to solve': 'h4', Glossary: 'h4', 'HoDoKu rating': '.learn-points dt' };
  const texts: string[] = [];
  await walk(page, row, names, async (name) => {
    await expect(panel.locator(first[name]).first()).toBeVisible();
    // The current puzzle's PNG becomes available asynchronously. Reading
    // the whole rating panel can catch “Check another puzzle” on one visit
    // and “Save rating as PNG” on the next. Compare the explainer itself.
    const content = name === 'HoDoKu rating' ? panel.locator('.learn-points') : panel;
    const sample = (await content.innerText()).trim().slice(0, 60);
    expect(sample).not.toBe('');
    texts.push(sample);
  });
  // Five distinct bodies, even without prefixing them with the tab names.
  expect(new Set(texts).size).toBe(names.length);
  await oneStop(page, row, names, 'Techniques');
  // a press chooses as before, and the tab pressed is the row's stop
  await row.getByRole('tab', { name: 'Glossary' }).click();
  await chosenIs(row, names, 'Glossary');
  await page.keyboard.press('ArrowRight');
  await chosenIs(row, names, 'HoDoKu rating');
  // the row itself scrolls nothing: Home and End are the row's, not the dialog's
  const top = await dialog.evaluate((d) => d.scrollTop);
  await page.keyboard.press('Home');
  await chosenIs(row, names, 'Techniques');
  expect(await dialog.evaluate((d) => d.scrollTop)).toBeLessThanOrEqual(top);
});

test('Practice and Theory: a key chooses the other part, whose dialog opens with the focus on its tab; the rest of the dialog is the tab’s panel; closed, the focus is back on Learn', async ({ page }) => {
  const opener = page.locator('.menu-row button', { hasText: 'Learn' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Learn' });
  const row = dialog.locator('.hub-tabs');
  const names = ['Practice', 'Theory'];
  await expect(row).toHaveAttribute('aria-label', 'Learn');
  await expect(dialog).toContainText('Pick any technique to practise');
  const shows = async (name: string) => {
    const panel = await panelOf(row);
    if (name === 'Practice') {
      await expect(panel).toContainText('Pick any technique to practise');
      await expect(dialog.locator('.learn-tabs')).toHaveCount(0);
    } else {
      // Theory's panel holds the guide's own tab row and its panel
      await expect(panel.locator('.learn-tabs')).toBeVisible();
      await expect(panel.getByRole('tabpanel')).toHaveCount(1);
      await panelOf(dialog.locator('.learn-tabs'));
    }
  };
  await shows('Practice');
  await walk(page, row, names, shows);
  await oneStop(page, row, names, 'Practice');
  // in Theory the two rows are a stop each: Tab goes from the one to the other's chosen tab
  await page.keyboard.press('ArrowRight');
  await chosenIs(row, names, 'Theory');
  await page.keyboard.press('Tab');
  await expect(dialog.locator('.learn-tabs [role="tab"][aria-selected="true"]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await chosenIs(row, names, 'Theory');
  // a press chooses as before, the dialog that opens taking the focus as a dialog does
  await row.getByRole('tab', { name: /Practice/ }).click();
  await expect(dialog).toContainText('Pick any technique to practise');
  await expect(row.getByRole('tab', { name: /Practice/ })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog).toBeFocused();
  // and a later opening by a press is not handed the focus a key asked for before
  await row.getByRole('tab', { name: /Practice/ }).focus();
  await page.keyboard.press('ArrowRight');
  await chosenIs(row, names, 'Theory');
  await row.getByRole('tab', { name: /Practice/ }).click();
  await expect(dialog).toContainText('Pick any technique to practise');
  await expect(dialog).toBeFocused();
  await row.getByRole('tab', { name: /Theory/ }).click();
  await expect(dialog.locator('.learn-tabs')).toBeVisible();
  await expect(dialog).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

/** the middle of a cell of the board */
const cellBox = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};

/** Learn opened on Practice, and the first Right of the page load on its tab: Theory, chosen and focused */
async function firstRight(page: Page) {
  await page.locator('.menu-row button', { hasText: 'Learn' }).click();
  const dialog = page.getByRole('dialog', { name: 'Learn' });
  const row = dialog.locator('.hub-tabs');
  await expect(dialog).toContainText('Pick any technique to practise');
  await row.getByRole('tab', { name: /Practice/ }).focus();
  await page.keyboard.press('ArrowRight');
  await chosenIs(row, ['Practice', 'Theory'], 'Theory');
  await expect(dialog.locator('.learn-tabs')).toBeVisible();
  return { dialog, row };
}

test('the first Right on Practice is the row’s alone: the cell selected on the board behind stays selected, with Left, Home and End after it', async ({ page }) => {
  const at = await cellBox(page, 0);
  await page.mouse.click(at.x, at.y);
  const status = page.locator('#board-status');
  await expect(status).toContainText('Row 1, column 1');
  const before = await status.innerText();
  const { row } = await firstRight(page);
  expect(await status.innerText()).toBe(before);
  // and back, the guide now fetched, and with the keys of the ends
  for (const [key, chosen] of [['ArrowLeft', 'Practice'], ['End', 'Theory'], ['Home', 'Practice'], ['Home', 'Practice']] as const) {
    await page.keyboard.press(key);
    await chosenIs(row, ['Practice', 'Theory'], chosen);
    expect(await status.innerText()).toBe(before);
  }
});

test('the first Right on Practice with a hint being walked: the walk stays on its step', async ({ page }) => {
  // a chain of eight steps, loaded by Import (the grouped chain of the guide's examples)
  const ex = JSON.parse(new TextDecoder().decode(readFileSync('src/content/examples.json'))).AIC_GROUPED as { values: string; cands: number[] };
  const cells = Array.from({ length: 81 }, (_, i) => ({ value: Number(ex.values[i]), corner: 0, center: Number(ex.values[i]) ? 0 : ex.cands[i], excluded: 0 }));
  await page.locator('.menu-row button', { hasText: 'Import' }).click();
  const load = page.getByRole('dialog', { name: 'Import a puzzle' });
  await load.locator('textarea').fill(formatPencilGrid(cells, false, 'exhaustive'));
  await load.getByRole('button', { name: 'Load puzzle' }).click();
  await expect(load).toBeHidden();
  await page.getByRole('button', { name: /Hint/ }).first().click();
  const use = page.getByRole('button', { name: 'Use Hint' });
  if (await use.count()) await use.click();
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('button', { name: 'Walk through it' }).click();
  const count = page.locator('.hint-walk-count');
  await expect(count).toContainText('1 of 8');
  const before = await count.innerText();
  await firstRight(page);
  expect(await count.innerText()).toBe(before);
  // closed, the same key is the walk's again
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(count).toContainText('2 of 8');
});

test('the guide slow to arrive: a Right on Practice still ends with the focus on Theory’s tab', async ({ page }) => {
  // the guide's code, a second and a half on its way (a first opening on a slow line)
  let fetched = 0;
  await page.route('**/assets/Learn-*.js', async (r) => {
    fetched++;
    await new Promise((done) => setTimeout(done, 1600));
    await r.continue();
  });
  const started = Date.now();
  const { dialog, row } = await firstRight(page);
  expect(fetched).toBe(1);
  expect(Date.now() - started).toBeGreaterThanOrEqual(1600);
  await expect(dialog.locator('.learn-tabs')).toBeVisible();
  await chosenIs(row, ['Practice', 'Theory'], 'Theory');
});

test('Why sudokUI?: its two tabs answer to the same keys, side by side and stacked on a zoomed phone', async ({ page }) => {
  await page.locator('.gear').click();
  await page.locator('.project-links a', { hasText: 'Why sudokUI?' }).click();
  const dialog = page.getByRole('dialog', { name: 'Why sudokUI?' });
  const row = dialog.getByRole('tablist', { name: 'Why sudokUI?' });
  const names = ['Why sudokUI?', 'YouTubers'];
  await expect(row.getByRole('tab')).toHaveText(names);
  const panel = await panelOf(row);
  const shows = async (name: string) => {
    await expect(panel.locator('.creators')).toHaveCount(name === 'YouTubers' ? 1 : 0);
    await expect(panel.locator('.dialog-note').first()).toBeVisible();
  };
  await walk(page, row, names, shows);
  await oneStop(page, row, names, 'Why sudokUI?');
  await row.getByRole('tab', { name: 'YouTubers' }).click();
  await chosenIs(row, names, 'YouTubers');
  // a 320 px phone at 200%: the tabs stand one over the other, and the keys are the same
  await page.setViewportSize({ width: 160, height: 640 });
  const boxes = await row.getByRole('tab').evaluateAll((all) => all.map((t) => t.getBoundingClientRect().top));
  expect(boxes[1]).toBeGreaterThan(boxes[0]);
  await page.keyboard.press('ArrowLeft');
  await chosenIs(row, names, 'Why sudokUI?');
  await page.keyboard.press('End');
  await chosenIs(row, names, 'YouTubers');
});

test('the rows that are a choice of one among several keep their own keys: native radios in a radio group answer to the arrows, the mode row’s toggles to a press', async ({ page }) => {
  // the Share dialog's What switch and How tiles
  await page.locator('.menu-row button', { hasText: 'Share' }).click();
  const share = page.getByRole('dialog');
  for (const group of ['.share-what', '.share-ways']) {
    const g = share.locator(group);
    await expect(g).toHaveAttribute('role', 'radiogroup');
    expect(await g.locator('input[type="radio"]').count()).toBeGreaterThanOrEqual(2);
    expect(await g.locator('input:not([type="radio"]), [role="tab"]').count()).toBe(0);
    // one name for the group's radios: the browser moves between them with the arrows
    expect(new Set(await g.locator('input[type="radio"]').evaluateAll((all) => all.map((i) => (i as HTMLInputElement).name))).size).toBe(1);
  }
  const ways = share.locator('.share-ways input[type="radio"]');
  await ways.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(ways.nth(1)).toBeFocused();
  await expect(ways.nth(1)).toBeChecked();
  await page.keyboard.press('ArrowLeft');
  await expect(ways.first()).toBeChecked();
  await share.locator('.modal-head .close-btn').click();
  // the New game menu's Aim chips
  await page.locator('.menu-row button', { hasText: 'New' }).click();
  const aim = page.getByRole('dialog').getByRole('radiogroup', { name: 'Level' });
  const chips = aim.locator('input[type="radio"]');
  await expect(chips).toHaveCount(6);
  await chips.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(chips.nth(1)).toBeChecked();
  await page.getByRole('dialog').locator('.modal-head .close-btn').click();
  // the mode row: four toggles that say which is pressed, each a stop, and the board's arrows are the board's
  const modes = page.locator('.mode-btn:not(.multi)');
  await expect(modes).toHaveCount(4);
  expect(await modes.evaluateAll((all) => all.map((b) => [b.getAttribute('role'), b.getAttribute('aria-pressed'), (b as HTMLElement).tabIndex]))).toEqual([
    [null, 'true', 0],
    [null, 'false', 0],
    [null, 'false', 0],
    [null, 'false', 0]
  ]);
});
