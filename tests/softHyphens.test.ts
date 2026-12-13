/**
 * Where the Norwegian name of the HoDoKu rating, "vanskelighetsgrad", may
 * break (src/content/softHyphens.ts): at its syllables, with soft hyphens
 * the screen adds to the words a reader sees, and only on a screen
 * narrower than 360 px. The translation tables keep the word whole, so a
 * page's head, its structured data, a tooltip, an aria-label and a
 * control's name never carry a soft hyphen; the static pages' text does,
 * and their stylesheets turn it off from 360 px.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { softHyphens, softHyphensInHtml, withoutSoftHyphens, nameIfBroken, SHY } from '../src/content/softHyphens';
import { buildLearnPages } from '../src/content/learnPages';
import { scriptsOf, tagsOf, withoutScripts, withoutTags } from './htmlText';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';

const shy = (s: string) => s.replace(/\u00AD/g, '~');

describe('softHyphens', () => {
  it('breaks "vanskelighetsgrad" and the rating explanation’s and Load’s other long words at their syllables, in every form, and nothing else', () => {
    expect(shy(softHyphens('HoDoKu-vanskelighetsgrad'))).toBe('HoDoKu-vanske~lig~hets~grad');
    expect(shy(softHyphens('Vanskelighetsgradene til lukene og vanskelighetsgraden'))).toBe('Vanske~lig~hets~gradene til lukene og vanske~lig~hets~graden');
    expect(shy(softHyphens('med entydighetsteknikker slått av; Entydighetsteknikk'))).toBe('med entydig~hets~teknikker slått av; Entydig~hets~teknikk');
    expect(shy(softHyphens('En mye brukt vurderingsskala, vurderingsskalaen'))).toBe('En mye brukt vurderings~skala, vurderings~skalaen');
    expect(shy(softHyphens('HoDoKu er referanseverktøyet'))).toBe('HoDoKu er referanse~verktøyet');
    expect(shy(softHyphens('fra delings- eller eksportmenyen; Eksportmeny'))).toBe('fra delings- eller eksport~menyen; Eksport~meny');
    expect(softHyphens('Dificultad HoDoKu 1420, HoDoKu rating, vanskelighet, løsningsrekkefølgen')).toBe('Dificultad HoDoKu 1420, HoDoKu rating, vanskelighet, løsningsrekkefølgen');
    expect(withoutSoftHyphens(softHyphens('Slik regnes HoDoKu-vanskelighetsgraden ut'))).toBe('Slik regnes HoDoKu-vanskelighetsgraden ut');
    expect(SHY).toBe('\u00AD');
  });

  it('names a control by its plain words only when its visible words break', () => {
    expect(nameIfBroken('HoDoKu-vanskelighetsgrad')).toBe('HoDoKu-vanskelighetsgrad');
    expect(nameIfBroken('Dificultad HoDoKu')).toBeUndefined();
  });

  it('in a page, touches only its text: never a tag, an attribute, a script or a style, and names a link by its plain words', () => {
    const html =
      '<h2 title="vanskelighetsgrad">I en oppgaves HoDoKu-vanskelighetsgrad</h2>' +
      '<script type="application/ld+json">{"headline":"vanskelighetsgrad"}</script><style>.vanskelighetsgrad{}</style>' +
      '<p>Se <a class="cta" href="/nb/sudoku-difficulty-rating/">Slik regnes HoDoKu-<em>vanskelighetsgraden</em> ut</a>.</p>' +
      '<a href="/x" aria-label="Egen">vanskelighetsgrad</a><a href="/y">Nivå</a>';
    expect(shy(softHyphensInHtml(html))).toBe(
      '<h2 title="vanskelighetsgrad">I en oppgaves HoDoKu-vanske~lig~hets~grad</h2>' +
        '<script type="application/ld+json">{"headline":"vanskelighetsgrad"}</script><style>.vanskelighetsgrad{}</style>' +
        '<p>Se <a class="cta" href="/nb/sudoku-difficulty-rating/" aria-label="Slik regnes HoDoKu-vanskelighetsgraden ut">Slik regnes HoDoKu-<em>vanske~lig~hets~graden</em> ut</a>.</p>' +
        '<a href="/x" aria-label="Egen">vanske~lig~hets~grad</a><a href="/y">Nivå</a>'
    );
  });
});

describe('the words stay whole where no one reads them on a narrow screen', () => {
  it('in the translation tables, written or escaped', () => {
    for (const [name, table] of Object.entries({ uiNb, uiEs, nb, es })) expect(JSON.stringify(table).includes(SHY), name).toBe(false);
    for (const file of ['ui.nb', 'ui.es', 'nb', 'es', 'app.nb', 'app.es', 'engine.nb', 'engine.es', 'names.nb', 'names.es'])
      expect(readFileSync(`src/content/locales/${file}.ts`, 'utf8'), file).not.toMatch(/\u00AD|\\u00ad/i);
  });

  it('in every page the build writes: its head, its structured data and its attributes are plain, its Norwegian text breaks', () => {
    const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
    let broken = 0;
    for (const p of pages) {
      const [head, body] = p.html.split('<body>');
      expect(head.includes(SHY), `${p.url} head`).toBe(false);
      // no attribute, no script in the body (a page's words for its script) carries one
      for (const piece of [...tagsOf(body), ...scriptsOf(body).map((s) => s.whole)]) expect(piece.includes(SHY), `${p.url} ${piece.slice(0, 80)}`).toBe(false);
      // and the word, wherever a reader sees it, may break
      const text = withoutTags(withoutScripts(body), ' ');
      expect(text.match(/vanskelighetsgrad/gi), p.url).toBeNull();
      broken += (text.match(/vanske\u00ADlig\u00ADhets\u00ADgrad/gi) ?? []).length;
    }
    expect(broken).toBeGreaterThan(300);
  });

  it('on a screen 360 px or wider, where both stylesheets turn the soft hyphens off (a page’s heading: 480 px)', () => {
    const page = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' }).find((p) => p.url === '/nb/hodoku/')!;
    expect(page.html).toContain(
      'html{-webkit-hyphens:none;hyphens:none}\n@media (max-width:359.98px){html{-webkit-hyphens:manual;hyphens:manual}}\n' +
        // but a 32 px heading, where the word can be wider than a phone's line, may break it below 480 px
        '@media (max-width:479.98px){h1{-webkit-hyphens:manual;hyphens:manual}}'
    );
    const css = readFileSync('src/ui/styles.css', 'utf8');
    expect(css).toMatch(/html \{\s*-webkit-hyphens: none;\s*hyphens: none;\s*\}\s*@media \(max-width: 359\.98px\) \{\s*html \{\s*-webkit-hyphens: manual;\s*hyphens: manual;\s*\}\s*\}/);
  });
});
