/** Responsive Settings navigation, section geometry and contrast. */
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

const HEADINGS = {
  // Rating preferences have their own page, separate from how hints are found.
  en: ['Appearance', 'Playing', 'Ratings', 'Highlights', 'Pencil marks', 'Hints and Steps', 'Practice', 'Data and Privacy'],
  nb: ['Utseende', 'Under spillet', 'Ratinger', 'Fremheving', 'Notater', 'Hint og steg', 'Øving', 'Data og personvern'],
  es: ['Aspecto', 'Durante la partida', 'Puntuaciones', 'Resaltado', 'Anotaciones', 'Pistas y pasos', 'Práctica', 'Datos y privacidad'],
  de: ['Aussehen', 'Beim Spielen', 'Bewertungen', 'Hervorhebungen', 'Notizen', 'Hinweise und Schritte', 'Üben', 'Daten und Datenschutz'],
  fr: ['Apparence', 'En jeu', 'Évaluations', 'Surbrillance', 'Notes', 'Indices et étapes', 'Entraînement', 'Données et confidentialité']
};
const SETTINGS = { en: 'Settings', nb: 'Innstillinger', es: 'Ajustes', de: 'Einstellungen', fr: 'Paramètres' };
const LICENCES = {
  en: 'Licences & source', nb: 'Lisenser og kildekode', es: 'Licencias y código fuente',
  de: 'Lizenzen und Quellcode', fr: 'Licences et code source'
};
type Lang = keyof typeof HEADINGS;

/** the player's local noon of a day in the Christmas look's season, so the dialog has every row and every theme it can have */
const SEASON = new Date(2026, 11, 2, 12);
/** a game that is no door of the advent calendar: the page wears the theme chosen, not the doors' look */
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** the dialog open in a language, with these settings stored (the tints and the set tracker on: every row showing) */
async function openSettings(page: Page, lang: Lang = 'en', settings: Record<string, unknown> = {}) {
  await page.addInitScript((state) => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
  }, { lang, theme: 'dark', themePicked: true, digitTints: true, setTracker: true, ...settings });
  await page.clock.install({ time: SEASON });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
  await gameOnBoard(page);
  await page.getByRole('button', { name: SETTINGS[lang], exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: SETTINGS[lang] });
  await expect(dialog).toBeVisible();
  return dialog;
}

const parts = ['appearance', 'playing', 'ratings', 'highlights', 'pencil', 'hints', 'practice', 'data'] as const;
test.describe('Settings in parts', () => {
  for (const lang of Object.keys(HEADINGS) as Lang[]) {
    for (const width of [1366, 390, 320, 160]) {
      test(`the index and all sections fit, including conditional rows, at ${width} px in ${lang}`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 1366 ? 800 : 568 });
        const dialog = await openSettings(page, lang);
        const index = dialog.locator('.pref-index');
        const language = dialog.getByRole('combobox');
        await expect(language).toHaveValue(lang);
        await expect(language.locator('option')).toHaveText(['English', 'Norsk', 'Español', 'Deutsch', 'Français']);
        await expect(index.locator('.pref-sections [data-section]')).toHaveCount(parts.length);
        expect(await index.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
        for (const [i, part] of parts.entries()) {
          const item = index.locator(`[data-section="${part}"]`);
          await item.click();
          const panel = dialog.locator('.pref-panel');
          const heading = HEADINGS[lang][i];
          await expect(panel).toBeVisible();
          await expect(panel.locator('section:visible')).toHaveCount(1);
          await expect(panel.getByRole('group', { name: heading, exact: true })).toHaveCount(1);
          if (width < 731) {
            await expect(index).toBeHidden();
            await expect(dialog.locator('.modal-head h3')).toHaveText(heading);
          } else {
            await expect(item).toHaveAttribute('aria-current', 'true');
            await expect(panel.locator('h4:visible')).toHaveText(heading);
          }
          const issues = await panel.evaluate(d => {
            const bad: string[] = [];
            const bounds = d.getBoundingClientRect();
            const modal = d.closest('.modal')!;
            const header = modal.querySelector('.modal-head')!;
            const done = header.querySelector('.close-btn')!.getBoundingClientRect();
            if (done.right > innerWidth + 1 || done.top < 0 || done.bottom > innerHeight) bad.push('Done');
            if (header.scrollWidth > header.clientWidth + 1 || modal.scrollWidth > modal.clientWidth + 1) bad.push('header');
            if (d.scrollWidth > d.clientWidth + 1 || d.scrollTop > 1) bad.push('section scroll');
            const card = d.querySelector('section:not([hidden]) > .setting-card')!;
            const title = card.querySelector('h4')!;
            if (card.getAttribute('aria-labelledby') !== title.id) bad.push('group name');
            const first = card.querySelector('.setting-row')!.getBoundingClientRect();
            if (first.top > bounds.bottom || (innerWidth >= 320 && first.bottom > bounds.bottom + 1)) bad.push('first row');
            let bottom = -1;
            for (const row of card.querySelectorAll('.setting-row')) {
              const r = row.getBoundingClientRect();
              if (r.top < bottom - 1) bad.push('overlap');
              bottom = r.bottom;
              const words = row.querySelector('.setting-text');
              const choices = row.querySelector('.pref-grid,.corner-choice,.segmented.choices,.font-options');
              if (words && choices && words.getBoundingClientRect().bottom > choices.getBoundingClientRect().top + 1) bad.push('squeezed');
            }
            for (const el of card.querySelectorAll<HTMLElement>('button,select,input,summary,.setting-text,.setting-row,.segmented,.font-options,.corner-choice')) {
              const r = el.getBoundingClientRect();
              if (!r.width) continue;
              if (r.left < bounds.left - 1 || r.right > bounds.right + 1 || el.scrollWidth > el.clientWidth + 1) {
                bad.push(el.className + ' ' + el.textContent?.slice(0, 24));
              }
            }
            return bad;
          });
          expect(issues, heading).toEqual([]);
          if (width < 731) {
            await dialog.locator('.pref-back').click();
            await expect(item).toBeFocused();
          }
        }
        const licences = index.getByRole('button', { name: LICENCES[lang] });
        await licences.click();
        const legal = dialog.getByRole('region', { name: LICENCES[lang] });
        await legal.locator('.licences summary').first().click();
        await expect(legal.locator('.licences pre').first()).toBeVisible();
        expect(await legal.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
        if (width < 731) {
          await expect(dialog.locator('.modal-head h3')).toHaveText(LICENCES[lang]);
          await dialog.locator('.pref-back').click();
          await expect(licences).toBeFocused();
        } else {
          await expect(licences).toHaveAttribute('aria-current', 'true');
        }
      });
    }
  }

  // the seven looks, and Match device on a light and on a dark device
  const LOOKS: [name: string, theme: string, scheme: 'light' | 'dark', shown: string][] = [
    ['charcoal', 'charcoal', 'dark', 'charcoal'],
    ['dark', 'dark', 'light', 'dark'],
    ['light', 'light', 'dark', 'light'],
    ['rose', 'rose', 'dark', 'rose'],
    ['forest', 'forest', 'light', 'forest'],
    ['christmas', 'christmas', 'light', 'christmas'],
    ['night', 'night', 'light', 'night'],
    ['device, light', 'device', 'light', 'light'],
    ['device, dark', 'device', 'dark', 'dark']
  ];
  for (const [name, theme, scheme, shown] of LOOKS) {
    test(`section text meets the contrast target: ${name}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const dialog = await openSettings(page, 'en', { theme });
      // the look on the page is the one meant
      await expect(page.locator('html')).toHaveAttribute('data-theme', shown);
      const seen = await dialog.evaluate((d) => {
        const rgb = (c: string) => {
          const m = c.match(/[\d.]+/g)!.map(Number);
          return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 };
        };
        const over = (top: ReturnType<typeof rgb>, under: ReturnType<typeof rgb>) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
        const lum = (c: ReturnType<typeof rgb>) => {
          const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
        };
        const contrast = (a: ReturnType<typeof rgb>, b: ReturnType<typeof rgb>) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
        const panel = rgb(getComputedStyle(d).backgroundColor);
        return [...d.querySelectorAll('.setting-card')].map((card) => {
          const style = getComputedStyle(card);
          const ground = over(rgb(style.backgroundColor), panel);
          const words = [...card.querySelectorAll('h4, .setting-text span, .setting-text small, .dialog-note a, output')];
          return {
            heading: card.querySelector('h4')!.textContent,
            // the least contrast of any of its words with its ground (a greyed row is its own matter)
            words: Math.min(...words.filter((w) => !w.closest('.disabled')).map((w) => contrast(over(rgb(getComputedStyle(w).color), ground), ground)))
          };
        });
      });
      expect(seen.map((c) => c.heading)).toEqual(HEADINGS.en);
      for (const card of seen) {
        expect(card.words, `${card.heading}: its words on its ground`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

});

test('the set tracker keeps its explanation separate from its switch', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const dialog = await openSettings(page, 'en', { setTracker: false });
  await dialog.locator('[data-section="playing"]').click();
  const toggle = dialog.getByRole('switch', { name: /Track two sets of cells/ });
  const help = dialog.locator('.tracker-help');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(help.locator('small')).toBeHidden();
  await help.locator('summary').click();
  await expect(help.locator('small')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(dialog.getByRole('radiogroup', { name: 'First set' })).toBeVisible();
});
