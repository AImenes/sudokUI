/**
 * The Norwegian and Spanish Learn sections are held to the same rules as
 * the English: complete (every technique, glossary entry, Intuition section
 * and interface string), in house style, with every placeholder, number and
 * cell name of the English kept, and the "like I'm 12" texts free of
 * notation. The terminology follows docs/glossary_input.md.
 */
import { describe, it, expect } from 'vitest';
import { ALL_TECHS, PICKS } from '../src/engine/ratings';
import { EN, LearnLocale } from '../src/content/learnLocale';
import { LEARN_STRINGS } from '../src/content/learnStrings';
import { GLOSSARY, GLOSSARY_GROUPS } from '../src/content/glossary';
import { INTUITION_SECTIONS, INTUITION } from '../src/content/intuition';
import { KIN } from '../src/content/kin';
import { LANDING_PAGES } from '../src/content/landing';
import { ADVENT_PAGE } from '../src/content/adventPage';
import { PUBLIC_FROM } from '../src/content/dailies';
import { linkGlossary } from '../src/content/glossaryLinks';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';
import de from '../src/content/locales/de';
import fr from '../src/content/locales/fr';

const LOCALES: [string, LearnLocale][] = [
  ['nb', nb],
  ['es', es],
  ['de', de],
  ['fr', fr]
];

const BANDS: Record<string, string[]> = {
  nb: ['Nybegynner', 'Lett', 'Middels', 'Vanskelig', 'Urettferdig', 'Ekstrem', 'Mareritt'],
  es: ['Principiante', 'Fácil', 'Medio', 'Difícil', 'Injusto', 'Extremo', 'Pesadilla'],
  de: ['Anfänger', 'Leicht', 'Mittel', 'Schwer', 'Unfair', 'Extrem', 'Albtraum'],
  fr: ['Débutant', 'Facile', 'Moyen', 'Difficile', 'Diabolique', 'Extrême', 'Cauchemar']
};

/** words, not the marks French sets off with a no-break space (« : », « ; »): a piece with no letter or digit is no word */
const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const numbers = (s: string, english: boolean) => {
  let x = s.replace(/\{\w+\}/g, '');
  x = english ? x.replace(/(\d),(\d{3})(?!\d)/g, '$1$2') : x.replace(/(\d)[ .  ](\d{3})(?!\d)/g, '$1$2');
  return [...x.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => m[0].replace(',', '.')).sort().join(' ');
};

function houseStyle(text: string, where: string) {
  expect(typeof text, `${where}: a string`).toBe('string');
  expect(text.trim(), `${where}: not empty`).not.toBe('');
  expect(text, `${where}: no em or en dashes`).not.toMatch(/[–—]/);
  expect(text, `${where}: no exclamation marks`).not.toMatch(/[!¡]/);
  expect(text, `${where}: no markdown`).not.toMatch(/[*_`#]|\[[^\]]*\]\(/);
  expect(text.trim(), `${where}: no stray whitespace`).toBe(text);
}

/** the same claims as the English: placeholders, numbers and cell names survive */
function faithful(english: string, text: string, where: string) {
  houseStyle(text, where);
  expect(placeholders(text), `${where}: placeholders`).toBe(placeholders(english));
  expect(numbers(text, false), `${where}: numbers`).toBe(numbers(english, true));
  expect(/\br\d+c\d+\b/.test(text), `${where}: cell names`).toBe(/\br\d+c\d+\b/.test(english));
}

it('describes the same public summary on Daily and Advent pages as on the finish screen', () => {
  const terms = {
    en: ['typical time', /median|faster than|where it stands/],
    nb: ['typisk tid', /mediantid|raskere enn|hvor den står/],
    es: ['tiempo típico', /mediana|has superado|qué lugar ocupa/],
    de: ['typische Zeit', /Median|langsamer waren|wo sie unter/],
    fr: ['temps habituel', /médiane|vous avez devancés|où il se situe/]
  } as const;
  for (const [lang, locale] of Object.entries({ en: EN, nb, es, de, fr })) {
    const [typical, obsolete] = terms[lang as keyof typeof terms];
    const daily = locale.landings['/daily-sudoku/'].sections.flatMap(s => s.paragraphs);
    const advent = ADVENT_PAGE[lang as keyof typeof ADVENT_PAGE].how;
    for (const paragraphs of [daily, advent]) {
      const text = paragraphs.join(' ');
      expect(text, lang).toContain(typical);
      expect(text, lang).toContain(String(PUBLIC_FROM));
      expect(text, lang).not.toMatch(obsolete);
    }
  }
});

describe('glossary links in Norwegian and Spanish', () => {
  const linkedIn = (text: string, lang: 'nb' | 'es', loc: LearnLocale) =>
    linkGlossary(text, undefined, lang, loc.glossary)
      .filter((s) => s.term)
      .map((s) => s.term);
  it('follow the word endings of the language', () => {
    // rute, ruten, rutene; kandidat, kandidatene
    expect(linkedIn('Rutene og kandidatene i ruten.', 'nb', nb)).toEqual(['cell', 'candidate']);
    expect(linkedIn('Las casillas y sus candidatos.', 'es', es)).toEqual(['cell', 'candidate']);
  });
  it('leave everyday words that happen to be headwords alone', () => {
    // finne is a fin and the verb to find; ser is sees and looks; steg is any step
    expect(linkedIn('Når du finner den, ser du etter neste steg.', 'nb', nb)).toEqual([]);
    // único is a single and the word only; pasos are any steps
    expect(linkedIn('Es el único sitio, y quedan dos pasos.', 'es', es)).toEqual([]);
  });
});

for (const [lang, loc] of LOCALES) {
  describe(`the ${lang} Learn section`, () => {
    it('explains every technique, as faithfully and as briefly as the English', () => {
      for (const t of ALL_TECHS) {
        const en = EN.techDocs[t];
        const d = loc.techDocs[t];
        expect(d, t).toBeDefined();
        for (const k of ['what', 'why', 'spot'] as const) faithful(en[k], d[k], `${t}.${k}`);
        expect(words(d.what), `${t}.what`).toBeLessThanOrEqual(40);
        expect(words(d.why), `${t}.why`).toBeLessThanOrEqual(60);
        expect(words(d.spot), `${t}.spot`).toBeLessThanOrEqual(34);
      }
      for (const [t, name] of Object.entries(loc.techNames)) houseStyle(name!, `${t}.name`);
      for (const [t, aka] of Object.entries(loc.techAka)) aka!.forEach((a, i) => houseStyle(a, `${t}.aka[${i}]`));
    });

    it('gives every kin line, item for item', () => {
      expect(Object.keys(loc.kin).sort()).toEqual(Object.keys(KIN).sort());
      for (const [t, items] of Object.entries(KIN)) {
        const tr = loc.kin[t as keyof typeof KIN]!;
        expect(tr.length, t).toBe(items!.length);
        tr.forEach((k, i) => {
          houseStyle(k, `${t}.kin[${i}]`);
          expect(words(k), `${t}.kin[${i}]`).toBeLessThanOrEqual(7);
        });
      }
    });

    it('defines every glossary entry and names every group', () => {
      for (const g of GLOSSARY_GROUPS) houseStyle(loc.glossaryGroups[g], `group ${g}`);
      expect(Object.keys(loc.glossary).sort()).toEqual(GLOSSARY.map((e) => e.id).sort());
      for (const e of GLOSSARY) {
        const g = loc.glossary[e.id];
        houseStyle(g.term, `${e.id}.term`);
        g.aka.forEach((a, i) => houseStyle(a, `${e.id}.aka[${i}]`));
        faithful(e.definition, g.definition, `${e.id}.definition`);
        expect(words(g.definition), `${e.id}.definition`).toBeLessThanOrEqual(85);
      }
    });

    it('carries the whole Intuition guide, with no notation in the like-I-am-12 texts', () => {
      faithful(EN.intuition.lead, loc.intuition.lead, 'lead');
      for (const p of INTUITION) {
        const t = loc.intuition.parts[p.id];
        for (const k of ['nav', 'heading', 'intro'] as const) faithful(EN.intuition.parts[p.id][k], t[k], `${p.id}.${k}`);
      }
      for (const s of INTUITION_SECTIONS) {
        const en = EN.intuition.sections[s.id];
        const t = loc.intuition.sections[s.id];
        expect(t, s.id).toBeDefined();
        faithful(en.heading, t.heading, `${s.id}.heading`);
        expect(t.paragraphs.length, `${s.id}.paragraphs`).toBe(en.paragraphs.length);
        en.paragraphs.forEach((p, i) => faithful(p, t.paragraphs[i], `${s.id}.paragraphs[${i}]`));
        if (en.caption) faithful(en.caption, t.caption!, `${s.id}.caption`);
        if (en.points) {
          expect(t.points!.length, `${s.id}.points`).toBe(en.points.length);
          en.points.forEach((pt, i) => {
            faithful(pt.when, t.points![i].when, `${s.id}.points[${i}].when`);
            faithful(pt.what, t.points![i].what, `${s.id}.points[${i}].what`);
          });
        }
        if (en.eli12) {
          const e = t.eli12!;
          faithful(en.eli12, e, `${s.id}.eli12`);
          expect(e, `${s.id}.eli12: no cell names`).not.toMatch(/\br\d+c\d+\b/i);
          // (a letter alone: not the W of Würfel, whose ü is a letter too)
          expect(e, `${s.id}.eli12: no letters for digits`).not.toMatch(/(?<![\p{L}\p{N}])[NWXYZ](?![\p{L}\p{N}-])/u);
          expect(e, `${s.id}.eli12: no symbols`).not.toMatch(/[=+<>{}]/);
        }
      }
    });

    it('uses the agreed band names and translates the rating and How to solve', () => {
      expect(PICKS.map((l) => loc.levels[l])).toEqual(BANDS[lang]);
      for (const l of PICKS) {
        houseStyle(loc.bandLeads[l], `bandLeads.${l}`);
        houseStyle(loc.bandNotes[l], `bandNotes.${l}`);
      }
      faithful(EN.rating.summary, loc.rating.summary, 'rating.summary');
      expect(loc.rating.points.length).toBe(EN.rating.points.length);
      EN.rating.points.forEach((p, i) => {
        faithful(p.title, loc.rating.points[i].title, `rating.points[${i}].title`);
        faithful(p.text, loc.rating.points[i].text, `rating.points[${i}].text`);
      });
      const m = loc.method;
      for (const k of ['name', 'h1', 'lead'] as const) faithful(EN.method[k], m[k], `method.${k}`);
      expect(m.title.length, 'method.title').toBeLessThanOrEqual(60);
      expect(m.description.length, 'method.description').toBeGreaterThanOrEqual(50);
      expect(m.description.length, 'method.description').toBeLessThanOrEqual(160);
      expect(m.sections.length).toBe(EN.method.sections.length);
      EN.method.sections.forEach((s, i) => {
        faithful(s.heading, m.sections[i].heading, `method.sections[${i}].heading`);
        expect(m.sections[i].paragraphs.length).toBe(s.paragraphs.length);
        s.paragraphs.forEach((p, j) => faithful(p, m.sections[i].paragraphs[j], `method.sections[${i}].paragraphs[${j}]`));
      });
    });

    it('translates every landing page, sentence for sentence, written for search', () => {
      // every landing page but How the best solve (the method, above) has its copy here
      expect(Object.keys(EN.landings).sort()).toEqual(LANDING_PAGES.map((p) => p.url).filter((u) => u !== '/how-the-best-solve/').sort());
      expect(Object.keys(loc.landings).sort()).toEqual(Object.keys(EN.landings).sort());
      for (const [url, en] of Object.entries(EN.landings)) {
        const t = loc.landings[url];
        const page = LANDING_PAGES.find((p) => p.url === url)!;
        for (const k of ['name', 'h1', 'lead', 'cta'] as const) faithful(en[k], t[k], `${url} ${k}`);
        // what a search result shows: a title that fits, with the brand, and a description of 160 characters or fewer
        houseStyle(t.title, `${url} title`);
        expect(t.title.length, `${url} title: ${t.title}`).toBeLessThanOrEqual(60);
        expect(t.title.endsWith(' | sudokUI'), `${url} title`).toBe(true);
        houseStyle(t.description, `${url} description`);
        expect(t.description.length, `${url} description`).toBeGreaterThanOrEqual(50);
        expect(t.description.length, `${url} description: ${t.description}`).toBeLessThanOrEqual(160);
        expect(numbers(t.description, false), `${url} description: numbers`).toBe(numbers(en.description, true));
        expect(t.sections.length, `${url} sections`).toBe(en.sections.length);
        en.sections.forEach((s, i) => {
          faithful(s.heading, t.sections[i].heading, `${url} sections[${i}].heading`);
          expect(t.sections[i].paragraphs.length, `${url} sections[${i}]`).toBe(s.paragraphs.length);
          s.paragraphs.forEach((p, j) => faithful(p, t.sections[i].paragraphs[j], `${url} sections[${i}].paragraphs[${j}]`));
          // the points and the table of the article about our rating
          expect(t.sections[i].points?.length, `${url} sections[${i}] points`).toBe(s.points?.length);
          s.points?.forEach((p, j) => faithful(p, t.sections[i].points![j], `${url} sections[${i}].points[${j}]`));
          expect(!!t.sections[i].table, `${url} sections[${i}] table`).toBe(!!s.table);
          if (s.table) {
            const [a, b] = [s.table, t.sections[i].table!].map((x) => [x.caption, ...x.columns, x.coin, ...x.after]);
            expect(b.length).toBe(a.length);
            a.forEach((p, j) => faithful(p, b[j], `${url} sections[${i}].table[${j}]`));
          }
        });
        // the paste-a-puzzle box where the English has one, and a label for every further link
        expect(t.puzzleBox === undefined, `${url} puzzleBox`).toBe(en.puzzleBox === undefined);
        if (en.puzzleBox) faithful(en.puzzleBox, t.puzzleBox!, `${url} puzzleBox`);
        expect(en.related.length).toBe(page.related.length);
        expect(t.related.length, `${url} related`).toBe(en.related.length);
        en.related.forEach((r, i) => faithful(r, t.related[i], `${url} related[${i}]`));
        // the band names the copy quotes are the agreed ones
        for (const level of PICKS) {
          const quoted = (s: string) => new RegExp(`\\b${level}\\b`).test(s);
          const enText = [en.lead, ...en.sections.flatMap((s) => s.paragraphs)].join(' ');
          const text = [t.lead, ...t.sections.flatMap((s) => s.paragraphs)].join(' ');
          if (quoted(enText)) expect(text, `${url}: the band ${level}`).toContain(loc.levels[level]);
        }
      }
      // the landing copy reads in the language
      const same = Object.entries(EN.landings).filter(([url, en]) => loc.landings[url].lead === en.lead);
      expect(same.map(([url]) => url), 'landing copy translated').toEqual([]);
    });

    it('translates every interface string, keeping its placeholders', () => {
      for (const key of LEARN_STRINGS) faithful(key, loc.strings[key], `strings "${key}"`);
      // a locale that only copied the English would pass the rules above:
      // most strings must actually read differently
      const same = LEARN_STRINGS.filter((k) => loc.strings[k] === k);
      expect(same.length, `untranslated: ${same.slice(0, 12).join(' | ')}`).toBeLessThan(LEARN_STRINGS.length * 0.15);
      const sameDocs = ALL_TECHS.filter((t) => loc.techDocs[t].why === EN.techDocs[t].why);
      expect(sameDocs, 'technique explanations translated').toEqual([]);
    });
  });
}
