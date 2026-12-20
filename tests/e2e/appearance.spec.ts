import { expect, test, type Page } from '@playwright/test';
import { parseGrid } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { PNG } from 'pngjs';

const puzzle = '..9347.1..24......57........4627......75.46......6914........75......89..9.1254..';

async function open(page: Page, root = '/') {
  await page.clock.setFixedTime(new Date('2026-10-20T12:00:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    // A player returning with a board preference saved before app fonts existed.
    if (!localStorage.getItem('sudokui-settings-v1')) {
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({
        state: { font: 'mono', theme: 'dark', themePicked: true, langNewsSeen: true }, version: 2
      }));
    }
  });
  await page.goto(`${root}#p=${puzzle}`);
  await expect(page.locator('svg.board text').first()).toBeVisible();
}

for (const [width, height, path] of [[320, 568, '/fr/'], [1366, 768, '/']] as const) {
  test(`the build links sit left of the dedication and match Settings at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, path);
    const footer = page.locator('.app-footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator('nav,button')).toHaveCount(0);
    const label = footer.locator('.dedication');
    await expect(label).toContainText('thth');
    const version = footer.getByRole('link').first();
    const tag = await version.innerText();
    expect(tag).toMatch(/^v\d+\.\d+\.\d+/);
    await expect(version).toHaveAttribute('href', 'https://github.com/AImenes/sudokUI/tags');
    const links = await footer.locator('a').evaluateAll((anchors) => anchors.map(a => (a as HTMLAnchorElement).href));
    if (links.length === 2) {
      const revision = footer.getByRole('link').last();
      const short = await revision.innerText();
      expect(short).toMatch(/^[a-f0-9]{7}$/);
      expect(links[1]).toMatch(/^https:\/\/github\.com\/AImenes\/sudokUI\/commit\/[0-9a-f]{7,40}$/);
      expect(links[1].split('/').pop()!.startsWith(short)).toBe(true);
    }
    const left = (await footer.locator('.build-links').boundingBox())!;
    const right = (await label.boundingBox())!;
    expect(left.x + left.width).toBeLessThan(right.x);
    expect(Math.abs(left.y + left.height / 2 - right.y - right.height / 2)).toBeLessThan(2);
    const muted = await label.evaluate(el => getComputedStyle(el).color);
    for (const link of await footer.locator('a').all()) await expect(link).toHaveCSS('color', muted);
    await page.locator('.topbar .gear').click();
    const settings = page.locator('.settings-dialog');
    const project = settings.locator('.project-links');
    await expect(project.locator('a[href="' + path + 'learn/"]')).toHaveAttribute('target', '_blank');
    await expect(project.locator('a[href="https://github.com/AImenes/sudokUI"]')).toHaveAttribute('rel', 'noreferrer');
    await expect(settings.locator('.project-links > *')).toHaveCount(6);
    await expect(settings.locator('.project-links a[href$="/issues"]')).toHaveCount(1);
    expect(await settings.locator('.build-links a').evaluateAll((anchors) =>
      anchors.map(a => (a as HTMLAnchorElement).href))).toEqual(links);
  });
}

for (const width of [320, 1366]) {
  test(`the hint order help compares both options without changing either at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 768 });
    await open(page);
    await page.locator('.topbar .gear').click();
    await page.locator('.pref-index [data-section="hints"]').click();
    const order = page.getByRole('group', { name: 'Hints and Steps use', exact: true });
    const help = order.getByRole('button', { name: 'How these choices affect hints' });
    const note = order.locator('#hint-order-note');
    const chosen = order.locator('[aria-pressed=true]');
    const label = await chosen.innerText();
    await expect(help).toHaveAttribute('aria-expanded', 'false');
    await expect(note).toBeHidden();
    await help.click();
    await expect(help).toHaveAttribute('aria-expanded', 'true');
    await expect(note).toBeVisible();
    await expect(note).toContainText('different path');
    await expect(note).toContainText('crux');
    await expect(note.locator('dt')).toHaveText(await order.locator('[aria-pressed]').allTextContents());
    await expect(chosen).toHaveText(label);
    await help.press('Space');
    await expect(note).toBeHidden();
    await expect(chosen).toHaveText(label);
  });
}

test('app and board typefaces can be chosen independently offline and survive a relaunch', async ({ page, context }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('data-font', 'mono');
  await expect(page.locator('html')).toHaveAttribute('data-app-font', 'classic');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.reload();
  const boardDigit = page.locator('svg.board text').first();
  await expect(boardDigit).toHaveCSS('font-family', /monospace/);
  const ui = page.locator('body');
  const original = await ui.evaluate(el => getComputedStyle(el).fontFamily);
  await page.locator('.topbar .gear').click();
  const options = page.locator('.settings-dialog .font-options');
  await expect(options.first().locator('button')).toHaveCount(9);
  await options.first().getByRole('button', { name: 'Bitter' }).click();
  await expect(boardDigit).toHaveCSS('font-family', /Bitter/);
  await expect(ui).toHaveCSS('font-family', original);
  await options.last().getByRole('button', { name: 'DM Sans' }).click();
  await expect(ui).toHaveCSS('font-family', /DM Sans/);
  await expect(boardDigit).toHaveCSS('font-family', /Bitter/);
  await page.reload();
  await expect(ui).toHaveCSS('font-family', /DM Sans/);
  await expect(boardDigit).toHaveCSS('font-family', /Bitter/);
  expect(await page.evaluate(async () => {
    const faces = await Promise.all([document.fonts.load('600 18px Bitter', '1478'), document.fonts.load('16px "DM Sans"')]);
    return faces.every(list => list.length > 0 && list.every(f => f.status === 'loaded'));
  })).toBe(true);
});

for (const [root, label] of [
  ['/', 'Fill once'], ['/nb/', 'Fyll én gang'], ['/es/', 'Rellenar una vez'],
  ['/de/', 'Einmal füllen'], ['/fr/', 'Remplir une fois']
]) {
  test(`both candidate actions fit and have distinct touch targets in ${root}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, root);
    const row = page.locator('#assist-buttons .candidate-row');
    const fill = row.getByRole('button', { name: label, exact: true });
    await fill.scrollIntoViewIfNeeded();
    const a = (await row.locator('button[aria-pressed]').boundingBox())!;
    const f = (await fill.boundingBox())!;
    expect(f.y).toBeCloseTo(a.y, 0);
    expect(f.width).toBeGreaterThanOrEqual(44);
    expect(f.height).toBeGreaterThanOrEqual(44);
    expect(a.width).toBeGreaterThan(f.width);
    expect(a.x + a.width).toBeLessThan(f.x);
    expect(f.x + f.width).toBeLessThanOrEqual(320);
    expect(await row.locator('button').evaluateAll(buttons => buttons.every(b => b.scrollWidth <= b.clientWidth + 1))).toBe(true);
    if (root === '/') {
      const order = page.locator('#assist-buttons .action-row').first().locator('button > span:last-child');
      await expect(order).toHaveText(['Check', 'Hint', 'Scan', 'Steps', 'Chain']);
      await fill.click();
      await page.getByRole('button', { name: 'Use Fill once' }).click();
      await expect(row.locator('button[aria-pressed]')).toHaveAttribute('aria-pressed', 'false');
    }
  });
}

test('a preset is the combination of the five controls below it, with no change to play', async ({ page }) => {
  await open(page);
  const html = page.locator('html');
  await page.locator('.topbar .gear').click();
  const settings = page.locator('.settings-dialog');
  const presets = settings.locator('.pref-presets');
  const current = presets.locator('output');
  const snapshot = () => page.evaluate(() => {
    const { theme, mark, themePicked, themeBefore, themeSeason, buttonStyle, beforeWinter, customAppearance, winterCustom, font, appFont, ...play } =
      JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state;
    return play;
  });
  const before = await snapshot();
  await expect(current).toHaveText('Custom');
  await expect(presets.getByText(/Winter Night|Christmas Eve/)).toHaveCount(0);
  await presets.getByText('Terminal').click();
  await expect(html).toHaveAttribute('data-theme', 'forest');
  await expect(html).toHaveAttribute('data-font', 'mono');
  await expect(html).toHaveAttribute('data-app-font', 'classic');
  await expect(html).toHaveAttribute('data-buttons', 'smooth');
  await expect(html).toHaveClass(/custom-mark/);
  await expect(page.locator('link[rel=icon][type="image/svg+xml"]')).toHaveAttribute('href', /^data:image\/svg\+xml/);
  await settings.locator('.button-choice').getByText('Regular').click();
  await expect(current).toHaveText('Custom');
  await expect(presets.locator('[aria-pressed=true]')).toHaveText(/Custom/);
  await settings.locator('.button-choice').getByText('Smoothened').click();
  await expect(current).toHaveText('Terminal');
  await presets.getByRole('button', { name: 'Charcoal', exact: true }).click();
  await expect(current).toHaveText('Charcoal');
  await expect(html).toHaveAttribute('data-theme', 'charcoal');
  await expect(html).toHaveAttribute('data-buttons', 'smooth');
  await expect(html).not.toHaveClass(/custom-mark/);
  await expect(page.locator('link[rel=icon][type="image/svg+xml"]')).toHaveAttribute('href', '/icon.svg');
  expect(await snapshot()).toEqual(before);
});

test.describe('phone preset selection', () => {
  test.use({ isMobile: true, hasTouch: true });

  for (const width of [320, 390]) {
    test(`the selected preset stays on one line at ${width}px across font changes`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.clock.setFixedTime(new Date('2027-11-12T12:00:00Z'));
      await page.goto(`/#p=${puzzle}`);
      await page.locator('.topbar .gear').tap();
      await page.locator('.pref-index [data-section="appearance"]').tap();
      const presets = page.locator('.pref-presets');
      const current = presets.locator('output');
      for (const name of ['Original', 'Paper', 'Petal', 'Terminal', 'Christmas Eve', 'Winter Night', 'Charcoal']) {
        await presets.getByRole('button', { name, exact: true }).tap();
        await expect(current).toHaveText(name);
        // Chromium can fit the name even when WebKit breaks off its last letter.
        await expect(current).toHaveCSS('white-space', 'nowrap');
        const fits = await current.evaluate(async el => {
          await document.fonts.ready;
          const row = el.parentElement!;
          return el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)) &&
            row.scrollWidth <= row.clientWidth + 1;
        });
        expect(fits, name).toBe(true);
      }
    });
  }
});

test('a fresh install uses Charcoal and the winter preset gives the other choices back in January', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-11-01T12:00:00Z'));
  await page.goto(`/#p=${puzzle}`);
  const html = page.locator('html');
  await expect(page).toHaveTitle('sudokUI | 234');
  await expect(html).toHaveAttribute('data-theme', 'charcoal');
  await expect(html).toHaveAttribute('data-buttons', 'smooth');
  await expect(page.locator('.topbar .rating-gauge')).toHaveCount(0);
  await page.locator('.topbar .gear').click();
  await page.locator('.pref-presets').getByText('Terminal').click();
  await page.locator('.pref-presets').getByText('Christmas Eve').click();
  await expect(html).toHaveAttribute('data-theme', 'christmas');
  await expect(html).toHaveAttribute('data-font', 'hand');
  await expect(html).toHaveClass(/custom-mark/);
  const winter = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href');
  await page.locator('.pref-presets').getByText('Winter Night').click();
  await expect(html).toHaveAttribute('data-theme', 'night');
  await expect(html).not.toHaveClass(/custom-mark/);
  await page.locator('.theme-choice').getByRole('button', { name: 'Christmas', exact: true }).click();
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', winter!);
  await page.locator('.pref-presets').getByText('Christmas Eve').click();
  await page.locator('.font-options').first().getByText('Bitter').click();
  await page.clock.setFixedTime(new Date('2028-01-01T12:00:00Z'));
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'forest');
  await expect(html).toHaveAttribute('data-buttons', 'smooth');
  await expect(html).toHaveAttribute('data-font', 'bitter');
  await expect(html).toHaveAttribute('data-app-font', 'classic');
  await page.locator('.topbar .gear').click();
  await expect(page.locator('.pref-presets').getByText(/Winter Night|Christmas Eve/)).toHaveCount(0);
  const selectedMark = page.locator('.pref-marks button[aria-pressed=true]');
  await expect(selectedMark).toBeVisible();
  await expect(selectedMark).toHaveText('Terminal');
  await page.locator('.pref-marks summary').filter({ hasText: /^Logo and tab icon$/ }).click();
  await expect(selectedMark).toBeHidden();
  await page.locator('.pref-done').click();
  await page.locator('.topbar .gear').click();
  await expect(selectedMark).toBeVisible();
});

test('a plain first visit opens the Easy S and a reload preserves an entry', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
  await page.goto('/');
  await expect(page.locator('.game-meta .level-badge')).toHaveText('Easy');
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state);
  const { info } = await saved();
  expect(info.puzzle.replace(/[1-9]/g, '#')).toBe(puzzle.replace(/[1-9]/g, '#'));
  await expect(page).toHaveTitle('sudokUI | ' + info.score);
  const digit = solve(parseGrid(info.puzzle)!)!.values[0];
  const board = page.locator('svg.board');
  const size = (await board.boundingBox())!.width;
  await board.click({ position: { x: size / 18, y: size / 18 } });
  await page.keyboard.press('Digit' + digit);
  await expect.poll(async () => (await saved()).cells[0].value).toBe(digit);
  await page.reload();
  // Reloading a started game covers the board until the player resumes.
  await page.locator('.resume-btn').click();
  await expect(page.locator('.board-digit').first()).toHaveText(String(digit));
  expect((await saved()).info.puzzle).toBe(info.puzzle);
});

test('visible header drawings line up with the clock on phone, tablet and desktop', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
  await page.goto(`/#p=${puzzle}`);
  await expect(page.locator('.score-btn strong')).toHaveText('234');
  await page.evaluate(() => document.fonts.ready);
  // The button boxes were centered even when the drawings were 4px high.
  // Check the ink on the plain Charcoal bar, including its fallback text.
  const inkCenter = (image: ReturnType<typeof PNG.sync.read>) => {
    let first = image.height;
    let last = -1;
    for (let i = 0; i < image.data.length; i += 4) {
      if (image.data[i] + image.data[i + 1] + image.data[i + 2] < 300) continue;
      const y = Math.floor(i / (image.width * 4));
      first = Math.min(first, y);
      last = Math.max(last, y);
    }
    expect(last).toBeGreaterThanOrEqual(first);
    return (first + last + 1) / 2;
  };
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    const inkY = async (selector: string) => {
      const item = page.locator(selector);
      const pixels = PNG.sync.read(await item.screenshot({ scale: 'css' }));
      return Math.floor((await item.boundingBox())!.y) + inkCenter(pixels);
    };
    const timer = await inkY('.topbar-right .timer');
    for (const icon of ['pause', 'help', 'settings', ...(width > 560 ? ['presets'] : [])]) {
      const y = await inkY(`.topbar-right [data-sign="${icon}"]`);
      expect(Math.abs(y - timer), `${icon} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});

test.describe('optional poodle below the grid', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const width of [320, 390, 1366]) {
    test(`all nine bottom cells receive a single touch and the poodle keeps her position at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
      await page.addInitScript(() => localStorage.setItem('sudokui-settings-v1', JSON.stringify({
        state: { theme: 'charcoal', buttonStyle: 'smooth', font: 'dm', appFont: 'dm', showPoodle: true }, version: 3
      })));
      await page.goto('/');
      const slider = page.getByRole('slider', { name: 'Nutella the poodle' });
      const poodle = page.locator('img.poodle');
      await expect(poodle).toBeVisible();
      const board = (await page.locator('svg.board').boundingBox())!;
      const pet = (await poodle.boundingBox())!;
      expect(pet.y).toBeGreaterThanOrEqual(board.y + board.height);
      for (let col = 0; col < 9; col++) {
        await page.touchscreen.tap(board.x + board.width * (col + 0.5) / 9, board.y + board.height * 8.5 / 9);
        await expect(page.locator('#board-status')).toContainText(`Row 9, column ${col + 1}:`);
      }
      const y = pet.y + pet.height / 2;
      await page.mouse.move(pet.x + pet.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(board.x + board.width / 2, y, { steps: 5 });
      await page.mouse.up();
      await expect(slider).toHaveValue('50');
      await slider.press('ArrowLeft');
      await expect(slider).toHaveValue('49');
      await expect(page.locator('#board-status')).toContainText('Row 9, column 9:');
      await page.getByRole('button', { name: 'Pause game' }).click();
      await expect(poodle).toBeHidden();
      await page.locator('.resume-btn').click();
      await expect(slider).toHaveValue('49');
      await page.setViewportSize({ width: width === 320 ? 768 : 320, height: 700 });
      const newBoard = (await page.locator('svg.board').boundingBox())!;
      const newPet = (await poodle.boundingBox())!;
      expect(Math.abs(newPet.x - newBoard.x - 0.49 * (newBoard.width - newPet.width))).toBeLessThan(2);
    });
  }
});

test('the header and Settings both return to the same personal combination after reload', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-17T12:00:00Z'));
  await page.goto('/');
  const html = page.locator('html');
  const cycle = page.locator('.topbar .theme-btn');
  const gear = page.locator('.topbar .gear');
  const custom = page.locator('.pref-presets').getByRole('button', { name: 'Custom' });
  await expect(cycle).toHaveAccessibleName('Switch to Original');
  await gear.click();
  await expect(custom).toHaveCount(0);
  await page.locator('.theme-choice').getByText('Match device').click();
  await page.locator('.font-options').first().getByText('Bitter').click();
  await page.locator('.font-options').last().getByText('Classic').click();
  await page.locator('.button-choice').getByText('Regular').click();
  await page.locator('.pref-marks').getByRole('button', { name: 'Graph' }).click();
  await expect(custom).toHaveAttribute('aria-pressed', 'true');
  const icon = page.locator('link[rel=icon][type="image/svg+xml"]');
  const savedTab = await icon.getAttribute('href');
  await page.locator('.pref-done').click();
  for (const next of ['Charcoal', 'Original', 'Paper', 'Petal', 'Terminal']) {
    await expect(cycle).toHaveAccessibleName('Switch to ' + next);
    await cycle.click();
  }
  await page.reload();
  await expect(cycle).toHaveAccessibleName('Switch to Custom');
  await page.emulateMedia({ colorScheme: 'light' });
  await cycle.click();
  const restored = async () => {
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-font', 'bitter');
    await expect(html).toHaveAttribute('data-app-font', 'classic');
    await expect(html).toHaveAttribute('data-buttons', 'regular');
    expect(await icon.getAttribute('href')).toBe(savedTab);
  };
  await restored();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await cycle.click();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: 'light' });
  await gear.click();
  await page.locator('[data-section="appearance"]').click();
  await custom.click();
  await restored();
});

test('Hand keeps its system fonts, Kalam and Thin are separate board choices', async ({ page }) => {
  await open(page);
  const html = page.locator('html');
  const gear = page.locator('.topbar .gear');
  const digit = page.locator('svg.board .board-digit').first();
  const faces = page.locator('.board-faces');
  await gear.click();
  await faces.getByRole('button', { name: 'Hand', exact: true }).click();
  await expect(digit).toHaveCSS('font-family', /Noteworthy.*Bradley Hand.*Segoe Print/);
  await faces.getByText('Kalam').click();
  await expect(digit).toHaveCSS('font-family', /^Kalam/);
  await faces.getByText('Thin').click();
  await expect(html).toHaveAttribute('data-font', 'thin');
  await expect(html).toHaveAttribute('data-app-font', 'classic');
  await expect(digit).toHaveCSS('font-weight', '280');
  await page.locator('.pref-done').click();
  await page.locator('svg.board').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('Digit6');
  await expect(page.locator('svg.board .board-digit').first()).toHaveCSS('font-weight', '220');
  await page.locator('.candidate-row button').first().click();
  await page.getByRole('button', { name: 'Use Auto candidates' }).click();
  await expect(page.locator('svg.board text[font-size="23"]').first()).toHaveCSS('font-weight', '400');
});

test('Smoothened groups all seven tools under one visible warning and keeps both rows reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2027-10-15T12:00:00Z'));
  await page.goto('/');
  const tools = page.locator('#assist-buttons');
  await expect(page.locator('.assist-zone .zone-note')).toHaveText('Each tool counts as help');
  await expect(tools.locator('button')).toHaveCount(7);
  await expect(tools.locator('.row-sub')).toHaveCount(0);
  await expect(tools.locator('.sr-only')).toHaveText(['Reveals logic', 'Writes marks for you']);
  expect(await tools.locator('button').evaluateAll(buttons => buttons.every(b => b.getBoundingClientRect().height >= 44))).toBe(true);
  await expect(page.locator('.menu-row')).toBeInViewport({ ratio: 1 });
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="appearance"]').click();
  await page.locator('.button-choice').getByRole('button', { name: 'Regular' }).click();
  await page.locator('.pref-done').click();
  await expect(page.locator('.assist-zone .zone-note')).toHaveText('everything in this box counts as help');
  await expect(tools.locator('.row-sub')).toHaveText(['Reveals logic', 'Writes marks for you']);
});

test('Regular and Smoothened draw the same actions on the board, in Help and in the style preview', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 });
  await open(page);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-buttons', 'regular');
  const signs = [
    'pause', 'presets', 'help', 'settings', 'new', 'learn', 'import', 'share', 'restart',
    'undo', 'redo', 'erase', 'check', 'hint', 'scan', 'steps', 'chain', 'auto', 'fill'
  ];
  const gameIcons = page.locator('.topbar .painted, .side .painted');
  expect(await gameIcons.evaluateAll(icons => icons.map(i => i.parentElement!.dataset.sign).sort())).toEqual([...signs].sort());
  const erase = page.locator('.edit-row [data-sign="erase"]');
  const eye = page.locator('.edit-row .eye-icon');
  await expect(erase.locator('path').first()).toHaveCSS('fill', 'rgb(233, 150, 156)');
  await expect(eye.locator('circle')).toHaveCSS('fill', 'rgb(135, 185, 232)');
  await expect(page.locator('.edit-row .swap-icon')).toBeVisible();
  await page.locator('.hide-btn').click();
  await expect(eye.locator('path')).toHaveCount(2);
  await expect(eye.locator('circle')).toHaveCSS('fill', 'none');
  await page.keyboard.press('e');
  await expect(eye.locator('path')).toHaveCount(1);
  await page.locator('.topbar [data-sign="help"]').click();
  const help = page.locator('.info-dialog');
  await expect(help.locator('[data-sign="erase"] .painted')).toBeVisible();
  await expect(help.locator('.eye-icon circle')).toHaveCSS('fill', 'rgb(135, 185, 232)');
  await page.keyboard.press('Escape');
  await page.locator('.gear').click();
  await page.locator('.button-choice button').last().click();
  await expect(page.locator('[data-icons="regular"] .painted')).toHaveCount(3);
  await expect(page.locator('[data-icons="smooth"] .painted')).toHaveCount(0);
  await page.locator('.pref-done').click();
  await expect(gameIcons).toHaveCount(0);
  expect(await erase.evaluate(el => getComputedStyle(el, '::before').maskImage)).not.toBe('none');
  await expect(page.locator('.edit-row .swap-icon')).toBeVisible();
  await expect(eye).toBeVisible();
  await page.locator('.gear').click();
  await page.locator('.button-choice button').first().click();
  await page.locator('.pref-done').click();
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(erase.locator('svg')).toBeHidden();
  await expect(erase).toHaveText('⌫');
  await expect(erase).not.toHaveCSS('font-size', '0px');
});

test.describe('Pause from below the board', () => {
  test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  test('Resume is reachable and gives a short phone its place back', async ({ page }) => {
    await open(page);
    const layout = page.locator('.layout');
    const pause = page.locator('.topbar [data-sign="pause"]');
    const y = await layout.evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    expect(y).toBeGreaterThan(120);
    await pause.tap();
    const resume = page.locator('.pause-card .resume-btn');
    await expect(resume).toBeInViewport({ ratio: 1 });
    await resume.tap();
    await expect.poll(() => layout.evaluate(el => el.scrollTop)).toBe(y);
    await pause.tap();
    await layout.evaluate(el => el.scrollTop = 70);
    await page.locator('.topbar [data-sign="resume"]').tap();
    await expect.poll(() => layout.evaluate(el => el.scrollTop)).toBe(70);
  });
});

for (const [theme, width, height, path] of [['night', 320, 568, '/de/'], ['christmas', 390, 844, '/']] as const) {
  test(`the calendar keeps the current door and exit in reach in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
    await page.addInitScript(theme => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({
        state: { theme, themePicked: true, langNewsSeen: true, buttonStyle: 'smooth' }, version: 3
      }));
    }, theme);
    await page.goto(path);
    await page.locator('.menu-row button').first().click();
    await page.locator('.today-card.advent').click();
    const calendar = page.locator('.advent-dialog');
    await expect(calendar.locator('.advent-door')).toHaveCount(24);
    const current = calendar.locator('[aria-current="date"]');
    await expect(current.locator('.advent-rating')).toBeVisible();
    await expect(current).toBeInViewport({ ratio: 1 });
    expect(await calendar.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    await calendar.evaluate(node => node.scrollTop = node.scrollHeight);
    const close = calendar.locator('.close-btn');
    await expect(close).toBeInViewport({ ratio: 1 });
    await close.click();
    await expect(calendar).toHaveCount(0);
  });
}

test.describe('touch menu alignment', () => {
  test.use({ hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  for (const style of ['regular', 'smooth']) {
    test(`the French menu fits and mode labels are centred with ${style} controls`, async ({ page }) => {
      await page.addInitScript((buttonStyle) => {
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({
          state: { buttonStyle, appFont: buttonStyle === 'regular' ? 'classic' : 'dm', theme: 'charcoal', themePicked: true, lang: 'fr', langNewsSeen: true },
          version: 3
        }));
      }, style);
      await open(page, '/fr/');
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of [[320, 568], [390, 844], [568, 320], [1180, 820]]) {
        await page.setViewportSize({ width, height });
        const menu = page.locator('.menu-row button');
        await expect(menu.last()).toHaveText(/Recommencer$/);
        const positions = await menu.evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect()));
        expect(new Set(positions.map((r) => r.top)).size, String(width)).toBe(1);
        expect(positions.every((r) => r.left >= 0 && r.right <= width + 0.5 && r.width >= 44 && r.height >= 44)).toBe(true);
        const offsets = await page.locator('.mode-row > .mode-btn').evaluateAll((modes) => modes.map((mode) => {
          const range = document.createRange();
          range.selectNodeContents(mode.firstChild!);
          const label = range.getBoundingClientRect();
          const box = mode.getBoundingClientRect();
          return Math.abs((box.top + box.bottom - label.top - label.bottom) / 2);
        }));
        expect(offsets).toHaveLength(4);
        expect(Math.max(...offsets)).toBeLessThanOrEqual(2);
      }
    });
  }
});
