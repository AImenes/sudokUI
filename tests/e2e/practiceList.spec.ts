/**
 * Learn → Practice (src/ui/Practice.tsx): one list in place of the old
 * Your path and Practice tabs (the owner's decision of 1 December 2026: "We
 * are not a structured course"). Every technique that can be practised, by
 * level and in solve order, a "rare" label below 1 puzzle in 100, no
 * counter and no "next", the ones that cannot be practised in one closed
 * fold with their reasons, and the player's record at the bottom; every
 * old way in opens it; in English, Norwegian and Spanish, at 320, 390 and
 * 1280 px. Run with `npm run test:e2e` after `npm run build`.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { TECHS, PRACTICE_TECHS, ALL_TECHS, LEVELS, Tech } from '../../src/engine/ratings';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { techNames as nbNames } from '../../src/content/locales/names.nb';
import { techNames as esNames } from '../../src/content/locales/names.es';

/** read as a file: Playwright's loader takes no JSON import without an attribute */
const frequency = JSON.parse(new TextDecoder().decode(readFileSync('src/content/frequency.json'))) as { sample: number; counts: Partial<Record<Tech, number>> };
/** the list's line (src/content/practiceList.ts, RARE_BELOW) */
const rare = (t: Tech) => (frequency.counts[t] ?? 0) / frequency.sample < 0.01;

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

const LANGS = [
  {
    path: '/',
    names: {} as Partial<Record<Tech, string>>,
    learn: 'Learn',
    tabs: ['Practice', 'Theory'],
    practice: 'Practice',
    rare: 'rare',
    fold: 'Not practisable, and why',
    record: 'Your record',
    notYet: 'not yet',
    // the course that is gone: the counter, the next prompt, the old tab
    gone: [/\d+ of \d+ learned/, /next: /, /Your path/]
  },
  {
    path: '/nb/',
    names: nbNames,
    learn: 'Lær',
    tabs: ['Øving', 'Teori'],
    practice: 'Øv',
    rare: 'sjelden',
    fold: 'Kan ikke øves, og hvorfor',
    record: 'Dine resultater',
    notYet: 'ikke ennå',
    gone: [/\d+ av \d+ lært/, /neste: /, /Din vei/]
  },
  {
    path: '/es/',
    names: esNames,
    learn: 'Aprender',
    tabs: ['Práctica', 'Teoría'],
    practice: 'Practicar',
    rare: 'rara',
    fold: 'No se pueden practicar, y por qué',
    record: 'Tu historial',
    notYet: 'aún no',
    gone: [/\d+ de \d+ aprendidas/, /siguiente: /, /Tu camino/]
  }
];

const nameOf = (names: Partial<Record<Tech, string>>, t: Tech) => names[t] ?? TECHS[t].name;
/** the list as it should read: by level, from Easy up, each level's techniques in solve order */
const expected = LEVELS.flatMap((level) => PRACTICE_TECHS.filter((t) => TECHS[t].level === level));
const unlisted = ALL_TECHS.filter((t) => !PRACTICE_TECHS.includes(t));

async function open(page: Page, path = '/', hash = `#p=${EASY}`) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`${path}${hash}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

/** Learn from the menu row: it opens at Practice */
async function openList(page: Page, lang: (typeof LANGS)[number]) {
  await page.locator('.menu-row button', { hasText: lang.learn }).click();
  const dialog = page.getByRole('dialog', { name: lang.learn });
  await expect(dialog.locator('.practice-row').first()).toBeVisible();
  return dialog;
}

const selected = (dialog: Locator, name: string) => expect(dialog.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');

for (const lang of LANGS) {
  test.describe(`the practice list, ${lang.path}`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('holds all 61 practisable techniques by level and in solve order, marks the rare ones, and has no counter and no next', async ({ page }) => {
      await open(page, lang.path);
      const dialog = await openList(page, lang);
      // two tabs, Practice and Theory, at Practice
      await expect(dialog.getByRole('tab')).toHaveText(lang.tabs.map((name) => new RegExp(name)));
      await selected(dialog, lang.tabs[0]);
      const rows = dialog.locator('.practice-row');
      await expect(rows).toHaveCount(61);
      await expect(rows.locator('.practice-name .learn-link')).toHaveText(expected.map((t) => nameOf(lang.names, t)));
      // one section per level, its badge in order
      const levels = LEVELS.filter((l) => expected.some((t) => TECHS[t].level === l));
      await expect(dialog.locator('.practice-section')).toHaveCount(levels.length);
      for (const [i, level] of levels.entries()) {
        await expect(dialog.locator('.practice-section').nth(i).locator('.practice-row')).toHaveCount(
          expected.filter((t) => TECHS[t].level === level).length
        );
      }
      // the rare ones are labelled, not hidden, and only they
      const labelled = await rows.evaluateAll((all) => all.map((row) => !!row.querySelector('.practice-rare')));
      expect(labelled).toEqual(expected.map(rare));
      expect(labelled.filter(Boolean).length).toBeGreaterThan(0);
      await expect(dialog.locator('.practice-rare').first()).toHaveText(lang.rare);
      // each row: how often, the player's own record, and a Practice button
      await expect(rows.locator('.practice-freq')).toHaveCount(61);
      await expect(rows.locator('.practice-play')).toHaveText(Array(61).fill(lang.notYet));
      await expect(rows.getByRole('button', { name: lang.practice, exact: true })).toHaveCount(61);
      // no course: no counter, no next prompt, no ▶ ○ ◐, no ✓ for a new player, no cost numbers
      const text = await dialog.innerText();
      for (const gone of lang.gone) expect(text).not.toMatch(gone);
      for (const mark of ['▶', '○', '◐']) expect(text).not.toContain(mark);
      await expect(dialog.locator('.practice-mark')).toHaveText(Array(61).fill(''));
      await expect(dialog.locator('.path-summary, .tech-score, .practice-btns, button[disabled]')).toHaveCount(0);
    });

    test('folds the 19 that cannot be practised into one closed details, a reason each, and keeps the record at the bottom', async ({ page }) => {
      await open(page, lang.path);
      const dialog = await openList(page, lang);
      const fold = dialog.locator('details.practice-unlisted');
      await expect(fold).toHaveCount(1);
      expect(await fold.evaluate((d: HTMLDetailsElement) => d.open)).toBe(false);
      await expect(fold.locator('summary')).toHaveText(lang.fold);
      const lines = fold.locator('li');
      await expect(lines).toHaveCount(19);
      await expect(lines.first()).toBeHidden();
      await fold.locator('summary').click();
      await expect(lines.first()).toBeVisible();
      // a plain line each, its technique named first, and a reason after it
      const said = await lines.allInnerTexts();
      unlisted.forEach((t, i) => {
        expect(said[i].startsWith(`${nameOf(lang.names, t)}:`), said[i]).toBe(true);
        expect(said[i].length).toBeGreaterThan(nameOf(lang.names, t).length + 30);
      });
      // in the page's language: none of the English reasons where another is chosen
      if (lang.path !== '/') for (const line of said) expect(line).not.toMatch(/the solver|never needed|on purpose|made by hand/);
      // the record last: after every row and after the fold, the last heading of the dialog
      const head = dialog.locator('.practice-record-head');
      await expect(head).toHaveText(lang.record);
      await expect(dialog.locator('h4').last()).toHaveText(lang.record);
      const order = await dialog.evaluate((d) => {
        const at = (el: Element | null) => (el ? [...d.querySelectorAll('*')].indexOf(el) : -1);
        return {
          lastRow: at([...d.querySelectorAll('.practice-row')].pop()!),
          fold: at(d.querySelector('details.practice-unlisted')),
          record: at(d.querySelector('.practice-record-head'))
        };
      });
      expect(order.lastRow).toBeLessThan(order.fold);
      expect(order.fold).toBeLessThan(order.record);
    });

    test('every way in opens the list: the menu, the Theory tab, a #learn= link, the win screen, and a row starts its practice', async ({ page }) => {
      test.setTimeout(60_000);
      await open(page, lang.path);
      // from the menu row (covered above), over to Theory and back
      let dialog = await openList(page, lang);
      await dialog.getByRole('tab', { name: lang.tabs[1] }).click();
      await selected(dialog, lang.tabs[1]);
      await expect(dialog.locator('.practice-row')).toHaveCount(0);
      await dialog.getByRole('tab', { name: lang.tabs[0] }).click();
      await selected(dialog, lang.tabs[0]);
      await expect(dialog.locator('.practice-row')).toHaveCount(61);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      // a #learn= address opens Theory, whose Practice tab is the list
      await page.goto(`${lang.path}#learn=techniques`);
      dialog = page.getByRole('dialog', { name: lang.learn });
      await selected(dialog, lang.tabs[1]);
      await dialog.getByRole('tab', { name: lang.tabs[0] }).click();
      await expect(dialog.locator('.practice-row')).toHaveCount(61);
      // a row's Practice starts that technique
      const row = dialog.locator('.practice-row', { has: page.locator('.learn-link', { hasText: new RegExp(`^${nameOf(lang.names, 'X_WING')}$`) }) });
      await row.getByRole('button', { name: lang.practice, exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.locator('.practice-bar')).toContainText(nameOf(lang.names, 'X_WING'), { timeout: 15_000 });
    });

    test('the win screen opens the list at the record', async ({ page }) => {
      test.setTimeout(90_000);
      await open(page, lang.path);
      const solution = gridToString(solve(parseGrid(EASY)!)!);
      for (const [cell, ch] of [...EASY].entries()) {
        if (ch !== '.') continue;
        const box = (await page.locator('svg.board').boundingBox())!;
        const size = box.width / 9;
        await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
        await page.keyboard.press(`Digit${solution[cell]}`);
      }
      const win = page.locator('.modal.victory');
      await expect(win).toBeVisible();
      await win.getByRole('button', { name: `📈 ${lang.record}` }).click();
      const dialog = page.getByRole('dialog', { name: lang.learn });
      await selected(dialog, lang.tabs[0]);
      await expect(dialog.locator('.practice-row')).toHaveCount(61);
      // scrolled to the record, which holds the solve just made
      await expect(dialog.locator('.practice-record-head')).toBeInViewport();
      await expect(dialog.locator('.practice-record tbody tr')).toHaveCount(1);
    });
  });
}

test.describe('the practice list with a record', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('a quiet ✓ where a technique was used unaided 3 times, the player\'s own counts, the band records and the streak', async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem('sudokui-stats-v1')) return;
      const stat = (unaided: number, hinted: number) => ({ unaided, hinted, lastUsed: '2026-11-30' });
      localStorage.setItem(
        'sudokui-stats-v1',
        JSON.stringify({
          state: {
            techs: { NAKED_SINGLE: stat(40, 0), HIDDEN_SINGLE: stat(3, 1), X_WING: stat(2, 1), XY_WING: stat(0, 2) },
            game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 },
            bands: { Easy: { solves: 3, unassisted: 2, bestMs: 201_000, totalMs: 700_000 }, Hard: { solves: 1, unassisted: 0, bestMs: 905_000, totalMs: 905_000 } },
            dailyDays: ['2026-11-29', '2026-11-30']
          },
          version: 0
        })
      );
    });
    await open(page);
    const dialog = await openList(page, LANGS[0]);
    const row = (t: Tech) => dialog.locator('.practice-row', { has: page.locator('.learn-link', { hasText: new RegExp(`^${TECHS[t].name}$`) }) });
    await expect(row('NAKED_SINGLE').locator('.practice-mark')).toHaveText('✓');
    await expect(row('HIDDEN_SINGLE').locator('.practice-mark')).toHaveText('✓');
    await expect(row('X_WING').locator('.practice-mark')).toHaveText('');
    await expect(row('XY_WING').locator('.practice-mark')).toHaveText('');
    await expect(dialog.locator('.practice-mark', { hasText: '✓' })).toHaveCount(2);
    await expect(row('HIDDEN_SINGLE').locator('.practice-play')).toHaveText('3 unaided · 1 hinted');
    await expect(row('XY_WING').locator('.practice-play')).toHaveText('0 unaided · 2 hinted');
    await expect(row('X_WING').locator('.practice-play')).toHaveText('2 unaided · 1 hinted');
    // the record: a row per level played, and the daily line
    await expect(dialog.locator('.practice-record tbody tr')).toHaveCount(2);
    await expect(dialog.locator('.practice-record tbody tr').first()).toContainText('3:21');
    await expect(dialog).toContainText(/Daily streak: \d+ days? · 2 daily puzzles solved/);
    await expect(dialog).toContainText('Your record stays on this device.');
  });
});

/** what of the list does not fit (empty when all of it does) */
const misfits = (dialog: Locator) =>
  dialog.evaluate((el) => {
    const modal = el as HTMLElement;
    const out: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push('the page scrolls sideways');
    if (modal.scrollWidth > modal.clientWidth + 1) out.push(`the dialog is ${modal.scrollWidth - modal.clientWidth} px too wide`);
    const inner = modal.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(modal).paddingRight);
    const right = inner.right - pad - (modal.offsetWidth - modal.clientWidth);
    for (const row of modal.querySelectorAll<HTMLElement>('.practice-row')) {
      const box = row.getBoundingClientRect();
      const parts = [...row.querySelectorAll<HTMLElement>('.practice-name .learn-link, .practice-freq, .practice-play, .practice-go')];
      const rects = parts.map((p) => p.getBoundingClientRect());
      const name = row.querySelector('.learn-link')!.textContent;
      rects.forEach((r, i) => {
        if (r.right > right + 0.5 || r.left < box.left - 0.5 || r.right > box.right + 0.5) out.push(`${name}: ${parts[i].className} sticks out`);
        if (r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) out.push(`${name}: ${parts[i].className} leaves its row`);
        if (parts[i].scrollWidth > parts[i].clientWidth + 1) out.push(`${name}: ${parts[i].className} is clipped`);
        rects.forEach((o, j) => {
          if (j > i && r.left < o.right - 0.5 && o.left < r.right - 0.5 && r.top < o.bottom - 0.5 && o.top < r.bottom - 0.5)
            out.push(`${name}: ${parts[i].className} overlaps ${parts[j].className}`);
        });
      });
    }
    for (const el of modal.querySelectorAll<HTMLElement>('.practice-unlisted li, .practice-record, .hub-tabs, .practice-section h4, .dialog-note')) {
      const r = el.getBoundingClientRect();
      if (r.right > right + 0.5) out.push(`${el.className || el.tagName} sticks out by ${Math.round(r.right - right)} px`);
    }
    return out;
  });

for (const width of [320, 390, 1280]) {
  for (const lang of LANGS) {
    test.describe(`the practice list fits at ${width} px, ${lang.path}`, () => {
      test.use(width === 1280 ? { viewport: { width, height: 900 } } : { viewport: { width, height: 760 }, hasTouch: true, isMobile: true });

      test('no overflow, no sideways scroll, every row whole, with the fold open and a record of every level', async ({ page }) => {
        await page.addInitScript(() => {
          if (localStorage.getItem('sudokui-stats-v1')) return;
          const band = { solves: 128, unassisted: 100, bestMs: 3_599_000, totalMs: 128 * 3_599_000 };
          localStorage.setItem(
            'sudokui-stats-v1',
            JSON.stringify({
              state: {
                techs: { HIDDEN_SINGLE: { unaided: 1234, hinted: 567, lastUsed: '2026-11-30' } },
                game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 },
                bands: { Easy: band, Medium: band, Hard: band, Unfair: band, Extreme: band },
                dailyDays: ['2026-11-30']
              },
              version: 0
            })
          );
        });
        await open(page, lang.path);
        const dialog = await openList(page, lang);
        await dialog.locator('details.practice-unlisted summary').click();
        await expect(dialog.locator('details.practice-unlisted li').first()).toBeVisible();
        await expect(dialog.locator('.practice-record tbody tr')).toHaveCount(5);
        expect(await misfits(dialog)).toEqual([]);
      });
    });
  }
}
