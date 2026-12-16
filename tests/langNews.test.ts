/**
 * The one-time note that sudokUI now speaks German and French
 * (src/content/langNews.ts, src/ui/LangNews.tsx): who is told, and in
 * what words.
 */
import { describe, it, expect } from 'vitest';
import { newsLang, LANG_NEWS } from '../src/content/langNews';
import { langOfTag } from '../src/state/settings';

describe('the device languages a player is told about', () => {
  it('reads a language tag as the app does', () => {
    expect(langOfTag('de-DE')).toBe('de');
    expect(langOfTag('de-CH')).toBe('de');
    expect(langOfTag('fr-CA')).toBe('fr');
    expect(langOfTag('fr')).toBe('fr');
    expect(langOfTag('nn-NO')).toBe('nb');
    expect(langOfTag('no')).toBe('nb');
    expect(langOfTag('es-419')).toBe('es');
    expect(langOfTag('en-US')).toBe('en');
    expect(langOfTag('it-IT')).toBeNull();
    expect(langOfTag('deu')).toBeNull();
  });

  it('tells a German or French device that plays in another language, once', () => {
    expect(newsLang(['de-DE', 'en'], 'en', false)).toBe('de');
    expect(newsLang(['fr-FR'], 'en', false)).toBe('fr');
    expect(newsLang(['fr-BE', 'nl'], 'nb', false)).toBe('fr');
    // a language the app does not have is passed over for the next one
    expect(newsLang(['it-IT', 'fr-FR', 'en'], 'en', false)).toBe('fr');
    // answered once: never again
    expect(newsLang(['de-DE'], 'en', true)).toBeNull();
  });

  it('leaves alone a player already in the language, and a device that prefers another one we have', () => {
    expect(newsLang(['de-DE'], 'de', false)).toBeNull();
    expect(newsLang(['fr-FR'], 'fr', false)).toBeNull();
    expect(newsLang(['en-US', 'de-DE'], 'en', false)).toBeNull();
    expect(newsLang(['nb-NO', 'fr'], 'en', false)).toBeNull();
    expect(newsLang(['it-IT'], 'en', false)).toBeNull();
    expect(newsLang([], 'en', false)).toBeNull();
  });

  it('speaks to each in its own language, in house style: du in German, vous in French', () => {
    const de = Object.values(LANG_NEWS.de).join(' ');
    const fr = Object.values(LANG_NEWS.fr).join(' ');
    expect(de).toMatch(/\bdu\b/);
    expect(de).not.toMatch(/\bSie\b/);
    expect(fr).toMatch(/\bVous\b|\bvous\b/);
    expect(fr).not.toMatch(/\btu\b/);
    // French writes its apostrophe as ’
    expect(fr).not.toContain("'");
    // both name the other new language, and where the choice can be changed
    expect(LANG_NEWS.de.text).toContain('Französisch');
    expect(LANG_NEWS.fr.text).toContain('allemand');
    expect(LANG_NEWS.de.later).toContain('Einstellungen');
    expect(LANG_NEWS.fr.later).toContain('paramètres');
    for (const c of Object.values(LANG_NEWS)) for (const text of Object.values(c)) expect(text).not.toMatch(/[–—]/);
  });
});
