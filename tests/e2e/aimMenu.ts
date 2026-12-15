/**
 * What the browser tests of New game's "Aim for a rating" share
 * (tests/e2e/aim.spec.ts, aimChart.spec.ts, aimSearch.spec.ts): the app
 * opened with pools of ready puzzles of the test's own, the menu's part,
 * the dial's scale worked out apart from the app, and what of the part
 * reaches past the dialog.
 */
import { expect, Page, Locator } from '@playwright/test';
import { gameOnBoard } from './ready';
import type { PoolEntry } from '../../src/engine/worker';

export const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
export const NEW = { en: 'New game', nb: 'Nytt spill', es: 'Nueva partida' };
export const AIM = { en: 'Aim for a rating', nb: 'Sikt mot en vanskelighetsgrad', es: 'Apunta a una dificultad' };
export type Lang = keyof typeof NEW;

/** the app, an Easy game on the board, with these settings and these pools of ready puzzles stored */
export async function openApp(page: Page, { lang = 'en' as Lang, settings = {} as Record<string, unknown>, pools = {} as Record<string, PoolEntry[]> } = {}) {
  await page.addInitScript(
    ({ state, pools }) => {
      localStorage.setItem('sudokui-welcomed', '1');
      // once: a reload keeps what the test changed since
      if (localStorage.getItem('sudokui-settings-v1')) return;
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
      localStorage.setItem('sudokui-pools-v13', JSON.stringify(pools));
    },
    { state: { lang, theme: 'dark', themePicked: true, ...settings }, pools }
  );
  await page.clock.install({ time: new Date(2026, 11, 15, 12) });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
  await gameOnBoard(page);
}

/** the menu opened, and its part in view */
export async function openAim(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button').first().click();
  const dialog = page.getByRole('dialog', { name: NEW[lang] });
  await expect(dialog).toBeVisible();
  const aim = dialog.getByRole('region', { name: AIM[lang], exact: true });
  await aim.locator('.aim-dial').scrollIntoViewIfNeeded();
  return { dialog, aim };
}

// the scale, worked out here on its own: logarithmic from 180 to 4000
export const LOW = 180;
export const TOP = 4000;
export const placeOf = (rating: number) => Math.log(rating / LOW) / Math.log(TOP / LOW);

/**
 * Where a rating stands on the dial as it is drawn: the drawing is 300 by
 * 164 units, its hub at 150, 146, the track's radius 106.
 */
export async function onDial(aim: Locator, rating: number, radius = 106) {
  const b = (await aim.locator('.aim-svg').boundingBox())!;
  const k = b.width / 300;
  const t = Math.PI * (1 - placeOf(rating));
  return { x: b.x + (150 + radius * Math.cos(t)) * k, y: b.y + (146 - radius * Math.sin(t)) * k };
}

/** a pixel of the dial is about a hundredth of the rating under it: what a pointer can be held to */
export const near = (rating: number) => Math.max(10, Math.ceil((rating * 0.02) / 10) * 10);

export const slider = (aim: Locator) => aim.getByRole('slider', { name: 'Rating to aim for' });
export const field = (aim: Locator) => aim.getByRole('textbox', { name: 'Rating', exact: true });
export const rating = async (aim: Locator) => Number(await slider(aim).inputValue());
export const level = (aim: Locator, name: string) => aim.getByRole('radio', { name, exact: true });

/** what of the part reaches past the dialog's edge or scrolls it sideways: nothing, where it fits */
export const overflow = (dialog: Locator) =>
  dialog.evaluate((d) => {
    const out: string[] = [];
    const style = getComputedStyle(d);
    const box = d.getBoundingClientRect();
    const left = box.left + parseFloat(style.borderLeftWidth);
    const right = box.right - parseFloat(style.borderRightWidth);
    if (d.scrollWidth > d.clientWidth) out.push(`the dialog scrolls sideways: ${d.scrollWidth} > ${d.clientWidth}`);
    if (document.documentElement.scrollWidth > innerWidth) out.push(`the page scrolls sideways: ${document.documentElement.scrollWidth} > ${innerWidth}`);
    const part = d.querySelector('.aim-dial')!.closest('section')!;
    for (const el of part.querySelectorAll<HTMLElement | SVGElement>('button, h4, p, span, b, label, input, figure, figcaption, svg, text, .aim-dial, .spread-plot, .spread-stretch')) {
      if (el.closest('.sr-only')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.left < left - 0.5 || r.right > right + 0.5) out.push(`${el.getAttribute('class') || el.tagName} "${(el.textContent ?? '').trim().slice(0, 24)}": ${r.left.toFixed(1)} to ${r.right.toFixed(1)} of ${left} to ${right}`);
    }
    // and no word runs out of its own button or chip
    for (const btn of part.querySelectorAll<HTMLElement>('button, .aim-chip-face')) {
      const b = btn.getBoundingClientRect();
      const walk = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) out.push(`"${n.textContent.trim().slice(0, 24)}" out of its button`);
        }
      }
    }
    return out;
  });
