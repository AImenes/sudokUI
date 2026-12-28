/**
 * The build still serves the older iPhones and iPads (vite.config.ts,
 * build.target: safari14), and Safari before 16.4 refuses a pattern with a
 * lookbehind: `(?<=…)` or `(?<!…)` throws "invalid group specifier name"
 * where the pattern is made. The build writes such a pattern as a call made
 * when the code runs, so nothing fails until a player gets there: the help
 * the ⓘ opens split the rating's summary at a lookbehind and took the whole
 * app down on a tap, and two of the hints' patterns had one.
 *
 * Here: no pattern in the app's source has a lookbehind, and the help's
 * split gives the points the lookbehind gave, in all five languages.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RATING_SUMMARY } from '../src/content/rating';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import de from '../src/content/locales/de';
import fr from '../src/content/locales/fr';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { sentences } = await import('../src/ui/SettingsInfo');

/** every file of the app's source, as paths from the repository */
const filesUnder = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });

describe('patterns an older Safari refuses', () => {
  it('no pattern in src has a lookbehind, written out or put together as a string', () => {
    const files = filesUnder('src').filter((f) => /\.(ts|tsx|js|mjs)$/.test(f));
    expect(files.length).toBeGreaterThan(100);
    const found = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, i) => ({ line, at: `${file}:${i + 1}` }))
        .filter(({ line }) => line.includes('(?<=') || line.includes('(?<!'))
        .map(({ line, at }) => `${at}: ${line.trim()}`)
    );
    expect(found).toEqual([]);
  });

  it('the help splits the rating’s summary into its sentences as the lookbehind did, in each language', () => {
    const summaries = { en: RATING_SUMMARY, nb: nb.rating.summary, es: es.rating.summary, de: de.rating.summary, fr: fr.rating.summary };
    for (const [lang, text] of Object.entries(summaries)) {
      // (this runs in Node, which knows the lookbehind: the split the help had)
      const before = text.split(new RegExp('(?<' + '=[.!?])\\s+(?=[\\p{Lu}¿¡«])', 'u'));
      expect(sentences(text), lang).toEqual(before);
      expect(sentences(text), lang).toHaveLength(3);
      for (const s of sentences(text)) expect(s, lang).toMatch(/^\S.*[.!?]$/);
    }
    expect(sentences(RATING_SUMMARY)).toEqual([
      'The HoDoKu rating adds up the points for each step in HoDoKu’s solution.',
      'The score and the hardest technique determine the level.',
      'Your hints may follow a different path.'
    ]);
    // a question, an exclamation and a Spanish opening mark end and start a sentence too; an abbreviation's stop before a small letter does not
    expect(sentences('Is it hard? ¡Mucho! It says approx. so. «Bien».')).toEqual(['Is it hard?', '¡Mucho!', 'It says approx. so.', '«Bien».']);
  });
});
