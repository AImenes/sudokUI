import { expect, it } from 'vitest';
import { ADVENT_PAGE } from '../src/content/adventPage';
import { LATE_DAYS } from '../src/content/dailies';
import { EN } from '../src/content/learnLocale';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import de from '../src/content/locales/de';
import fr from '../src/content/locales/fr';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import uiDe from '../src/content/locales/ui.de';
import uiFr from '../src/content/locales/ui.fr';
import { HODOKU_MAX_SCORE, HODOKU_STEPS } from '../src/rater/hodokuSteps';

const translations = { en: EN, nb, es, de, fr };
const labels = { en: {}, nb: uiNb, es: uiEs, de: uiDe, fr: uiFr };
const bruteForce = { en: 'brute force', nb: 'brute force', es: 'fuerza bruta', de: 'Brute Force', fr: 'force brute' };

it('the HoDoKu order can pick a costlier step first and ends in brute force', () => {
  const triple = HODOKU_STEPS.find(step => step.type === 'LOCKED_TRIPLE')!;
  const pointing = HODOKU_STEPS.find(step => step.type === 'LOCKED_CANDIDATES_1')!;
  expect(triple.index).toBeLessThan(pointing.index);
  expect(triple.price).toBeGreaterThan(pointing.price);
  expect(HODOKU_STEPS.at(-1)?.type).toBe('BRUTE_FORCE');
});

for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
  const locale = translations[lang];
  const ui: Record<string, string> = labels[lang];
  const practice = locale.method.sections.flatMap(s => s.paragraphs).join(' ');
  const daily = locale.landings['/daily-sudoku/'].sections.flatMap(s => s.paragraphs).join(' ');
  const solver = locale.landings['/sudoku-solver/'];

  it(`${lang} distinguishes the rating bands and explains the fallback`, () => {
    expect(locale.bandNotes.Extreme.replace(/\D/g, '')).toBe(String(HODOKU_MAX_SCORE.Unfair));
    expect(locale.bandNotes.Nightmare).not.toMatch(/exocet/i);
    for (const text of [locale.rating.points[0].text, practice, solver.lead, solver.description]) {
      expect(text).toContain(bruteForce[lang]);
    }
  });

  it(`${lang} names the available options and gives the daily and Advent submission windows`, () => {
    for (const key of ['Jump to the technique', 'Practice||a part of Settings', 'Steps']) {
      expect(practice).toContain(ui[key] ?? key.split('||')[0]);
    }
    expect(practice).toContain(locale.strings['Most worth learning first']);
    expect(daily).toContain(ui['Hide difficulty while playing'] ?? 'Hide difficulty while playing');
    expect(daily).toMatch(new RegExp(`\\b${LATE_DAYS}\\b`));
    const submission = ADVENT_PAGE[lang].how.find(text => /\b10\b/.test(text))!;
    expect(submission).toMatch(new RegExp(`\\b${LATE_DAYS}\\b`));
    expect(submission).toMatch(/\b31\b/);
  });
}
