import { describe, it, expect } from 'vitest';
import { EXAMPLES } from '../src/content/examples';
import { GLOSSARY } from '../src/content/glossary';
import { linkGlossary } from '../src/content/glossaryLinks';
import { EN, langPrefix, learnText } from '../src/content/learnLocale';
import { buildLearnPages, LEARN_LANGS } from '../src/content/learnPages';
import { techSlug } from '../src/content/slugs';
import { ALL_TECHS, PRACTICE_TECHS } from '../src/engine/ratings';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import de from '../src/content/locales/de';
import fr from '../src/content/locales/fr';

const pages = new Map(buildLearnPages().map((page) => [page.url, page.html]));
const locales = { en: EN, nb, es, de, fr };

describe.each(LEARN_LANGS)('public guide and in-app Learn (%s)', (lang) => {
  const root = langPrefix(lang);
  const lt = learnText(lang, locales[lang]);

  it('distinguishes starting grids, worked positions and available drills', () => {
    let worked = 0;
    let drills = 0;
    for (const tech of ALL_TECHS) {
      const path = root + '/learn/' + techSlug(tech) + '/';
      const page = pages.get(path)!;
      const ex = EXAMPLES[tech];
      const drill = page.includes('href="' + root + '/#practice=' + tech + '"');
      expect(drill, path).toBe(PRACTICE_TECHS.includes(tech));
      if (drill) drills++;
      expect(page.includes('class="earlier example-path"'), path).toBe(!!ex);
      if (ex) {
        worked++;
        expect(page, path).toContain('href="' + root + '/#p=' + ex.puzzle + '"');
        expect(page, path).toContain(lt.s('How to follow this path'));
        if (lang === 'fr') expect(page, path).toContain('alt="Exemple de la technique « ' + lt.techName(tech) + ' » sur une grille de sudoku. ');
      }
    }
    expect([ALL_TECHS.length, worked, drills]).toEqual([82, 66, 62]);
  });

  it('keeps translated headwords separate from real aliases', () => {
    const glossary = pages.get(root + '/learn/glossary/')!;
    expect(GLOSSARY).toHaveLength(116);
    for (const { id, term } of GLOSSARY) {
      const labels = lt.glossaryLabels(id);
      const local = lt.glossary(id);
      const english = lt.s('In English: {term}', { term });
      const translated = local.term.toLowerCase() !== term.toLowerCase();
      expect(labels.includes(english), id).toBe(translated);
      const also = labels.filter((s) => s !== english);
      const names = local.aka.filter((name) => ![term, local.term].some((v) => v.toLowerCase() === name.toLowerCase()));
      expect(also, id).toHaveLength(names.length ? 1 : 0);
      if (!names.length && translated) expect(glossary).toContain('<dt id="' + id + '">' + local.term + ' <span class="aka">· ' + english + '</span>');
    }
    for (const tech of ALL_TECHS) {
      const aliases = lt.techAka(tech);
      expect(new Set(aliases.map((a) => a.toLowerCase())).size, tech).toBe(aliases.length);
    }
  });

  it('links rectangle extras only in lessons about unique rectangles', () => {
    for (const tech of ALL_TECHS) {
      const html = pages.get(root + '/learn/' + techSlug(tech) + '/')!;
      if (!tech.startsWith('UNIQUENESS_')) expect(html, tech).not.toContain('/glossary/#extra-candidate');
      expect(html, tech).not.toMatch(/\/glossary\/#(?:steps|check)"/);
    }
    const term = lang === 'en' ? 'extra candidate' : lang === 'es' ? 'candidato extra' : null;
    if (term) expect(pages.get(root + '/learn/unique-rectangle-type-2/')).toContain('<a href="' + root + '/learn/glossary/#extra-candidate">' + term + '</a>');
  });
});

it('distinguishes a single cell from a sudoku single', () => {
  const line = 'Check whether a single cell two steps away is a hidden single.';
  const linked = linkGlossary(line);
  expect(linked.map((part) => part.text).join('')).toBe(line);
  expect(linked.filter((part) => part.term)).toEqual([
    { text: 'cell', term: 'cell' },
    { text: 'hidden', term: 'hidden' },
    { text: 'single', term: 'single' }
  ]);
});
