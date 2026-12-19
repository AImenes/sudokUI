/**
 * Settings in parts, in a real browser on the production build
 * (src/ui/SettingsInfo.tsx, SettingsDialog; the owner, December 2026: the
 * settings sorted into parts, each read as one at a glance). Which rows a
 * part holds is tests/settingsGroups.test.ts; here, how a part is drawn:
 * a card of its own that holds its heading and its rows and nothing else,
 * the cards one under another in the owner's order; a card told from the
 * dialog around it and its words read on it in every theme, light and
 * dark; compact enough that a phone shows a heading with its rows; and
 * nothing past a card's edge, no sideways scroll, on a 320 px phone and on
 * one zoomed to 200% (160 px), in each language, with every row showing.
 */
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

const HEADINGS = {
  // the owner's regrouping of 19 December 2026: Engine and Hints, Practice, Data and Privacy
  en: ['Language', 'Look', 'Highlights', 'Pencil marks', 'Playing', 'Engine and Hints', 'Practice', 'Data and Privacy'],
  nb: ['Språk', 'Utseende', 'Fremheving', 'Notater', 'Under spillet', 'Motor og hint', 'Øving', 'Data og personvern'],
  es: ['Idioma', 'Aspecto', 'Resaltado', 'Anotaciones', 'Durante la partida', 'Motor y pistas', 'Práctica', 'Datos y privacidad'],
  de: ['Sprache', 'Aussehen', 'Hervorhebungen', 'Notizen', 'Beim Spielen', 'Engine und Hinweise', 'Üben', 'Daten und Datenschutz'],
  fr: ['Langue', 'Apparence', 'Surbrillance', 'Notes', 'En jeu', 'Moteur et indices', 'Entraînement', 'Données et confidentialité']
};
const SETTINGS = { en: 'Settings', nb: 'Innstillinger', es: 'Ajustes', de: 'Einstellungen', fr: 'Paramètres' };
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

test.describe('Settings in parts', () => {
  test('each part is a card of its own: its heading at its top, its rows inside it, the cards one under another in order', async ({ page }) => {
    const dialog = await openSettings(page);
    const drawn = await dialog.evaluate((d) => {
      const box = (e: Element) => e.getBoundingClientRect();
      const inside = (inner: DOMRect, outer: DOMRect) => inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;
      const cards = [...d.querySelectorAll('.setting-card')];
      return {
        // every row and every heading of the dialog is in a card
        loose: [...d.querySelectorAll('.setting-row, .setting-group, .dialog-note')].filter((e) => !e.closest('.setting-card')).length,
        cards: cards.map((card, k) => {
          const r = box(card);
          const heading = card.querySelector(':scope > h4.setting-group')!;
          const rows = [...card.querySelectorAll('.setting-row, .dialog-note')];
          const style = getComputedStyle(card);
          return {
            heading: heading.textContent!.replace(/\u00AD/g, ''),
            role: card.getAttribute('role'),
            namedBy: document.getElementById(card.getAttribute('aria-labelledby')!) === heading,
            rows: rows.length,
            held: [heading, ...rows].every((e) => inside(box(e), r)),
            // the heading first, then the rows down the card, none over another
            inOrder: [heading, ...rows].every((e, i, all) => i === 0 || box(e).top >= box(all[i - 1]).bottom - 0.5),
            // clear of the card before it, by a gap that is seen
            gap: k === 0 ? null : Math.round(r.top - box(cards[k - 1]).bottom),
            edge: `${style.borderTopWidth} ${style.borderTopStyle}`,
            round: parseFloat(style.borderTopLeftRadius) >= 8,
            sameWidth: Math.abs(r.width - box(cards[0]).width) < 0.5 && Math.abs(r.left - box(cards[0]).left) < 0.5
          };
        })
      };
    });
    expect(drawn.loose).toBe(0);
    expect(drawn.cards.map((c) => c.heading)).toEqual(HEADINGS.en);
    for (const card of drawn.cards) {
      expect(card, card.heading!).toMatchObject({ role: 'group', namedBy: true, held: true, inOrder: true, edge: '1px solid', round: true, sameWidth: true });
      expect(card.rows, card.heading!).toBeGreaterThan(0);
      if (card.gap !== null) expect(card.gap, card.heading!).toBeGreaterThanOrEqual(10);
    }
    // a group for a screen reader too, named by its heading; the language choice is its card
    for (const name of HEADINGS.en) await expect(dialog.getByRole('group', { name, exact: true })).toHaveCount(1);
    await expect(dialog.getByRole('group', { name: 'Language', exact: true }).getByRole('button')).toHaveText(['English', 'Norsk', 'Español', 'Deutsch', 'Français']);
    await expect(dialog.getByRole('group', { name: 'Look', exact: true }).getByRole('group', { name: 'Theme' })).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Data and Privacy', exact: true }).getByRole('link', { name: 'What is sent, exactly' })).toHaveAttribute('href', '/privacy/');
  });

  // on a wide screen as on a phone (19 December 2026): a row's words are
  // never squeezed by its choices (they are as wide as on one line, or half
  // the card), and nothing runs past its card. Beside
  // their words on a desktop, the five languages ran past the card's edge
  // and squeezed their words to a word a line, the typefaces did the same,
  // and the two long choices of Hints and Steps use were squeezed to a
  // letter a line; only screenshots caught it. Those rows put their choices
  // under their words at every width; two short choices may sit beside
  const WIDTHS = [['desktop', { width: 1366, height: 900 }], ['phone', { width: 360, height: 740 }]] as const;
  for (const [kind, viewport] of WIDTHS) {
    for (const lang of Object.keys(HEADINGS) as Lang[]) {
      test(`no row's words squeezed, nothing past its card, the many and the long choices under their words: ${kind}, ${lang}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const dialog = await openSettings(page, lang);
        const drawn = await dialog.evaluate((d) => {
          const box = (e: Element) => e.getBoundingClientRect();
          const lines = (e: Element) => {
            const range = document.createRange();
            range.selectNodeContents(e);
            return new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
          };
          return [...d.querySelectorAll('.setting-card .setting-row')].map((row) => {
            const card = box(row.closest('.setting-card')!);
            const inner = card.width - 2 * parseFloat(getComputedStyle(row.closest('.setting-card')!).paddingLeft);
            const words = row.querySelector('.setting-text');
            const name = (row.querySelector('.setting-text span') ?? row.closest('.setting-card')!.querySelector('h4'))!.textContent;
            const controls = [...row.querySelectorAll('button, input, select, output')];
            const choices = row.querySelector('.segmented, .corner-choice');
            // the words as wide as they would be on one line, or half the card, whichever is less: short words are not squeezed words
            let natural = 0;
            if (words instanceof HTMLElement) {
              const was = words.style.width;
              words.style.width = 'max-content';
              natural = box(words).width;
              words.style.width = was;
            }
            return {
              name,
              words: words ? box(words).width / Math.min(natural, 0.5 * inner) : 1,
              // no control past the card's edge
              inCard: controls.every((c) => box(c).left >= card.left - 0.5 && box(c).right <= card.right + 0.5),
              // where the row has three choices or more, or long ones, they are under its words
              under: !choices || !words || (choices.querySelectorAll('button').length < 3 && !choices.classList.contains('choices')) || box(choices).top >= box(words).bottom - 0.5,
              // the long choices: each wide enough for its label, on one line
              long: choices?.classList.contains('choices') ? [...choices.querySelectorAll('button')].map((b) => ({ width: Math.round(box(b).width), lines: lines(b) })) : null
            };
          });
        });
        expect(drawn.length).toBeGreaterThan(15);
        for (const row of drawn) {
          expect(row, row.name!).toMatchObject({ inCard: true, under: true });
          expect(row.words, `${row.name}: its words' width against one line's or half the card's`).toBeGreaterThanOrEqual(0.99);
          for (const b of row.long ?? []) {
            expect(b.lines, `${row.name}: a choice on one line`).toBe(1);
            expect(b.width, `${row.name}: a choice's width`).toBeGreaterThanOrEqual(200);
          }
        }
        expect(drawn.filter((r) => r.long).length).toBe(1);
      });
    }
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
  for (const [name, theme, scheme, shown] of LOOKS) {
    test(`a card is told from the dialog around it, and its words are read on it: ${name}`, async ({ page }) => {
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
            // the card's ground is not the dialog's, and its edge is drawn on both
            ground: contrast(ground, panel),
            edge: contrast(over(rgb(style.borderTopColor), panel), panel),
            // the least contrast of any of its words with its ground (a greyed row is its own matter)
            words: Math.min(...words.filter((w) => !w.closest('.disabled')).map((w) => contrast(over(rgb(getComputedStyle(w).color), ground), ground)))
          };
        });
      });
      expect(seen.map((c) => c.heading)).toEqual(HEADINGS.en);
      for (const card of seen) {
        expect(card.ground, `${card.heading}: the card’s ground against the dialog’s`).toBeGreaterThan(1.04);
        expect(card.edge, `${card.heading}: the card’s edge against the dialog’s ground`).toBeGreaterThan(1.1);
        expect(card.words, `${card.heading}: its words on its ground`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
    test.describe(`on a phone, ${lang}`, () => {
      test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });

      test('a heading is seen with its rows: the card’s top takes little, and the heading and the first row fit the dialog together', async ({ page }) => {
        const dialog = await openSettings(page, lang);
        const cards = await dialog.evaluate((d) => {
          const seen = d.clientHeight;
          return [...d.querySelectorAll('.setting-card')].map((card) => {
            const top = card.getBoundingClientRect().top;
            const heading = card.querySelector('h4')!.getBoundingClientRect();
            const first = card.querySelector('.setting-row')!.getBoundingClientRect();
            const label = card.querySelector('.setting-row .setting-text')!.getBoundingClientRect();
            return { heading: card.querySelector('h4')!.textContent!.replace(/\u00AD/g, ''), toWords: Math.round(label.top - top), headingHigh: Math.round(heading.height), firstRowFits: first.bottom - top <= seen, seen };
          });
        });
        expect(cards.map((c) => c.heading)).toEqual(HEADINGS[lang]);
        for (const card of cards) {
          // one line of heading, and the first row's words within 40 px of the card's top
          expect(card.headingHigh, card.heading!).toBeLessThanOrEqual(18);
          expect(card.toWords, card.heading!).toBeLessThanOrEqual(40);
          expect(card.firstRowFits, `${card.heading}: heading and first row in ${card.seen} px`).toBe(true);
        }
        // and with a heading at the top of what the dialog shows, rows of its part are under it
        for (const name of HEADINGS[lang]) {
          const card = dialog.getByRole('group', { name, exact: true });
          await card.evaluate((c) => c.scrollIntoView({ block: 'start' }));
          const shown = await card.evaluate((c) => {
            const d = c.closest('.modal')!.getBoundingClientRect();
            const visible = (e: Element) => e.getBoundingClientRect().top >= d.top - 0.5 && e.getBoundingClientRect().bottom <= d.bottom + 0.5;
            return { heading: visible(c.querySelector('h4')!), rowWords: [...c.querySelectorAll('.setting-row .setting-text > :first-child')].filter(visible).length };
          });
          expect(shown.heading, name).toBe(true);
          expect(shown.rowWords, name).toBeGreaterThanOrEqual(1);
        }
      });
    });

    for (const width of [320, 160]) {
      test.describe(`${width} px, ${lang}`, () => {
        test.use({ viewport: { width, height: width === 160 ? 320 : 568 }, isMobile: true, hasTouch: true });

        test('nothing scrolls sideways and nothing reaches past its card, with every row showing', async ({ page }) => {
          const dialog = await openSettings(page, lang);
          const fit = await dialog.evaluate((d) => {
            const dialogBox = d.getBoundingClientRect();
            const out: string[] = [];
            const cards = [...d.querySelectorAll('.setting-card')];
            for (const card of cards) {
              const style = getComputedStyle(card);
              const c = card.getBoundingClientRect();
              const left = c.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
              const right = c.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
              const name = card.querySelector('h4')!.textContent;
              if (c.left < dialogBox.left - 0.5 || c.right > dialogBox.right + 0.5) out.push(`${name}: the card past the dialog`);
              // every control and every box of the card inside its padding
              for (const e of card.querySelectorAll('h4, .setting-row, .setting-text, .segmented, .segmented button, .switch, .swatch-row, .swatch, input, output, .dialog-note, a')) {
                const r = e.getBoundingClientRect();
                if (r.left < left - 0.5 || r.right > right + 0.5) out.push(`${name}: ${e.className || e.tagName} ${Math.round(r.left - left)}..${Math.round(r.right - right)}`);
              }
              // and every word of it
              const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
              for (let n = walk.nextNode(); n; n = walk.nextNode()) {
                for (const m of (n.textContent ?? '').matchAll(/\S+/g)) {
                  const range = document.createRange();
                  range.setStart(n, m.index!);
                  range.setEnd(n, m.index! + m[0].length);
                  const rects = [...range.getClientRects()];
                  if (rects.some((b) => b.right > right + 0.5 || b.left < left - 0.5)) out.push(`${name}: “${m[0].replace(/­/g, '')}”`);
                }
              }
            }
            return {
              cards: cards.length,
              out,
              page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              dialog: d.scrollWidth - d.clientWidth,
              card: Math.max(...cards.map((card) => card.scrollWidth - card.clientWidth)),
              insideWindow: dialogBox.left >= 0 && dialogBox.right <= window.innerWidth
            };
          });
          expect(fit.out).toEqual([]);
          expect(fit).toMatchObject({ cards: 8, page: 0, dialog: 0, card: 0, insideWindow: true });
          // the title and the close button side by side, inside the dialog
          const head = await dialog.evaluate((d) => {
            const box = d.getBoundingClientRect();
            const title = d.querySelector('.modal-head h3')!.getBoundingClientRect();
            const close = d.querySelector('.close-btn')!.getBoundingClientRect();
            return { clear: title.right <= close.left + 0.5, inside: title.left >= box.left && close.right <= box.right + 0.5 };
          });
          expect(head).toEqual({ clear: true, inside: true });
        });
      });
    }
  }
});
