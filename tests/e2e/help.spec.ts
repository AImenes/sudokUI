/**
 * The help the ⓘ opens, in a real browser on the production build
 * (src/ui/SettingsInfo.tsx, InfoDialog, and src/ui/buttonHelp.tsx; the
 * owner, December 2026: "improve the information circle content such that
 * human eye is more intrigued on entry. Not met by wall of text but rather
 * controls and explanations, and should be easily found also on phones").
 * What it says, entry by entry and point by point, is tests/help.test.ts;
 * here, how it is drawn and used: a phone's first view is the title and
 * the controls with their lines; the legend follows the screen it is
 * opened over (where the menu row is, whether the bar has a theme button,
 * whether there is a Multi switch) and its copies look as the controls do,
 * cannot be pressed and are not read out; nothing longer than two lines is
 * on show before a tap, at any size, in any of the three languages; an
 * entry and a part open on a tap, Enter or Space, several at once, and the
 * browser's find-in-page still reaches a closed one; rows a finger can
 * hit, one column on a phone and two at a desk, no sideways scroll at
 * 320 px or zoomed to 160 px; read in every theme, light and dark; and the
 * links inside still go where they went. Under the title a chip to each
 * part: two lines of them on a Pixel 7 in English, three at the most on a
 * phone in any of the languages, and a tap, Enter or Space on one opens its
 * part, brings it to the top of the dialog and puts the focus on its
 * heading's button. And what the review of December 2026 found: the help
 * opens on a browser that refuses a lookbehind, a copy of the top bar's
 * wears the bar's own inks in the Christmas look, and over a paused game
 * the pause button's copy shows the sign to go on.
 */
import { test, expect, Page, Locator, devices } from '@playwright/test';
import { gameOnBoard } from './ready';
import { finished, RATING } from './progress';

test.use({ serviceWorkers: 'block' });

const OPENER = { en: 'How to play, modes and shortcuts', nb: 'Slik spiller du, moduser og hurtigtaster', es: 'Cómo jugar, modos y atajos' };
const TITLE = { en: 'How to play sudokUI', nb: 'Slik spiller du sudokUI', es: 'Cómo jugar a sudokUI' };
type Lang = keyof typeof OPENER;
const PARTS = ['The basics', 'Entry modes', 'Candidates', 'HoDoKu rating', 'Hints & practice', 'Touch', 'Keyboard', 'Offline and install'];

/** the player's local noon of a day outside the Christmas look's season */
const AUTUMN = new Date(2026, 9, 6, 12);
/** a game that is no door of the advent calendar: an Easy puzzle rated 196 */
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const PIXEL7 = { viewport: devices['Pixel 7'].viewport, deviceScaleFactor: devices['Pixel 7'].deviceScaleFactor, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };

/** the help open over a game, in a language, with these settings stored */
async function openGame(page: Page, lang: Lang = 'en', settings: Record<string, unknown> = {}, when: Date = AUTUMN, puzzle = EASY) {
  await page.addInitScript((state) => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
  }, { lang, theme: 'dark', themePicked: true, ...settings });
  await page.clock.install({ time: when });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${puzzle}`);
  // the board, and the game on it (ready.ts): the legend draws the game's level, and Pause pauses a game
  await gameOnBoard(page);
}

/** the ⓘ pressed over the game on the page */
async function pressHelp(page: Page, lang: Lang = 'en') {
  await page.getByRole('button', { name: OPENER[lang], exact: true }).click();
  const dialog = page.getByRole('dialog', { name: TITLE[lang] });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.legend-entry').first()).toBeVisible();
  return dialog;
}

async function openHelp(page: Page, lang: Lang = 'en', settings: Record<string, unknown> = {}, when: Date = AUTUMN, puzzle = EASY) {
  await openGame(page, lang, settings, when, puzzle);
  return pressHelp(page, lang);
}

/** a puzzle rated Unfair (1800), whose badge the Christmas bar draws in an ink of its own */
const UNFAIR = '..79..1..5...8..7..6.2.1...1..5.....7.4...5.3.....7..8...3.6.4..7..2...5..5..83..';

const entryOf = (dialog: Locator, name: string) => dialog.locator('.legend-entry', { has: dialog.page().locator('.legend-name', { hasText: new RegExp(`^${name}$`) }) });
const partOf = (dialog: Locator, heading: string) => dialog.locator('.help-part', { has: dialog.page().getByRole('heading', { name: heading, exact: true }) });

/** what is on show in the dialog, before or after a tap: every paragraph's lines, and whether anything leaves its box or the page scrolls sideways */
const shown = (dialog: Locator) =>
  dialog.evaluate((d) => {
    const box = (e: Element) => e.getBoundingClientRect();
    const seen = (e: Element) => (e as HTMLElement).checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && box(e).height > 0;
    const lines = (e: Element) => {
      const style = getComputedStyle(e);
      const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
      return Math.round(box(e).height / line);
    };
    const cards = [...d.querySelectorAll('.legend-group, .help-part')];
    const inner = box(d);
    const chips = [...d.querySelectorAll<HTMLElement>('.help-chip')];
    return {
      // the chips under the title: the lines they stand in, the lowest of them, and any that leaves the dialog or holds a word wider than itself
      chips: {
        lines: new Set(chips.map((c) => Math.round(box(c).top))).size,
        lowest: Math.min(...chips.map((c) => box(c).height)),
        loose: chips.filter((c) => box(c).left < inner.left - 0.5 || box(c).right > inner.right + 0.5 || c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent!)
      },
      // every paragraph and point in sight, with the lines it takes (the version's stamp at the dialog's foot is told apart: it is no prose)
      paragraphs: [...d.querySelectorAll('p:not(.version-note), li, td')].filter(seen).map((p) => ({ what: `${p.className || p.tagName}: ${p.textContent!.slice(0, 40)}`, lines: lines(p) })),
      version: lines(d.querySelector('.version-note')!),
      sideways: { page: document.documentElement.scrollWidth - window.innerWidth, dialog: d.scrollWidth - d.clientWidth },
      // a card inside the dialog, and what a card holds inside the card
      loose: [
        ...cards.filter((c) => box(c).left < inner.left - 0.5 || box(c).right > inner.right + 0.5).map((c) => `card: ${c.textContent!.slice(0, 30)}`),
        ...cards.flatMap((c) =>
          [...c.querySelectorAll('.legend-caption, .legend-note, .key-copy, .key-copy > *, .legend-name, .zone-note, .legend-line, .help-chevron, .help-part-icon, .help-part-title, .help-part-teaser')]
            .filter((e) => seen(e) && (box(e).left < box(c).left - 0.5 || box(e).right > box(c).right + 0.5))
            .map((e) => `${e.className}: ${e.textContent!.slice(0, 30)}`)
        )
      ]
    };
  });

test.describe('a phone’s first view of the help', () => {
  test.use(PIXEL7);

  test('opens on the title and the controls, drawn, each with its name and its line; the rest waits closed under them', async ({ page }) => {
    const dialog = await openHelp(page);
    const first = await dialog.evaluate((d) => {
      const frame = d.getBoundingClientRect();
      const within = (e: Element) => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && r.top >= frame.top - 0.5 && r.bottom <= frame.bottom + 0.5 && r.left >= frame.left - 0.5 && r.right <= frame.right + 0.5;
      };
      const entries = [...d.querySelectorAll('.legend-entry')].filter(within);
      return {
        scrolled: d.scrollTop,
        title: within(d.querySelector('.modal-head h3')!),
        // the chips to the parts: all eight in the first view, under the title and over the legend's heading, their words alone on a phone
        chips: [...d.querySelectorAll('.help-chip')].filter(within).map((c) => (c as HTMLElement).innerText),
        chipsPlace: [d.querySelector('.modal-head')!, d.querySelector('.help-chips')!, d.querySelector('h4')!].map((e) => Math.round(e.getBoundingClientRect().top)),
        chipIcons: [...d.querySelectorAll('.help-chip-icon')].filter((i) => getComputedStyle(i).display !== 'none').length,
        heading: within(d.querySelector('h4')!),
        caption: within(d.querySelector('.legend-caption')!),
        // the entries whole in the first view: each its drawn control, its name and its line
        entries: entries.map((e) => ({
          name: e.querySelector('.legend-name')!.textContent,
          copy: within(e.querySelector('.key-copy')!) && e.querySelector('.key-copy')!.getBoundingClientRect().width > 20,
          line: within(e.querySelector('.legend-line')!) && e.querySelector('.legend-line')!.textContent!.length > 10
        })),
        // the copy stands left of the words, the words beside it
        beside: entries.every((e) => e.querySelector('.key-copy')!.getBoundingClientRect().right <= e.querySelector('.legend-name')!.getBoundingClientRect().left),
        firstPart: within(d.querySelector('.help-part')!)
      };
    });
    expect(first.scrolled).toBe(0);
    expect(first).toMatchObject({ title: true, heading: true, caption: true, beside: true, firstPart: false, chips: PARTS, chipIcons: 0 });
    expect(first.chipsPlace).toEqual([...first.chipsPlace].sort((a, b) => a - b));
    expect(new Set(first.chipsPlace).size).toBe(3);
    // the top bar's controls and the first of the modes, at the least
    expect(first.entries.length).toBeGreaterThanOrEqual(6);
    expect(first.entries.slice(0, 6)).toEqual(
      ['Level and rating', 'Timer and pause', 'How to play', 'Settings', 'Digit', 'Corner'].map((name) => ({ name, copy: true, line: true }))
    );
    // nothing of the eight parts is open: each a closed row, its heading, its icon and its line
    await expect(dialog.locator('.help-part')).toHaveCount(8);
    await expect(dialog.getByRole('heading', { level: 4 })).toHaveText(['What the buttons do', ...PARTS]);
    for (const name of PARTS) {
      const part = partOf(dialog, name);
      await expect(part.getByRole('button', { name, exact: true })).toHaveAttribute('aria-expanded', 'false');
      await expect(part.locator('.help-part-body')).toBeHidden();
      await expect(part.locator('.help-part-icon')).toHaveAttribute('aria-hidden', 'true');
      expect((await part.locator('.help-part-teaser').innerText()).length, name).toBeGreaterThan(20);
    }
    // and before any tap no paragraph on show is longer than two lines
    const seen = await shown(dialog);
    expect(seen.paragraphs.length).toBeGreaterThan(30);
    expect(seen.paragraphs.filter((p) => p.lines > 2)).toEqual([]);
    expect(seen.version).toBe(1);
    // the chips: two lines of them, in English on this phone
    expect(seen.chips).toEqual({ lines: 2, lowest: 36, loose: [] });
  });

  test('a chip under the title goes to its part: a tap opens it, brings it to the top of the dialog and puts the focus on its heading’s button', async ({ page }) => {
    const dialog = await openHelp(page);
    const row = dialog.getByRole('navigation', { name: 'The parts of this page' });
    // (a phone's chips are their words alone: the icons are not drawn)
    await expect(row.getByRole('button')).toHaveText(PARTS, { useInnerText: true });
    expect(await row.getByRole('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label') ?? b.lastChild!.textContent))).toEqual(PARTS);
    // where a part stands in the dialog, whether the dialog can scroll further, and what has the focus
    const at = (name: string) =>
      partOf(dialog, name).evaluate((part) => {
        const d = part.closest('.modal')!;
        return {
          fromTop: Math.round(part.getBoundingClientRect().top - d.getBoundingClientRect().top),
          atEnd: d.scrollTop + d.clientHeight >= d.scrollHeight - 1,
          inSight: part.querySelector('.help-part-row')!.getBoundingClientRect().bottom <= d.getBoundingClientRect().bottom,
          focus: document.activeElement === part.querySelector('h4 > button'),
          open: part.querySelector('h4 > button')!.getAttribute('aria-expanded')
        };
      });
    // closed and far down the page: several screens under the legend
    const before = await at('Hints & practice');
    expect(before).toMatchObject({ open: 'false', focus: false, inSight: false });
    expect(before.fromTop).toBeGreaterThan(2000);
    // a chip is a finger's target: 36 px to the eye, 44 with the gap between the lines, and a tap just over or under it is its own
    const chip = row.getByRole('button', { name: 'Hints & practice', exact: true });
    expect(
      await chip.evaluate((c) => {
        const r = c.getBoundingClientRect();
        return [r.height, document.elementFromPoint(r.left + r.width / 2, r.top - 3) === c, document.elementFromPoint(r.left + r.width / 2, r.bottom + 3) === c];
      })
    ).toEqual([36, true, true]);
    await chip.tap();
    expect(await at('Hints & practice')).toEqual({ fromTop: 8, atEnd: false, inSight: true, focus: true, open: 'true' });
    await expect(partOf(dialog, 'Hints & practice').locator('.help-points li').first()).toBeVisible();
    await expect(partOf(dialog, 'Hints & practice').locator('.help-points li').first()).toHaveText('Hint first names the next technique, then shows and explains it on the board, then applies it if you want.');
    // the others stay closed
    await expect(dialog.locator('.help-part-title button[aria-expanded="true"]')).toHaveCount(1);
    // back at the top the chips are where they were; another opens its part too, and the first stays open
    await dialog.evaluate((d) => d.scrollTo(0, 0));
    await row.getByRole('button', { name: 'The basics', exact: true }).tap();
    expect(await at('The basics')).toEqual({ fromTop: 8, atEnd: false, inSight: true, focus: true, open: 'true' });
    expect((await at('Hints & practice')).open).toBe('true');
    // the chip of a part that is open goes to it and leaves it open
    await dialog.evaluate((d) => d.scrollTo(0, 0));
    await row.getByRole('button', { name: 'Hints & practice', exact: true }).tap();
    expect(await at('Hints & practice')).toEqual({ fromTop: 8, atEnd: false, inSight: true, focus: true, open: 'true' });
    // the last part cannot come to the top (little stands under it): the dialog goes to its end, and the part is in sight, open, with the focus
    await dialog.evaluate((d) => d.scrollTo(0, 0));
    await row.getByRole('button', { name: 'Offline and install', exact: true }).tap();
    const last = await at('Offline and install');
    expect(last).toMatchObject({ atEnd: true, inSight: true, focus: true, open: 'true' });
    expect(last.fromTop).toBeGreaterThan(8);
    // the page behind the dialog has not moved
    expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
  });

  test('the legend follows the phone’s screen: one column, no theme button, the Multi switch with the modes, and the menu row last, as the page has it', async ({ page }) => {
    const dialog = await openHelp(page);
    await expect(dialog.locator('.legend-caption')).toHaveText([
      'At the top of the screen',
      'Entry modes, over the number keys',
      'Number keys',
      'Under the number keys',
      'The Assist box',
      'The last row, under the Assist box'
    ]);
    await expect(dialog.getByRole('group', { name: 'At the top of the screen', exact: true }).locator('.legend-name')).toHaveText(['Level and rating', 'Timer and pause', 'How to play', 'Settings']);
    await expect(dialog.getByRole('group', { name: 'Entry modes, over the number keys', exact: true }).locator('.legend-name')).toHaveText(['Digit', 'Corner', 'Centre', 'Colour', 'Multi']);
    await expect(dialog.getByRole('group', { name: 'The last row, under the Assist box', exact: true }).locator('.legend-name')).toHaveText(['New', 'Learn', 'Import', 'Share', 'Restart']);
    await expect(dialog.getByRole('group', { name: 'The Assist box', exact: true }).locator('.legend-note')).toHaveText('everything in this box counts as help');
    // the page behind it says the same
    const screen = await page.evaluate(() => {
      const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
      const drawn = (sel: string) => getComputedStyle(document.querySelector(sel)!).display !== 'none';
      return {
        order: ['.topbar', '.mode-row', '.numpad', '.edit-row', '.assist-zone', '.menu-row'].map(top),
        theme: drawn('.topbar .theme-btn'),
        multi: drawn('.mode-row .multi-switch')
      };
    });
    expect(screen.order).toEqual([...screen.order].sort((a, b) => a - b));
    expect(screen).toMatchObject({ theme: false, multi: true });
    // one column: every entry starts at the same left edge, one under another
    const lefts = await dialog.locator('.legend-entry').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    // the Multi switch drawn as a switch: its word over a track with its knob
    const multi = entryOf(dialog, 'Multi');
    await expect(multi.locator('.key-copy .multi-word')).toHaveText('Multi');
    expect(await multi.locator('.key-copy .multi-track').evaluate((tr) => [tr.getBoundingClientRect().width, tr.querySelector('.multi-knob')!.getBoundingClientRect().width])).toEqual([24, 8]);
  });

  test('a row that opens is a finger’s target whole: 44 px tall or more, and a tap anywhere on it opens it', async ({ page }) => {
    const dialog = await openHelp(page);
    const rows = await dialog.evaluate((d) =>
      [...d.querySelectorAll('.legend-entry.opens, .help-part-row')].map((row) => {
        (row as HTMLElement).scrollIntoView({ block: 'center' });
        const r = row.getBoundingClientRect();
        const button = row.querySelector('button')!;
        // its four corners, a little in, and its middle: each lands on the row's own button
        const hit = [
          [r.left + 6, r.top + 6],
          [r.right - 6, r.top + 6],
          [r.left + 6, r.bottom - 6],
          [r.right - 6, r.bottom - 6],
          [r.left + r.width / 2, r.top + r.height / 2]
        ].every(([x, y]) => document.elementFromPoint(x, y) === button);
        return { name: button.textContent, height: r.height, hit };
      })
    );
    expect(rows.length).toBeGreaterThanOrEqual(8 + 11);
    for (const row of rows) {
      expect(row.height, row.name!).toBeGreaterThanOrEqual(44);
      expect(row.hit, row.name!).toBe(true);
    }
    // a tap on the line, not the name, opens the entry; again closes it
    const erase = entryOf(dialog, 'Erase');
    await erase.locator('.legend-line').tap({ force: true });
    await expect(erase.getByRole('button', { name: 'Erase' })).toHaveAttribute('aria-expanded', 'true');
    await expect(erase.locator('.legend-more p')).toBeVisible();
    await expect(erase.locator('.legend-more p')).toHaveText('The digit first, then pencil marks (with auto candidates on, the struck candidates come back instead), then colours.');
    await erase.locator('.legend-line').tap({ force: true });
    await expect(erase.getByRole('button', { name: 'Erase' })).toHaveAttribute('aria-expanded', 'false');
    await expect(erase.locator('.legend-more')).toBeHidden();
    // a tap on a part's teaser opens the part
    const touch = partOf(dialog, 'Touch');
    await touch.locator('.help-part-teaser').tap({ force: true });
    await expect(touch.getByRole('button', { name: 'Touch', exact: true })).toHaveAttribute('aria-expanded', 'true');
    await expect(touch.locator('.help-points li')).toHaveCount(9);
    await expect(touch.locator('.help-points li').first()).toBeVisible();
  });
});

test.describe('the help at a desk', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the legend is in two columns and follows the desk’s screen: the theme button in the bar, no Multi switch, the menu row first beside the board', async ({ page }) => {
    const dialog = await openHelp(page);
    await expect(dialog.locator('.legend-caption')).toHaveText([
      'At the top of the screen',
      'The first row beside the board',
      'Entry modes, over the number keys',
      'Number keys',
      'Under the number keys',
      'The Assist box'
    ]);
    await expect(dialog.getByRole('group', { name: 'At the top of the screen', exact: true }).locator('.legend-name')).toHaveText(['Level and rating', 'Timer and pause', 'Presets', 'How to play', 'Settings']);
    await expect(dialog.getByRole('group', { name: 'Entry modes, over the number keys', exact: true }).locator('.legend-name')).toHaveText(['Digit', 'Corner', 'Centre', 'Colour']);
    const screen = await page.evaluate(() => {
      const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
      const drawn = (sel: string) => getComputedStyle(document.querySelector(sel)!).display !== 'none';
      return { order: ['.topbar', '.menu-row', '.mode-row', '.numpad', '.edit-row', '.assist-zone'].map(top), theme: drawn('.topbar .theme-btn'), multi: drawn('.mode-row .multi-switch') };
    });
    expect(screen.order).toEqual([...screen.order].sort((a, b) => a - b));
    expect(screen).toMatchObject({ theme: true, multi: false });
    // two columns: the entries of a group side by side, two to a row
    const top = dialog.getByRole('group', { name: 'At the top of the screen', exact: true }).locator('.legend-entry');
    const at = await top.evaluateAll((all) => all.map((e) => ({ left: Math.round(e.getBoundingClientRect().left), top: Math.round(e.getBoundingClientRect().top) })));
    expect(new Set(at.map((a) => a.left)).size).toBe(2);
    expect(at[0].top).toBe(at[1].top);
    expect(at[1].left).toBeGreaterThan(at[0].left + 300);
    expect(at[2]).toEqual({ left: at[0].left, top: at[2].top });
    expect(at[2].top).toBeGreaterThan(at[0].top);
    // nothing over two lines before a tap, nothing past its card, no sideways scroll
    const seen = await shown(dialog);
    expect(seen.paragraphs.filter((p) => p.lines > 2)).toEqual([]);
    expect(seen.version).toBe(1);
    expect(seen.loose).toEqual([]);
    expect(seen.sideways).toEqual({ page: 0, dialog: 0 });
  });

  test('a control’s copy looks as the control does: the same icon and word, shape and colours', async ({ page }) => {
    const dialog = await openHelp(page);
    // the look of a control on the page and of its copy in the legend
    const look = (el: Locator) =>
      el.evaluate((e) => {
        const s = getComputedStyle(e);
        return { color: s.color, background: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, radius: s.borderTopLeftRadius, weight: s.fontWeight, column: s.flexDirection };
      });
    const pairs: [name: string, real: Locator, copy: Locator][] = [
      ['Undo', page.locator('.edit-row button').first(), entryOf(dialog, 'Undo').locator('.copy-btn')],
      ['Hide marks', page.locator('.edit-row .hide-btn'), entryOf(dialog, 'Hide marks').locator('.copy-btn')],
      ['Check', page.locator('#assist-buttons button').first(), entryOf(dialog, 'Check').locator('.copy-btn')],
      ['Fill once', page.locator('#assist-buttons button').last(), entryOf(dialog, 'Fill once').locator('.copy-btn')],
      ['New', page.locator('.menu-row button').first(), entryOf(dialog, 'New').locator('.copy-btn')],
      ['Restart', page.locator('.menu-row button').last(), entryOf(dialog, 'Restart').locator('.copy-btn')],
      // the mode in use, filled, and one that is not
      ['Digit', page.locator('.mode-row > .mode-btn').first(), entryOf(dialog, 'Digit').locator('.mode-btn')],
      ['Colour', page.locator('.mode-row > .mode-btn').last(), entryOf(dialog, 'Colour').locator('.mode-btn')]
    ];
    for (const [name, real, copy] of pairs) {
      expect(await look(copy), name).toEqual(await look(real));
      // the same icon and the same word
      expect((await copy.innerText()).replace(/\s+/g, ' ').trim(), name).toBe((await real.innerText()).replace(/\s+/g, ' ').trim());
    }
    await expect(entryOf(dialog, 'Digit').locator('.mode-btn')).toHaveClass(/active/);
    await expect(page.locator('.mode-row > .mode-btn').first()).toHaveClass(/active/);
    // the top bar's: the level's badge in the level's colours, the rating, the clock, and the four buttons' own signs
    const badge = entryOf(dialog, 'Level and rating').locator('.level-badge');
    await expect(badge).toHaveText('Easy');
    expect(await look(badge)).toEqual(await look(page.locator('.topbar .level-badge')));
    await expect(entryOf(dialog, 'Level and rating').locator('.score-btn strong')).toHaveText('196');
    await expect(page.locator('.topbar .score-btn strong')).toHaveText('196');
    await expect(entryOf(dialog, 'Timer and pause').locator('.timer')).toHaveText(/^\d+:\d\d$/);
    for (const [name, sign] of [['Timer and pause', '⏸'], ['Presets', '🎨'], ['How to play', 'ⓘ'], ['Settings', '⚙']] as const) {
      const copy = entryOf(dialog, name).locator('.icon-btn');
      await expect(copy).toHaveText(sign);
      const real = page.locator('.topbar .icon-btn', { hasText: sign });
      await expect(real).toHaveCount(1);
      expect((await look(copy)).color, name).toBe((await look(real)).color);
    }
    // a number key and one with all nine placed: the key's own ground, edge and dot
    const key = entryOf(dialog, 'Number keys').locator('.num-btn');
    expect(await look(key.first())).toEqual(await look(page.locator('.numpad .num-btn').first()));
    expect(await key.last().evaluate((k) => getComputedStyle(k, '::after').borderTopStyle)).toBe('solid');
    // Swap's and Hide marks' drawn icons are the buttons' own
    for (const [name, icon] of [['Swap', 'svg.swap-icon'], ['Hide marks', 'svg.eye-icon']] as const) {
      await expect(entryOf(dialog, name).locator(`.key-copy ${icon}`)).toBeVisible();
      expect(await entryOf(dialog, name).locator(`.key-copy ${icon}`).innerHTML()).toBe(await page.locator(`.edit-row ${icon}`).innerHTML());
    }
  });

  // (regular buttons have bolder words than smooth ones; both here in the font the app brings along)
  for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
    for (const buttonStyle of ['smooth', 'regular'])
      test(`no drawn button leaves the last letters of a word on a line of their own (${lang}, ${buttonStyle})`, async ({ page }) => {
        await page.addInitScript((buttonStyle) => {
          localStorage.setItem('sudokui-welcomed', '1');
          localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { buttonStyle, appFont: 'dm' }, version: 3 }));
        }, buttonStyle);
        await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
        await gameOnBoard(page);
        await expect(page.locator('html')).toHaveAttribute('data-buttons', buttonStyle);
        await page.locator('.topbar .icon-btn', { hasText: 'ⓘ' }).click();
        await page.evaluate(() => document.fonts.ready);
        for (const width of [1280, 390, 360, 320]) {
          await page.setViewportSize({ width, height: 800 });
          const words = page.locator('.key-copy .copy-btn > span:last-child');
          expect(await words.count()).toBeGreaterThan(12);
          // a word is one stretch of letters in one piece of text: a place the word may break is the edge of a piece
          const cut = await words.evaluateAll((all) =>
            all.flatMap((e) =>
              [...e.childNodes]
                .filter((n): n is Text => n.nodeType === Node.TEXT_NODE)
                .flatMap((n) =>
                  [...n.data.matchAll(/\p{L}+/gu)]
                    .filter((m) => {
                      const range = document.createRange();
                      range.setStart(n, m.index!);
                      range.setEnd(n, m.index! + m[0].length);
                      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
                    })
                    .map((m) => m[0])
                )
            )
          );
          expect(cut, `${width} px`).toEqual([]);
        }
      });

  test('the shortcut to You shows the rating on desktop and just the badge on a narrow screen', async ({ page }) => {
    await page.addInitScript(([key, lines]) => {
      localStorage.setItem(key as string, JSON.stringify({ version: 1, state: { engine: '1.0', rule: 2, lines, notes: {}, title: null } }));
    }, [RATING, finished([1500, 1600, 1550, 1200, 1400, 1650, 1610, 1620, 1000, 1100])]);
    const dialog = await openHelp(page, 'en', { ratingShown: 'sudokui' });
    const names = dialog.getByRole('group', { name: 'At the top of the screen', exact: true }).locator('.legend-name');
    await expect(names).toHaveText(['Level and rating', 'You', 'Timer and pause', 'Presets', 'How to play', 'Settings']);
    const [copy, real] = [entryOf(dialog, 'You').locator('.you-chip'), page.locator('.topbar .you-chip')];
    // (the list's pictures have no room for the title's name: its drawing and the number)
    await expect(copy).toHaveText('1550');
    await expect(real).toHaveText('Knight1550');
    const look = (el: Locator) =>
      el.evaluate((e) => {
        const [s, r] = [getComputedStyle(e), e.getBoundingClientRect()];
        return [s.color, s.backgroundColor, s.borderTopLeftRadius, s.fontSize, s.fontWeight, Math.round(r.height), e.querySelector('svg')!.innerHTML];
      });
    expect(await look(copy)).toEqual(await look(real));
    await expect(entryOf(dialog, 'You').locator('.legend-line')).toHaveText('Your title and your rating. Opens your records, your progress and backups.');
    await entryOf(dialog, 'You').getByRole('button', { name: 'You', exact: true }).click();
    await expect(entryOf(dialog, 'You').locator('.legend-more p')).toHaveText('It steps aside when the bar is short of room. Settings has the same page, under You.');
    const seen = await shown(dialog);
    expect(seen.loose).toEqual([]);
    expect(seen.sideways).toEqual({ page: 0, dialog: 0 });
    // The badge stays on the phone, without a second score.
    await page.setViewportSize({ width: 412, height: 800 });
    await expect(names).toHaveText(['Level and rating', 'You', 'Timer and pause', 'How to play', 'Settings']);
    await expect(real.locator('.title-icon')).toBeVisible();
    await expect(copy.locator('.title-icon')).toBeVisible();
    await expect(copy.locator('strong')).toHaveCount(0);
    await expect(entryOf(dialog, 'You').locator('.legend-line')).toHaveText('Your title badge opens your progress, records and backups.');
  });

  test('a copy cannot be pressed and is not read out: assistive technology gets the name, and Tab goes from row to row', async ({ page }) => {
    const dialog = await openHelp(page);
    const copies = await dialog.locator('.key-copy').evaluateAll((all) =>
      all.map((c) => ({
        hidden: c.getAttribute('aria-hidden'),
        pressable: c.querySelectorAll('button, a, input, [tabindex], [role]').length,
        inert: getComputedStyle(c).pointerEvents
      }))
    );
    expect(copies).toHaveLength(27);
    for (const c of copies) expect(c).toEqual({ hidden: 'true', pressable: 0, inert: 'none' });
    // the entries that open: those with more to say, and any whose line is cut at two lines here (none, at this width, in most typefaces)
    const opens = await dialog.locator('.legend-entry.opens').evaluateAll((all) =>
      all.map((e) => ({ name: e.querySelector('.legend-name')!.textContent!, more: !!e.querySelector('.legend-more'), cut: e.querySelector('.legend-line')!.scrollHeight > e.querySelector('.legend-line')!.clientHeight + 1 }))
    );
    // (New has more to say since the level in the top bar opens it too; beside the board its row is the second group.
    // Share has more to say since its dialog's boxes say less: what a position and the picture are for, docs/share.md)
    expect(opens.filter((e) => e.more).map((e) => e.name)).toEqual(['Level and rating', 'Timer and pause', 'New', 'Share', 'Number keys', 'Erase', 'Swap', 'Hide marks', 'Hint', 'Steps', 'Chain']);
    expect(opens.filter((e) => !e.more && !e.cut)).toEqual([]);
    // the dialog's buttons, as a screen reader lists them: close, the eight chips to the parts, the entries that open (by name), then the eight parts
    // (a chip's icon is for the eye only: its name is its word)
    const names = await dialog.getByRole('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label') ?? (b.classList.contains('help-chip') ? b.lastChild!.textContent : b.textContent)));
    expect(names).toEqual(['Close dialog', ...PARTS, ...opens.map((e) => e.name), ...PARTS]);
    expect(await dialog.locator('.help-chip-icon').evaluateAll((all) => all.map((i) => [i.getAttribute('aria-hidden'), getComputedStyle(i).display !== 'none']))).toEqual(PARTS.map(() => ['true', true]));
    // an entry is a term and its definition, in a group named by where it sits
    expect(await entryOf(dialog, 'Undo').evaluate((e) => [e.parentElement!.tagName, e.querySelector('dt .legend-name')!.textContent, e.querySelector('dd')!.textContent])).toEqual(['DL', 'Undo', 'Takes back your last action.']);
    // Tab from the close button: each stop is one of those buttons, in that order: the chips, then the rows
    await dialog.getByRole('button', { name: 'Close dialog' }).focus();
    const stops: string[] = [];
    for (let i = 0; i < 8 + 5; i++) {
      await page.keyboard.press('Tab');
      stops.push(await page.evaluate(() => (document.activeElement!.lastChild as Node).textContent!));
    }
    expect(stops).toEqual([...PARTS, ...opens.slice(0, 5).map((e) => e.name)]);
    expect(stops.slice(8, 10)).toEqual(['Level and rating', 'Timer and pause']);
  });

  test('a chip goes to its part on Enter and on Space too: the part opens at the top of the dialog, and the focus is on its heading’s button', async ({ page }) => {
    const dialog = await openHelp(page);
    const row = dialog.getByRole('navigation', { name: 'The parts of this page' });
    // at a desk the chips wear their parts' icons, and stand in two lines at the most
    expect((await shown(dialog)).chips).toEqual({ lines: 2, lowest: 36, loose: [] });
    const paths = (icons: Locator) => icons.locator('svg path').evaluateAll(nodes => nodes.map(n => n.getAttribute('d')));
    const drawings = await paths(row.locator('.help-chip-icon'));
    expect(new Set(drawings).size).toBe(8);
    expect(drawings).toEqual(await paths(dialog.locator('.help-part-icon')));
    for (const [name, key] of [['Candidates', 'Enter'], ['Entry modes', 'Space']] as const) {
      await row.getByRole('button', { name, exact: true }).focus();
      await page.keyboard.press(key);
      const part = partOf(dialog, name);
      await expect(part.getByRole('button', { name, exact: true })).toHaveAttribute('aria-expanded', 'true');
      await expect(part.getByRole('button', { name, exact: true })).toBeFocused();
      await expect(part.locator('.help-points li').first()).toBeVisible();
      expect(await part.evaluate((p) => Math.round(p.getBoundingClientRect().top - p.closest('.modal')!.getBoundingClientRect().top))).toBe(8);
    }
    // both are open, and the key that brought the focus here did not close the part again
    await expect(dialog.locator('.help-part-title button[aria-expanded="true"]')).toHaveCount(2);
    // from the heading's button the keyboard goes on into the part, and Escape still closes the dialog
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('the help opens on a browser that refuses a pattern with a lookbehind, as Safari before 16.4 does', async ({ page }) => {
    // the constructor throws on one, as that browser's did (the build writes such a pattern as a call made when the code runs)
    await page.addInitScript(() => {
      const refuse = (args: unknown[]) => {
        const source = String((args[0] as RegExp | undefined)?.source ?? args[0]);
        if (source.includes('(?<=') || source.includes('(?<!')) throw new SyntaxError('Invalid regular expression: invalid group specifier name');
      };
      window.RegExp = new Proxy(RegExp, {
        apply: (target, self, args) => (refuse(args), Reflect.apply(target, self, args)),
        construct: (target, args, made) => (refuse(args), Reflect.construct(target, args, made))
      });
    });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    // (the stand-in does refuse: the test would pass on any browser otherwise)
    await page.goto('/');
    expect(await page.evaluate(() => { try { new RegExp('(?<' + '=a)b'); return 'made'; } catch (e) { return String(e); } })).toContain('invalid group specifier name');
    const dialog = await openHelp(page);
    await partOf(dialog, 'HoDoKu rating').getByRole('button', { name: 'HoDoKu rating', exact: true }).click();
    await expect(partOf(dialog, 'HoDoKu rating').locator('.help-points li')).toHaveText([
      'The HoDoKu rating adds up the points for each step in HoDoKu’s solution.',
      'The score and the hardest technique determine the level.',
      'Your hints may follow a different path.',
      'How the HoDoKu rating works, in full',
      'How the sudokUI rating works',
      'All ranges use HoDoKu points. The level is always HoDoKu’s.'
    ]);
    await expect(page.locator('svg.board')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('over a paused game the pause button’s copy shows the sign to go on, as the bar’s button does', async ({ page }) => {
    await openGame(page);
    await page.getByRole('button', { name: 'Pause game' }).click();
    await expect(page.getByRole('button', { name: 'Resume game' })).toHaveText('⏵');
    const dialog = await pressHelp(page);
    await expect(entryOf(dialog, 'Timer and pause').locator('.key-copy .icon-btn')).toHaveText('⏵');
    await expect(page.locator('.topbar .icon-btn', { hasText: '⏵' })).toHaveCount(1);
    // and going on, the copy says pause again
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Resume game' }).click();
    await expect(page.getByRole('button', { name: 'Pause game' })).toHaveText('⏸');
    await expect(entryOf(await pressHelp(page), 'Timer and pause').locator('.key-copy .icon-btn')).toHaveText('⏸');
  });

  test('an entry and a part open on Enter and on Space, several at once, and close again; a heading stays a heading', async ({ page }) => {
    const dialog = await openHelp(page);
    const swap = entryOf(dialog, 'Swap');
    await swap.getByRole('button', { name: 'Swap' }).focus();
    await page.keyboard.press('Enter');
    await expect(swap.getByRole('button', { name: 'Swap' })).toHaveAttribute('aria-expanded', 'true');
    await expect(swap.locator('.legend-more p')).toHaveText([
      'In the selected cells or the whole board.',
      'Held in Corner or Centre mode, it gathers those marks into that mode’s layer instead; Shift+S gathers in any mode, into the layer Fill uses.',
      'Notation only.'
    ]);
    await expect(swap.locator('.legend-more p').last()).toBeVisible();
    // the button says which box it opens
    expect(await swap.evaluate((e) => e.querySelector('button')!.getAttribute('aria-controls') === e.querySelector('dd')!.id)).toBe(true);
    // the parts: Space opens one, Enter another, and both stay open with the entry
    const basics = partOf(dialog, 'The basics');
    const keys = partOf(dialog, 'Keyboard');
    await basics.getByRole('button', { name: 'The basics' }).focus();
    await page.keyboard.press('Space');
    await keys.getByRole('button', { name: 'Keyboard' }).focus();
    await page.keyboard.press('Enter');
    for (const [part, name] of [[basics, 'The basics'], [keys, 'Keyboard']] as const) {
      await expect(part.getByRole('button', { name, exact: true })).toHaveAttribute('aria-expanded', 'true');
      await expect(part.locator('.help-part-body')).toBeVisible();
      // the heading is still a level-4 heading, and its button is described by the line on what is inside
      await expect(part.getByRole('heading', { level: 4, name, exact: true })).toBeVisible();
      expect(await part.evaluate((p) => [p.querySelector('h4 > button')!.getAttribute('aria-controls') === p.querySelector('.help-part-body')!.id, document.getElementById(p.querySelector('h4 > button')!.getAttribute('aria-describedby')!) === p.querySelector('.help-part-teaser')])).toEqual([true, true]);
    }
    await expect(swap.getByRole('button', { name: 'Swap' })).toHaveAttribute('aria-expanded', 'true');
    await expect(basics.locator('.help-points li')).toHaveCount(4);
    await expect(basics.locator('.help-points li').first()).toBeVisible();
    // the keys are a table: a key, and what it does
    await expect(keys.locator('table.shortcut-table tr')).toHaveCount(29);
    await expect(keys.locator('table.shortcut-table tr').first().locator('td')).toHaveText(['1–9', 'Enter digit / mark / colour, depending on the mode']);
    await expect(keys.locator('table.shortcut-table tr').last()).toBeVisible();
    // six parts are still closed
    await expect(dialog.locator('.help-part-title button[aria-expanded="false"]')).toHaveCount(6);
    // Space again closes the one in focus, and only that one
    await page.keyboard.press('Space');
    await expect(keys.getByRole('button', { name: 'Keyboard' })).toHaveAttribute('aria-expanded', 'false');
    await expect(keys.locator('.help-part-body')).toBeHidden();
    await expect(basics.locator('.help-part-body')).toBeVisible();
    // Escape still closes the dialog
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('the browser’s find-in-page still reaches a closed part and a closed entry, and what it finds opens', async ({ page }) => {
    const dialog = await openHelp(page);
    const touch = partOf(dialog, 'Touch');
    // closed, the text is in the page, hidden "until found"
    expect(await touch.locator('.help-part-body').evaluate((b) => [b.getAttribute('hidden'), b.textContent!.includes('Long-press a digit on the board to highlight all of its cells.'), 'onbeforematch' in b])).toEqual(['until-found', true, true]);
    await expect(touch.locator('.help-part-body')).toBeHidden();
    for (const body of await dialog.locator('.help-part-body, .legend-more').all()) expect(await body.getAttribute('hidden')).toBe('until-found');
    // found: the browser shows it and says so, and the part is open from then on
    await touch.locator('.help-part-body').evaluate((b) => {
      b.dispatchEvent(new Event('beforematch', { bubbles: true }));
    });
    await expect(touch.getByRole('button', { name: 'Touch', exact: true })).toHaveAttribute('aria-expanded', 'true');
    await expect(touch.locator('.help-points li').last()).toBeVisible();
    await expect(touch.locator('.help-points li').last()).toHaveText('Long-press a digit on the board to highlight all of its cells.');
    const hide = entryOf(dialog, 'Hide marks');
    await hide.locator('.legend-more').evaluate((b) => {
      b.dispatchEvent(new Event('beforematch', { bubbles: true }));
    });
    await expect(hide.getByRole('button', { name: 'Hide marks' })).toHaveAttribute('aria-expanded', 'true');
    await expect(hide.locator('.legend-more p').first()).toBeVisible();
    // closed again, it is hidden until found again
    await hide.getByRole('button', { name: 'Hide marks' }).click();
    await expect(hide.locator('.legend-more')).toHaveAttribute('hidden', 'until-found');
  });

  for (const [part, link, tab] of [
    ['The basics', 'Every technique explained', 'Techniques'],
    ['The basics', 'glossary', 'Glossary'],
    ['HoDoKu rating', 'How the HoDoKu rating works, in full', 'HoDoKu rating']
  ] as const) {
    test(`the link inside goes where it went: “${link}” opens Learn at ${tab}`, async ({ page }) => {
      const dialog = await openHelp(page);
      await expect(partOf(dialog, part).getByText(link, { exact: true })).toBeHidden();
      await partOf(dialog, part).getByRole('button', { name: part, exact: true }).click();
      await partOf(dialog, part).getByRole('button', { name: link, exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole('dialog', { name: 'Learn' })).toBeVisible();
      await expect(page.locator('.learn-tabs [role="tab"][aria-selected="true"]')).toHaveText(tab);
    });
  }

  test('the rating’s part holds its summary, a point to a sentence, and the levels’ table; the source and the list of changes are links', async ({ page }) => {
    const dialog = await openHelp(page);
    const rating = partOf(dialog, 'HoDoKu rating');
    await rating.getByRole('button', { name: 'HoDoKu rating', exact: true }).click();
    await expect(rating.locator('.help-points li')).toHaveText([
      'The HoDoKu rating adds up the points for each step in HoDoKu’s solution.',
      'The score and the hardest technique determine the level.',
      'Your hints may follow a different path.',
      'How the HoDoKu rating works, in full',
      'How the sudokUI rating works',
      'All ranges use HoDoKu points. The level is always HoDoKu’s.'
    ]);
    await expect(rating.locator('table.band-table tr')).toHaveCount(7);
    await expect(rating.locator('table.band-table tr').last()).toBeVisible();
    // the source and the list of changes
    await partOf(dialog, 'Offline and install').getByRole('button', { name: 'Offline and install', exact: true }).click();
    await expect(partOf(dialog, 'Offline and install').getByRole('link', { name: 'github.com/AImenes/sudokUI' })).toHaveAttribute('href', 'https://github.com/AImenes/sudokUI');
    await expect(dialog.getByRole('link', { name: 'what\'s new' })).toHaveAttribute('href', 'https://github.com/AImenes/sudokUI/releases');
    await expect(dialog.locator('.version-note')).toHaveText(/^sudokUI v\S+ · what's new$/);
  });

  test('a hidden difficulty is not told by the legend, and the preset button is explained in season', async ({ page }) => {
    const dialog = await openHelp(page, 'en', { hideRating: true, theme: 'forest' }, new Date(2026, 11, 2, 12));
    const level = entryOf(dialog, 'Level and rating');
    await expect(level.locator('.key-copy')).toHaveText('🎲 hidden');
    await expect(page.locator('.topbar .level-badge')).toHaveText('🎲 hidden');
    await expect(dialog).not.toContainText('196');
    await level.getByRole('button', { name: 'Level and rating' }).click();
    // (the 🎲 opens New game as the level's badge does, and the help says so first)
    await expect(level.locator('.legend-more p')).toHaveText(['Tap the level to open New game.', 'Difficulty is hidden until you solve the puzzle. Change this in Settings']);
    await expect(entryOf(dialog, 'Presets').locator('.key-copy')).toHaveText('🎨');
    await expect(page.locator('.topbar .theme-btn')).toHaveText('🎨');
    await expect(entryOf(dialog, 'Presets').locator('.legend-line')).toHaveText('Cycle through appearance presets, including your saved custom settings.');
  });

  // the Christmas bar is deep pine and draws its words in inks of its own, the levels' badges among them: a copy of one of its controls wears them too
  for (const [what, settings, puzzle, badge, badgeInk] of [
    ['an Unfair puzzle', {}, UNFAIR, 'Unfair', 'rgb(238, 160, 90)'],
    ['a hidden difficulty', { hideRating: true }, EASY, '🎲 hidden', 'rgb(196, 214, 202)']
  ] as const) {
    test(`in the Christmas look a copy of the top bar’s wears the bar’s own inks: ${what}`, async ({ page }) => {
      await openGame(page, 'en', { theme: 'christmas', ...settings }, new Date(2026, 11, 2, 12), puzzle);
      // Help samples the clock on open. Stop it before comparing with the live timer.
      await page.clock.pauseAt(new Date(2026, 11, 2, 12, 1));
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'christmas');
      // (a pasted puzzle's level comes a moment after its board)
      await expect(page.locator('.topbar .level-badge')).toHaveText(badge);
      const dialog = await pressHelp(page);
      const ink = (el: Locator) =>
        el.evaluate((e) => {
          const s = getComputedStyle(e);
          return { words: e.textContent, color: s.color, background: s.backgroundColor, weight: s.fontWeight, style: s.fontStyle, family: s.fontFamily };
        });
      const top = dialog.getByRole('group', { name: 'At the top of the screen', exact: true });
      const pairs: [what: string, real: Locator, copy: Locator][] = [
        ['the level', page.locator('.topbar .level-badge'), top.locator('.key-copy .level-badge')],
        ['the clock', page.locator('.topbar .timer'), top.locator('.key-copy .timer')],
        ...(['⏸', '🎨', 'ⓘ', '⚙'] as const).map((sign): [string, Locator, Locator] => [sign, page.locator('.topbar .icon-btn', { hasText: sign }), top.locator('.key-copy .icon-btn', { hasText: sign })]),
        ...(badge === 'Unfair'
          ? ([
              ['the rating', page.locator('.topbar .score-btn strong'), top.locator('.key-copy .score-btn strong')],
              ['the rating’s ⓘ', page.locator('.topbar .score-btn .mini-i'), top.locator('.key-copy .score-btn .mini-i')]
            ] as [string, Locator, Locator][])
          : [])
      ];
      for (const [name, real, copy] of pairs) {
        await expect(real, name).toHaveCount(1);
        await expect(copy, name).toHaveCount(1);
        expect(await ink(copy), name).toEqual(await ink(real));
      }
      // and these are the bar's inks, not the page's: the badge's, the clock's muted snow, the buttons' snow
      expect((await ink(pairs[0][2])).color).toBe(badgeInk);
      expect((await ink(pairs[1][2])).color).toBe('rgb(196, 214, 202)');
      expect((await ink(pairs[4][2])).color).toBe('rgb(244, 248, 244)');
      // which the rest of the legend does not wear: a mode's copy has the page's own ink, as the mode's button has
      expect((await ink(entryOf(dialog, 'Corner').locator('.mode-btn'))).color).toBe((await ink(page.locator('.mode-row > .mode-btn').nth(1))).color);
      expect(await dialog.locator('.key-copy.bar-copy').count()).toBe(5);
      expect(await top.locator('.key-copy.bar-copy').count()).toBe(5);
    });
  }

  // the five looks, and Match device on a light and on a dark device
  const LOOKS: [name: string, theme: string, scheme: 'light' | 'dark', shown: string][] = [
    ['dark', 'dark', 'light', 'dark'],
    ['light', 'light', 'dark', 'light'],
    ['rose', 'rose', 'dark', 'rose'],
    ['forest', 'forest', 'light', 'forest'],
    ['christmas', 'christmas', 'light', 'christmas'],
    ['device, light', 'device', 'light', 'light'],
    ['device, dark', 'device', 'dark', 'dark']
  ];
  for (const [name, theme, scheme, look] of LOOKS) {
    test(`a card is told from the dialog around it, and its words are read on it, closed and open: ${name}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const dialog = await openHelp(page, 'en', { theme }, new Date(2026, 11, 2, 12));
      await expect(page.locator('html')).toHaveAttribute('data-theme', look);
      // every entry and every part open, so all the words are on show
      await dialog.evaluate((d) => d.querySelectorAll<HTMLElement>('button[aria-expanded="false"]').forEach((b) => b.click()));
      await expect(dialog.locator('button[aria-expanded="false"]')).toHaveCount(0);
      const seen = await dialog.evaluate((d) => {
        const rgb = (c: string) => {
          const m = c.match(/[\d.]+/g)!.map(Number);
          return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 };
        };
        type C = ReturnType<typeof rgb>;
        const over = (top: C, under: C) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
        const lum = (c: C) => {
          const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
        };
        const contrast = (a: C, b: C) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
        const panel = rgb(getComputedStyle(d).backgroundColor);
        return [...d.querySelectorAll('.legend-group, .help-part')].map((card) => {
          const style = getComputedStyle(card);
          const ground = over(rgb(style.backgroundColor), panel);
          // the words of the card on its own ground: captions, names, lines, notes, teasers, points, links and keys' meanings
          const words = [...card.querySelectorAll('.legend-caption, .legend-note, .legend-name, .zone-note, .legend-line, .legend-more p, .help-part-title button, .help-part-teaser, .help-points li, .help-points a, .help-points button, .help-lead, .shortcut-table:not(.band-table) td:last-child')];
          // and a drawn control's word on the control's own ground, as the screen has it
          const copies = [...card.querySelectorAll('.copy-btn, .key-copy .mode-btn')].map((c) => {
            const s = getComputedStyle(c);
            return contrast(over(rgb(s.color), ground), over(rgb(s.backgroundColor), ground));
          });
          return {
            card: (card.querySelector('.legend-caption, h4') as HTMLElement).innerText,
            ground: contrast(ground, panel),
            edge: contrast(over(rgb(style.borderTopColor), panel), panel),
            words: Math.min(...words.map((w) => contrast(over(rgb(getComputedStyle(w).color), ground), ground))),
            copies: Math.min(4.5, ...copies)
          };
        });
      });
      expect(seen).toHaveLength(6 + 8);
      for (const card of seen) {
        expect(card.ground, `${card.card}: the card’s ground against the dialog’s`).toBeGreaterThan(1.04);
        expect(card.edge, `${card.card}: the card’s edge against the dialog’s ground`).toBeGreaterThan(1.1);
        expect(card.words, `${card.card}: its words on its ground`).toBeGreaterThanOrEqual(4.5);
        expect(card.copies, `${card.card}: a drawn control’s word on the control`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

// a Pixel 7's width, a common smaller phone's (360), a 320 px phone, and one zoomed to 200% (160 px), where a line has the least room
for (const [width, height] of [[412, 839], [360, 740], [320, 640], [160, 600]] as const) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`${width} px, ${lang}`, () => {
      test.use({ viewport: { width, height }, isMobile: true, hasTouch: true });

      test('before a tap nothing is longer than two lines, nothing leaves its card and the page does not scroll sideways; a line cut short opens whole on a tap', async ({ page }) => {
        const dialog = await openHelp(page, lang);
        const closed = await shown(dialog);
        expect(closed.paragraphs.length).toBeGreaterThan(30);
        expect(closed.paragraphs.filter((p) => p.lines > 2)).toEqual([]);
        // the version and its link: one line on a phone, and where the version's number alone fills a line (160 px), three short ones
        expect(closed.version).toBeLessThanOrEqual(width >= 320 ? 1 : 3);
        expect(closed.loose).toEqual([]);
        expect(closed.sideways).toEqual({ page: 0, dialog: 0 });
        // the chips to the parts: two lines of them on a Pixel 7 in English, three at the most on any phone in any of the languages;
        // zoomed in they stand a line each or nearly, lower (a px is two of a finger's there), and none leaves the dialog
        expect(closed.chips.loose).toEqual([]);
        if (width >= 320) expect(closed.chips.lines).toBeLessThanOrEqual(width >= 412 && lang === 'en' ? 2 : 3);
        else expect(closed.chips.lines).toBeLessThanOrEqual(8);
        expect(closed.chips.lowest).toBe(width >= 320 ? 36 : 28);
        await expect(dialog.locator('.help-chip')).toHaveCount(8);
        await expect(dialog.locator('.help-chip-icon').first()).toBeHidden();
        // a part's line on what is inside is whole in its two lines on a phone of 360 px or more: nothing of it ends in "…"
        if (width >= 360) expect(await dialog.locator('.help-part-teaser').evaluateAll((all) => all.filter((l) => l.scrollHeight > l.clientHeight + 1).map((l) => l.textContent))).toEqual([]);
        // the Assist box's own words under its caption, where they have a line or two; zoomed in, each of its entries says it alone
        await expect(dialog.locator('.legend-note')).toHaveCount(1);
        if (width >= 320) await expect(dialog.locator('.legend-note')).toBeVisible();
        else await expect(dialog.locator('.legend-note')).toBeHidden();
        expect(await dialog.locator('.legend-entry .zone-note').count()).toBe(7);
        // one column on a phone
        expect(new Set(await dialog.locator('.legend-entry').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().left)))).size).toBe(1);
        // every row that opens is a finger tall
        const heights = await dialog.locator('.legend-entry.opens, .help-part-row').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
        expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
        // a line or a teaser cut at two lines belongs to a row that opens: no word is out of reach
        const cut = await dialog.evaluate((d) =>
          [...d.querySelectorAll<HTMLElement>('.legend-line, .help-part-teaser')]
            .filter((l) => l.scrollHeight > l.clientHeight + 1)
            .map((l) => ({ line: l.textContent!.slice(0, 30), opens: !!l.closest('.legend-entry.opens, .help-part')?.querySelector('button[aria-expanded="false"]') }))
        );
        expect(cut.filter((c) => !c.opens)).toEqual([]);
        // everything open: each line whole, still nothing past a card's edge, still no sideways scroll
        await dialog.evaluate((d) => d.querySelectorAll<HTMLElement>('button[aria-expanded="false"]').forEach((b) => b.click()));
        await expect(dialog.locator('button[aria-expanded="false"]')).toHaveCount(0);
        expect(
          await dialog.evaluate((d) => [...d.querySelectorAll<HTMLElement>('.legend-line, .help-part-teaser')].filter((l) => l.scrollHeight > l.clientHeight + 1).map((l) => l.textContent!.slice(0, 30)))
        ).toEqual([]);
        const open = await shown(dialog);
        expect(open.loose).toEqual([]);
        expect(open.sideways).toEqual({ page: 0, dialog: 0 });
        // and the opened text stays inside its part: a point, a table's cell, a link
        expect(
          await dialog.evaluate((d) =>
            [...d.querySelectorAll('.help-part')].flatMap((part) => {
              const edge = part.getBoundingClientRect();
              return [...part.querySelectorAll('li, td, kbd, a, .level-badge, .help-lead')]
                .filter((e) => e.getBoundingClientRect().right > edge.right + 0.5 || e.getBoundingClientRect().left < edge.left - 0.5)
                .map((e) => `${part.querySelector('h4')!.textContent}: ${e.textContent!.slice(0, 30)}`);
            })
          )
        ).toEqual([]);
      });
    });
  }
}
